/**
 * THE PERMANENT RECORDS REGISTER  (backend/data/local-records.json; on your own PC records.json is the live website's copy)
 *
 * Every time the database is saved, this copies each real record into a register that only ever grows:
 *   donations  who donated what, from where, to whom, who claimed or delivered it, and what happened (also withdrawn ones)
 *   people     everyone who has an account: donors, NGOs, volunteers, admins (never any password)
 *   requests   people who asked for food, and who helped them
 *   messages   messages sent from the website
 * Each record gets a number (DON-0001, USR-0001 ...). Demo resets and refreshes cannot erase it.
 * It contains phone numbers and emails, so it is read through the admin account only and is never uploaded to git.
 */
const fs = require('fs');

const isRealUserId = (id) => /^usr-[0-9a-f]{10}$/.test(String(id || ''));
const empty = () => ({ donations: {}, people: {}, requests: {}, messages: {}, counters: { DON: 0, USR: 0, REQ: 0, MSG: 0 } });

function readRegister(file) {
  try {
    const r = JSON.parse(fs.readFileSync(file, 'utf-8'));
    return { ...empty(), ...r };
  } catch (e) { return empty(); }
}

function donationRow(db, l) {
  const c = l.claimedBy;
  return {
    id: l.id,
    createdAt: l.createdAt,
    postedFrom: l.source === 'public-form' ? 'Public website (no account)' : l.source === 'platform' ? 'Platform account' : 'Sample listing',
    donorName: l.donorName, donorPhone: l.donorPhone || '', donorAccountId: l.donorId && l.donorId !== 'guest' ? l.donorId : '',
    food: l.foodTitle, foodType: l.foodType, meals: l.quantityMeals, kg: l.weightKg,
    notes: l.notes || '', useBefore: l.useBefore, foodSafetyConfirmed: l.safetyChecklistConfirmed ? 'Yes' : 'No',
    pickupAddress: (l.location && l.location.address) || '', pickupLat: l.location && l.location.lat, pickupLng: l.location && l.location.lng,
    sentTo: l.targetOrgName || '',
    ashramPhone: l.targetOrgCustom ? l.targetOrgCustom.phone : '', ashramAddress: l.targetOrgCustom ? l.targetOrgCustom.address : '', ashramContact: l.targetOrgCustom ? l.targetOrgCustom.contactPerson : '',
    driverPhone: (l.transport && l.transport.driverPhone) || '', plannedArrival: (l.transport && l.transport.eta) || '',
    transport: l.transport ? [l.transport.mode, l.transport.vehicleType, l.transport.vehicleNumber, l.transport.driverName].filter(Boolean).join(' · ') : '',
    status: l.status,
    claimedByNgo: c ? c.ngoName : '', volunteer: c ? c.volunteerName : '', volunteerPhone: c ? c.volunteerPhone || '' : '', volunteerAccountId: c ? c.userId || '' : '',
    claimedAt: c ? c.claimedAt : '', collectedAt: c ? c.collectedAt || '' : '',
    rating: l.feedback ? l.feedback.rating : '', ratingComment: l.feedback ? l.feedback.comment : '',
    deliveryStatus: l.delivery ? l.delivery.status : '', distanceKm: l.delivery && l.delivery.distanceKm != null ? l.delivery.distanceKm : '',
  };
}

function updateRegister(file, db) {
  const reg = readRegister(file);
  const put = (bucket, prefix, id, row) => {
    const prev = reg[bucket][id];
    reg[bucket][id] = { recordNo: prev ? prev.recordNo : `${prefix}-${String(++reg.counters[prefix]).padStart(4, '0')}`, ...row };
  };

  const present = new Set();
  // oldest first, so record numbers follow the order things happened
  for (const l of [...(db.listings || [])].reverse()) {
    // real donations, plus sample listings that a real volunteer or NGO has acted on
    if (!l.source && !(l.claimedBy && isRealUserId(l.claimedBy.userId))) continue;
    present.add(l.id);
    put('donations', 'DON', l.id, donationRow(db, l));
  }
  for (const [id, r] of Object.entries(reg.donations)) {
    if (!present.has(id) && !['collected', 'expired', 'withdrawn'].includes(r.status)) r.status = 'withdrawn';
  }
  for (const u of db.users || []) {
    const at = (db.volunteerLocations || {})[u.id];
    put('people', 'USR', u.id, {
      id: u.id, name: u.name, role: u.role, email: u.email, phone: u.phone || '', organization: u.organization || '',
      approval: u.suspended ? 'suspended' : u.approval || 'approved', demoAccount: !isRealUserId(u.id), signedUpAt: u.createdAt || '',
      lastSignInAt: u.lastSignInAt || '', lastLocation: at ? `${at.lat}, ${at.lng}` : '', lastLocationAt: at ? at.at : '',
    });
  }
  for (const q of [...(db.requests || [])].reverse()) {
    if (String(q.id).startsWith('req-seed')) continue;
    const l = q.listingId ? (db.listings || []).find((x) => x.id === q.listingId) : null;
    const sent = l && l.privateDrop && ['accepted', 'helped'].includes(q.status);
    const t = sent ? l.transport || {} : {};
    const dl = sent ? l.delivery || {} : {};
    put('requests', 'REQ', q.id, {
      id: q.id, createdAt: q.createdAt, askedFor: q.foodTitle || '', address: q.address || '', name: q.name || '', phone: q.phone || '', note: q.note || '', people: q.people, lat: q.lat, lng: q.lng, status: dl.status === 'delivered' ? 'delivered' : dl.status === 'on_the_way' ? 'on the way' : q.status,
      answeredAt: q.acceptedAt || q.declinedAt || '',
      sentBy: !sent ? '' : t.mode === 'self' ? 'Donor brings it' : [t.vehicleType, t.vehicleNumber, t.driverName, t.driverPhone].filter(Boolean).join(' · '),
      deliveryStatus: dl.status || '', leftAt: dl.departedAt || '', deliveredAt: dl.deliveredAt || '',
      liveLocation: dl.vehicle ? `${dl.vehicle.lat}, ${dl.vehicle.lng}` : '', liveLocationAt: dl.vehicle ? dl.vehicle.at : '',
      acceptedBy: q.acceptedBy ? q.acceptedBy.name : '', helpedBy: q.helpedBy || '',
    });
  }
  for (const m of [...(db.messages || [])].reverse()) put('messages', 'MSG', m.id, { id: m.id, createdAt: m.createdAt, name: m.name, email: m.email, message: m.message });

  fs.writeFileSync(file, JSON.stringify({ note: 'Permanent records register. Written by the backend on every change. Contains personal details: do not share or upload.', ...reg }, null, 2), 'utf-8');
}

const newestFirst = (obj, key) => Object.values(obj).sort((a, b) => String(b[key]).localeCompare(String(a[key])) || String(b.recordNo).localeCompare(String(a.recordNo)));

function listRegister(file) {
  const r = readRegister(file);
  return {
    donations: newestFirst(r.donations, 'createdAt'),
    people: newestFirst(r.people, 'signedUpAt'),
    requests: newestFirst(r.requests, 'createdAt'),
    messages: newestFirst(r.messages, 'createdAt'),
  };
}

/** CSV for Excel. Cells that a spreadsheet would run as a formula are quoted as text. */
function toCsv(rows) {
  if (!rows.length) return '';
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=@\t\r]/.test(s) || /^[+-](?![\d\s])/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n');
}

module.exports = { updateRegister, listRegister, toCsv, isRealUserId };
