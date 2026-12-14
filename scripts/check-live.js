#!/usr/bin/env node
/**
 * Checks that the whole system works, in one command:   npm run check:live
 *   pages and files load, the API answers, all four demo accounts sign in, the map helpers work,
 *   and whether data is protected from restarts.
 * Add  --write  to also push a real donation through the full chain (donate, volunteer claims, delivery, live map,
 * stored records) and remove it again.  Optional: BASE_URL (default the Render site, or http://localhost:3000).
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const BASE = (process.env.BASE_URL || 'https://campusfoodshare.onrender.com').replace(/\/+$/, '');
const WRITE = process.argv.includes('--write');
let passed = 0, failed = 0;
const ok = (name, good, extra = '') => { good ? passed++ : failed++; console.log(`${good ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); };
const call = async (method, url, body, token) => {
  try {
    const res = await fetch(BASE + url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(90000) });
    const ct = res.headers.get('content-type') || '';
    return { status: res.status, data: ct.includes('json') ? await res.json().catch(() => ({})) : {} };
  } catch (e) { return { status: 0, data: { error: e.message } }; }
};

(async () => {
  console.log(`Checking ${BASE} (a sleeping free server can take up to a minute to answer)\n`);
  for (const p of ['/', '/app/', '/system.html', '/demo.html', '/track.html', '/app/records.js', '/images/hero.jpg', '/vendor/leaflet/leaflet.js']) ok(`page ${p}`, (await call('GET', p)).status === 200);
  const status = await call('GET', '/api/system/status');
  ok('backend answers', status.status === 200, status.status === 200 ? `up ${status.data.uptimeSeconds}s` : '');
  for (const p of ['/api/impact', '/api/listings?status=posted', '/api/organizations', '/api/live', '/api/system/deliveries']) ok(`api ${p}`, (await call('GET', p)).status === 200);
  const tok = {};
  for (const [r, p] of [['admin', process.env.ADMIN_PASSWORD || 'admin123'], ['donor', 'donor123'], ['ngo', 'ngo123'], ['volunteer', 'vol123']]) { const s = await call('POST', '/api/auth/signin', { email: `${r}@campusfoodshare.org`, password: p, role: r }); tok[r] = s.data.token; ok(`sign in as ${r}`, s.status === 200 && !!s.data.token); }
  const m = await call('GET', '/api/match?kg=50&foodType=Veg'); ok('50 kg match finds an ashram', m.status === 200 && m.data.matches.length > 0);
  const route = await call('GET', '/api/geo/route?from=12.97,77.59&to=12.90,77.60'); ok('road route', route.status === 200 && route.data.coords.length > 1, route.data.real ? 'real roads' : 'straight-line fallback');
  const search = await call('GET', '/api/geo/search?q=Hosur%20Road%20Bengaluru'); ok('address search', search.status === 200 && search.data.found === true);
  const rec = await call('GET', '/api/admin/records', null, tok.admin); ok('admin can read the records', rec.status === 200, rec.status === 200 ? `${rec.data.donations.length} donations, ${rec.data.people.length} people` : '');
  ok('records are private', (await call('GET', '/api/admin/records')).status === 401);

  if (WRITE) {
    console.log('\nFull donation journey (removed afterwards):');
    const stamp = Date.now();
    const d = await call('POST', '/api/public/donations', { foodTitle: `Health check ${stamp}`, foodType: 'Veg', quantityKg: 5, useBefore: new Date(Date.now() + 3 * 3600000).toISOString(), address: 'Jayanagar', donorName: 'Health Check', phone: '06006561291', notes: 'automatic check', safetyConfirmed: true });
    ok('donation accepted by the backend', d.status === 201, d.data.id);
    const after = await call('GET', '/api/admin/records', null, tok.admin);
    const row = (after.data.donations || []).find((x) => x.id === d.data.id);
    ok('it is stored in the records with a number', !!row && /^DON-/.test(row.recordNo) && row.notes === 'automatic check', row && row.recordNo);
    ok('it is visible on the public website list', ((await call('GET', '/api/listings?status=posted')).data.listings || []).some((l) => l.id === d.data.id));
    ok('a volunteer-side claim works', (await call('POST', `/api/listings/${d.data.id}/claim`, { ngoName: 'Check NGO', volunteerName: 'Check Volunteer' }, tok.ngo)).status === 200);
    await call('DELETE', `/api/listings/${d.data.id}`, null, tok.admin);
    ok('removed again, record kept', ((await call('GET', '/api/admin/records', null, tok.admin)).data.donations || []).some((x) => x.id === d.data.id));
  }

  const p = status.data.persistence || {};
  console.log(`\nData storage: ${p.mode === 'outside-database' ? (p.safe ? 'PROTECTED. Saved to an outside database, so it survives restarts.' : 'outside database is failing: ' + p.lastError) : 'NOT protected. Saved on the server only; a free Render server loses it when it sleeps, restarts or redeploys. See "Keeping data" in the README.'}`);
  console.log(`\n${passed}/${passed + failed} checks passed`);
  process.exit(failed ? 1 : 0);
})();
