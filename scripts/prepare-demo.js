#!/usr/bin/env node
/**
 * Run this a few minutes before showing the project:   npm run demo:prepare
 * It wakes the server and adds clearly labelled SAMPLE activity, so every screen has something to show:
 *   1. a donation claimed by the demo NGO and volunteer  (Records: who donated, who claimed)
 *   2. a delivery that is on the way to an ashram        (live map, tracking, delivery records)
 * It does nothing twice: if the sample items are still there it only prints the links.
 * Optional: BASE_URL (default the Render site; use http://localhost:3000 for your own computer).
 */
const BASE = (process.env.BASE_URL || 'https://campusfoodshare.onrender.com').replace(/\/+$/, '');
const CLAIM_TITLE = 'Sample: vegetable pulao';
const DELIVERY_TITLE = 'Sample: rice and dal (on the way)';

async function call(method, url, body, token) {
  const res = await fetch(BASE + url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(90000) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${data.error || ''} ${(data.details || []).join(', ')}`);
  return data;
}
const signin = async (email, password, role) => (await call('POST', '/api/auth/signin', { email, password, role })).token;
const donation = (over) => ({
  foodType: 'Veg', useBefore: new Date(Date.now() + 5 * 3600000).toISOString(), donorName: 'Sample Donor', phone: '+91 90000 00000', safetyConfirmed: true,
  address: 'Jayanagar (sample pickup)', lat: 12.925, lng: 77.5938, ...over,
});

(async () => {
  console.log(`Waking ${BASE} (can take up to a minute)…`);
  await call('GET', '/api/meta');
  const have = (await call('GET', '/api/listings?includeExpired=false')).listings.map((l) => l.foodTitle);

  if (have.includes(CLAIM_TITLE)) console.log('• Sample claimed donation is already there.');
  else {
    const d = await call('POST', '/api/public/donations', donation({ foodTitle: CLAIM_TITLE, quantityKg: 20 }));
    const ngo = await signin('ngo@campusfoodshare.org', 'ngo123', 'ngo');
    await call('POST', `/api/listings/${d.id}/claim`, { ngoName: 'Demo NGO', volunteerName: 'Demo Volunteer' }, ngo);
    console.log('• Added a donation and had the demo NGO claim it.');
  }

  const running = (await call('GET', '/api/live')).deliveries.find((x) => x.foodTitle === DELIVERY_TITLE);
  let watch = running && `${BASE}/track.html?id=${running.id}`;
  if (running) console.log('• Sample delivery is already on the way.');
  else {
    const org = (await call('GET', '/api/organizations')).organizations.find((o) => /Annapurna/.test(o.name));
    const d = await call('POST', '/api/public/donations', donation({ foodTitle: DELIVERY_TITLE, quantityKg: 25, targetOrgId: org.id, transport: { mode: 'vehicle', vehicleType: 'Mini truck', vehicleNumber: 'KA 00 SAMPLE', driverName: 'Sample Driver' } }));
    await call('POST', `/api/delivery/${d.id}/stage`, { stage: 'on_the_way', token: d.token });
    await call('POST', `/api/delivery/${d.id}/location`, { lat: 12.921, lng: 77.585, token: d.token });
    watch = `${BASE}/track.html?id=${d.id}`;
    console.log(`• Added a delivery on the way to ${org.name}.`);
  }

  console.log(`\nReady. Open these:\n  Website          ${BASE}/\n  Platform sign-in ${BASE}/app/?signin=1\n  Backend console  ${BASE}/system.html\n  Side by side     ${BASE}/demo.html\n  Live delivery    ${watch}\n  Records (admin)  ${BASE}/app/?signin=1#/records`);
})().catch((e) => { console.error('Failed:', e.message); process.exit(1); });
