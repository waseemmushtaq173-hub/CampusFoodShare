/**
 * ASKING FOR ONE PARTICULAR FOOD:
 *  POST /api/listings/:id/request        a person in need asks for this food (no account needed)
 *  GET  /api/food-requests/:id?key=      that person follows their request
 *  GET  /api/food-requests/incoming      the donor (signed in, or holding the donation's private link) sees who is asking
 *  POST /api/food-requests/:id/send      the donor sends it: brings it, or arranges a bike, auto, car or van
 *  POST /api/food-requests/:id/decline   the donor cannot send it
 * Sending creates a normal delivery, so both sides can follow it on the live map (track.html).
 * The person's address and phone are private: only the donor, helpers and admins see them.
 */
const { calculateHaversineDistance } = require('../utils/haversine');
const { USER_ROLES, LISTING_STATUS } = require('../models/schemas');
const { addNotification } = require('../storage/db');
const { PHONE_RE, cleanTransport, deliveryFields } = require('../tracking/delivery');

const hits = new Map();
const TTL = 3 * 3600000;

module.exports = function registerFoodRequestRoutes(app, { readDb, writeDb, sha, crypto, newId }) {
  const statusOf = (db, r) => {
    const l = (db.listings || []).find((x) => x.id === r.listingId);
    if (r.status === 'accepted' && l && l.delivery && l.delivery.status === 'delivered') return 'delivered';
    if (r.status === 'open' && (Date.now() - Date.parse(r.createdAt) > TTL || !l || l.status === LISTING_STATUS.EXPIRED)) return 'expired';
    return r.status;
  };
  /** May this caller answer requests for this donation? Donors answer for their own food; NGOs and volunteers may help. Admins only keep the records. */
  const canAnswer = (db, req, l, donorToken) => {
    if (donorToken && (db.tracking || []).some((t) => t.listingId === l.id && t.h === sha(String(donorToken)))) return true;
    const u = req.user;
    if (!u || u.approval === 'pending') return false;
    return [USER_ROLES.NGO, USER_ROLES.VOLUNTEER].includes(u.role) || l.donorId === u.id;
  };

  app.post('/api/listings/:id/request', (req, res) => {
    const b = req.body || {};
    const ip = req.ip || 'unknown';
    const recent = (hits.get(ip) || []).filter((t) => Date.now() - t < 3600000);
    if (recent.length >= 8) return res.status(429).json({ error: 'Too many requests from this device. Please try again later.' });
    const name = String(b.name || '').trim(), phone = String(b.phone || '').trim(), address = String(b.address || '').trim();
    const people = Math.round(Number(b.people));
    const lat = Number(b.lat), lng = Number(b.lng);
    if (name.length < 2) return res.status(400).json({ error: 'Please enter your name' });
    if (!PHONE_RE.test(phone)) return res.status(400).json({ error: 'Please enter your phone number so the donor can call you' });
    if (address.length < 3) return res.status(400).json({ error: 'Please say where the food should come' });
    if (!(people >= 1 && people <= 50)) return res.status(400).json({ error: 'people must be between 1 and 50' });
    if (b.lat == null || b.lng == null || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return res.status(400).json({ error: 'A valid location is required' });
    const db = readDb();
    const l = (db.listings || []).find((x) => x.id === req.params.id);
    if (!l) return res.status(404).json({ error: 'This food is no longer listed' });
    if (l.status !== LISTING_STATUS.POSTED || Date.parse(l.useBefore) <= Date.now()) return res.status(409).json({ error: 'Sorry, this food has just been taken. Please choose another.' });
    db.requests = db.requests || [];
    if (db.requests.some((r) => r.listingId === l.id && r.phone === phone && statusOf(db, r) === 'open')) return res.status(409).json({ error: 'You have already asked for this food. Please wait for the donor.' });
    const key = crypto.randomBytes(8).toString('hex');
    const request = {
      id: newId('req'), listingId: l.id, foodTitle: l.foodTitle, keyHash: sha(key), name: name.slice(0, 60), phone, address: address.slice(0, 140),
      note: String(b.note || '').trim().slice(0, 140), people, lat, lng, status: 'open', createdAt: new Date().toISOString(),
    };
    db.requests.unshift(request);
    db.requests = db.requests.slice(0, 200);
    addNotification(db, { type: 'FOOD_REQUEST', title: 'Someone is asking for your food', message: `${people} ${people === 1 ? 'person is' : 'people are'} asking for "${l.foodTitle}" from ${l.donorName}. Open the app to send it.`, audience: l.donorId && l.donorId !== 'guest' ? [l.donorId] : [] });
    writeDb(db);
    hits.set(ip, [...recent, Date.now()]);
    res.status(201).json({ message: 'Your request has been sent to the donor', id: request.id, key });
  });

  app.get('/api/food-requests/incoming', (req, res) => {
    const db = readDb();
    // a donor without an account proves ownership with "listingId.token" from their private tracking link
    const owned = new Map(String(req.query.donations || '').split(',').filter(Boolean).slice(0, 20).map((s) => s.split('.')));
    const out = (db.requests || []).filter((r) => r.listingId && statusOf(db, r) === 'open').map((r) => {
      const l = db.listings.find((x) => x.id === r.listingId);
      if (!canAnswer(db, req, l, owned.get(l.id))) return null;
      return {
        id: r.id, listingId: l.id, foodTitle: l.foodTitle, donorName: l.donorName, name: r.name, phone: r.phone, address: r.address, note: r.note, people: r.people, createdAt: r.createdAt,
        distanceKm: Number(calculateHaversineDistance(l.location.lat, l.location.lng, r.lat, r.lng).toFixed(1)),
      };
    }).filter(Boolean);
    res.json({ requests: out });
  });

  // the dashboard: every request this caller may answer, including the ones already accepted or declined
  app.get('/api/food-requests/board', (req, res) => {
    const db = readDb();
    const owned = new Map(String(req.query.donations || '').split(',').filter(Boolean).slice(0, 20).map((s) => s.split('.')));
    const u = req.user;
    const out = (db.requests || []).filter((r) => r.listingId).map((r) => {
      const l = (db.listings || []).find((x) => x.id === r.listingId);
      if (!l) return null;
      // the admin sees every request as a record, but cannot answer it
      const may = canAnswer(db, req, l, owned.get(l.id));
      if (!may && !(u && u.role === USER_ROLES.ADMIN)) return null;
      const status = statusOf(db, r);
      const mineToFollow = u && (u.role === USER_ROLES.ADMIN || l.donorId === u.id || r.answeredById === u.id);
      const byLink = owned.has(l.id) && canAnswer(db, { user: null }, l, owned.get(l.id));
      return {
        id: r.id, listingId: l.id, readOnly: !may, status, foodTitle: l.foodTitle, donorName: l.donorName, name: r.name, phone: r.phone, address: r.address, note: r.note, people: r.people,
        createdAt: r.createdAt, answeredAt: r.acceptedAt || r.declinedAt || '',
        distanceKm: Number(calculateHaversineDistance(l.location.lat, l.location.lng, r.lat, r.lng).toFixed(1)),
        onTheWay: !!(l.delivery && l.delivery.status === 'on_the_way'),
        trackUrl: ['accepted', 'delivered'].includes(status) && r.trackToken && (mineToFollow || byLink) ? `/track.html?id=${encodeURIComponent(l.id)}&token=${r.trackToken}` : null,
      };
    }).filter(Boolean).slice(0, 50);
    res.json({ requests: out });
  });

  app.get('/api/food-requests/:id', (req, res) => {
    const db = readDb();
    const r = (db.requests || []).find((x) => x.id === req.params.id && x.listingId);
    if (!r || r.keyHash !== sha(String(req.query.key || ''))) return res.status(404).json({ error: 'Request not found' });
    const l = (db.listings || []).find((x) => x.id === r.listingId);
    const status = statusOf(db, r);
    const sent = ['accepted', 'delivered'].includes(status) && l;
    res.json({ request: {
      id: r.id, status, foodTitle: r.foodTitle, people: r.people, address: r.address, createdAt: r.createdAt,
      donorName: l ? l.donorName : '', donorPhone: sent ? l.donorPhone || '' : '',
      transport: sent ? l.transport || null : null, delivery: sent && l.delivery ? { status: l.delivery.status, distanceKm: l.delivery.distanceKm } : null,
      trackUrl: sent ? `/track.html?id=${encodeURIComponent(l.id)}&token=${encodeURIComponent(String(req.query.key))}` : null,
    } });
  });

  app.post('/api/food-requests/:id/send', (req, res) => {
    const b = req.body || {};
    const db = readDb();
    const r = (db.requests || []).find((x) => x.id === req.params.id && x.listingId);
    const l = r && (db.listings || []).find((x) => x.id === r.listingId);
    if (!r || !l || !canAnswer(db, req, l, b.donorToken)) return res.status(404).json({ error: 'Request not found, or you do not have access to it' });
    if (statusOf(db, r) !== 'open' || l.status !== LISTING_STATUS.POSTED) return res.status(409).json({ error: 'This food has already been given or the request is closed' });
    const tr = cleanTransport(b.transport);
    if (tr.error) return res.status(400).json({ error: tr.error });
    const t = tr.fields && tr.fields.transport;
    if (!t || !['self', 'vehicle'].includes(t.mode)) return res.status(400).json({ error: 'Choose how you will send the food' });
    const target = { targetOrgName: r.name, targetOrgCustom: { name: r.name, phone: r.phone, address: r.address, lat: r.lat, lng: r.lng } };
    Object.assign(l, target, tr.fields, deliveryFields(db, { fields: target }, l.location, tr), { targetOrgId: null, targetOrgUserId: null, privateDrop: true, status: LISTING_STATUS.CLAIMED });
    const now = new Date().toISOString();
    l.claimedBy = { ngoName: r.name, volunteerName: t.driverName || l.donorName, volunteerPhone: t.driverPhone || l.donorPhone || '', claimedAt: now, collectedAt: null, handoverCode: String(crypto.randomInt(1000, 10000)) };
    r.status = 'accepted'; r.acceptedAt = now;
    r.acceptedBy = { name: l.donorName, org: '', phone: l.donorPhone || '' };
    r.answeredById = req.user ? req.user.id : '';
    // the person who asked can watch their delivery and confirm it arrived, using the same private key
    db.receiverKeys = [{ listingId: l.id, h: r.keyHash }, ...(db.receiverKeys || [])].slice(0, 500);
    // anyone else who asked for this food is told it has gone
    db.requests.filter((x) => x.listingId === l.id && x.id !== r.id && x.status === 'open').forEach((x) => { x.status = 'declined'; });
    // the sender gets a link to start the delivery and share the vehicle's location
    const driverToken = crypto.randomBytes(8).toString('hex');
    db.tracking = [{ listingId: l.id, h: sha(driverToken), createdAt: now }, ...(db.tracking || [])].slice(0, 500);
    addNotification(db, { type: 'DELIVERY', title: 'Food is being sent', message: `${l.donorName} is sending "${l.foodTitle}" to someone who asked for it.`, audience: l.donorId && l.donorId !== 'guest' ? [l.donorId] : [] });
    r.trackToken = driverToken;
    writeDb(db);
    res.json({ message: 'Great. The person has been told the food is coming.', trackUrl: `/track.html?id=${encodeURIComponent(l.id)}&token=${driverToken}` });
  });

  app.post('/api/food-requests/:id/decline', (req, res) => {
    const db = readDb();
    const r = (db.requests || []).find((x) => x.id === req.params.id && x.listingId);
    const l = r && (db.listings || []).find((x) => x.id === r.listingId);
    if (!r || !l || !canAnswer(db, req, l, (req.body || {}).donorToken)) return res.status(404).json({ error: 'Request not found, or you do not have access to it' });
    if (statusOf(db, r) !== 'open') return res.status(409).json({ error: 'This request is already closed' });
    r.status = 'declined'; r.declinedAt = new Date().toISOString();
    writeDb(db);
    res.json({ message: 'The person has been told you cannot send it.' });
  });
};
