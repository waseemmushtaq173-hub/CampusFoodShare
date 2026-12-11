/**
 * START-UP (what `npm start` runs):
 *  1. If a remote store is configured, load the saved data back (so a restart does not lose donations).
 *  2. Start the backend.
 *  3. On Render, keep the free server awake during the day so it does not fall asleep between visitors.
 */
const { DB_FILE_PATH, RECORDS_PATH } = require('./src/storage/db');
const remote = require('./src/storage/remote');
const path = require('path');
const { startMirror } = require('./src/records/mirror');

function keepAwake() {
  const url = process.env.RENDER_EXTERNAL_URL;
  if (!url || process.env.KEEP_AWAKE === 'off') return;
  const [from, to] = String(process.env.KEEP_AWAKE_HOURS || '8-22').split('-').map(Number);
  setInterval(() => {
    const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date()));
    if (hour >= from && hour < to) fetch(`${url}/api/meta`).catch(() => { /* the next ping will try again */ });
  }, 10 * 60 * 1000);
  console.log(`Keeping the server awake ${from}:00 to ${to}:00 India time (set KEEP_AWAKE=off to stop).`);
}

(async () => {
  await remote.restore({ db: DB_FILE_PATH, records: RECORDS_PATH });
  const app = require('./server');
  app.start();
  keepAwake();
  // on your own computer, also copy what the live website saves into backend/data/ as it happens (MIRROR=off to stop)
  const onRender = process.env.RENDER || process.env.RENDER_EXTERNAL_URL;
  if (!onRender && process.env.MIRROR !== 'off' && !process.argv.some((a) => a.startsWith('--mirror'))) startMirror(path.dirname(DB_FILE_PATH), '--mirror');
  const stop = async () => { await remote.flush(); process.exit(0); };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
})();
