/**
 * LIVE MIRROR: copies what the live (Render) backend has stored into this project's backend/data/ folder, every 5 seconds,
 * so donations made on the website show up in VS Code as they happen.
 *
 *   npm run start:mirror            (starts the local backend and mirrors https://campusfoodshare.onrender.com)
 *   node backend/server.js --mirror=https://some-other-address
 *
 * Files written (never uploaded to git, they contain personal details):
 *   backend/data/records.json     every donation, person, food request and message, with record numbers
 *   backend/data/deliveries.json  every delivery with coordinates and the recorded path
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../../.env') });
const fs = require('fs');
const path = require('path');

const DEFAULT_URL = 'https://campusfoodshare.onrender.com';

function startMirror(dir, arg) {
  const fromArg = String(arg || '').split('=')[1];
  const base = (fromArg || process.env.MIRROR_URL || DEFAULT_URL).replace(/\/+$/, '');
  const email = process.env.MIRROR_ADMIN_EMAIL || 'admin@campusfoodshare.org';
  const password = process.env.MIRROR_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || 'admin123';
  let token = null, last = '';
  let waitUntil = 0; // after a refused sign-in, so repeated tries never lock the admin out
  const seen = new Set();
  let first = true;

  const get = async (url) => {
    const res = await fetch(base + url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(60000) });
    if (res.status === 401) { token = null; throw new Error('signed out'); }
    if (!res.ok) throw new Error(`${url} -> ${res.status}`);
    return res.json();
  };
  const save = (name, payload) => fs.writeFileSync(path.join(dir, name), JSON.stringify({ copiedFrom: base, lastSync: new Date().toISOString(), note: 'A copy of the live backend. Contains personal details: do not share.', ...payload }, null, 2), 'utf-8');

  // the same data as an easy-to-read table; rewritten only when something changes
  let table = '';
  const cell = (v) => String(v == null || v === '' ? '-' : v).replace(/\|/g, '/').replace(/\s+/g, ' ');
  const time = (v) => (v ? new Date(v).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-');
  const section = (title, heads, rows) => [`## ${title} (${rows.length})`, '', `| ${heads.join(' | ')} |`, `|${heads.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`), ''].join('\n');
  function saveTable(r) {
    const body = [
      section('Food donations', ['No.', 'When', 'Donor', 'Phone', 'Food', 'Meals', 'Pickup', 'Status'], r.donations.map((d) => [d.recordNo, time(d.createdAt), d.donorName, d.donorPhone, d.food, d.meals, d.pickupAddress, d.status])),
      section('Food requests', ['No.', 'When', 'Name', 'Phone', 'Asked for', 'Deliver to', 'People', 'Status', 'Answered', 'Sent by', 'Live location'], (r.requests || []).map((q) => [q.recordNo, time(q.createdAt), q.name, q.phone, q.askedFor, q.address, q.people, q.status, time(q.answeredAt), q.sentBy, q.liveLocation])),
      section('People', ['No.', 'Name', 'Role', 'Email', 'Phone', 'Last sign-in', 'Last location'], r.people.map((p) => [p.recordNo, p.name, p.role, p.email, p.phone, time(p.lastSignInAt), p.lastLocation])),
      section('Messages', ['No.', 'When', 'Name', 'Email', 'Message'], (r.messages || []).map((m) => [m.recordNo, time(m.createdAt), m.name, m.email, m.message])),
    ].join('\n');
    if (body === table) return;
    table = body;
    fs.writeFileSync(path.join(dir, 'live-data.md'), `# Live data from ${base}\n\nLast change: ${time(Date.now())} (India time). Contains personal details: do not share.\n\n${body}`, 'utf-8');
  }

  async function sync() {
    try {
      if (!token) {
        if (Date.now() < waitUntil) return;
        const r = await fetch(`${base}/api/auth/signin`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, role: 'admin' }), signal: AbortSignal.timeout(90000) });
        if ([401, 403, 429].includes(r.status)) {
          waitUntil = Date.now() + 15 * 60000;
          throw new Error(`admin sign-in refused (${r.status}). Put ADMIN_PASSWORD=your password in the .env file and restart this watcher`);
        }
        if (!r.ok) throw new Error(`admin sign-in failed (${r.status})`);
        token = (await r.json()).token;
      }
      const records = await get('/api/admin/records');
      const deliveries = await get('/api/system/deliveries?full=1');
      save('records.json', records);
      saveTable(records);
      save('deliveries.json', { count: deliveries.count, deliveries: deliveries.deliveries });
      // announce each new donation in the terminal as it arrives
      for (const d of [...records.donations].reverse()) {
        if (!seen.has(d.id) && !first) console.log(`Mirror: NEW ${d.recordNo}  "${d.food}"  from ${d.donorName}  -> saved in backend/data/records.json`);
        seen.add(d.id);
      }
      first = false;
      const line = `${records.donations.length} donations, ${records.people.length} people, ${deliveries.count} deliveries`;
      if (line !== last) { console.log(`Mirror: ${line} (from ${base})`); last = line; }
    } catch (e) { if (e.message !== last) { console.log(`Mirror: waiting for ${base} (${e.message})`); last = e.message; } }
  }
  console.log(`Mirroring ${base} into backend/data/records.json and deliveries.json every 5 seconds`);
  sync();
  return setInterval(sync, 5000);
}

module.exports = { startMirror };
