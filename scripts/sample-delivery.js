#!/usr/bin/env node
/**
 * Creates one complete sample delivery on a RUNNING backend (donor posts, vehicle leaves, GPS positions arrive),
 * so backend/data/local-deliveries.json fills up.   Usage:  npm start   (in one terminal)   then   npm run sample:delivery
 * Optional: BASE_URL (default http://localhost:3000)
 */
const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const call = async (m, u, b) => { const r = await fetch(BASE + u, { method: m, headers: { 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined, signal: AbortSignal.timeout(90000) }); return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }; };
(async () => {
  const orgs = (await call('GET', '/api/organizations')).data.organizations;
  const org = orgs.find((o) => /Annapurna/.test(o.name)) || orgs[0];
  const post = await call('POST', '/api/public/donations', {
    foodTitle: 'Sample delivery: rice and dal', foodType: 'Veg', quantityKg: 25, useBefore: new Date(Date.now() + 3 * 3600000).toISOString(),
    address: 'Minhaj Nagar', donorName: 'Sample Donor', phone: '+91 90000 00000', safetyConfirmed: true, lat: 12.925, lng: 77.5938,
    targetOrgId: org.id, transport: { mode: 'vehicle', vehicleType: 'Mini truck', vehicleNumber: 'KA 03 CD 5678', driverName: 'Ravi' },
  });
  if (!post.ok) throw new Error(`Post failed: ${JSON.stringify(post.data)}`);
  const { id, token } = post.data;
  console.log(`Posted ${id} to ${org.name} (${post.data.delivery.distanceKm} km)`);
  await call('POST', `/api/delivery/${id}/stage`, { stage: 'on_the_way', token });
  const pts = [[12.923, 77.59], [12.92, 77.58], [12.917, 77.57], [(org.lat), (org.lng)]];
  for (const [lat, lng] of pts) { await call('POST', `/api/delivery/${id}/location`, { lat, lng, token }); console.log(`  vehicle at ${lat}, ${lng}`); }
  console.log(`Done. Open backend/data/local-deliveries.json, or watch it live: ${BASE}/track.html?id=${id}&token=${token}`);
})().catch((e) => { console.error('Failed:', e.message, '\nIs the backend running? Start it with: npm start'); process.exit(1); });
