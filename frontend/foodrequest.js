/* Asking for a particular food, and answering. Used by both the public website and the platform.
   Person in need: any element with data-ask-food="<listing id>" opens the request form.
   Donor: a button appears at the bottom of the screen when someone asks for their food. */
(() => {
  const API = (window.CFS_API || '').replace(/\/+$/, '');
  const MINE = 'cf_food_requests';
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private browsing */ } };
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tel = (n) => String(n || '').replace(/[^\d+]/g, '');
  async function api(path, body) {
    const headers = { 'Content-Type': 'application/json' };
    let t = null; try { t = localStorage.getItem('cf_token'); } catch (e) { /* ignore */ }
    if (t) headers.Authorization = `Bearer ${t}`;
    try {
      const r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined });
      return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
    } catch (e) { return { ok: false, status: 0, data: { error: 'Cannot reach the server. Please check your internet.' } }; }
  }
  const donorKeys = () => read('cf_site_donations').filter((d) => d.id && d.token).map((d) => `${d.id}.${d.token}`);
  const donorToken = (listingId) => (read('cf_site_donations').find((d) => d.id === listingId) || {}).token;

  const dock = document.createElement('div');
  dock.className = 'fr-dock';
  const modal = document.createElement('div');
  modal.className = 'fr-modal';
  modal.hidden = true;
  document.body.append(dock, modal);
  const close = () => { modal.hidden = true; modal.innerHTML = ''; };
  const open = (title, html) => {
    modal.innerHTML = `<div class="fr-box" role="dialog" aria-label="${esc(title)}"><div class="fr-head"><h3>${esc(title)}</h3><button type="button" class="fr-x" data-fr="close" aria-label="Close">✕</button></div>${html}</div>`;
    modal.hidden = false;
  };

  /* ── the person in need ── */
  let point = null;
  function locate() {
    const el = modal.querySelector('.fr-loc');
    if (!navigator.geolocation) { el.textContent = '📍 Location is not available. Please write your address clearly.'; return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { point = { lat: p.coords.latitude, lng: p.coords.longitude }; if (el.isConnected) { el.textContent = '📍 Your location is added'; el.classList.add('ok'); } },
      () => { if (el.isConnected) el.textContent = '📍 Location is off, so the map will show an approximate spot. Please write your address clearly.'; },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }
  function askForm(id, title, fallback) {
    point = fallback;
    open('Request this food', `<p class="fr-food">🍲 ${esc(title)}</p>
      <form class="fr-form" data-id="${esc(id)}" data-title="${esc(title)}">
        <label>Your name<input name="name" required minlength="2" maxlength="60" autocomplete="name" /></label>
        <label>Phone number<input name="phone" required inputmode="tel" autocomplete="tel" placeholder="+91" /></label>
        <label>Where should the food come?<input name="address" required minlength="3" maxlength="140" placeholder="House, street, landmark" /></label>
        <label>How many people?<select name="people"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option><option>10</option><option>20</option></select></label>
        <label>Message (optional)<input name="note" maxlength="140" placeholder="For example: two children" /></label>
        <p class="fr-loc">📍 Finding your location…</p>
        <p class="fr-err" hidden></p>
        <button class="fr-btn big" type="submit">🙏 Send request to donor</button>
        <p class="fr-small">Only the donor and our helpers see your name, phone and address.</p>
      </form>`);
    locate();
  }
  async function submitAsk(form) {
    const btn = form.querySelector('button[type=submit]'), err = form.querySelector('.fr-err');
    btn.disabled = true; err.hidden = true;
    const body = Object.fromEntries(new FormData(form));
    const at = point || { lat: 12.9716, lng: 77.5946 };
    const r = await api(`/api/listings/${encodeURIComponent(form.dataset.id)}/request`, { ...body, people: Number(body.people), lat: at.lat, lng: at.lng });
    btn.disabled = false;
    if (!r.ok) { err.textContent = r.data.error || 'Could not send. Please try again.'; err.hidden = false; return; }
    write(MINE, [{ id: r.data.id, key: r.data.key, title: form.dataset.title }, ...read(MINE)].slice(0, 5));
    open('Request sent', `<div class="fr-big">✅</div><p class="fr-center"><b>The donor has been told.</b><br>When they send the food, you will see it here and can watch it come on a map.</p><button type="button" class="fr-btn big" data-fr="mine">See my request</button>`);
    refresh();
  }
  const STATE = {
    open: ['⏳', 'Waiting for the donor'], accepted: ['🚚', 'Food is coming to you'], delivered: ['✅', 'Food delivered'],
    declined: ['🙁', 'The donor could not send it'], expired: ['⌛', 'This request has ended'], cancelled: ['✖', 'Cancelled'],
  };
  let mine = [], incoming = [];
  function showMine() {
    open('My food requests', mine.map((m) => {
      const [ico, label] = STATE[m.status] || STATE.open;
      const t = m.transport;
      const how = t ? (t.mode === 'self' ? 'The donor is bringing it' : `By ${t.vehicleType}${t.driverName ? `, driver ${t.driverName}` : ''}`) : '';
      const phone = (t && t.driverPhone) || m.donorPhone;
      return `<div class="fr-card"><div class="fr-state s-${esc(m.status)}">${ico} ${label}</div><b>${esc(m.foodTitle)}</b><span>from ${esc(m.donorName)}${how ? ` · ${esc(how)}` : ''}</span>
        <div class="fr-row">${m.trackUrl ? `<a class="fr-btn" href="${esc(m.trackUrl)}">🗺️ Watch it on the map</a>` : ''}${phone ? `<a class="fr-btn soft" href="tel:${esc(tel(phone))}">📞 ${esc(phone)}</a>` : ''}</div></div>`;
    }).join('') || '<p>No requests yet.</p>');
  }

  /* ── the donor ── */
  const WAYS = [['self', '🚶', 'I will bring it'], ['Bike', '🏍️', 'Bike'], ['Auto', '🛺', 'Auto'], ['Car', '🚗', 'Car'], ['Van', '🚐', 'Van']];
  function showIncoming() {
    open('People asking for your food', incoming.map((q) => `<div class="fr-card" data-req="${esc(q.id)}" data-listing="${esc(q.listingId)}">
        <b>🙋 ${esc(q.name)} · ${esc(q.people)} ${q.people === 1 ? 'person' : 'people'}</b>
        <span>wants “${esc(q.foodTitle)}” from ${esc(q.donorName)}</span>
        <span>📍 ${esc(q.address)} · ${esc(q.distanceKm)} km</span>${q.note ? `<span>💬 ${esc(q.note)}</span>` : ''}
        <a class="fr-btn soft" href="tel:${esc(tel(q.phone))}">📞 Call ${esc(q.phone)}</a>
        <p class="fr-q">How will you send it?</p>
        <div class="fr-ways">${WAYS.map(([v, ico, l]) => `<button type="button" data-way="${v}"><i>${ico}</i>${l}</button>`).join('')}</div>
        <div class="fr-driver" hidden><input name="driverName" placeholder="Driver name (optional)" maxlength="60" /><input name="driverPhone" placeholder="Driver phone (optional)" inputmode="tel" /><input name="vehicleNumber" placeholder="Vehicle number (optional)" maxlength="20" /></div>
        <p class="fr-err" hidden></p>
        <div class="fr-row"><button type="button" class="fr-btn" data-fr="send" disabled>✅ Send food</button><button type="button" class="fr-btn soft" data-fr="decline">Cannot send</button></div>
      </div>`).join('') || '<p>Nobody is waiting right now.</p>');
  }
  async function answer(btn, action) {
    const card = btn.closest('[data-req]'), err = card.querySelector('.fr-err');
    const body = { donorToken: donorToken(card.dataset.listing) };
    if (action === 'send') {
      const way = card.querySelector('[data-way].on').dataset.way;
      const val = (n) => card.querySelector(`[name=${n}]`).value.trim();
      body.transport = way === 'self' ? { mode: 'self' } : { mode: 'vehicle', vehicleType: way, driverName: val('driverName'), driverPhone: val('driverPhone'), vehicleNumber: val('vehicleNumber') };
    }
    btn.disabled = true; err.hidden = true;
    const r = await api(`/api/food-requests/${encodeURIComponent(card.dataset.req)}/${action}`, body);
    if (!r.ok) { err.textContent = r.data.error || 'Something went wrong'; err.hidden = false; btn.disabled = false; return; }
    card.innerHTML = action === 'send'
      ? `<div class="fr-state s-accepted">🚚 ${esc(r.data.message)}</div><a class="fr-btn" href="${esc(r.data.trackUrl)}">🗺️ Start the delivery on the map</a>`
      : `<div class="fr-state">${esc(r.data.message)}</div>`;
    refresh();
  }

  /* ── events ── */
  document.addEventListener('click', (e) => {
    const ask = e.target.closest('[data-ask-food]');
    if (ask) {
      e.preventDefault();
      const lat = Number(ask.dataset.lat), lng = Number(ask.dataset.lng);
      return askForm(ask.dataset.askFood, ask.dataset.title || 'This food', ask.dataset.lat && Number.isFinite(lat) ? { lat, lng } : null);
    }
    const way = e.target.closest('.fr-modal [data-way]');
    if (way) {
      const card = way.closest('[data-req]');
      card.querySelectorAll('[data-way]').forEach((b) => b.classList.toggle('on', b === way));
      card.querySelector('.fr-driver').hidden = way.dataset.way === 'self';
      card.querySelector('[data-fr=send]').disabled = false;
      return;
    }
    const b = e.target.closest('[data-fr]');
    if (!b) { if (e.target === modal) close(); return; }
    const what = b.dataset.fr;
    if (what === 'close') close();
    else if (what === 'mine') showMine();
    else if (what === 'incoming') showIncoming();
    else answer(b, what);
  });
  modal.addEventListener('submit', (e) => { e.preventDefault(); submitAsk(e.target); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) close(); });

  /* ── keep both sides up to date ── */
  let known = 0;
  async function refresh() {
    const [inc, own] = await Promise.all([
      api(`/api/food-requests/incoming?donations=${encodeURIComponent(donorKeys().join(','))}`),
      Promise.all(read(MINE).map((m) => api(`/api/food-requests/${encodeURIComponent(m.id)}?key=${encodeURIComponent(m.key)}`))),
    ]);
    if (inc.ok) incoming = inc.data.requests;
    mine = own.filter((r) => r.ok).map((r) => r.data.request);
    const latest = mine[0];
    dock.innerHTML = (incoming.length ? `<button type="button" class="fr-pill alert" data-fr="incoming">🔔 ${incoming.length} ${incoming.length === 1 ? 'person is' : 'people are'} asking for food</button>` : '')
      + (latest ? `<button type="button" class="fr-pill" data-fr="mine">${(STATE[latest.status] || STATE.open).join(' ')}</button>` : '');
    if (incoming.length > known && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(200);
    known = incoming.length;
  }
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, 8000);
})();
