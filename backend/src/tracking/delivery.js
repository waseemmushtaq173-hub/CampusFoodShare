/**
 * DELIVERY TRACKING, part 1: where the food is going and how it gets there.
 *  - resolveTarget: the receiving ashram (listed on the platform, or typed in by the donor with its map point)
 *  - cleanTransport: volunteer pickup, "I will bring it", or an arranged vehicle (type, plate, driver, arrival time)
 *  - farDeliveryError: far deliveries and unlisted ashrams need a vehicle or the donor bringing it
 *  - deliveryFields: the delivery record created with the donation (status, measured distance)
 *  - notifyTarget: tells the receiving ashram (or the admin, for an unlisted ashram) as soon as food is sent
 * Part 2, the live endpoints, is in routes.js. The stored data is in backend/data/db.json and local-deliveries.json.
 */
const { calculateHaversineDistance } = require('../utils/haversine');
const { addNotification } = require('../storage/db');

function customPoint(d) {
  const lat = Number(d.lat), lng = Number(d.lng);
  if (d.lat === '' || d.lat == null || d.lng === '' || d.lng == null || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return {};
  return { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) };
}
const PHONE_RE = /^[0-9+() -]{7,20}$/;
const VEHICLES = ['Bike', 'Auto', 'Car', 'Van', 'Mini truck'];
/** The donor can pick a listed ashram (targetOrgId) or type the details of one that is not on the platform yet. */
function resolveTarget(db, body, foodType) {
  if (!body.targetOrgId) {
    const d = body.targetOrgDetails;
    if (!d || typeof d !== 'object' || !(d.name || d.phone || d.address)) return { fields: {} };
    const name = String(d.name || '').trim(), phone = String(d.phone || '').trim(), address = String(d.address || '').trim();
    if (name.length < 2) return { error: 'Enter the name of the ashram or NGO' };
    if (!PHONE_RE.test(phone)) return { error: 'Enter a valid phone number for the ashram so it can be reached' };
    if (address.length < 3) return { error: 'Enter the address of the ashram or NGO' };
    return { fields: { targetOrgName: name.slice(0, 80), targetOrgCustom: { name: name.slice(0, 80), phone, address: address.slice(0, 140), contactPerson: String(d.contactPerson || '').trim().slice(0, 60), ...customPoint(d) } } };
  }
  const o = (db.organizations || []).find((x) => x.id === body.targetOrgId && x.active !== false);
  if (!o) return { error: 'The organisation you chose could not be found' };
  if (foodType && !o.acceptsDiets.includes(foodType)) return { error: `${o.name} does not accept ${foodType} food` };
  return { fields: { targetOrgId: o.id, targetOrgName: o.name, targetOrgUserId: o.userId || null, directedUntil: new Date(Date.now() + 30 * 60000).toISOString() } };
}

/** How the food will reach the ashram: the donor brings it, asks a volunteer, or has arranged a vehicle. */
function cleanTransport(t) {
  if (!t || typeof t !== 'object' || !t.mode) return { fields: {} };
  if (!['self', 'volunteer', 'vehicle'].includes(t.mode)) return { error: 'Choose how the food will reach the ashram' };
  const out = { mode: t.mode };
  if (t.mode === 'vehicle') {
    if (!VEHICLES.includes(t.vehicleType)) return { error: 'Choose the type of vehicle you have arranged' };
    out.vehicleType = t.vehicleType;
    out.vehicleNumber = String(t.vehicleNumber || '').trim().slice(0, 20);
    out.driverName = String(t.driverName || '').trim().slice(0, 60);
    const dp = String(t.driverPhone || '').trim();
    if (dp && !PHONE_RE.test(dp)) return { error: 'Enter a valid driver phone number' };
    out.driverPhone = dp;
    if (t.eta) { const e = new Date(t.eta); if (Number.isNaN(e.getTime())) return { error: 'Enter a valid arrival time' }; out.eta = e.toISOString(); }
  }
  return { fields: { transport: out } };
}
const FAR_KM = 10;
/** Where the food is going, whether the ashram is listed on the platform or typed in by the donor. */
function targetPoint(db, f) {
  if (f.targetOrgCustom && typeof f.targetOrgCustom.lat === 'number') return { lat: f.targetOrgCustom.lat, lng: f.targetOrgCustom.lng, name: f.targetOrgName };
  const o = f.targetOrgId && (db.organizations || []).find((x) => x.id === f.targetOrgId);
  return o && typeof o.lat === 'number' ? { lat: o.lat, lng: o.lng, name: o.name } : null;
}
/** Far deliveries, and any ashram that is not on the platform, need a vehicle or the donor bringing it. */
function farDeliveryError(db, tgt, loc, tr) {
  const f = tgt.fields || {};
  if (!f.targetOrgName) return null;
  const mode = tr.fields && tr.fields.transport && tr.fields.transport.mode;
  const byVolunteer = !mode || mode === 'volunteer';
  if (f.targetOrgCustom && byVolunteer) return 'For an ashram that is not on the platform, please arrange a vehicle or choose "I will bring it myself".';
  const p = targetPoint(db, f);
  if (!p || !loc) return null;
  const d = calculateHaversineDistance(Number(loc.lat), Number(loc.lng), p.lat, p.lng);
  if (d > FAR_KM && byVolunteer) return `${p.name} is ${d.toFixed(1)} km from your pickup. Please arrange a vehicle or choose "I will bring it myself".`;
  return null;
}
/** A donor-run delivery is tracked from "scheduled" to "on_the_way" to "delivered", with the measured distance. */
function deliveryFields(db, tgt, loc, tr) {
  const f = tgt.fields || {};
  const t = tr.fields && tr.fields.transport;
  if (!f.targetOrgName || !t || !['vehicle', 'self'].includes(t.mode)) return {};
  const p = targetPoint(db, f);
  const km = p && loc ? Number(calculateHaversineDistance(Number(loc.lat), Number(loc.lng), p.lat, p.lng).toFixed(1)) : null;
  return { delivery: { status: 'scheduled', distanceKm: km, etaAt: t.eta || null, vehicle: null } };
}
const transportText = (t) => (!t ? '' : t.mode === 'self' ? 'The donor will bring it.' : t.mode === 'volunteer' ? 'A volunteer will be asked to collect it.'
  : `Vehicle: ${t.vehicleType}${t.vehicleNumber ? ' ' + t.vehicleNumber : ''}${t.driverName ? ', driver ' + t.driverName : ''}${t.eta ? ', arriving about ' + new Date(t.eta).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}.`);
/** Tells the chosen ashram (in the app) as soon as food is sent to it. An ashram that is not on the platform is passed to the admin to phone. */
function notifyTarget(db, l) {
  if (!l.targetOrgName) return;
  const custom = !!l.targetOrgCustom;
  addNotification(db, {
    type: 'DIRECTED_DONATION',
    title: custom ? 'Donation for an ashram not on the platform' : 'Food is being sent to you',
    message: `${l.donorName} is sending ${l.quantityMeals} ${l.foodType} meals ("${l.foodTitle}") to ${l.targetOrgName}. ${transportText(l.transport)}${custom ? ` Please phone them on ${l.targetOrgCustom.phone} to let them know.` : ''}`.trim(),
    channel: custom ? 'In-app (admin phones the ashram)' : 'In-app alert to the ashram',
    audience: l.targetOrgUserId ? [l.targetOrgUserId] : [],
  });
}

module.exports = { PHONE_RE, VEHICLES, FAR_KM, customPoint, resolveTarget, cleanTransport, targetPoint, farDeliveryError, deliveryFields, transportText, notifyTarget };
