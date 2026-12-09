/* Render replaces this file during its static-site build. For local static servers,
   point requests at the backend instead of the frontend's port. */
const configuredApi = String(window.CFS_API || '').trim();
const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
window.CFS_API = configuredApi || ((location.protocol === 'file:' || localHost) && location.port !== '3000'
  ? 'http://localhost:3000'
  : '');
