/**
 * KEEPING DATA ACROSS RESTARTS
 * Render's free plan wipes the server's files every time it sleeps, restarts or redeploys. If these two settings exist, the
 * backend also saves its data to an outside store (a free Upstash Redis database) and loads it back when it starts:
 *   UPSTASH_REDIS_REST_URL     UPSTASH_REDIS_REST_TOKEN
 * Without them nothing changes: data lives in backend/data/ on the machine that runs the backend.
 */
const fs = require('fs');
const path = require('path');

const BASE = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || '';
const KEYS = { db: 'campusfoodshare:db', records: 'campusfoodshare:records' };
const enabled = () => !!(BASE && TOKEN);

async function call(route, body) {
  const res = await fetch(BASE + route, { method: body === undefined ? 'GET' : 'POST', headers: { Authorization: `Bearer ${TOKEN}` }, body, signal: AbortSignal.timeout(20000) });
  if (!res.ok) {
    // say why, using only the store's short error code: never the token, never any saved data
    const body = (await res.text().catch(() => '')).split(TOKEN).join('***');
    const why = (body.match(/(NOPERM|WRONGPASS|Unauthorized|max [a-z ]*limit)[A-Za-z ']{0,70}/i) || [])[0];
    throw new Error(`remote store answered ${res.status}${why ? ` (${why.trim()})` : ''}`);
  }
  return res.json();
}

/** Called once at start-up: puts the saved data back into the local files. files = { db: path, records: path } */
async function restore(files) {
  if (!enabled()) return false;
  let restored = 0;
  for (const [name, file] of Object.entries(files)) {
    try {
      const saved = (await call(`/get/${KEYS[name]}`)).result;
      if (!saved) continue;
      JSON.parse(saved);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, saved, 'utf-8');
      restored += 1;
    } catch (e) { console.error(`Could not restore ${name} from the remote store: ${e.message}`); }
  }
  state.restored = restored > 0;
  console.log(restored ? `Restored ${restored} saved data file(s) from the remote store.` : 'Remote store is connected and empty: starting fresh.');
  return restored > 0;
}

let timer = null, watched = null;
const sent = {};
const state = { lastSaved: null, lastError: null, restored: false };
const status = () => ({ enabled: enabled(), ...state });
async function push() {
  for (const [name, file] of Object.entries(watched || {})) {
    try {
      const text = fs.readFileSync(file, 'utf-8');
      if (text === sent[name]) continue;
      await call(`/set/${KEYS[name]}`, text);
      sent[name] = text;
      state.lastSaved = new Date().toISOString(); state.lastError = null;
    } catch (e) { state.lastError = e.message; console.error(`Could not save ${name} to the remote store: ${e.message}`); }
  }
}
/** Called after every save: sends the files shortly afterwards (one request even if many saves happen together). */
function schedulePush(files) {
  if (!enabled()) return;
  watched = files;
  clearTimeout(timer);
  timer = setTimeout(push, 1500);
}
/** Sends anything still waiting, for example when the server is told to stop. */
async function flush() { clearTimeout(timer); if (enabled()) await push(); }

module.exports = { enabled, restore, schedulePush, flush, status };
