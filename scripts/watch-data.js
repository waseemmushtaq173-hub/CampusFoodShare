/**
 * Keeps backend/data/ updated with what the live website has saved, every 5 seconds.
 *   npm run watch:data     (VS Code starts this by itself when the project folder is opened)
 */
const path = require('path');
const { startMirror } = require('../backend/src/records/mirror');

startMirror(path.join(__dirname, '..', 'backend', 'data'));
