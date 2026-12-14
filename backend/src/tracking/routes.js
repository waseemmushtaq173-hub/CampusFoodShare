/**
 * DELIVERY TRACKING, part 2: the live endpoints.
 *  GET  /api/delivery/:id            one delivery (donor with tracking link, receiving ashram, admin)
 *  POST /api/delivery/:id/stage      "Vehicle has left" / "Food delivered"
 *  POST /api/delivery/:id/location   the courier's phone reports its GPS position; every position is kept in delivery.trail
 *  POST /api/delivery/:id/driver-link  a link the courier can open to start the delivery and share GPS
 *  GET  /api/live, /api/live/:id     read-only live map for anyone waiting (no phone numbers or driver details)
 *  GET  /api/system/deliveries       the stored records (admins: ?full=1 for the full path and contacts)
 *  GET  /api/geo/search, /api/geo/route   address search and road routes (cached)
 * Data is saved by backend/src/storage/db.js into db.json (listings[].delivery) and the readable local-deliveries.json.
 */
const { calculateHaversineDistance } = require('../utils/haversine');
const { USER_ROLES, LISTING_STATUS } = require('../models/schemas');
const { addNotification, buildDeliveryRows } = require('../storage/db');
const { targetPoint } = require('./delivery');

module.exports = function registerTrackingRoutes(app, { readDb, writeDb, sha, crypto }) {
// ---------- map helpers: address search and road routes, proxied so answers are cached and the free services get a proper User-Agent ----------
const geoCache = new Map(), geoRate = new Map();
const geoLimited = (ip) => { const now = Date.now(); const a = (geoRate.get(ip) || []).filter((t) => now - t < 60000); a.push(now); geoRate.set(ip, a); return a.length > 40; };
async function geoFetch(url, ms = 6000) {
  const hit = geoCache.get(url);
  if (hit && hit.exp > Date.now()) return hit.data;
  const ac = new AbortController(); const to = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { signal: ac.signal, headers: { 'User-Agent': 'CampusFoodShare/2.0 (student food-rescue project)', Accept: 'application/json' } });
    if (!r.ok) throw new Error('bad status');
    const data = await r.json();
    geoCache.set(url, { data, exp: Date.now() + 3600000 });
    if (geoCache.size > 500) geoCache.delete(geoCache.keys().next().value);
    return data;
  } finally { clearTimeout(to); }
}
app.get('/api/geo/search', async (req, res) => {
  if (geoLimited(req.ip || 'unknown')) return res.status(429).json({ error: 'Too many searches. Please wait a minute' });
  const q = String(req.query.q || '').trim().slice(0, 160);
  if (q.length < 3) return res.status(400).json({ error: 'Type at least 3 characters' });
  const found = (lat, lng, label) => res.json({ found: true, lat: Number(Number(lat).toFixed(5)), lng: Number(Number(lng).toFixed(5)), label });
  let answered = false;
  // two free map services: if the first refuses or finds nothing, ask the second
  try {
    const g = await geoFetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=in&q=${encodeURIComponent(q)}`);
    answered = true;
    if (g[0]) return found(g[0].lat, g[0].lon, String(g[0].display_name).split(',').slice(0, 3).join(','));
  } catch (e) { /* try the backup */ }
  try {
    const g = await geoFetch(`https://photon.komoot.io/api/?limit=5&lang=en&lat=12.97&lon=77.59&q=${encodeURIComponent(q)}`);
    answered = true;
    const f = (g.features || []).find((x) => x.properties && x.properties.countrycode === 'IN');
    if (f) { const pr = f.properties; return found(f.geometry.coordinates[1], f.geometry.coordinates[0], [pr.name, pr.street, pr.district, pr.city].filter(Boolean).slice(0, 3).join(', ')); }
  } catch (e) { /* neither answered */ }
  if (answered) return res.json({ found: false });
  res.status(502).json({ error: 'Map search is not reachable right now' });
});
app.get('/api/geo/route', async (req, res) => {
  if (geoLimited(req.ip || 'unknown')) return res.status(429).json({ error: 'Too many requests. Please wait a minute' });
  const f = String(req.query.from || '').split(',').map(Number), t = String(req.query.to || '').split(',').map(Number);
  const ok = (p) => p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180;
  if (!ok(f) || !ok(t)) return res.status(400).json({ error: 'from and to must be "lat,lng"' });
  const straight = calculateHaversineDistance(f[0], f[1], t[0], t[1]) * 1.3;
  const fallback = { real: false, km: Number(straight.toFixed(1)), min: Math.round((straight / 25) * 60), coords: [[f[0], f[1]], [t[0], t[1]]] };
  try {
    const j = await geoFetch(`https://router.project-osrm.org/route/v1/driving/${f[1]},${f[0]};${t[1]},${t[0]}?overview=full&geometries=geojson`);
    const rt = j.routes && j.routes[0];
    if (!rt) return res.json(fallback);
    let pts = rt.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    const k = Math.ceil(pts.length / 400);
    if (k > 1) pts = pts.filter((_, i) => i % k === 0 || i === pts.length - 1);
    res.json({ real: true, km: Number((rt.distance / 1000).toFixed(1)), min: Math.round(rt.duration / 60), coords: pts });
  } catch (e) { res.json(fallback); }
});

