const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PORT = 3400 + Math.floor(Math.random() * 500);
const BASE = `http://localhost:${PORT}`;
const DB = path.join(os.tmpdir(), `cfs-test-${process.pid}-${Date.now()}.json`);
let server;
const tok = {};

async function call(method, url, body, token) {
  const res = await fetch(BASE + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = {};
  try { data = await res.json(); } catch (e) { /* empty */ }
  return { status: res.status, data };
}
const signin = async (email, password, role) => (await call('POST', '/api/auth/signin', { email, password, role })).data.token;
const CHECKLIST = ['temp_control', 'hygienic_containers', 'no_spoilage', 'allergen_labeled'];
const listing = (over = {}) => ({
  foodTitle: 'Test Pulao', foodType: 'Veg', quantityMeals: 25, useBefore: new Date(Date.now() + 2 * 3600000).toISOString(),
  location: { address: 'Gate 1', lat: 12.97, lng: 77.59 }, safetyChecklistConfirmed: true, checklistItems: CHECKLIST, ...over,
});

before(async () => {
  server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: String(PORT), DB_FILE_PATH: DB, DEMO_MODE: 'off', REVIEW_GUEST_DONATIONS: 'off', ADMIN_PASSWORD: '' }, cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`${BASE}/api/checklist`)).ok) break; } catch (e) { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  tok.admin = await signin('admin@campusfoodshare.org', 'admin123', 'admin');
  tok.donor = await signin('donor@campusfoodshare.org', 'donor123', 'donor');
  tok.ngo = await signin('ngo@campusfoodshare.org', 'ngo123', 'ngo');
  tok.vol = await signin('volunteer@campusfoodshare.org', 'vol123', 'volunteer');
});

after(() => { if (server) server.kill(); try { fs.unlinkSync(DB); } catch (e) { /* ignore */ } });

test('seed users can sign in and passwords are stored hashed', () => {
  for (const t of Object.values(tok)) assert.ok(t, 'token issued');
  const db = JSON.parse(fs.readFileSync(DB, 'utf8'));
  assert.ok(db.users.every((u) => u.password.startsWith('scrypt$')));
});

test('public endpoints work and never leak users', async () => {
  assert.equal((await call('GET', '/api/checklist')).data.checklist.length, 4);
  const impact = await call('GET', '/api/impact');
  assert.equal(impact.status, 200);
  assert.equal(impact.data.users, undefined);
  const list = await call('GET', '/api/listings');
  assert.ok(list.data.listings.length > 0);
  assert.equal(list.data.listings[0].status, 'posted', 'posted listings rank first');
  assert.equal((await fetch(`${BASE}/vendor/leaflet/leaflet.js`)).status, 200, 'Leaflet is self-hosted');
});

test('sign-up validation and role rules', async () => {
  assert.equal((await call('POST', '/api/auth/signup', { name: 'x', email: 'x@y.co', password: 'secret1', role: 'admin' })).status, 400);
  assert.equal((await call('POST', '/api/auth/signup', { name: 'x', email: 'bad', password: 'secret1', role: 'donor' })).status, 400);
  assert.equal((await call('POST', '/api/auth/signup', { name: 'x', email: 'a@b.co', password: '123', role: 'donor' })).status, 400);
  const ok = await call('POST', '/api/auth/signup', { name: 'New Mess', email: 'NewMess@Test.io', password: 'secret1', role: 'donor', phone: '+91 90000 00001' });
  assert.equal(ok.status, 201);
  assert.equal(ok.data.user.password, undefined);
  assert.equal((await call('POST', '/api/auth/signup', { name: 'dup', email: 'newmess@test.io', password: 'secret1', role: 'donor' })).status, 409);
  assert.equal((await call('GET', '/api/auth/me', undefined, ok.data.token)).data.user.email, 'newmess@test.io');
});

test('sign-in is role based and brute-force protected', async () => {
  assert.equal((await call('POST', '/api/auth/signin', { email: 'donor@campusfoodshare.org', password: 'donor123', role: 'admin' })).status, 403);
  assert.equal((await call('POST', '/api/auth/signin', { email: 'donor@campusfoodshare.org', password: 'donor123', role: 'donor' })).status, 200);
  assert.equal((await call('POST', '/api/auth/signin', { email: 'nobody@x.io', password: 'x' })).status, 401);
  let last;
  for (let i = 0; i < 6; i++) last = await call('POST', '/api/auth/signin', { email: 'lock@test.io', password: 'bad' });
  assert.equal(last.status, 429);
});

test('role-based access control on listing actions', async () => {
  assert.equal((await call('POST', '/api/listings', listing())).status, 401);
  assert.equal((await call('POST', '/api/listings', listing(), tok.ngo)).status, 403);
  assert.equal((await call('POST', '/api/listings', listing({ checklistItems: ['temp_control'] }), tok.donor)).status, 400);
  assert.equal((await call('POST', '/api/listings', listing({ useBefore: new Date(Date.now() - 1000).toISOString() }), tok.donor)).status, 400);
  assert.equal((await call('POST', '/api/listings', listing({ location: { lat: 999, lng: 1 } }), tok.donor)).status, 400);
  assert.equal((await call('POST', '/api/reset-demo', {}, tok.ngo)).status, 403);
  assert.equal((await call('GET', '/api/admin/users', undefined, tok.donor)).status, 403);
});

test('full lifecycle: post, claim, PIN collect, rate, privacy of the PIN', async () => {
  const posted = await call('POST', '/api/listings', listing(), tok.donor);
  assert.equal(posted.status, 201);
  const id = posted.data.listing.id;
  assert.equal((await call('POST', `/api/listings/${id}/claim`, { ngoName: 'N', volunteerName: 'V' }, tok.donor)).status, 403);
  const claim = await call('POST', `/api/listings/${id}/claim`, { ngoName: 'Robin Hood', volunteerName: 'Harsha S' }, tok.ngo);
  assert.equal(claim.status, 200);
  const pin = claim.data.listing.claimedBy.handoverCode;
  assert.match(pin, /^\d{4}$/);
  assert.equal((await call('POST', `/api/listings/${id}/claim`, { ngoName: 'N', volunteerName: 'V' }, tok.vol)).status, 409);

  const find = async (t) => (await call('GET', '/api/listings?status=claimed', undefined, t)).data.listings.find((l) => l.id === id);
  assert.equal((await find()).claimedBy.handoverCode, undefined, 'guests cannot see the PIN');
  assert.equal((await find(tok.ngo)).claimedBy.handoverCode, pin);
  assert.equal((await find(tok.donor)).claimedBy.handoverCode, pin, 'the owning donor sees the PIN');

  assert.equal((await call('POST', `/api/listings/${id}/feedback`, { rating: 5 }, tok.ngo)).status, 409, 'cannot rate before collection');
  assert.equal((await call('POST', `/api/listings/${id}/collect`, { code: '0000' === pin ? '1111' : '0000' }, tok.ngo)).status, 400);
  assert.equal((await call('POST', `/api/listings/${id}/collect`, { code: pin }, tok.ngo)).status, 200);
  assert.equal((await call('POST', `/api/listings/${id}/collect`, { code: pin }, tok.ngo)).status, 409);
  assert.equal((await call('POST', `/api/listings/${id}/feedback`, { rating: 4, comment: 'Great' }, tok.ngo)).status, 200);
  assert.equal((await call('POST', `/api/listings/${id}/feedback`, { rating: 4 }, tok.ngo)).status, 409);
});

test('release rules and admin collect without PIN', async () => {
  const id = (await call('POST', '/api/listings', listing({ foodTitle: 'Release me' }), tok.donor)).data.listing.id;
  await call('POST', `/api/listings/${id}/claim`, { ngoName: 'N', volunteerName: 'Someone Else' }, tok.ngo);
  assert.equal((await call('POST', `/api/listings/${id}/release`, {}, tok.vol)).status, 403, 'only the claimant can release');
  assert.equal((await call('POST', `/api/listings/${id}/release`, {}, tok.ngo)).status, 200);
  await call('POST', `/api/listings/${id}/claim`, { ngoName: 'N', volunteerName: 'V' }, tok.ngo);
  assert.equal((await call('POST', `/api/listings/${id}/collect`, {}, tok.admin)).status, 200);
});

test('withdraw and delete permissions', async () => {
  const id = (await call('POST', '/api/listings', listing({ foodTitle: 'Withdraw me' }), tok.donor)).data.listing.id;
  assert.equal((await call('DELETE', `/api/listings/${id}`, undefined, tok.ngo)).status, 403);
  assert.equal((await call('DELETE', `/api/listings/${id}`, undefined, tok.donor)).status, 200);
  assert.equal((await call('DELETE', `/api/listings/${id}`, undefined, tok.admin)).status, 404);
  const other = (await call('GET', '/api/listings?foodType=Veg')).data.listings.find((l) => l.donorId !== 'usr-donor-1' && l.status === 'posted');
  if (other) assert.equal((await call('DELETE', `/api/listings/${other.id}`, undefined, tok.donor)).status, 403);
});

