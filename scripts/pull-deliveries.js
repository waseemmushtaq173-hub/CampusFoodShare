#!/usr/bin/env node
/**
 * Copies the delivery records from the live (Render) backend into backend/data/deliveries.json,
 * so the live data can be opened in VS Code.   Usage:  npm run pull:deliveries
 * Optional settings: REMOTE_URL, ADMIN_EMAIL, ADMIN_PASSWORD (defaults: the Render site and the demo admin account).
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const fs = require('fs');
const path = require('path');
const BASE = (process.env.REMOTE_URL || 'https://campusfoodshare.onrender.com').replace(/\/+$/, '');
const EMAIL = process.env.ADMIN_EMAIL || 'admin@campusfoodshare.org';
const PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

(async () => {
  console.log(`Connecting to ${BASE} (a sleeping free server can take up to a minute)…`);
  const si = await fetch(`${BASE}/api/auth/signin`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD, role: 'admin' }), signal: AbortSignal.timeout(90000) });
  const login = await si.json();
  if (!si.ok) throw new Error(`Admin sign-in failed: ${login.error || si.status}`);
  const res = await fetch(`${BASE}/api/system/deliveries?full=1`, { headers: { Authorization: `Bearer ${login.token}` }, signal: AbortSignal.timeout(90000) });
  const data = await res.json();
  if (!res.ok) throw new Error(`Could not read deliveries: ${data.error || res.status}`);
  const file = process.env.OUT_FILE || path.join(__dirname, '..', 'backend', 'data', 'deliveries.json');
  fs.writeFileSync(file, JSON.stringify({ note: `Copied from ${BASE} on ${new Date().toLocaleString()}. Run "npm run pull:deliveries" again to refresh.`, count: data.count, deliveries: data.deliveries }, null, 2), 'utf-8');
  console.log(`Saved ${data.count} deliveries to ${path.relative(process.cwd(), file) || file}`);
  // the complete register too: who donated, who signed up, who claimed
  const rr = await fetch(`${BASE}/api/admin/records`, { headers: { Authorization: `Bearer ${login.token}` }, signal: AbortSignal.timeout(90000) });
  if (rr.ok) {
    const records = await rr.json();
    const recordsFile = process.env.OUT_FILE ? `${process.env.OUT_FILE}.records.json` : path.join(__dirname, '..', 'backend', 'data', 'records.json');
    fs.writeFileSync(recordsFile, JSON.stringify({ note: `Records copied from ${BASE} on ${new Date().toLocaleString()}. Contains personal details: do not share.`, ...records }, null, 2), 'utf-8');
    console.log(`Saved ${records.donations.length} donations and ${records.people.length} people to ${path.relative(process.cwd(), recordsFile) || recordsFile}`);
  }
})().catch((e) => { console.error('Failed:', e.message); process.exit(1); });