// ---------- delivery tracking: the donor, the receiving ashram and admins follow one delivery ----------
function deliveryAccess(db, req, id, token) {
  const l = (db.listings || []).find((x) => x.id === id);
  if (!l || !l.delivery) return null;
  if (token && (db.tracking || []).some((t) => t.listingId === id && t.h === sha(String(token)))) return { l, who: 'donor' };
  if (token && (db.receiverKeys || []).some((t) => t.listingId === id && t.h === sha(String(token)))) return { l, who: 'ashram' };
  const u = req.user;
  if (u) {
    if (u.role === USER_ROLES.ADMIN) return { l, who: 'admin' };
    if (l.donorId === u.id) return { l, who: 'donor' };
    if (l.targetOrgUserId && l.targetOrgUserId === u.id) return { l, who: 'ashram' };
  }
  return null;
}
function deliveryView(db, l, who) {
  const p = targetPoint(db, l);
  const o = l.targetOrgId ? (db.organizations || []).find((x) => x.id === l.targetOrgId) : null;
  const c = l.targetOrgCustom;
  return {
    id: l.id, foodTitle: l.foodTitle, foodType: l.foodType, quantityMeals: l.quantityMeals, weightKg: l.weightKg, status: l.status, useBefore: l.useBefore,
    pickup: { lat: l.location.lat, lng: l.location.lng, address: l.location.address },
    target: { name: l.targetOrgName, lat: p ? p.lat : null, lng: p ? p.lng : null, address: c ? c.address : (o && o.address) || '', phone: c ? c.phone : (o && o.phone) || '' },
    transport: l.transport || null, delivery: l.delivery, trail: (l.delivery && l.delivery.trail) || [], donorName: l.donorName, donorPhone: l.donorPhone || '', who, toPerson: !!l.privateDrop,
  };
}
function advanceDelivery(db, l, stage, who) {
  const dl = l.delivery;
  if (!['on_the_way', 'delivered'].includes(stage)) return { status: 400, error: 'Unknown delivery step' };
  if (dl.status === 'delivered') return { status: 409, error: 'This food has already been delivered' };
  if (l.status === LISTING_STATUS.EXPIRED) return { status: 409, error: 'This donation has expired' };
  if (l.status === LISTING_STATUS.REVIEW || l.status === LISTING_STATUS.REJECTED) return { status: 409, error: 'This food has not been approved by an admin yet' };
  if (stage === 'on_the_way' && who === 'ashram') return { status: 403, error: 'Only the donor can start the delivery' };
  if (stage === 'on_the_way' && dl.status === 'on_the_way') return { status: 409, error: 'The vehicle is already on the way' };
  const now = new Date().toISOString();
  const audience = l.targetOrgUserId ? [l.targetOrgUserId] : [];
  if (stage === 'on_the_way') {
    dl.status = 'on_the_way'; dl.departedAt = now;
    dl.trail = [[l.location.lat, l.location.lng, Date.now()]];
    addNotification(db, { type: 'DELIVERY', title: 'Food is on the way', message: `${l.donorName}'s ${l.quantityMeals} meals ("${l.foodTitle}") have left for ${l.targetOrgName}.${dl.distanceKm != null ? ` About ${dl.distanceKm} km away.` : ''}`, channel: 'In-app alert to the ashram', audience });
  } else {
    dl.status = 'delivered'; dl.deliveredAt = now; dl.confirmedBy = who; dl.vehicle = null;
    { const tp = targetPoint(db, l); if (tp) dl.trail = (dl.trail || []).concat([[tp.lat, tp.lng, Date.now()]]); }
    l.status = LISTING_STATUS.COLLECTED;
    if (l.claimedBy) l.claimedBy.collectedAt = now;
    else l.claimedBy = { ngoName: l.targetOrgName, volunteerName: (l.transport && l.transport.driverName) || l.donorName, volunteerPhone: (l.transport && l.transport.driverPhone) || '', claimedAt: dl.departedAt || now, collectedAt: now, viaDonorDelivery: true };
    addNotification(db, { type: 'COLLECTED', title: 'Food delivered', message: `${l.quantityMeals} meals ("${l.foodTitle}") were delivered to ${l.targetOrgName}.` });
  }
  return { ok: true };
}
/** How far along the road the vehicle is (0 to 1): from its live GPS when fresh, otherwise from the time since it left. */
function deliveryProgress(db, l) {
  const dl = l.delivery;
  if (dl.status === 'delivered') return 1;
  if (dl.status !== 'on_the_way') return 0;
  const p = targetPoint(db, l);
  const v = dl.vehicle;
  if (v && p && dl.distanceKm > 0 && Date.now() - Date.parse(v.at) < 180000) {
    return Math.max(0, Math.min(0.99, 1 - calculateHaversineDistance(v.lat, v.lng, p.lat, p.lng) / dl.distanceKm));
  }
  const dep = Date.parse(dl.departedAt) || Date.now();
  const eta = dl.etaAt && Date.parse(dl.etaAt) > dep ? Date.parse(dl.etaAt) : dep + (((dl.distanceKm || 5) * 1.3) / 25) * 3600000;
  return Math.max(0, Math.min(0.97, (Date.now() - dep) / (eta - dep)));
}
/** What anyone may see once the food is on the road: where it is and where it is going. No phone numbers, no driver or donor details. */
function liveView(db, l) {
  const base = deliveryView(db, l, 'viewer');
  const dl = l.delivery;
  const prog = deliveryProgress(db, l);
  return {
    ...base, donorName: '', donorPhone: '',
    target: { name: base.target.name, lat: base.target.lat, lng: base.target.lng, address: l.targetOrgCustom ? '' : base.target.address, phone: '' },
    transport: l.transport ? { mode: l.transport.mode, vehicleType: l.transport.vehicleType } : null,
    delivery: { status: dl.status, distanceKm: dl.distanceKm, etaAt: dl.etaAt, departedAt: dl.departedAt || null, deliveredAt: dl.deliveredAt || null, vehicle: dl.status === 'on_the_way' ? dl.vehicle : null },
    trail: dl.trail || [],
    progress: Number(prog.toFixed(3)), leftKm: dl.distanceKm != null ? Number((dl.distanceKm * (1 - prog)).toFixed(1)) : null,
  };
}
/** What the backend has stored about every donor-to-receiver delivery: who, where from, where to, distance, status, and the recorded path. */
app.get('/api/system/deliveries', (req, res) => {
  const db = readDb();
  // admins can ask for the complete records (recorded path and contact numbers) with ?full=1; everyone else gets the summary
  if (req.query.full && req.user && req.user.role === USER_ROLES.ADMIN) { const rows = buildDeliveryRows(db); return res.json({ count: rows.length, deliveries: rows }); }
  const rows = (db.listings || []).filter((l) => l.delivery && !l.privateDrop).map((l) => {
    const p = targetPoint(db, l), d = l.delivery;
    return {
      id: l.id, food: l.foodTitle, meals: l.quantityMeals, weightKg: l.weightKg, donor: l.donorName, receiver: l.targetOrgName,
      pickup: { lat: l.location.lat, lng: l.location.lng, address: l.location.address }, drop: p ? { lat: p.lat, lng: p.lng } : null,
      distanceKm: d.distanceKm, mode: l.transport && l.transport.mode, vehicle: l.transport && l.transport.vehicleType,
      status: d.status, createdAt: l.createdAt, departedAt: d.departedAt || null, deliveredAt: d.deliveredAt || null,
      lastPosition: d.vehicle || null, trailPoints: (d.trail || []).length,
    };
  }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 50);
  res.json({ storedIn: 'database file: listings[].delivery (status, distance, vehicle position, trail of recorded positions)', count: rows.length, deliveries: rows });
});
app.get('/api/live', (req, res) => {
  const db = readDb();
  const live = (db.listings || []).filter((l) => l.delivery && !l.privateDrop && l.delivery.status === 'on_the_way').map((l) => {
    const prog = deliveryProgress(db, l);
    return { id: l.id, foodTitle: l.foodTitle, quantityMeals: l.quantityMeals, targetOrgName: l.targetOrgName, vehicleType: l.transport && l.transport.vehicleType, distanceKm: l.delivery.distanceKm, leftKm: l.delivery.distanceKm != null ? Number((l.delivery.distanceKm * (1 - prog)).toFixed(1)) : null, progress: Number(prog.toFixed(3)), departedAt: l.delivery.departedAt, etaAt: l.delivery.etaAt, live: !!(l.delivery.vehicle && Date.now() - Date.parse(l.delivery.vehicle.at) < 180000) };
  });
  res.json({ deliveries: live });
});
app.get('/api/live/:id', (req, res) => {
  const db = readDb();
  const l = (db.listings || []).find((x) => x.id === req.params.id);
  const dl = l && l.delivery;
  const recent = dl && dl.status === 'delivered' && Date.now() - Date.parse(dl.deliveredAt) < 3600000;
  if (!dl || l.privateDrop || (dl.status !== 'on_the_way' && !recent)) return res.status(404).json({ error: 'This delivery is not on the road right now' });
  res.json({ delivery: liveView(db, l) });
});
/** The donor can hand the courier a link that lets the courier's phone start the delivery and share its live location. */
app.post('/api/delivery/:id/driver-link', (req, res) => {
  const db = readDb();
  const a = deliveryAccess(db, req, req.params.id, (req.body || {}).token);
  if (!a || a.who === 'ashram') return res.status(404).json({ error: 'Delivery not found, or you do not have access to it' });
  const token = crypto.randomBytes(8).toString('hex');
  db.tracking = [{ listingId: a.l.id, h: sha(token), createdAt: new Date().toISOString() }, ...(db.tracking || [])].slice(0, 500);
  writeDb(db);
  res.json({ token });
});
app.get('/api/delivery/:id', (req, res) => {
  const db = readDb();
  const a = deliveryAccess(db, req, req.params.id, req.query.token);
  if (!a) return res.status(404).json({ error: 'Delivery not found, or you do not have access to it' });
  res.json({ delivery: deliveryView(db, a.l, a.who) });
});
app.post('/api/delivery/:id/stage', (req, res) => {
  const db = readDb();
  const a = deliveryAccess(db, req, req.params.id, (req.body || {}).token);
  if (!a) return res.status(404).json({ error: 'Delivery not found, or you do not have access to it' });
  const r = advanceDelivery(db, a.l, (req.body || {}).stage, a.who);
  if (!r.ok) return res.status(r.status).json({ error: r.error });
  writeDb(db);
  res.json({ delivery: deliveryView(db, a.l, a.who) });
});
app.post('/api/delivery/:id/location', (req, res) => {
  const db = readDb();
  const a = deliveryAccess(db, req, req.params.id, (req.body || {}).token);
  if (!a || a.who === 'ashram') return res.status(404).json({ error: 'Delivery not found, or you do not have access to it' });
  const lat = Number((req.body || {}).lat), lng = Number((req.body || {}).lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return res.status(400).json({ error: 'A valid location is required' });
  if (a.l.delivery.status !== 'on_the_way') return res.status(409).json({ error: 'Location is shared only while the vehicle is on the way' });
  const dlv = a.l.delivery;
  dlv.vehicle = { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)), at: new Date().toISOString() };
  // keep the whole journey: every position the driver's phone sends, thinned if it grows long
  dlv.trail = dlv.trail || [];
  const prev = dlv.trail[dlv.trail.length - 1];
  if (!prev || calculateHaversineDistance(prev[0], prev[1], dlv.vehicle.lat, dlv.vehicle.lng) > 0.01) dlv.trail.push([dlv.vehicle.lat, dlv.vehicle.lng, Date.now()]);
  if (dlv.trail.length > 500) dlv.trail = dlv.trail.filter((_, i) => i % 2 === 0 || i === dlv.trail.length - 1);
  writeDb(db);
  res.json({ ok: true });
});
};
