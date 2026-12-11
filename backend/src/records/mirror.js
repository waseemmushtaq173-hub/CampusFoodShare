/**
 * LIVE MIRROR: copies what the live (Render) backend has stored into this project's backend/data/ folder, every 5 seconds,
 * so donations made on the website show up in VS Code as they happen.
 *
 *   npm run start:mirror            (starts the local backend and mirrors https://campusfoodshare.onrender.com)
 *   node backend/server.js --mirror=https://some-other-address
 *
 * Files written (never uploaded to git, they contain personal details):
 *   backend/data/live-records.json     every donation, person, food request and message, with record numbers
 *   backend/data/live-deliveries.json  every delivery with coordinates and the recorded path
 */
const fs = require('fs');
const path = require('path');

const DEFAULT_URL = 'https://campusfoodshare.onrender.com';

function startMirror(dir, arg) {
  const fromArg = String(arg || '').split('=')[1];
  const base = (fromArg || process.env.MIRROR_URL || DEFAULT_URL).replace(/\/+$/, '');
  const email = process.env.MIRROR_ADMIN_EMAIL || 'admin@campusfoodshare.org';
  const password = process.env.MIRROR_ADMIN_PASSWORD || 'admin123';
  let token = null, last = '';
  const seen = new Set();
  let first = true;

  const get = async (url) => {
    const res = await fetch(base + url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(60000) });
    if (res.status === 401) { token = null; throw new Error('signed out'); }
    if (!res.ok) throw new Error(`${url} -> ${res.status}`);
    return res.json();
  };
  const save = (name, payload) => fs.writeFileSync(path.join(dir, name), JSON.stringify({ copiedFrom: base, lastSync: new Date().toISOString(), note: 'A copy of the live backend. Contains personal details: do not share.', ...payload }, null, 2), 'utf-8');

  async function sync() {
    try {
      if (!token) {
        const r = await fetch(`${base}/api/auth/signin`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, role: 'admin' }), signal: AbortSignal.timeout(90000) });
        if (!r.ok) throw new Error(`admin sign-in failed (${r.status})`);
        token = (await r.json()).token;
      }
      const records = await get('/api/admin/records');
      const deliveries = await get('/api/system/deliveries?full=1');
      save('live-records.json', records);
      save('live-deliveries.json', { count: deliveries.count, deliveries: deliveries.deliveries });
      // announce each new donation in the terminal as it arrives
      for (const d of [...records.donations].reverse()) {
        if (!seen.has(d.id) && !first) console.log(`Mirror: NEW ${d.recordNo}  "${d.food}"  from ${d.donorName}  -> saved in backend/data/live-records.json`);
        seen.add(d.id);
      }
      first = false;
      const line = `${records.donations.length} donations, ${records.people.length} people, ${deliveries.count} deliveries`;
      if (line !== last) { console.log(`Mirror: ${line} (from ${base})`); last = line; }
    } catch (e) { if (e.message !== last) { console.log(`Mirror: waiting for ${base} (${e.message})`); last = e.message; } }
  }
  console.log(`Mirroring ${base} into backend/data/live-records.json and live-deliveries.json every 5 seconds`);
  sync();
  return setInterval(sync, 5000);
}

module.exports = { startMirror };
