/* Records and certificates (admin), recurring surplus (donor), route planner (NGO, volunteer) and WhatsApp alerts (admin) */
(() => {
  const $id = (i) => document.getElementById(i);
  const token = () => { try { return localStorage.getItem('cf_token'); } catch (e) { return null; } };
  const when = (v) => (v ? new Date(v).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
  const digits = (p) => { const d = String(p || '').replace(/\D/g, ''); return d.length === 10 ? `91${d}` : d.replace(/^0(?=\d{10}$)/, '91'); };
  const failed = (r) => (r.data.details || [r.data.error || 'Something went wrong']).join(', ');

  /* ── navigation: these pages are now real, so they replace the "Soon" entries ── */
  const swap = (role, from, to) => { const i = NAV[role].findIndex((n) => n[0] === from); if (i >= 0) NAV[role][i] = to; };
  swap('admin', 'reports', ['records', 'Records & Certificates', 'award']);
  swap('admin', 'integrations', ['alerts', 'WhatsApp Alerts', 'message']);
  swap('donor', 'schedules', ['schedules', 'Recurring Surplus', 'calendar']);
  swap('ngo', 'routes', ['routes', 'Route Planner', 'route']);
  swap('volunteer', 'routes', ['routes', 'Route Planner', 'route']);
  ['schedules', 'routes', 'reports', 'integrations'].forEach((k) => delete SOON[k]);
  Object.assign(PAGE_SUB, { records: 'Who donated, who signed up, who delivered', alerts: 'Tell NGOs and volunteers on WhatsApp', schedules: 'Food you have left over regularly', routes: 'Pick up several in one trip' });
  STATIC_ROUTES.push('records', 'alerts', 'schedules', 'routes');
  ['records', 'alerts', 'schedules', 'routes'].forEach((v) => $id('views').insertAdjacentHTML('beforeend', `<section class="view" id="view-${v}"><div id="${v}Body"></div></section>`));

  /* ── records ── */
  const TABS = {
    donations: { label: '🍱 Donations', cols: [['recordNo', 'No.'], ['createdAt', 'When', when], ['donorName', 'Donor'], ['donorPhone', 'Phone'], ['food', 'Food'], ['meals', 'Meals'], ['kg', 'Kg'], ['pickupAddress', 'Pickup'], ['sentTo', 'Intended recipient'], ['claimedByNgo', 'Received by'], ['volunteer', 'Collector'], ['collectedAt', 'Collected', when], ['status', 'Status'], ['postedFrom', 'Posted from']] },
    people: { label: '👥 People', cols: [['recordNo', 'No.'], ['name', 'Name'], ['role', 'Role'], ['email', 'Email'], ['phone', 'Phone'], ['organization', 'Organisation'], ['approval', 'Approval'], ['signedUpAt', 'Signed up', when], ['lastSignInAt', 'Last sign-in', when], ['lastLocation', 'Last location'], ['lastLocationAt', 'Location time', when], ['demoAccount', 'Account', (v) => (v ? 'Demo' : 'Real')]] },
    requests: { label: '🆘 Food requests', cols: [['recordNo', 'No.'], ['createdAt', 'When', when], ['name', 'Name'], ['phone', 'Phone'], ['askedFor', 'Asked for'], ['address', 'Deliver to'], ['people', 'People'], ['sentBy', 'Sent by'], ['liveLocation', 'Live location'], ['note', 'Note'], ['status', 'Status'], ['acceptedBy', 'Accepted by'], ['helpedBy', 'Helped by']] },
    messages: { label: '✉️ Messages', cols: [['recordNo', 'No.'], ['createdAt', 'When', when], ['name', 'Name'], ['email', 'Email'], ['message', 'Message']] },
  };
  let rec = null, tab = 'donations', query = '', recTimer = null;
  function drawTable() {
    const t = TABS[tab];
    const q = query.toLowerCase();
    const rows = rec[tab].filter((r) => !q || Object.values(r).join(' ').toLowerCase().includes(q));
    $id('recTable').innerHTML = `<table class="data-table"><thead><tr>${t.cols.map((c) => `<th>${c[1]}</th>`).join('')}${tab === 'donations' ? '<th>All details</th><th>Certificate</th>' : ''}</tr></thead><tbody>${rows.map((r) => `<tr>${t.cols.map(([k, , f]) => `<td>${esc(f ? f(r[k]) : r[k])}</td>`).join('')}${tab === 'donations' ? `<td><button class="btn btn-ghost btn-sm" data-detail="${esc(r.recordNo)}">👁 View</button></td><td><button class="btn btn-ghost btn-sm" data-cert="${esc(r.recordNo)}">🏅 Print</button></td>` : ''}</tr>`).join('') || `<tr><td colspan="${t.cols.length + 2}">Nothing here yet. New records appear by themselves.</td></tr>`}</tbody></table>`;
  }
  function drawRecords() {
    const count = (role) => rec.people.filter((p) => p.role === role).length;
    const card = (e, n, l) => `<div class="kpi"><div class="k-top"><span>${l}</span><span>${e}</span></div><b>${n}</b></div>`;
    $id('recKpis').innerHTML = card('🍱', rec.donations.length, 'Donations') + card('🏪', count('donor'), 'Donors') + card('🏠', count('ngo'), 'NGOs') + card('🙋', count('volunteer'), 'Volunteers') + card('🆘', rec.requests.length, 'Food requests');
    document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('btn-primary', b.dataset.tab === tab));
    drawTable();
  }
  async function fetchRecords() {
    const r = await api('/api/admin/records');
    if (!r.ok) { if ($id('recTable')) $id('recTable').textContent = failed(r); return; }
    rec = r.data; if ($id('recKpis')) drawRecords();
  }
  function loadRecords() {
    $id('recordsBody').innerHTML = `<div class="kpi-grid" id="recKpis"></div>
      <div class="panel"><div class="action-row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">${Object.entries(TABS).map(([k, t]) => `<button class="btn" data-tab="${k}">${t.label}</button>`).join('')}
        <input class="input" id="recSearch" placeholder="Search name, phone, record number" style="max-width:280px" value="${esc(query)}" /><button class="btn btn-secondary" id="recCsv">⬇️ Download for Excel</button></div>
        <div id="recDetail"></div><div class="table-scroll" id="recTable">Loading…</div>
        <p class="muted" style="margin-top:10px">Stored permanently by the backend in backend/data/records.json. Contains personal details, so only the admin sees it.</p></div>`;
    $id('recSearch').addEventListener('input', (e) => { query = e.target.value; if (rec) drawTable(); });
    $id('recCsv').addEventListener('click', async () => {
      const res = await fetch((window.CFS_API || '').replace(/\/+$/, '') + `/api/admin/records/export?type=${tab}`, { headers: { Authorization: `Bearer ${token()}` } });
      if (!res.ok) return showToast('Could not download');
      const a = document.createElement('a'); a.href = URL.createObjectURL(await res.blob()); a.download = `campusfoodshare-${tab}.csv`; a.click(); URL.revokeObjectURL(a.href);
    });
    fetchRecords();
    clearInterval(recTimer);
    recTimer = setInterval(() => { if (currentRoute() === 'records') fetchRecords(); else clearInterval(recTimer); }, 8000);
  }
  const LABELS = { recordNo: 'Record number', id: 'Backend ID', createdAt: 'Posted at', postedFrom: 'Posted from', donorName: 'Donor', donorPhone: 'Donor phone', donorAccountId: 'Donor account', food: 'Food', foodType: 'Food type', meals: 'Meals', kg: 'Kg', notes: 'Notes', useBefore: 'Pickup deadline', foodSafetyConfirmed: 'Food safety confirmed', pickupAddress: 'Pickup address', pickupLat: 'Pickup latitude', pickupLng: 'Pickup longitude', sentTo: 'Sent to', ashramPhone: 'Ashram phone', ashramAddress: 'Ashram address', ashramContact: 'Ashram contact person', transport: 'Delivery by', driverPhone: 'Driver phone', plannedArrival: 'Expected arrival', status: 'Status', claimedByNgo: 'Claimed by', volunteer: 'Volunteer', volunteerPhone: 'Volunteer phone', volunteerAccountId: 'Volunteer account', claimedAt: 'Claimed at', collectedAt: 'Collected at', rating: 'Rating (out of 5)', ratingComment: 'Rating comment', deliveryStatus: 'Delivery status', distanceKm: 'Distance (km)' };
  function details(no) {
    const d = rec && rec.donations.find((x) => x.recordNo === no);
    if (!d) return;
    const times = ['createdAt', 'useBefore', 'plannedArrival', 'claimedAt', 'collectedAt'];
    $id('recDetail').innerHTML = `<div class="panel"><div class="panel-head"><h3>${esc(d.recordNo)} · ${esc(d.food)}</h3><button class="btn btn-ghost btn-sm" data-close-detail>Close</button></div><dl class="kv">${Object.entries(LABELS).map(([k, l]) => `<dt>${l}</dt><dd>${esc((times.includes(k) ? when(d[k]) : d[k]) || (d[k] === 0 ? 0 : '–'))}</dd>`).join('')}</dl></div>`;
    $id('recDetail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function certificate(no) {
    const d = rec && rec.donations.find((x) => x.recordNo === no);
    if (!d) return;
    const w = window.open('', '_blank');
    if (!w) return showToast('Allow pop-ups to print the certificate');
    w.document.write(`<!doctype html><title>Certificate ${esc(no)}</title><style>body{font-family:Georgia,serif;margin:0;padding:40px;color:#10281f}.c{border:10px double #1b7a52;padding:50px 40px;text-align:center}h1{font-size:40px;margin:10px 0;color:#0b3d2b}h2{font-size:30px;margin:18px 0;border-bottom:2px solid #c8973e;display:inline-block;padding:0 30px 6px}p{font-size:18px;line-height:1.7}small{color:#5d6f66}</style>
      <div class="c"><div style="font-size:46px">🏅</div><h1>Certificate of Appreciation</h1><p>This certificate is presented to</p><h2>${esc(d.donorName)}</h2>
      <p>for sharing <b>${esc(d.meals)} meals</b> (${esc(d.food)}) through CampusFoodShare${d.sentTo ? ` with <b>${esc(d.sentTo)}</b>` : ''}<br/>on ${esc(new Date(d.createdAt).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' }))}.</p>
      <p><small>Record ${esc(d.recordNo)} · Food waste reduction · SDG 2, 11 and 12</small></p></div><script>window.print()<\/script>`);
    w.document.close();
  }

  /* ── recurring surplus: the app reminds, the donor confirms the food is safe, then it is posted ── */
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  let schedules = [];
  const isDue = (s) => { const n = new Date(); const t = `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`; return s.days.includes(n.getDay()) && t >= s.time && (!s.lastPosted || new Date(s.lastPosted).toDateString() !== n.toDateString()); };
  async function drawSchedules() {
    const r = await api('/api/schedules');
    if (!r.ok) return;
    schedules = r.data.schedules;
    $id('schList').innerHTML = schedules.map((s) => `<div class="panel"><div class="panel-head"><div><h3>🍲 ${esc(s.foodTitle)} ${isDue(s) ? '<span class="badge badge-claimed">Due now</span>' : ''}</h3><p class="muted">📅 ${s.days.map((d) => DAYS[d]).join(', ')} · ⏰ ${esc(s.time)} · ${esc(s.quantityMeals)} meals · 📍 ${esc(s.location.address)}</p></div>
      <div class="action-row"><button class="btn btn-primary" data-sch-post="${esc(s.id)}">Post now</button><button class="btn btn-ghost" data-sch-del="${esc(s.id)}">Remove</button></div></div></div>`).join('') || '<div class="panel"><p class="muted">No schedules yet. Add the food you usually have left over.</p></div>';
  }
  function loadSchedules() {
    $id('schedulesBody').innerHTML = `<div class="panel"><h2>➕ New schedule</h2><form id="schForm">
        <div class="form-row"><div class="form-group"><label>🍲 Food</label><input class="input" id="schTitle" required maxlength="140" placeholder="e.g. Rice and dal" /></div><div class="form-group"><label>🍽️ Type</label><select class="input" id="schType"><option>Veg</option><option>Non-Veg</option><option>Vegan</option><option>Bakery</option></select></div></div>
        <div class="form-row"><div class="form-group"><label>⚖️ Meals</label><input class="input" id="schMeals" type="number" min="1" max="5000" value="30" required /></div><div class="form-group"><label>⏰ Time</label><input class="input" id="schTime" type="time" value="20:00" required /></div></div>
        <div class="form-group"><label>📅 Days</label><div class="action-row" style="gap:6px;flex-wrap:wrap">${DAYS.map((d, i) => `<label class="btn btn-ghost btn-sm"><input type="checkbox" name="schDay" value="${i}" ${i > 0 && i < 6 ? 'checked' : ''} /> ${d}</label>`).join('')}</div></div>
        <div class="form-group"><label>📍 Pickup place</label><input class="input" id="schWhere" required maxlength="140" value="${esc(currentUser.organization || '')}" /></div>
        <button class="btn btn-primary" type="submit">Save schedule</button></form></div><div id="schList"></div>`;
    $id('schForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await api('/api/schedules', { method: 'POST', body: { foodTitle: $id('schTitle').value, foodType: $id('schType').value, quantityMeals: Number($id('schMeals').value), time: $id('schTime').value, days: [...document.querySelectorAll('input[name="schDay"]:checked')].map((c) => Number(c.value)), location: { address: $id('schWhere').value, lat: ngoLocation.lat, lng: ngoLocation.lng } } });
      showToast(r.ok ? 'Schedule saved' : failed(r));
      if (r.ok) drawSchedules();
    });
    drawSchedules();
  }
  async function postSchedule(id) {
    const s = schedules.find((x) => x.id === id);
    if (!s || !(await confirmDialog({ title: 'Is this food fresh and safe?', message: `Post ${s.quantityMeals} meals of "${s.foodTitle}" now? Confirm it was cooked today, kept at a safe temperature, covered in clean containers, not spoiled, and allergens are labelled.`, confirmText: 'Yes, post it' }))) return;
    const r = await api('/api/listings', { method: 'POST', body: { foodTitle: s.foodTitle, foodType: s.foodType, quantityMeals: s.quantityMeals, donorName: currentUser.organization || currentUser.name, donorPhone: currentUser.phone || '', useBefore: new Date(Date.now() + 3 * 3600000).toISOString(), location: s.location, safetyChecklistConfirmed: true, checklistItems: ['temp_control', 'hygienic_containers', 'no_spoilage', 'allergen_labeled'] } });
    if (!r.ok) return showToast(failed(r));
    await api(`/api/schedules/${encodeURIComponent(id)}/posted`, { method: 'POST', body: {} });
    showToast('Posted. Everyone can see it now.');
    drawSchedules();
  }

  /* ── route planner: nearest stop first ── */
  const km = (a, b) => { const R = 6371, r = (x) => (x * Math.PI) / 180; const dl = r(b.lat - a.lat), dg = r(b.lng - a.lng); const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  let stops = [];
  async function loadRoutes() {
    $id('routesBody').innerHTML = '<div class="panel"><p class="muted">Finding pickups…</p></div>';
    const r = await api(`/api/listings?lat=${ngoLocation.lat}&lng=${ngoLocation.lng}`);
    if (!r.ok) { $id('routesBody').textContent = failed(r); return; }
    stops = r.data.listings.filter((l) => l.status === 'posted' || (l.status === 'claimed' && l.claimedBy && l.claimedBy.userId === currentUser.id));
    $id('routesBody').innerHTML = `<div class="panel"><h2>1. Tick the pickups</h2>${stops.map((l) => `<label class="match-opt"><input type="checkbox" name="stop" value="${esc(l.id)}" ${l.status === 'claimed' ? 'checked' : ''} /><span><strong>${esc(l.foodTitle)}</strong><small>📍 ${esc(l.location.address)} · ${l.distanceKm.toFixed(1)} km · ${esc(l.quantityMeals)} meals${l.status === 'claimed' ? ' · yours' : ''}</small></span></label>`).join('') || '<p class="muted">No pickups waiting right now.</p>'}
      <button class="btn btn-primary" id="planBtn" style="margin-top:12px">🗺️ 2. Plan my route</button></div><div id="planOut"></div>`;
    $id('planBtn').addEventListener('click', () => {
      let left = [...document.querySelectorAll('input[name="stop"]:checked')].map((c) => stops.find((s) => s.id === c.value));
      if (!left.length) return showToast('Tick at least one pickup');
      let here = { lat: ngoLocation.lat, lng: ngoLocation.lng }, total = 0;
      const order = [];
      while (left.length) {
        left.sort((a, b) => km(here, a.location) - km(here, b.location));
        const next = left.shift(); const d = km(here, next.location); total += d; order.push({ ...next, leg: d }); here = next.location;
      }
      const pts = order.map((s) => `${s.location.lat},${s.location.lng}`);
      const maps = `https://www.google.com/maps/dir/?api=1&origin=${ngoLocation.lat},${ngoLocation.lng}&destination=${pts[pts.length - 1]}${pts.length > 1 ? `&waypoints=${encodeURIComponent(pts.slice(0, -1).join('|'))}` : ''}`;
      $id('planOut').innerHTML = `<div class="panel"><h2>Your trip: ${order.length} stop${order.length > 1 ? 's' : ''}, about ${(total * 1.3).toFixed(1)} km by road</h2>${order.map((s, i) => `<p><b>${i + 1}.</b> ${esc(s.foodTitle)} · 📍 ${esc(s.location.address)} <span class="muted">(+${s.leg.toFixed(1)} km)</span></p>`).join('')}<a class="btn btn-primary" href="${maps}" target="_blank" rel="noopener">Open directions in Google Maps</a></div>`;
    });
  }

  /* ── WhatsApp alerts: a prepared message, sent by the admin with one tap each (no paid SMS service) ── */
  async function loadAlerts() {
    const [u, l] = await Promise.all([api('/api/admin/users'), api('/api/listings?status=posted')]);
    if (!u.ok || !l.ok) { $id('alertsBody').textContent = 'Could not load'; return; }
    const food = l.data.listings.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
    const text = food ? `CampusFoodShare: ${food.quantityMeals} meals of "${food.foodTitle}" are available at ${food.location.address}. Please claim: ${location.origin}/app/` : `CampusFoodShare: please check for surplus food: ${location.origin}/app/`;
    const people = u.data.users.filter((x) => ['ngo', 'volunteer'].includes(x.role) && x.phone && !x.suspended && x.approval !== 'pending' && x.approval !== 'rejected');
    $id('alertsBody').innerHTML = `<div class="panel"><h2>✉️ Message</h2><textarea class="input" id="alertText" rows="3">${esc(text)}</textarea><p class="muted">Tapping Send opens WhatsApp with this message ready. Nothing is sent automatically.</p></div>
      <div class="panel"><h2>👥 NGOs and volunteers (${people.length})</h2>${people.map((p) => `<div class="soon-row"><span>${p.role === 'ngo' ? '🏠' : '🙋'} ${esc(p.name)}<div class="meta">${esc(p.phone)}</div></span><button class="btn btn-primary btn-sm" data-wa="${esc(digits(p.phone))}">Send on WhatsApp</button></div>`).join('') || '<p class="muted">No one with a phone number yet.</p>'}</div>`;
  }

  // real time: the moment anything is saved, the open Records page updates
  let liveWait = null;
  try {
    new EventSource((window.CFS_API || '').replace(/\/+$/, '') + '/api/stream').addEventListener('update', () => {
      if (currentRoute() !== 'records') return;
      clearTimeout(liveWait); liveWait = setTimeout(fetchRecords, 400);
    });
  } catch (e) { /* the page still refreshes on a timer */ }

  const pages = { records: loadRecords, schedules: loadSchedules, routes: loadRoutes, alerts: loadAlerts };
  const original = loadRoute;
  window.loadRoute = function patched(route) { if (pages[route]) { loadNotifications(false); return pages[route](); } return original(route); };

  document.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-tab],[data-detail],[data-close-detail],[data-cert],[data-sch-post],[data-sch-del],[data-wa],[data-mydata]');
    if (!t) return;
    if (t.dataset.tab) { tab = t.dataset.tab; if (rec) drawRecords(); }
    else if (t.dataset.detail) details(t.dataset.detail);
    else if (t.dataset.closeDetail !== undefined) $id('recDetail').innerHTML = '';
    else if (t.dataset.cert) certificate(t.dataset.cert);
    else if (t.dataset.schPost) postSchedule(t.dataset.schPost);
    else if (t.dataset.schDel) { const r = await api(`/api/schedules/${encodeURIComponent(t.dataset.schDel)}`, { method: 'DELETE' }); showToast(r.ok ? 'Removed' : failed(r)); drawSchedules(); }
    else if (t.dataset.wa) window.open(`https://wa.me/${t.dataset.wa}?text=${encodeURIComponent($id('alertText').value)}`, '_blank', 'noopener');
    else if (t.dataset.mydata !== undefined) {
      const r = await api('/api/listings?scope=mine&includeExpired=true');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ profile: currentUser, listings: r.ok ? r.data.listings : [] }, null, 2)], { type: 'application/json' }));
      a.download = 'my-campusfoodshare-data.json'; a.click(); URL.revokeObjectURL(a.href);
    }
  });
})();
