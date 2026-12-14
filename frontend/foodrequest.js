/* Asking for a particular food, and answering. Used by both the public website and the platform.
   Person in need: any element with data-ask-food="<listing id>" opens the request form.
   Donor: a button appears at the bottom of the screen when someone asks for their food. */
(() => {
  const API = (window.CFS_API || '').replace(/\/+$/, '');
  const MINE = 'cf_food_requests';
  const SENDING = 'cf_food_sending';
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

  /* ── notifications: a pop-up, a short sound, and the phone/computer's own notification ── */
  const toasts = document.createElement('div');
  toasts.className = 'fr-toasts';
  document.body.append(toasts);
  let audio = null;
  /** Browsers only allow sound and notifications after the person has tapped something, so this runs on taps. */
  function allowAlerts() {
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch (e) { /* no sound */ }
    try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { /* not supported */ }
  }
  function beep() {
    if (!audio || audio.state !== 'running') return;
    [0, 0.18].forEach((at, i) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = i ? 1175 : 880; g.gain.value = 0.12;
      o.connect(g); g.connect(audio.destination);
      o.start(audio.currentTime + at); o.stop(audio.currentTime + at + 0.14);
    });
  }
  function notify(title, body, action) {
    const t = document.createElement('button');
    t.type = 'button'; t.className = 'fr-toast'; t.dataset.fr = action;
    t.innerHTML = `<b>${esc(title)}</b><span>${esc(body)}</span>`;
    toasts.append(t);
    setTimeout(() => t.remove(), 12000);
    beep();
    try {
      if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate([200, 80, 200]);
      if (document.hidden && window.Notification && Notification.permission === 'granted') {
        const n = new Notification(title, { body });
        n.onclick = () => { window.focus(); n.close(); };
      }
    } catch (e) { /* the pop-up on the page is enough */ }
  }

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
  const stateOf = (m) => (m.status === 'accepted' && m.delivery && m.delivery.status === 'on_the_way' ? 'on_the_way' : m.status);
  const STATE = {
    on_the_way: ['🛵', 'On the way now'], open: ['⏳', 'Waiting for the donor'], accepted: ['✅', 'Accepted: food will be sent'], delivered: ['✅', 'Food delivered'],
    declined: ['🙁', 'The donor could not send it'], expired: ['⌛', 'This request has ended'], cancelled: ['✖', 'Cancelled'],
  };
  let mine = [], incoming = [];
  function showMine() {
    open('My food requests', mine.map((m) => {
      const [ico, label] = STATE[stateOf(m)] || STATE.open;
      const t = m.transport;
      const how = t ? (t.mode === 'self' ? 'The donor is bringing it' : `By ${t.vehicleType}${t.driverName ? `, driver ${t.driverName}` : ''}`) : '';
      const phone = (t && t.driverPhone) || m.donorPhone;
      return `<div class="fr-card"><div class="fr-state s-${esc(stateOf(m))}">${ico} ${label}</div><b>${esc(m.foodTitle)}</b><span>from ${esc(m.donorName)}${how ? ` · ${esc(how)}` : ''}</span>
        <div class="fr-row">${m.trackUrl ? `<a class="fr-btn" href="${esc(m.trackUrl)}">🗺️ ${stateOf(m) === 'on_the_way' ? 'See live location' : 'Watch it on the map'}</a>` : ''}${phone ? `<a class="fr-btn soft" href="tel:${esc(tel(phone))}">📞 ${esc(phone)}</a>` : ''}</div></div>`;
    }).join('') + (mine.some((m) => m.status === 'open') ? '<p class="fr-small">The donor has not answered yet. This changes by itself when they accept.</p>' : '')
      || '<p>No requests yet.</p>');
    modal.querySelector('.fr-box').insertAdjacentHTML('beforeend', '<a class="fr-btn soft big" href="/requests.html">📋 Open Requests Dashboard</a>');
  }

  /* ── the donor ── */
  const WAYS = [['self', '🚶', 'I will bring it'], ['Bike', '🏍️', 'Bike'], ['Auto', '🛺', 'Auto'], ['Car', '🚗', 'Car'], ['Van', '🚐', 'Van']];
  function showIncoming() {
    open('People asking for your food', (incoming.map(incomingCard).join('') || '<p>Nobody is waiting right now.</p>') + '<a class="fr-btn soft big" href="/requests.html">📋 Open the dashboard</a>');
  }
  function incomingCard(q) {
    return `<div class="fr-card" data-req="${esc(q.id)}" data-listing="${esc(q.listingId)}">
        <b>🙋 ${esc(q.name)} · ${esc(q.people)} ${q.people === 1 ? 'person' : 'people'}</b>
        <span>wants “${esc(q.foodTitle)}” from ${esc(q.donorName)}</span>
        <span>📍 ${esc(q.address)} · ${esc(q.distanceKm)} km</span>${q.note ? `<span>💬 ${esc(q.note)}</span>` : ''}
        <a class="fr-btn soft" href="tel:${esc(tel(q.phone))}">📞 Call ${esc(q.phone)}</a>
        <p class="fr-q">How will you send it?</p>
        <div class="fr-ways">${WAYS.map(([v, ico, l]) => `<button type="button" data-way="${v}"><i>${ico}</i>${l}</button>`).join('')}</div>
        <div class="fr-driver" hidden><input name="driverName" placeholder="Driver name (optional)" maxlength="60" /><input name="driverPhone" placeholder="Driver phone (optional)" inputmode="tel" /><input name="vehicleNumber" placeholder="Vehicle number (optional)" maxlength="20" /></div>
        <p class="fr-err" hidden></p>
        <div class="fr-row"><button type="button" class="fr-btn" data-fr="send" disabled>✅ Accept and send</button><button type="button" class="fr-btn soft" data-fr="decline">Cannot send</button></div>
      </div>`;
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
    if (action === 'send') {
      const q = incoming.find((x) => x.id === card.dataset.req) || {};
      write(SENDING, [{ id: card.dataset.req, name: q.name, food: q.foodTitle, url: r.data.trackUrl, at: Date.now() }, ...read(SENDING)].slice(0, 5));
    }
    card.innerHTML = action === 'send'
      ? `<div class="fr-state s-accepted">🚚 ${esc(r.data.message)}</div><a class="fr-btn" href="${esc(r.data.trackUrl)}">🗺️ Start the delivery on the map</a>`
      : `<div class="fr-state">${esc(r.data.message)}</div>`;
    refresh();
  }

  const sending = () => read(SENDING).filter((s) => Date.now() - s.at < 6 * 3600000);
  function showSending() {
    open('Food you are sending', sending().map((s) => `<div class="fr-card"><b>🙋 ${esc(s.name)}</b><span>${esc(s.food)}</span><a class="fr-btn" href="${esc(s.url)}">🗺️ Start or follow the delivery</a></div>`).join('') || '<p>Nothing to deliver right now.</p>');
  }

  /* ── events ── */
  document.addEventListener('click', (e) => {
    allowAlerts();
    if (e.target.closest('.fr-toast')) e.target.closest('.fr-toast').remove();
    const ask = e.target.closest('[data-ask-food]');
    if (ask) {
      e.preventDefault();
      const lat = Number(ask.dataset.lat), lng = Number(ask.dataset.lng);
      return askForm(ask.dataset.askFood, ask.dataset.title || 'This food', ask.dataset.lat && Number.isFinite(lat) ? { lat, lng } : null);
    }
    const way = e.target.closest('[data-way]');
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
    else if (what === 'sending') showSending();
    else if (what === 'calls') location.href = '/app/#/requests';
    else answer(b, what);
  });
  modal.addEventListener('submit', (e) => { e.preventDefault(); submitAsk(e.target); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) close(); });

  /* ── "I need any food" calls, for signed-in donors, NGOs and volunteers (not the admin) ── */
  let role = null, general = 0;
  async function checkCalls() {
    let token = null; try { token = localStorage.getItem('cf_token'); } catch (e) { /* ignore */ }
    if (!token) { role = null; general = 0; return; }
    if (!role || role.token !== token) { const me = await api('/api/auth/me'); role = { token, name: me.ok ? me.data.user.role : '' }; }
    if (!['donor', 'ngo', 'volunteer'].includes(role.name)) { general = 0; return; }
    const r = await api('/api/requests');
    if (!r.ok) return;
    const open = r.data.requests.filter((q) => q.status === 'open');
    general = open.length;
    const told = read('cf_food_seen_calls');
    const fresh = open.filter((q) => !told.includes(q.id));
    if (fresh.length) {
      notify('🆘 Someone needs food', `${fresh[0].people} ${fresh[0].people === 1 ? 'person' : 'people'}, ${fresh[0].distanceKm.toFixed(1)} km away · tap to help`, 'calls');
      write('cf_food_seen_calls', [...fresh.map((q) => q.id), ...told].slice(0, 100));
    }
  }

  /* ── keep both sides up to date, and tell people the moment something changes ── */
  const SEEN_IN = 'cf_food_seen_incoming', SEEN_MINE = 'cf_food_seen_status';
  const seenStatus = () => { try { return JSON.parse(localStorage.getItem(SEEN_MINE) || '{}'); } catch (e) { return {}; } };
  async function refresh() {
    const own = read(MINE);
    await checkCalls();
    const [inc, got] = await Promise.all([
      api(`/api/food-requests/incoming?donations=${encodeURIComponent(donorKeys().join(','))}`),
      Promise.all(own.map((m) => api(`/api/food-requests/${encodeURIComponent(m.id)}?key=${encodeURIComponent(m.key)}`))),
    ]);
    const who = role ? role.name : '';
    // NGOs and volunteers can answer anyone, so their own request is not shown back to them as someone else asking
    if (inc.ok) incoming = inc.data.requests.filter((q) => !(['ngo', 'volunteer'].includes(who) && own.some((m) => m.id === q.id)));
    // "my request" status belongs to the person asking: not to someone signed in as a donor or admin
    const asking = !['donor', 'admin'].includes(who);
    mine = got.filter((r) => r.ok).map((r) => r.data.request);

    const told = read(SEEN_IN);
    const fresh = incoming.filter((q) => !told.includes(q.id));
    fresh.slice(0, 3).forEach((q) => notify(`🔔 ${q.name} is asking for food`, `${q.people} ${q.people === 1 ? 'person' : 'people'} · ${q.foodTitle} · tap to answer`, 'incoming'));
    if (fresh.length) write(SEEN_IN, [...fresh.map((q) => q.id), ...told].slice(0, 100));

    const seen = seenStatus();
    (asking ? mine : []).forEach((m) => {
      const now = stateOf(m);
      if (seen[m.id] && seen[m.id] !== now) {
        const [ico, label] = STATE[now] || STATE.open;
        const body = now === 'declined' ? `${m.donorName} cannot send ${m.foodTitle}. Please choose another food.` : `${m.foodTitle} from ${m.donorName} · tap to see`;
        notify(`${ico} ${label}`, body, 'mine');
      }
      seen[m.id] = now;
    });
    try { localStorage.setItem(SEEN_MINE, JSON.stringify(seen)); } catch (e) { /* ignore */ }

    // each button belongs to one kind of person, and is only shown on that person's own screens
    const route = (location.hash.match(/^#\/([\w-]+)/) || [])[1] || '';
    const inApp = location.pathname.startsWith('/app');
    const ownPage = /requests\.html$/.test(location.pathname); // the Requests Dashboard already lists everything itself
    const giving = !ownPage && who !== 'admin' && (who ? inApp && ['dashboard', 'requests'].includes(route) : !inApp || ['start', 'give'].includes(route));
    const needing = !ownPage && asking && (inApp ? ['need', 'track'].includes(route) || (!who && route === 'start') : !who);
    const latest = needing ? mine[0] : null;
    dock.innerHTML = !giving && !latest ? '' : (!giving ? '' : (incoming.length ? `<button type="button" class="fr-pill alert" data-fr="incoming">🔔 ${incoming.length} ${incoming.length === 1 ? 'person is' : 'people are'} asking for food</button>` : '')
      + (general ? `<button type="button" class="fr-pill alert" data-fr="calls">🆘 ${general} ${general === 1 ? 'call' : 'calls'} for food</button>` : '')
      + (sending().length ? '<button type="button" class="fr-pill" data-fr="sending">📦 Food you are sending</button>' : ''))
      + (latest ? `<button type="button" class="fr-pill" data-fr="mine">${(STATE[stateOf(latest)] || STATE.open).join(' ')}</button>` : '');
    document.dispatchEvent(new CustomEvent('cffood:update'));
  }
  window.CFFood = { api, donorKeys, incomingCard, waiting: () => incoming, sending: () => (role && role.name === 'admin' ? [] : sending()), esc, tel, STATE, stateOf, mine: () => mine, refresh };
  refresh();
  window.addEventListener('hashchange', refresh);
  // keeps checking in a background tab too, so the notification still arrives there
  setInterval(refresh, 5000);
})();