test('role dashboards return role-specific data', async () => {
  assert.equal((await call('GET', '/api/dashboard')).data.role, 'guest');
  const d = await call('GET', '/api/dashboard?lat=12.97&lng=77.59', undefined, tok.donor);
  assert.equal(d.data.role, 'donor');
  assert.ok(typeof d.data.stats.mealsPosted === 'number');
  assert.ok(d.data.recent.every((l) => typeof l.distanceKm === 'number'));
  assert.equal((await call('GET', '/api/dashboard', undefined, tok.ngo)).data.role, 'ngo');
  assert.equal((await call('GET', '/api/dashboard', undefined, tok.vol)).data.role, 'volunteer');
  const a = await call('GET', '/api/dashboard', undefined, tok.admin);
  assert.equal(a.data.role, 'admin');
  assert.ok(a.data.stats.users >= 4);
});

test('admin: users, role change, suspension, self-protection', async () => {
  const users = (await call('GET', '/api/admin/users', undefined, tok.admin)).data.users;
  assert.ok(users.every((u) => u.password === undefined));
  const vol = users.find((u) => u.email === 'volunteer@campusfoodshare.org');
  const me = users.find((u) => u.email === 'admin@campusfoodshare.org');
  assert.equal((await call('PATCH', `/api/admin/users/${me.id}`, { suspended: true }, tok.admin)).status, 400);
  assert.equal((await call('PATCH', `/api/admin/users/${vol.id}`, { role: 'wizard' }, tok.admin)).status, 400);
  assert.equal((await call('PATCH', `/api/admin/users/${vol.id}`, { suspended: true }, tok.admin)).status, 200);
  assert.equal((await call('GET', '/api/auth/me', undefined, tok.vol)).status, 401, 'suspended sessions are revoked');
  assert.equal((await call('POST', '/api/auth/signin', { email: vol.email, password: 'vol123', role: 'volunteer' })).status, 403);
  assert.equal((await call('PATCH', `/api/admin/users/${vol.id}`, { suspended: false }, tok.admin)).status, 200);
  tok.vol = await signin(vol.email, 'vol123', 'volunteer');
  assert.ok(tok.vol);
});

test('live location sharing is permission checked', async () => {
  assert.equal((await call('POST', '/api/location', { lat: 12.97, lng: 77.59 })).status, 401);
  assert.equal((await call('POST', '/api/location', { lat: 12.97, lng: 77.59 }, tok.donor)).status, 403);
  assert.equal((await call('POST', '/api/location', { lat: 999, lng: 1 }, tok.vol)).status, 400);
  assert.equal((await call('POST', '/api/location', { lat: 12.9741, lng: 77.596, accuracy: 8 }, tok.vol)).status, 200);
  const ngo = (await call('GET', '/api/locations', undefined, tok.ngo)).data.locations;
  assert.ok(ngo.length >= 1 && typeof ngo[0].distanceKm === 'number');
  assert.equal((await call('GET', '/api/locations')).status, 401);
});

test('real-time stream pushes an event when data changes', async () => {
  const ctrl = new AbortController();
  const res = await fetch(`${BASE}/api/stream`, { signal: ctrl.signal });
  assert.ok(res.headers.get('content-type').startsWith('text/event-stream'));
  const reader = res.body.getReader();
  await new Promise((r) => setTimeout(r, 150));
  await call('POST', '/api/listings', listing({ foodTitle: 'Stream test' }), tok.donor);
  let seen = '';
  const deadline = Date.now() + 4000;
  while (Date.now() < deadline && !seen.includes('event: update')) {
    const { value } = await reader.read();
    seen += Buffer.from(value || []).toString();
  }
  ctrl.abort();
  assert.ok(seen.includes('event: update'));
});

test('errors are returned as JSON', async () => {
  const bad = await fetch(`${BASE}/api/auth/signin`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' });
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).error, 'Invalid JSON body');
  assert.equal((await call('GET', '/api/nope')).status, 404);
});

test('admin reset restores demo data', async () => {
  assert.equal((await call('POST', '/api/reset-demo', {}, tok.admin)).status, 200);
  const list = await call('GET', '/api/listings?includeExpired=true');
  assert.ok(list.data.listings.length >= 25, 'rich demo data is restored');
});

test('people in need can ask for food; only NGOs, volunteers and admins can see and answer', async () => {
  assert.equal((await call('POST', '/api/requests', { people: 0, lat: 12.97, lng: 77.59 })).status, 400);
  assert.equal((await call('POST', '/api/requests', { people: 3 })).status, 400, 'location is required');
  const ok = await call('POST', '/api/requests', { people: 3, phone: '+91 98765 43210', lat: 12.9716, lng: 77.5946 });
  assert.equal(ok.status, 201);
  assert.equal((await call('GET', '/api/requests')).status, 401, 'guests cannot read requests');
  assert.equal((await call('GET', '/api/requests', undefined, tok.donor)).status, 200, 'donors can see who needs food');
  const list = await call('GET', '/api/requests?lat=12.97&lng=77.59', undefined, tok.ngo);
  assert.equal(list.status, 200);
  const mine = list.data.requests.find((r) => r.id === ok.data.id);
  assert.ok(mine && typeof mine.distanceKm === 'number' && mine.people === 3);
  assert.ok(list.data.peopleWaiting >= 3);
    assert.equal((await call('POST', `/api/requests/${ok.data.id}/help`, {}, tok.ngo)).status, 200);
  assert.equal((await call('POST', `/api/requests/${ok.data.id}/help`, {}, tok.ngo)).status, 409);
  const after = await call('GET', '/api/requests', undefined, tok.ngo);
  assert.ok(!after.data.requests.some((r) => r.id === ok.data.id), 'helped requests leave the queue');
});

test('request lifecycle: received, accepted by a named helper, helped, plus cancel and directory', async () => {
  const made = await call('POST', '/api/requests', { people: 2, name: 'Anita Family', phone: '+91 90000 11111', note: 'Please call at the gate', lat: 12.97, lng: 77.59 });
  assert.equal(made.status, 201);
  const id = made.data.id;
  const view = async () => (await call('GET', `/api/requests/${id}`)).data.request;
  assert.equal((await view()).status, 'open');
  assert.equal((await call('POST', `/api/requests/${id}/accept`, {}, await signin('admin@campusfoodshare.org', 'admin123', 'admin'))).status, 403, 'the admin only keeps records');
  assert.equal((await call('POST', `/api/requests/${id}/accept`, {}, tok.vol)).status, 200);
  assert.equal((await call('POST', `/api/requests/${id}/accept`, {}, tok.ngo)).status, 409, 'only one helper can take a request');
  const accepted = await view();
  assert.equal(accepted.status, 'accepted');
  assert.ok(accepted.acceptedBy && accepted.acceptedBy.name, 'the person can see who is coming');
  assert.equal((await call('POST', `/api/requests/${id}/help`, {}, tok.vol)).status, 200);
  assert.equal((await view()).status, 'helped');
  const requestRecord = (await call('GET', '/api/admin/records', undefined, tok.admin)).data.requests.find((r) => r.id === id);
  assert.deepEqual(
    { name: requestRecord.name, phone: requestRecord.phone, note: requestRecord.note, status: requestRecord.status, helpedBy: requestRecord.helpedBy },
    { name: 'Anita Family', phone: '+91 90000 11111', note: 'Please call at the gate', status: 'helped', helpedBy: 'Harsha S' },
  );
  assert.equal((await call('POST', `/api/requests/${id}/cancel`, {})).status, 409);
  const another = (await call('POST', '/api/requests', { people: 1, lat: 12.97, lng: 77.59 })).data.id;
  assert.equal((await call('POST', `/api/requests/${another}/cancel`, {})).status, 200);
  assert.equal((await call('GET', '/api/requests/nope')).status, 404);
  assert.ok((await call('GET', '/api/directory')).data.directory.length >= 3);
});

test('food requests are rate limited per device', async () => {
  let last;
  for (let i = 0; i < 6; i++) last = await call('POST', '/api/requests', { people: 1, lat: 12.97, lng: 77.59 });
  assert.equal(last.status, 429);
});

test('stale demo data refreshes itself and keeps accounts people created', async () => {
  const { generateSeedData } = require('../src/seed/seedFaker');
  const { hashAllPasswords, hashPassword } = require('../src/utils/auth');
  const staleDb = path.join(os.tmpdir(), `cfs-stale-${process.pid}-${Date.now()}.json`);
  const port = PORT + 1;
  const data = generateSeedData();
  hashAllPasswords(data);
  // simulate "seeded yesterday": nothing is open any more
  data.listings.forEach((l) => { if (l.status === 'posted' || l.status === 'claimed') { l.status = 'expired'; l.useBefore = new Date(Date.now() - 20 * 3600000).toISOString(); } });
  data.users.push({ id: 'usr-custom-1', name: 'Custom Donor', email: 'custom@example.com', password: hashPassword('secret123'), role: 'donor', organization: 'Custom Kitchen', phone: '', verified: true });
  fs.writeFileSync(staleDb, JSON.stringify(data));
  const srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: String(port), DB_FILE_PATH: staleDb }, cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  try {
    const base = `http://localhost:${port}`;
    for (let i = 0; i < 50; i++) { try { if ((await fetch(`${base}/api/checklist`)).ok) break; } catch (e) { /* starting */ } await new Promise((r) => setTimeout(r, 200)); }
    const open = await (await fetch(`${base}/api/listings?status=posted`)).json();
    assert.ok(open.count >= 3, 'demo has open listings again');
    const login = await fetch(`${base}/api/auth/signin`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'custom@example.com', password: 'secret123', role: 'donor' }) });
    assert.equal(login.status, 200, 'accounts created by people are kept');
  } finally { srv.kill(); try { fs.unlinkSync(staleDb); } catch (e) { /* ignore */ } }
});

/* ---- helpers for tests that need their own server / database ---- */
async function bootServer(port, dbFile, env = {}) {
  const proc = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: String(port), DB_FILE_PATH: dbFile, REVIEW_GUEST_DONATIONS: 'off', ADMIN_PASSWORD: '', ...env }, cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`${base}/api/checklist`)).ok) break; } catch (e) { /* starting */ } await new Promise((r) => setTimeout(r, 200)); }
  const api = async (m, u, body, token) => {
    const r = await fetch(base + u, { method: m, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    let data = {}; try { data = await r.json(); } catch (e) { /* empty */ }
    return { status: r.status, data };
  };
  return { proc, api, stop: () => new Promise((res) => { proc.once('exit', res); proc.kill(); setTimeout(res, 1500); }) };
}
const tmpDb = (tag) => path.join(os.tmpdir(), `cfs-${tag}-${process.pid}-${Date.now()}.json`);

test('sign-in survives a server restart', async () => {
  const file = tmpDb('sess');
  let srv = await bootServer(PORT + 2, file, { DEMO_MODE: 'off' });
  try {
    const login = await srv.api('POST', '/api/auth/signin', { email: 'ngo@campusfoodshare.org', password: 'ngo123', role: 'ngo' });
    assert.equal(login.status, 200);
    const token = login.data.token;
    await srv.stop();
    srv = await bootServer(PORT + 2, file, { DEMO_MODE: 'off' });
    const me = await srv.api('GET', '/api/auth/me', undefined, token);
    assert.equal(me.status, 200, 'the same token still works after a restart');
    assert.equal(me.data.user.email, 'ngo@campusfoodshare.org');
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.ok(raw.sessions.every((x) => x.h && !JSON.stringify(x).includes(token)), 'tokens are stored hashed');
    await srv.api('POST', '/api/auth/signout', {}, token);
    assert.equal((await srv.api('GET', '/api/auth/me', undefined, token)).status, 401, 'sign-out revokes the session');
  } finally { await srv.stop(); try { fs.unlinkSync(file); } catch (e) { /* ignore */ } }
});

test('password reset with a one-time code, and change password', async () => {
  const file = tmpDb('pw');
  const srv = await bootServer(PORT + 3, file, { DEMO_MODE: 'off', SHOW_RESET_CODE: '1' });
  const D = 'donor@campusfoodshare.org';
  try {
    assert.equal((await srv.api('POST', '/api/auth/forgot', { email: 'nope' })).status, 400);
    const unknown = await srv.api('POST', '/api/auth/forgot', { email: 'nobody@example.com' });
    assert.equal(unknown.status, 200);
    assert.equal(unknown.data.demoCode, undefined, 'unknown emails get no code and no hint');
    const old = (await srv.api('POST', '/api/auth/signin', { email: D, password: 'donor123', role: 'donor' })).data.token;
    const f = await srv.api('POST', '/api/auth/forgot', { email: D });
    assert.match(f.data.demoCode, /^\d{6}$/);
    assert.equal((await srv.api('POST', '/api/auth/reset', { email: D, code: '000000', password: 'newpass1' })).status, 400, 'wrong code');
    assert.equal((await srv.api('POST', '/api/auth/reset', { email: D, code: f.data.demoCode, password: '123' })).status, 400, 'short password');
    assert.equal((await srv.api('POST', '/api/auth/reset', { email: D, code: f.data.demoCode, password: 'newpass1' })).status, 200);
    assert.equal((await srv.api('POST', '/api/auth/reset', { email: D, code: f.data.demoCode, password: 'newpass2' })).status, 400, 'a code works once');
    assert.equal((await srv.api('GET', '/api/auth/me', undefined, old)).status, 401, 'old sessions are revoked');
    assert.equal((await srv.api('POST', '/api/auth/signin', { email: D, password: 'donor123', role: 'donor' })).status, 401);
    const t = (await srv.api('POST', '/api/auth/signin', { email: D, password: 'newpass1', role: 'donor' })).data.token;
    assert.ok(t);
    assert.equal((await srv.api('POST', '/api/auth/password', { current: 'wrong', password: 'another1' }, t)).status, 400);
    assert.equal((await srv.api('POST', '/api/auth/password', { current: 'newpass1', password: 'another1' }, t)).status, 200);
    assert.equal((await srv.api('GET', '/api/auth/me', undefined, t)).status, 200, 'this device stays signed in');
    assert.equal((await srv.api('POST', '/api/auth/signin', { email: D, password: 'another1', role: 'donor' })).status, 200);
    assert.equal((await srv.api('POST', '/api/auth/password', { current: 'x', password: 'y12345' })).status, 401, 'must be signed in');
  } finally { await srv.stop(); try { fs.unlinkSync(file); } catch (e) { /* ignore */ } }
});

test('old requests expire, and "start empty" is respected after a restart', async () => {
  const { generateSeedData } = require('../src/seed/seedFaker');
  const { hashAllPasswords } = require('../src/utils/auth');
  const file = tmpDb('fresh');
  const data = generateSeedData(); hashAllPasswords(data);
  data.requests.unshift({ id: 'req-old-1', people: 1, phone: '', name: '', note: '', lat: 12.97, lng: 77.59, status: 'open', createdAt: new Date(Date.now() - 5 * 3600000).toISOString() });
  fs.writeFileSync(file, JSON.stringify(data));
  let srv = await bootServer(PORT + 4, file, { DEMO_MODE: 'off' });
  try {
    assert.equal((await srv.api('GET', '/api/requests/req-old-1')).data.request.status, 'expired');
    const ngo = (await srv.api('POST', '/api/auth/signin', { email: 'ngo@campusfoodshare.org', password: 'ngo123', role: 'ngo' })).data.token;
    assert.ok(!(await srv.api('GET', '/api/requests', undefined, ngo)).data.requests.some((r) => r.id === 'req-old-1'), 'expired requests leave the queue');
    assert.equal((await srv.api('POST', '/api/requests/req-old-1/accept', {}, ngo)).status, 409);
    assert.equal((await srv.api('GET', '/api/meta')).data.demo, true);
    const adm = (await srv.api('POST', '/api/auth/signin', { email: 'admin@campusfoodshare.org', password: 'admin123', role: 'admin' })).data.token;
    assert.equal((await srv.api('POST', '/api/admin/start-fresh', {}, ngo)).status, 403);
    assert.equal((await srv.api('POST', '/api/admin/start-fresh', {}, adm)).status, 200);
    assert.equal((await srv.api('GET', '/api/listings?includeExpired=true')).data.count, 0);
    assert.equal((await srv.api('GET', '/api/meta')).data.demo, false);
    await srv.stop();
    srv = await bootServer(PORT + 4, file); // demo refresh is ON, but the data was deliberately emptied
    assert.equal((await srv.api('GET', '/api/listings?includeExpired=true')).data.count, 0, 'an emptied platform is not re-seeded');
    assert.equal((await srv.api('POST', '/api/auth/signin', { email: 'ngo@campusfoodshare.org', password: 'ngo123', role: 'ngo' })).status, 200, 'accounts are kept');
  } finally { await srv.stop(); try { fs.unlinkSync(file); } catch (e) { /* ignore */ } }
});

/* ---- public website: donate without an account ---- */
const guestDonation = (over = {}) => ({
  donorName: 'Sunrise Hostel Mess', phone: '+91 98450 12345', foodTitle: 'Vegetable pulao and raita', foodType: 'Veg', quantityMeals: 30,
  useBefore: new Date(Date.now() + 3 * 3600000).toISOString(), address: 'Hostel Block A, reception', notes: 'Packed in steel containers',
  safetyConfirmed: true, ...over,
});

test('anyone can donate from the website without an account, and validation protects the platform', async () => {
  assert.equal((await call('POST', '/api/public/donations', guestDonation({ phone: 'abc' }))).status, 400, 'phone required');
  assert.equal((await call('POST', '/api/public/donations', guestDonation({ safetyConfirmed: false }))).status, 400, 'safety confirmation required');
  assert.equal((await call('POST', '/api/public/donations', guestDonation({ useBefore: new Date(Date.now() - 1000).toISOString() }))).status, 400, 'deadline in the past');
  assert.equal((await call('POST', '/api/public/donations', guestDonation({ useBefore: new Date(Date.now() + 30 * 3600000).toISOString() }))).status, 400, 'deadline beyond 24 hours');
  assert.equal((await call('POST', '/api/public/donations', guestDonation({ foodType: 'Soup' }))).status, 400, 'unknown food type');
  assert.equal((await call('POST', '/api/public/donations', guestDonation({ address: '' }))).status, 400, 'pickup location required');
  const before = (await call('GET', '/api/listings?includeExpired=true')).data.count;
  assert.equal((await call('POST', '/api/public/donations', guestDonation({ website: 'http://spam.example' }))).status, 201, 'bots are told it worked');
  assert.equal((await call('GET', '/api/listings?includeExpired=true')).data.count, before, 'but nothing is created');

  const ok = await call('POST', '/api/public/donations', guestDonation());
  assert.equal(ok.status, 201);
  assert.ok(ok.data.id && ok.data.token);
  assert.equal(ok.data.approximateLocation, true, 'no coordinates means an approximate campus location');
  const feed = await call('GET', '/api/listings?status=posted');
  const mine = feed.data.listings.find((l) => l.id === ok.data.id);
  assert.ok(mine, 'the donation shows up for NGOs and volunteers');
  assert.equal(mine.donorId, 'guest');
  assert.ok(!JSON.stringify(feed.data).includes(ok.data.token), 'the tracking secret never appears in public feeds');
});

test('a guest donor can track the donation, receives the handover PIN, and can withdraw', async () => {
  const d = (await call('POST', '/api/public/donations', guestDonation({ foodTitle: 'Tracking test rice', lat: 12.97, lng: 77.59 }))).data;
  const track = (token) => call('GET', `/api/public/donations/${d.id}?token=${token}`);
  assert.equal((await track('wrong')).status, 404, 'wrong token');
  assert.equal((await call('GET', `/api/public/donations/${d.id}`)).status, 404, 'no token');
  const first = await track(d.token);
  assert.equal(first.status, 200);
  assert.equal(first.data.donation.status, 'posted');
  assert.equal(first.data.donation.handoverCode, null);

  const claim = await call('POST', `/api/listings/${d.id}/claim`, { ngoName: 'Robin Hood Army', volunteerName: 'Harsha S' }, tok.ngo);
  assert.equal(claim.status, 200);
  const pin = claim.data.listing.claimedBy.handoverCode;
  const claimed = (await track(d.token)).data.donation;
  assert.equal(claimed.status, 'claimed');
  assert.equal(claimed.claimedBy.ngoName, 'Robin Hood Army', 'the donor can see who is coming');
  assert.equal(claimed.handoverCode, pin, 'the donor gets the PIN to share at pickup');
  const publicView = (await call('GET', '/api/listings?status=claimed')).data.listings.find((l) => l.id === d.id);
  assert.equal(publicView.claimedBy.handoverCode, undefined, 'strangers never see the PIN');
  assert.equal((await call('POST', `/api/public/donations/${d.id}/withdraw`, { token: d.token })).status, 409, 'claimed food cannot be withdrawn');

  assert.equal((await call('POST', `/api/listings/${d.id}/collect`, { code: pin }, tok.ngo)).status, 200);
  assert.equal((await track(d.token)).data.donation.status, 'collected');

  const second = (await call('POST', '/api/public/donations', guestDonation({ foodTitle: 'Withdraw me' }))).data;
  assert.equal((await call('POST', `/api/public/donations/${second.id}/withdraw`, { token: 'nope' })).status, 404);
  assert.equal((await call('POST', `/api/public/donations/${second.id}/withdraw`, { token: second.token })).status, 200);
  assert.equal((await call('GET', `/api/public/donations/${second.id}?token=${second.token}`)).status, 404);
});

test('contact form reaches the admin inbox; impact numbers include partners', async () => {
  assert.equal((await call('POST', '/api/public/contact', { name: 'A', email: 'bad', message: 'short' })).status, 400);
  assert.equal((await call('POST', '/api/public/contact', { name: 'Spam', email: 'a@b.co', message: 'buy cheap things now please', website: 'x' })).status, 201);
  const sent = await call('POST', '/api/public/contact', { name: 'Asha Rao', email: 'asha@example.com', message: 'How do I register my hostel mess as a donor?' });
  assert.equal(sent.status, 201);
  assert.equal((await call('GET', '/api/admin/messages')).status, 401);
  assert.equal((await call('GET', '/api/admin/messages', undefined, tok.donor)).status, 403);
  const inbox = await call('GET', '/api/admin/messages', undefined, tok.admin);
  assert.equal(inbox.status, 200);
  assert.ok(inbox.data.messages.some((m) => m.email === 'asha@example.com'));
  assert.ok(!inbox.data.messages.some((m) => m.name === 'Spam'), 'bot messages are dropped');
  const msg = inbox.data.messages.find((m) => m.email === 'asha@example.com');
  assert.equal(msg.read, false);
  assert.equal((await call('PATCH', `/api/admin/messages/${msg.id}`, { read: true }, tok.admin)).status, 200);
  assert.equal((await call('GET', '/api/admin/messages', undefined, tok.admin)).data.messages.find((m) => m.id === msg.id).read, true);
  assert.equal((await call('PATCH', '/api/admin/messages/nope', { read: true }, tok.admin)).status, 404);
  const impact = (await call('GET', '/api/impact')).data.metrics;
  assert.ok(impact.partners >= 6, 'NGOs and volunteers are counted as community partners');
});

test('public forms are rate limited per device', async () => {
  const file = tmpDb('rate');
  const srv = await bootServer(PORT + 5, file, { DEMO_MODE: 'off' });
  try {
    let last;
    for (let i = 0; i < 6; i++) last = await srv.api('POST', '/api/public/donations', guestDonation({ foodTitle: `Rate test ${i}` }));
    assert.equal(last.status, 429);
    let c;
    for (let i = 0; i < 6; i++) c = await srv.api('POST', '/api/public/contact', { name: 'Tester', email: 'rate@example.com', message: 'This is a rate limit test message' });
    assert.equal(c.status, 429);
  } finally { await srv.stop(); try { fs.unlinkSync(file); } catch (e) { /* ignore */ } }
});

/* ---- matching: "I have 50 kg of food, where can I donate it?" ---- */
const { match: matchUnit, isOpen } = require('../src/utils/matcher');
const { generateSeedData: seedForMatch } = require('../src/seed/seedFaker');
const NOON = new Date(2026, 10, 27, 12, 0);

test('matcher: ranks organisations by fit, distance, need and opening hours', () => {
  const db = seedForMatch();
  const r = matchUnit(db, { kg: 50, foodType: 'Veg', lat: 12.9128, lng: 77.5618, now: NOON });
  assert.ok(r.matches.length >= 4);
  assert.ok(r.matches[0].takesAll, 'the best match can take everything');
  assert.ok(r.matches[0].distanceKm <= r.matches[r.matches.length - 1].distanceKm || r.matches[0].score >= r.matches[1].score);
  for (let i = 1; i < r.matches.length; i++) assert.ok(r.matches[i - 1].score >= r.matches[i].score, 'sorted by score');
  assert.ok(r.matches.every((m) => m.reasons.length >= 3), 'every match explains itself');
  assert.match(r.summary, /can take all 50 kg/);
  assert.equal(r.plan.length, 0, 'no split needed when one place can take it all');
});

test('matcher: respects accepted food, capacity and a closed organisation', () => {
  const db = seedForMatch();
  const nonVeg = matchUnit(db, { kg: 30, foodType: 'Non-Veg', lat: 12.97, lng: 77.59, now: NOON });
  assert.ok(nonVeg.matches.every((m) => m.organization.acceptsDiets.includes('Non-Veg')), 'veg-only ashrams are never recommended for non-veg food');
  assert.ok(nonVeg.excluded.some((e) => /Ashram/.test(e.organization.name) && /Non-Veg/.test(e.reason)), 'and the reason is shown');
  const big = matchUnit(db, { kg: 500, foodType: 'Veg', lat: 12.97, lng: 77.59, now: NOON });
  assert.ok(big.plan.length >= 2, 'a very large donation is split across organisations');
  const planned = big.plan.reduce((s, p) => s + p.kg, 0) + big.leftoverKg;
  assert.ok(Math.abs(planned - 500) < 1, 'the split adds up to the donation');
  const night = matchUnit(db, { kg: 20, foodType: 'Veg', lat: 12.97, lng: 77.59, now: new Date(2026, 10, 27, 23, 30) });
  assert.ok(night.matches.every((m) => !m.openNow) && night.matches[0].warnings.some((w) => /Closed now/.test(w)), 'closed places carry a warning');
  const org = db.organizations[0];
  assert.equal(isOpen({ hours: { open: '22:00', close: '02:00' } }, new Date(2026, 10, 27, 1, 0)), true, 'hours past midnight');
  assert.equal(isOpen(org, NOON), true);
  const ashrams = matchUnit(db, { kg: 20, foodType: 'Veg', lat: 12.97, lng: 77.59, orgType: 'Ashram', now: NOON });
  assert.ok(ashrams.matches.length >= 2 && ashrams.matches.every((m) => m.organization.type === 'Ashram'), 'can ask for ashrams only');
});

test('match API is public and validates input', async () => {
  const ok = await call('GET', '/api/match?kg=50&foodType=Veg&lat=12.9128&lng=77.5618');
  assert.equal(ok.status, 200);
  assert.equal(ok.data.request.kg, 50);
  assert.ok(ok.data.matches.length > 0 && ok.data.summary);
  assert.equal((await call('GET', '/api/match?meals=100')).data.request.kg, 35, 'meals convert to kg');
  assert.equal((await call('GET', '/api/match')).status, 400);
  assert.equal((await call('GET', '/api/match?kg=99999')).status, 400);
  assert.equal((await call('GET', '/api/match?kg=10&foodType=Soup')).status, 400);
  assert.equal((await call('GET', '/api/match?kg=10&type=Palace')).status, 400);
  assert.equal((await call('GET', '/api/match?kg=10&type=Ashram&foodType=Veg')).data.matches.every((m) => m.organization.type === 'Ashram'), true);
  const list = await call('GET', '/api/organizations');
  assert.ok(list.data.organizations.length >= 8);
  assert.ok(list.data.organizations.every((o) => typeof o.capacityLeftKg === 'number' && typeof o.openNow === 'boolean'));
});

test('an NGO updates its requirements and matching reflects it straight away', async () => {
  assert.equal((await call('GET', '/api/organization/me')).status, 401);
  assert.equal((await call('GET', '/api/organization/me', undefined, tok.donor)).status, 403);
  const mine = (await call('GET', '/api/organization/me', undefined, tok.ngo)).data.organization;
  assert.equal(mine.id, 'org-ngo-1');
  const body = { name: mine.name, type: mine.type, address: mine.address, area: mine.area, phone: mine.phone, lat: mine.lat, lng: mine.lng, hours: mine.hours, acceptsDiets: ['Veg'], capacityKgPerDay: 400, needsKgToday: 300, peopleServed: 500, canPickup: true, notes: 'Big event tonight' };
  assert.equal((await call('PUT', '/api/organization', { ...body, capacityKgPerDay: 0 }, tok.ngo)).status, 400, 'capacity must be positive');
  assert.equal((await call('PUT', '/api/organization', { ...body, acceptsDiets: [] }, tok.ngo)).status, 400, 'must accept something');
  assert.equal((await call('PUT', '/api/organization', { ...body, hours: { open: '6am', close: '9pm' } }, tok.ngo)).status, 400, 'hours format');
  assert.equal((await call('PUT', '/api/organization', body, tok.donor)).status, 403);
  const saved = await call('PUT', '/api/organization', body, tok.ngo);
  assert.equal(saved.status, 200);
  assert.equal(saved.data.organization.needsKgToday, 300);
  const m = (await call('GET', '/api/match?kg=100&foodType=Veg&lat=12.9716&lng=77.5946')).data.matches.find((x) => x.organization.id === 'org-ngo-1');
  assert.ok(m && m.canTakeKg === 100 && /Still needs about/.test(m.reasons.join(' ')), 'new capacity and need are used');
  assert.equal((await call('GET', '/api/match?kg=20&foodType=Non-Veg&lat=12.9716&lng=77.5946')).data.matches.some((x) => x.organization.id === 'org-ngo-1'), false, 'new diet list is used');
});

test('food can be directed to a chosen ashram: reserved for it, then open to everyone', async () => {
  assert.equal((await call('POST', '/api/public/donations', guestDonation({ quantityMeals: undefined, quantityKg: 50, targetOrgId: 'org-nope' }))).status, 400, 'unknown organisation');
  assert.equal((await call('POST', '/api/public/donations', guestDonation({ quantityMeals: undefined, quantityKg: 50, foodType: 'Non-Veg', targetOrgId: 'org-1' }))).status, 400, 'organisation does not accept it');
  const d = await call('POST', '/api/public/donations', guestDonation({ foodTitle: 'Directed 50 kg rice', quantityMeals: undefined, quantityKg: 50, foodType: 'Veg', targetOrgId: 'org-ngo-2' }));
  assert.equal(d.status, 201);
  const listed = (await call('GET', '/api/listings?status=posted')).data.listings.find((l) => l.id === d.data.id);
  assert.equal(listed.weightKg, 50, 'kilograms are stored exactly');
  assert.equal(listed.quantityMeals, 143, '50 kg is about 143 meals');
  assert.equal(listed.targetOrgName, 'Akshaya Seva Trust & Shelter');
  const other = await call('POST', `/api/listings/${d.data.id}/claim`, { ngoName: 'Other', volunteerName: 'V' }, tok.ngo);
  assert.equal(other.status, 409, 'another NGO cannot take reserved food');
  assert.match(other.data.error, /Reserved for Akshaya/);
  const admin = await call('POST', `/api/listings/${d.data.id}/release`, {}, tok.admin);
  assert.equal(admin.status, 409, 'unclaimed food cannot be released');
  const ngo2 = (await call('POST', '/api/auth/signin', { email: 'imran@campusfoodshare.org', password: 'ngo123', role: 'ngo' })).data.token;
  assert.equal((await call('POST', `/api/listings/${d.data.id}/claim`, { ngoName: 'Akshaya', volunteerName: 'Irfan' }, ngo2)).status, 200, 'the chosen ashram can claim it');
  const plat = await call('POST', '/api/listings', { foodTitle: 'Platform directed', foodType: 'Veg', quantityMeals: 20, useBefore: new Date(Date.now() + 2 * 3600000).toISOString(), location: { address: 'Gate', lat: 12.97, lng: 77.59 }, safetyChecklistConfirmed: true, checklistItems: ['temp_control', 'hygienic_containers', 'no_spoilage', 'allergen_labeled'], targetOrgId: 'org-2' }, tok.donor);
  assert.equal(plat.status, 201);
  assert.equal(plat.data.listing.targetOrgName, 'Shanthi Nilaya Old Age Home');
});

test('system status and request log describe the running backend', async () => {
  const st = await call('GET', '/api/system/status');
  assert.equal(st.status, 200);
  assert.ok(st.data.counts.organizations >= 8 && st.data.counts.listings > 0);
  assert.ok(st.data.routes.some((r) => r.path === '/api/match' && r.method === 'GET'));
  assert.ok(st.data.routes.some((r) => r.path === '/api/public/donations' && r.access === 'public'));
  assert.ok(st.data.routes.some((r) => r.path === '/api/admin/users' && r.access === 'admin'));
  await call('GET', '/api/match?kg=5&foodType=Veg');
  const logs = (await call('GET', '/api/system/logs')).data.logs;
  assert.ok(logs.length > 0 && logs.every((l) => l.method && l.route && typeof l.status === 'number' && typeof l.ms === 'number'));
  assert.ok(logs.some((l) => l.route === '/api/match'));
  assert.ok(logs.every((l) => !String(l.route).includes('?') && !String(l.route).includes('token')), 'no query strings or secrets in the log');
});

test('new sign-ups wait for admin approval before they can post', async () => {
  const su = await call('POST', '/api/auth/signup', { name: 'Fresh Mess', email: 'fresh@test.io', password: 'secret1', role: 'donor' });
  assert.equal(su.status, 201);
  assert.equal(su.data.user.approval, 'pending');
  const blocked = await call('POST', '/api/listings', listing(), su.data.token);
  assert.equal(blocked.status, 403);
  assert.equal(blocked.data.code, 'PENDING_APPROVAL');
  assert.equal((await call('GET', '/api/listings', undefined, su.data.token)).status, 200, 'pending users can still look around');
  assert.equal((await call('PATCH', `/api/admin/users/${su.data.user.id}`, { approval: 'approved' }, tok.donor)).status, 403, 'only an admin can approve');
  assert.equal((await call('PATCH', `/api/admin/users/${su.data.user.id}`, { approval: 'approved' }, tok.admin)).status, 200);
  assert.equal((await call('POST', '/api/listings', listing(), su.data.token)).status, 201, 'approved users can post');
  const su2 = await call('POST', '/api/auth/signup', { name: 'Nope Mess', email: 'nope@test.io', password: 'secret1', role: 'ngo' });
  await call('PATCH', `/api/admin/users/${su2.data.user.id}`, { approval: 'rejected' }, tok.admin);
  assert.equal((await call('POST', '/api/auth/signin', { email: 'nope@test.io', password: 'secret1' })).status, 403, 'rejected sign-ups cannot sign in');
});

test('listings carry creation time and distance so the website can sort them', async () => {
  const r = await call('GET', '/api/listings?status=posted&lat=13.0&lng=77.6');
  assert.ok(r.data.listings.every((l) => l.createdAt && typeof l.distanceKm === 'number'));
});

test('a donor can send food to a listed or unlisted ashram with a vehicle, and the ashram is notified', async () => {
  const eta = new Date(Date.now() + 3600000).toISOString();
  const send = (over) => call('POST', '/api/listings', listing({ foodTitle: 'Rice and sambar', quantityMeals: 143, weightKg: 50, ...over }), tok.donor);
  // bad details are rejected
  assert.equal((await send({ targetOrgDetails: { name: 'Sri Sai Ashram', phone: 'abc', address: 'Hosur Road' } })).status, 400);
  assert.equal((await send({ transport: { mode: 'vehicle', vehicleType: 'Rocket' } })).status, 400);
  // an ashram that is not on the platform: its details are stored, the admin is told to phone it
  const custom = await send({ targetOrgDetails: { name: 'Sri Sai Ashram', phone: '+91 80 5550 1234', address: 'Hosur Road, Bengaluru', contactPerson: 'Swami' }, transport: { mode: 'vehicle', vehicleType: 'Mini truck', vehicleNumber: 'KA 01 AB 1234', driverName: 'Ravi', driverPhone: '+91 90000 11111', eta } });
  assert.equal(custom.status, 201);
  const id = custom.data.listing.id;
  const pub = (await call('GET', '/api/listings?status=posted')).data.listings.find((l) => l.id === id);
  assert.equal(pub.targetOrgName, 'Sri Sai Ashram');
  assert.equal(pub.transport.vehicleNumber, 'KA 01 AB 1234');
  assert.equal(pub.transport.driverPhone, undefined, 'driver phone is not public');
  assert.equal(pub.targetOrgCustom.phone, undefined, 'ashram phone is not public');
  const own = (await call('GET', '/api/listings?status=posted', undefined, tok.donor)).data.listings.find((l) => l.id === id);
  assert.equal(own.transport.driverPhone, '+91 90000 11111', 'the donor sees their own driver details');
  assert.ok((await call('GET', '/api/impact', undefined, tok.admin)).data.notifications.some((n) => n.type === 'DIRECTED_DONATION' && /Sri Sai Ashram/.test(n.message) && /KA 01 AB 1234/.test(n.message) && /phone them/.test(n.message)));
  assert.ok(!(await call('GET', '/api/impact', undefined, tok.ngo)).data.notifications.some((n) => /Sri Sai Ashram/.test(n.message)), 'other NGOs are not shown it');
  // a listed ashram with a linked NGO account is notified in the app and can see how the food is coming
  const org = (await call('GET', '/api/organization/me', undefined, tok.ngo)).data;
  const orgId = (org.organization || org).id;
  const listed = await send({ foodTitle: 'Veg pulao', targetOrgId: orgId, transport: { mode: 'self' } });
  assert.equal(listed.status, 201);
  assert.ok((await call('GET', '/api/impact', undefined, tok.ngo)).data.notifications.some((n) => n.type === 'DIRECTED_DONATION' && /Veg pulao/.test(n.message) && /bring it/.test(n.message)), 'the chosen ashram is notified');
  const asNgo = (await call('GET', '/api/listings?status=posted', undefined, tok.ngo)).data.listings.find((l) => l.id === listed.data.listing.id);
  assert.equal(asNgo.transport.mode, 'self');
});

test('a far delivery to a listed ashram needs a vehicle or the donor bringing it', async () => {
  const farSpot = { address: 'Far north', lat: 13.25, lng: 77.59 };
  const send = (transport) => call('POST', '/api/listings', listing({ location: farSpot, targetOrgId: 'org-1', ...(transport ? { transport } : {}) }), tok.donor);
  const no = await send();
  assert.equal(no.status, 400);
  assert.match(no.data.details[0], /arrange a vehicle/);
  assert.equal((await send({ mode: 'volunteer' })).status, 400);
  assert.equal((await send({ mode: 'vehicle', vehicleType: 'Van', vehicleNumber: 'KA 02 X 1' })).status, 201);
  assert.equal((await send({ mode: 'self' })).status, 201);
});

test('a delivery is measured, tracked on the map data, and confirmed by the donor or the ashram', async () => {
  const post = (over) => call('POST', '/api/listings', listing({ location: { address: 'Whitefield', lat: 12.9698, lng: 77.75 }, ...over }), tok.donor);
  // an ashram typed in by hand needs a vehicle, and its map point is used to measure the distance
  const ashram = { name: 'Sri Sai Ashram', phone: '+91 80 5550 1234', address: 'Hosur Road, Bengaluru', lat: 12.9, lng: 77.6 };
  assert.equal((await post({ targetOrgDetails: ashram })).status, 400, 'typed-in ashram with no vehicle is refused');
  const far = await post({ targetOrgDetails: ashram, transport: { mode: 'vehicle', vehicleType: 'Van', driverName: 'Ravi', driverPhone: '+91 90000 11111' } });
  assert.equal(far.status, 201);
  const id = far.data.listing.id;
  assert.ok(far.data.listing.delivery.distanceKm > 15 && far.data.listing.delivery.status === 'scheduled', 'distance is measured');
  // who may follow it
  assert.equal((await call('GET', `/api/delivery/${id}`)).status, 404);
  assert.equal((await call('GET', `/api/delivery/${id}`, undefined, tok.ngo)).status, 404);
  const view = (await call('GET', `/api/delivery/${id}`, undefined, tok.donor)).data.delivery;
  assert.equal(view.target.lat, 12.9);
  assert.equal(view.who, 'donor');
  // the vehicle leaves, shares its position, and the food is delivered
  assert.equal((await call('POST', `/api/delivery/${id}/location`, { lat: 12.95, lng: 77.7 }, tok.donor)).status, 409, 'no location before it leaves');
  assert.equal((await call('POST', `/api/delivery/${id}/stage`, { stage: 'on_the_way' }, tok.donor)).data.delivery.delivery.status, 'on_the_way');
  assert.equal((await call('POST', `/api/delivery/${id}/location`, { lat: 12.95, lng: 77.7 }, tok.donor)).status, 200);
  assert.equal((await call('GET', `/api/delivery/${id}`, undefined, tok.donor)).data.delivery.delivery.vehicle.lat, 12.95);
  const publ = (await call('GET', '/api/listings?status=posted')).data.listings.find((l) => l.id === id);
  assert.equal(publ.delivery.status, 'on_the_way');
  assert.equal(publ.delivery.vehicle, null, 'the vehicle position is not public');
  assert.equal((await call('POST', `/api/delivery/${id}/stage`, { stage: 'delivered' }, tok.donor)).data.delivery.status, 'collected');
  assert.equal((await call('POST', `/api/delivery/${id}/stage`, { stage: 'delivered' }, tok.donor)).status, 409);
  assert.ok((await call('GET', '/api/impact', undefined, tok.admin)).data.notifications.some((n) => n.type === 'COLLECTED' && /Sri Sai Ashram/.test(n.message)));
  // a listed ashram with an account can follow the delivery and confirm receipt
  const org = (await call('GET', '/api/organization/me', undefined, tok.ngo)).data;
  const near = await post({ targetOrgId: (org.organization || org).id, transport: { mode: 'self' }, location: { address: 'Gate 1', lat: 12.97, lng: 77.59 } });
  assert.equal(near.status, 201);
  assert.equal((await call('GET', `/api/delivery/${near.data.listing.id}`, undefined, tok.ngo)).data.delivery.who, 'ashram');
  assert.equal((await call('POST', `/api/delivery/${near.data.listing.id}/stage`, { stage: 'on_the_way' }, tok.ngo)).status, 403, 'only the donor starts the delivery');
  assert.equal((await call('POST', `/api/delivery/${near.data.listing.id}/stage`, { stage: 'delivered' }, tok.ngo)).data.delivery.status, 'collected');
});

test('map helpers validate input and always answer with a usable route', async () => {
  assert.equal((await call('GET', '/api/geo/search?q=ab')).status, 400);
  assert.equal((await call('GET', '/api/geo/route?from=abc&to=1,2')).status, 400);
  const r = await call('GET', '/api/geo/route?from=12.97,77.59&to=12.90,77.60');
  assert.equal(r.status, 200);
  assert.ok(r.data.km > 5 && r.data.min > 0 && r.data.coords.length >= 2, 'a straight-line fallback is used when the routing service is unreachable');
});

test('anyone can watch a delivery that is on the road, without private details', async () => {
  const post = await call('POST', '/api/listings', listing({ location: { address: 'Whitefield', lat: 12.9698, lng: 77.75 }, targetOrgDetails: { name: 'Live Ashram', phone: '+91 80 5550 9999', address: 'Hosur Road', lat: 12.93, lng: 77.61 }, transport: { mode: 'vehicle', vehicleType: 'Van', vehicleNumber: 'KA 01 ZZ 9', driverName: 'Ravi', driverPhone: '+91 90000 22222' } }), tok.donor);
  const id = post.data.listing.id;
  assert.equal((await call('GET', `/api/live/${id}`)).status, 404, 'not visible before the vehicle leaves');
  assert.ok(!(await call('GET', '/api/live')).data.deliveries.some((d) => d.id === id));
  await call('POST', `/api/delivery/${id}/stage`, { stage: 'on_the_way' }, tok.donor);
  await call('POST', `/api/delivery/${id}/location`, { lat: 12.95, lng: 77.68 }, tok.donor);
  const list = (await call('GET', '/api/live')).data.deliveries.find((d) => d.id === id);
  assert.ok(list && list.live && list.progress > 0 && list.leftKm > 0 && list.vehicleType === 'Van');
  const v = (await call('GET', `/api/live/${id}`)).data.delivery;
  assert.equal(v.delivery.vehicle.lat, 12.95, 'the live position is visible to everyone');
  const text = JSON.stringify(v);
  assert.ok(!/90000 22222|5550 9999|KA 01 ZZ 9|Ravi/.test(text), 'no phone numbers, plate or driver name');
  assert.equal(v.who, 'viewer');
  assert.equal((await call('POST', `/api/delivery/${id}/stage`, { stage: 'delivered' })).status, 404, 'viewers cannot change anything');
  // the donor hands the courier a link that carries control, not the donor's account
  const link = await call('POST', `/api/delivery/${id}/driver-link`, {}, tok.donor);
  assert.equal(link.status, 200);
  assert.equal((await call('POST', `/api/delivery/${id}/location`, { lat: 12.94, lng: 77.65, token: link.data.token })).status, 200);
  assert.equal((await call('POST', `/api/delivery/${id}/stage`, { stage: 'delivered', token: link.data.token })).data.delivery.status, 'collected');
  assert.ok(!(await call('GET', '/api/live')).data.deliveries.some((d) => d.id === id));
  assert.equal((await call('GET', `/api/live/${id}`)).data.delivery.delivery.vehicle, null, 'no position once delivered');
});

test('the journey from donor to receiver is stored and listed in the backend', async () => {
  const post = await call('POST', '/api/listings', listing({ location: { address: 'Whitefield', lat: 12.9698, lng: 77.75 }, targetOrgDetails: { name: 'Trail Ashram', phone: '+91 80 5550 7777', address: 'Hosur Road', lat: 12.93, lng: 77.61 }, transport: { mode: 'vehicle', vehicleType: 'Van' } }), tok.donor);
  const id = post.data.listing.id;
  await call('POST', `/api/delivery/${id}/stage`, { stage: 'on_the_way' }, tok.donor);
  for (const [la, ln] of [[12.96, 77.72], [12.95, 77.69], [12.94, 77.65]]) await call('POST', `/api/delivery/${id}/location`, { lat: la, lng: ln }, tok.donor);
  const rec = (await call('GET', '/api/system/deliveries')).data.deliveries.find((d) => d.id === id);
  assert.ok(rec, 'the delivery is listed');
  assert.equal(rec.receiver, 'Trail Ashram');
  assert.equal(rec.pickup.lat, 12.9698);
  assert.equal(rec.drop.lng, 77.61);
  assert.equal(rec.status, 'on_the_way');
  assert.ok(rec.distanceKm > 10 && rec.trailPoints === 4, 'pickup plus three recorded positions');
  assert.ok(!JSON.stringify(rec).includes('5550 7777'), 'no phone numbers in the console');
  assert.equal((await call('GET', `/api/delivery/${id}`, undefined, tok.donor)).data.delivery.trail.length, 4);
  assert.equal((await call('GET', '/api/listings?status=posted')).data.listings.find((l) => l.id === id).delivery.trail, undefined, 'the public list does not carry the path');
  await call('POST', `/api/delivery/${id}/stage`, { stage: 'delivered' }, tok.donor);
  assert.equal((await call('GET', `/api/delivery/${id}`, undefined, tok.donor)).data.delivery.trail.length, 5, 'the drop point closes the path');
  const exported = JSON.parse(fs.readFileSync(path.join(path.dirname(DB), 'deliveries.json'), 'utf8'));
  const row = exported.deliveries.find((d) => d.id === id);
  assert.ok(row && row.receiver.name === 'Trail Ashram' && row.receiver.lat === 12.93 && row.pickup.lat === 12.9698 && row.path.length === 5 && row.delivery.status === 'delivered', 'a readable deliveries.json is written next to the database');
});

test('admins can download the complete delivery records, everyone else gets the summary', async () => {
  const post = await call('POST', '/api/listings', listing({ location: { address: 'Gate 3', lat: 12.97, lng: 77.59 }, targetOrgDetails: { name: 'Sync Ashram', phone: '+91 80 5550 3333', address: 'Hosur Road', lat: 12.95, lng: 77.6 }, transport: { mode: 'self' } }), tok.donor);
  await call('POST', `/api/delivery/${post.data.listing.id}/stage`, { stage: 'on_the_way' }, tok.donor);
  const open = (await call('GET', '/api/system/deliveries?full=1')).data.deliveries.find((d) => d.id === post.data.listing.id);
  assert.ok(open && open.path === undefined && typeof open.donor === 'string', 'the public summary has no path and only a donor name');
  assert.ok(!JSON.stringify(open).includes('5550 3333'));
  const full = (await call('GET', '/api/system/deliveries?full=1', undefined, tok.admin)).data.deliveries.find((d) => d.id === post.data.listing.id);
  assert.ok(full && Array.isArray(full.path) && full.path.length === 1 && full.receiver.phone === '+91 80 5550 3333' && full.donor.name, 'admins get the full record');
});

test('every donation, sign-up and claim is kept in the records register, even after withdrawal or a demo reset', async () => {
  const guest = await call('POST', '/api/listings', listing({ foodTitle: 'Register me', donorName: 'Record Mess' }), tok.donor);
  assert.equal(guest.status, 201);
  const id = guest.data.listing.id;
  const vol = await call('POST', '/api/auth/signup', { name: 'New Volunteer', email: 'newvol@test.io', password: 'secret1', role: 'volunteer', phone: '+91 90000 44444' });
  await call('PATCH', `/api/admin/users/${vol.data.user.id}`, { approval: 'approved' }, tok.admin);
  assert.equal((await call('POST', `/api/listings/${id}/claim`, { ngoName: 'Helping Hands', volunteerName: 'New Volunteer' }, vol.data.token)).status, 200);
  assert.equal((await call('GET', '/api/admin/records', undefined, tok.donor)).status, 403, 'only the admin sees personal records');
  assert.equal((await call('GET', '/api/admin/records')).status, 401);
  let rec = (await call('GET', '/api/admin/records', undefined, tok.admin)).data;
  const don = rec.donations.find((d) => d.id === id);
  assert.match(don.recordNo, /^DON-\d{4}$/);
  assert.equal(don.donorName, 'Record Mess');
  assert.equal(don.volunteer, 'New Volunteer');
  assert.equal(don.claimedByNgo, 'Helping Hands');
  const person = rec.people.find((p) => p.email === 'newvol@test.io');
  assert.ok(person && person.role === 'volunteer' && /^USR-\d{4}$/.test(person.recordNo) && person.demoAccount === false);
  assert.ok(!JSON.stringify(rec).includes('scrypt$'), 'no password hashes in the register');
  const gone = await call('POST', '/api/listings', listing({ foodTitle: 'Withdraw me' }), tok.donor);
  await call('DELETE', `/api/listings/${gone.data.listing.id}`, undefined, tok.donor);
  assert.equal((await call('POST', '/api/reset-demo', {}, tok.admin)).status, 200);
  rec = (await call('GET', '/api/admin/records', undefined, tok.admin)).data;
  assert.equal(rec.donations.find((d) => d.id === gone.data.listing.id).status, 'withdrawn');
  assert.equal(rec.donations.find((d) => d.id === id).recordNo, don.recordNo, 'record numbers never change');
  assert.ok(rec.people.some((p) => p.email === 'newvol@test.io'));
  assert.ok((await call('GET', '/api/listings?includeExpired=true')).data.listings.some((l) => l.id === id), 'a demo reset keeps real donations');
  const csv = await fetch(`${BASE}/api/admin/records/export?type=donations`, { headers: { Authorization: `Bearer ${(await signin('admin@campusfoodshare.org', 'admin123', 'admin'))}` } });
  assert.equal(csv.status, 200);
  assert.match(await csv.text(), /recordNo,id[\s\S]*Record Mess/);
});

test('recurring surplus schedules belong to their donor', async () => {
  const donor = await signin('donor@campusfoodshare.org', 'donor123', 'donor');
  assert.equal((await call('POST', '/api/schedules', { foodTitle: 'x' }, donor)).status, 400);
  const made = await call('POST', '/api/schedules', { foodTitle: 'Evening rice', foodType: 'Veg', quantityMeals: 30, days: [1, 3, 5], time: '19:30', location: { address: 'Mess', lat: 12.97, lng: 77.59 } }, donor);
  assert.equal(made.status, 201);
  assert.ok((await call('GET', '/api/schedules', undefined, donor)).data.schedules.some((s) => s.id === made.data.schedule.id));
  const ngo = await signin('ngo@campusfoodshare.org', 'ngo123', 'ngo');
  assert.equal((await call('GET', '/api/schedules', undefined, ngo)).status, 403);
  assert.equal((await call('DELETE', `/api/schedules/${made.data.schedule.id}`, undefined, donor)).status, 200);
});

test('every detail typed into the donation form is stored in the records', async () => {
  const eta = new Date(Date.now() + 3600000).toISOString();
  const useBefore = new Date(Date.now() + 2 * 3600000).toISOString();
  const made = await call('POST', '/api/listings', listing({ foodTitle: 'All fields', weightKg: 12, notes: 'contains nuts', useBefore, donorPhone: '+91 90000 77777', targetOrgDetails: { name: 'Field Ashram', phone: '+91 80 5550 8888', address: '4th Cross', contactPerson: 'Meera', lat: 12.95, lng: 77.6 }, transport: { mode: 'vehicle', vehicleType: 'Van', vehicleNumber: 'KA 09 Q 1', driverName: 'Salim', driverPhone: '+91 90000 66666', eta } }), tok.donor);
  assert.equal(made.status, 201);
  const admin = await signin('admin@campusfoodshare.org', 'admin123', 'admin');
  const r = (await call('GET', '/api/admin/records', undefined, admin)).data.donations.find((d) => d.id === made.data.listing.id);
  const expected = { food: 'All fields', foodType: 'Veg', kg: 12, notes: 'contains nuts', useBefore, foodSafetyConfirmed: 'Yes', donorPhone: '+91 90000 77777', pickupAddress: 'Gate 1', sentTo: 'Field Ashram', ashramPhone: '+91 80 5550 8888', ashramAddress: '4th Cross', ashramContact: 'Meera', transport: 'vehicle · Van · KA 09 Q 1 · Salim', driverPhone: '+91 90000 66666', plannedArrival: eta, deliveryStatus: 'scheduled' };
  for (const [k, v] of Object.entries(expected)) assert.equal(r[k], v, `${k} is stored`);
});

test('the status page says whether data is protected from restarts', async () => {
  const s = (await call('GET', '/api/system/status')).data;
  assert.equal(s.persistence.mode, 'server-disk');
  assert.equal(s.persistence.safe, false);
  assert.match(s.persistence.note, /restarts|sleeps/);
});

test('sign-ins, live locations and ratings are all saved to the backend', async () => {
  const vol = await signin('volunteer@campusfoodshare.org', 'vol123', 'volunteer');
  assert.equal((await call('POST', '/api/location', { lat: 12.91234, lng: 77.56789 }, vol)).status, 200);
  const made = await call('POST', '/api/listings', listing({ foodTitle: 'Rate me' }), await signin('donor@campusfoodshare.org', 'donor123', 'donor'));
  const ngo = await signin('ngo@campusfoodshare.org', 'ngo123', 'ngo');
  const claim = await call('POST', `/api/listings/${made.data.listing.id}/claim`, { ngoName: 'NGO', volunteerName: 'V' }, ngo);
  const admin = await signin('admin@campusfoodshare.org', 'admin123', 'admin');
  await call('POST', `/api/listings/${made.data.listing.id}/collect`, { code: claim.data.listing.claimedBy.handoverCode }, admin);
  assert.equal((await call('POST', `/api/listings/${made.data.listing.id}/feedback`, { rating: 4, comment: 'good food' }, ngo)).status, 200);
  const rec = (await call('GET', '/api/admin/records', undefined, admin)).data;
  const person = rec.people.find((p) => p.email === 'volunteer@campusfoodshare.org');
  assert.equal(person.lastLocation, '12.91234, 77.56789');
  assert.ok(person.lastSignInAt);
  const don = rec.donations.find((d) => d.id === made.data.listing.id);
  assert.equal(don.rating, 4);
  assert.equal(don.ratingComment, 'good food');
});

test('a person can ask for a food, the donor sends it by vehicle, and their address stays private', async () => {
  const donor = await signin('donor@campusfoodshare.org', 'donor123', 'donor');
  const made = await call('POST', '/api/listings', listing({ foodTitle: 'Ask me for this' }), donor);
  const id = made.data.listing.id;
  const ask = await call('POST', `/api/listings/${id}/request`, { name: 'Asha', phone: '9000011111', address: 'Hut 4, Temple Road', people: 3, lat: 12.93, lng: 77.58 });
  assert.equal(ask.status, 201);
  const { id: reqId, key } = ask.data;
  assert.equal((await call('GET', '/api/food-requests/incoming')).data.requests.length, 0, 'strangers see nothing');
  const incoming = (await call('GET', '/api/food-requests/incoming', undefined, donor)).data.requests;
  assert.equal(incoming.find((r) => r.id === reqId).phone, '9000011111');
  assert.equal((await call('POST', `/api/food-requests/${reqId}/send`, { transport: { mode: 'self' } })).status, 404, 'strangers cannot send');
  const sent = await call('POST', `/api/food-requests/${reqId}/send`, { transport: { mode: 'vehicle', vehicleType: 'Auto', driverName: 'Ravi', driverPhone: '9000022222' } }, donor);
  assert.equal(sent.status, 200);
  const board = (await call('GET', '/api/food-requests/board', undefined, donor)).data.requests.find((r) => r.id === reqId);
  assert.equal(board.status, 'accepted');
  assert.ok(board.trackUrl, 'the donor can reopen the delivery from the dashboard');
  assert.equal((await call('GET', '/api/food-requests/board')).data.requests.length, 0, 'strangers see an empty dashboard');
  const mine = (await call('GET', `/api/food-requests/${reqId}?key=${key}`)).data.request;
  assert.equal(mine.status, 'accepted');
  assert.equal(mine.transport.vehicleType, 'Auto');
  assert.ok(mine.trackUrl);
  const publicText = JSON.stringify([(await call('GET', '/api/listings')).data, (await call('GET', '/api/system/deliveries')).data, (await call('GET', '/api/dashboard')).data]);
  assert.ok(!publicText.includes('Temple Road') && !publicText.includes('9000011111') && !publicText.includes('Asha'), 'nothing private is public');
  const adminView = (await call('GET', '/api/food-requests/board', undefined, await signin('admin@campusfoodshare.org', 'admin123', 'admin'))).data.requests.find((r) => r.id === reqId);
  assert.ok(adminView && adminView.readOnly, 'the admin sees the record but cannot answer');
  const driverToken = new URL('http://x' + sent.data.trackUrl).searchParams.get('token');
  assert.equal((await call('POST', `/api/delivery/${id}/stage`, { stage: 'on_the_way', token: driverToken })).status, 200);
  assert.equal((await call('GET', `/api/live/${id}`)).status, 404);
  assert.equal((await call('POST', `/api/delivery/${id}/location`, { lat: 12.95, lng: 77.59, token: driverToken })).status, 200);
  const admin = await signin('admin@campusfoodshare.org', 'admin123', 'admin');
  const row = (await call('GET', '/api/admin/records', undefined, admin)).data.requests.find((q) => q.id === reqId);
  assert.equal(row.status, 'on the way');
  assert.equal(row.liveLocation, '12.95, 77.59');
  assert.ok(row.answeredAt && row.sentBy.startsWith('Auto'));
  assert.equal((await call('GET', `/api/delivery/${id}?token=${key}`)).data.delivery.who, 'ashram');
  assert.equal((await call('POST', `/api/delivery/${id}/stage`, { stage: 'delivered', token: key })).status, 200);
  assert.equal((await call('GET', `/api/food-requests/${reqId}?key=${key}`)).data.request.status, 'delivered');
});

test('scammers: guest food waits for the admin, pending accounts see no one, the admin password comes from settings', async () => {
  const file = path.join(require('node:os').tmpdir(), `cfs-secure-${process.pid}.json`);
  try { fs.unlinkSync(file); } catch (e) { /* none */ }
  const srv = await bootServer(PORT + 21, file, { DEMO_MODE: 'off', REVIEW_GUEST_DONATIONS: 'on', ADMIN_PASSWORD: 'only-in-settings-1' });
  try {
    const A = 'admin@campusfoodshare.org';
    assert.equal((await srv.api('POST', '/api/auth/signin', { email: A, password: 'admin123' })).status, 401, 'the public sample password stops working');
    const admin = (await srv.api('POST', '/api/auth/signin', { email: A, password: 'only-in-settings-1' })).data.token;
    assert.ok(admin);
    assert.equal((await srv.api('POST', '/api/auth/forgot', { email: A })).data.demoCode, undefined, 'no reset code on screen');

    const gift = (await srv.api('POST', '/api/public/donations', guestDonation({ foodTitle: 'Unchecked rice' }))).data;
    assert.equal(gift.waitingForAdmin, true);
    const seen = async (token) => (await srv.api('GET', '/api/listings', undefined, token)).data.listings.some((l) => l.id === gift.id);
    assert.equal(await seen(), false, 'hidden until approved');
    assert.equal((await srv.api('GET', '/api/admin/approvals', undefined, admin)).data.donations.length, 1);
    assert.equal((await srv.api('POST', `/api/admin/donations/${gift.id}/review`, { decision: 'approve' })).status, 401, 'only the admin decides');
    assert.equal((await srv.api('POST', `/api/admin/donations/${gift.id}/review`, { decision: 'approve' }, admin)).status, 200);
    assert.equal(await seen(), true);

    const bad = (await srv.api('POST', '/api/public/donations', guestDonation({ foodTitle: 'Fake food' }))).data;
    assert.equal((await srv.api('POST', `/api/admin/donations/${bad.id}/review`, { decision: 'reject' }, admin)).data.status, 'rejected');

    const nu = (await srv.api('POST', '/api/auth/signup', { name: 'Stranger', email: 'stranger@example.com', password: 'secret12', role: 'donor' })).data.token;
    assert.equal((await srv.api('GET', '/api/requests', undefined, nu)).status, 403, 'no phone numbers before approval');
  } finally { await srv.stop(); try { fs.unlinkSync(file); } catch (e) { /* ignore */ } }
});

test('every script on every page parses (a typo must not leave a page stuck loading)', () => {
  const vm = require('node:vm');
  const root = path.join(__dirname, '..', '..', 'frontend');
  const files = [root, path.join(root, 'app')].flatMap((d) => fs.readdirSync(d).map((f) => path.join(d, f)));
  for (const f of files.filter((x) => x.endsWith('.js'))) assert.doesNotThrow(() => new vm.Script(fs.readFileSync(f, 'utf8')), f);
  for (const f of files.filter((x) => x.endsWith('.html'))) {
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => new vm.Script(m[1]), f);
  }
});
