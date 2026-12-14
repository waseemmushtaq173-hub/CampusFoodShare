/* The Requests Dashboard: one page for donors, people who need food, NGOs and volunteers. */
(() => {
  const F = window.CFFood;
  const { esc, tel, api } = F;
  const $ = (s) => document.querySelector(s);
  const KEY = 'cf_board_role';
  let role = 'donor', user = null, board = [], food = [], general = [], shown = '';
  try { role = new URLSearchParams(location.search).get('role') || localStorage.getItem(KEY) || role; } catch (e) { /* ignore */ }
  const isHelper = () => user && ['ngo', 'volunteer', 'admin'].includes(user.role) && user.approval !== 'pending';
  const isAdmin = () => user && user.role === 'admin';
  const givesFood = () => user && ['donor', 'ngo', 'volunteer', 'admin'].includes(user.role) && user.approval !== 'pending';
  const when = (v) => (v ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
  const signIn = (who) => `<a class="fr-btn" href="/app/?signin=1">🔑 Sign in as ${who}</a>`;
  const section = (title, body) => `<section><h2>${title}</h2><div class="rq-grid">${body}</div></section>`;
  const empty = (text) => `<div class="rq-empty">${text}</div>`;

  function doneCard(q) {
    const [ico, label] = q.onTheWay ? F.STATE.on_the_way : F.STATE[q.status] || F.STATE.open;
    return `<div class="fr-card"><div class="fr-state s-${esc(q.onTheWay ? 'on_the_way' : q.status)}">${ico} ${q.status === 'accepted' && !q.onTheWay ? 'Accepted' : label}</div>
      <b>🙋 ${esc(q.name)} · ${esc(q.people)} ${q.people === 1 ? 'person' : 'people'}</b><span>${esc(q.foodTitle)} · from ${esc(q.donorName)}</span>
      <span>📍 ${esc(q.address)}</span><span>Asked ${esc(when(q.createdAt))}${q.answeredAt ? ` · answered ${esc(when(q.answeredAt))}` : ''}</span>
      ${q.trackUrl ? `<a class="fr-btn" href="${esc(q.trackUrl)}">🗺️ ${q.status === 'delivered' ? 'See the delivery' : 'Start or follow the delivery'}</a>` : ''}</div>`;
  }
  function answering() {
    if (isAdmin()) {
      const own = board.filter((q) => q.status === 'open' && !q.readOnly);
      return '<div class="rq-note">You are signed in as admin, who keeps the records. To accept requests as a donor, switch to a donor login. <button type="button" class="fr-btn" data-switch>🔁 Sign in as donor</button></div>'
        + (own.length ? section(`🔔 For food you posted (${own.length})`, own.map(F.incomingCard).join('')) : '')
        + section(`🗂️ Record of all requests (${board.length})`, board.map(doneCard).join('') || empty('No requests yet.'));
    }
    const waiting = board.filter((q) => q.status === 'open');
    const done = board.filter((q) => q.status !== 'open');
    return section(`🔔 Waiting for your answer (${waiting.length})`, waiting.map(F.incomingCard).join('') || empty('Nobody is waiting right now. New requests appear here by themselves.'))
      + section(`✅ Already answered (${done.length})`, done.map(doneCard).join('') || empty('Nothing yet.'));
  }
  function askFood() {
    return section('🍲 Food you can ask for', food.map((l) => `<div class="fr-card"><b>${esc(l.foodTitle)}</b><span>${esc(l.donorName)} · ${esc(l.location.address)}</span><span>${esc(l.quantityMeals)} meals · pickup by ${esc(when(l.useBefore))}</span>
      <button type="button" class="fr-btn" data-ask-food="${esc(l.id)}" data-title="${esc(l.foodTitle)}">🙏 Request this food</button></div>`).join('') || empty('No food is listed right now.'));
  }
  function myRequests() {
    const list = F.mine();
    return section(`📨 My requests (${list.length})`, list.map((m) => {
      const state = F.stateOf(m), [ico, label] = F.STATE[state] || F.STATE.open, t = m.transport, phone = (t && t.driverPhone) || m.donorPhone;
      return `<div class="fr-card"><div class="fr-state s-${esc(state)}">${ico} ${label}</div><b>${esc(m.foodTitle)}</b><span>from ${esc(m.donorName)}</span>
        ${t ? `<span>🚚 ${t.mode === 'self' ? 'The donor is bringing it' : `By ${esc(t.vehicleType)}${t.driverName ? `, driver ${esc(t.driverName)}` : ''}`}</span>` : ''}
        ${m.trackUrl ? `<a class="fr-btn" href="${esc(m.trackUrl)}">🗺️ See live location</a>` : ''}${phone ? `<a class="fr-btn soft" href="tel:${esc(tel(phone))}">📞 ${esc(phone)}</a>` : ''}</div>`;
    }).join('') || empty('You have not asked for any food yet. Choose some below.'));
  }
  function generalRequests() {
    return section(`🆘 People who need any food (${general.length})`, general.map((q) => `<div class="fr-card"><b>🙋 ${esc(q.name || 'Someone')} · ${esc(q.people)} ${q.people === 1 ? 'person' : 'people'}</b>
      <span>📍 ${esc(q.distanceKm)} km away${q.note ? ` · ${esc(q.note)}` : ''}</span>${q.phone ? `<a class="fr-btn soft" href="tel:${esc(tel(q.phone))}">📞 ${esc(q.phone)}</a>` : ''}
      ${q.status === 'open' && !isAdmin() ? `<button type="button" class="fr-btn" data-help-any="${esc(q.id)}">🤝 I will help</button>` : q.status === 'open' ? '<div class="fr-state">⏳ Waiting</div>' : '<div class="fr-state s-accepted">✅ Someone is helping</div>'}</div>`).join('') || empty('No open calls for help.'));
  }

  function render(force) {
    document.querySelectorAll('[data-role]').forEach((b) => b.classList.toggle('on', b.dataset.role === role));
    const count = { donor: board.filter((q) => q.status === 'open' && !q.readOnly).length, needy: F.mine().length, ngo: isHelper() ? board.filter((q) => q.status === 'open').length + general.length : 0 };
    count.volunteer = count.ngo;
    document.querySelectorAll('[data-role] em').forEach((el) => { const n = count[el.parentElement.dataset.role]; el.textContent = n; el.hidden = !n; });
    $('#rqWho').innerHTML = user ? `Signed in as <b>${esc(user.name)}</b> (${esc(user.role)})${user.approval === 'pending' ? ' · waiting for admin approval' : ''}` : '';
    let html = '';
    if (role === 'needy') html = myRequests() + askFood();
    else if (role === 'donor') {
      const linked = F.donorKeys().length;
      html = (!user && !linked ? `<div class="rq-note">To see requests for your food: open this page on the same phone or laptop you donated from, or ${signIn('donor')}</div>` : '') + answering() + (givesFood() ? generalRequests() : '');
    } else if (!isHelper()) {
      html = `<div class="rq-note">Sign in to see who needs food and to answer them. ${signIn(role === 'ngo' ? 'NGO' : 'volunteer')}</div>` + (role === 'ngo' ? myRequests() + askFood() : '');
    } else html = answering() + generalRequests() + (role === 'ngo' ? myRequests() + askFood() : '');
    if (!force && html === shown) return;
    // keep what the person has already picked or typed while the list refreshes
    const kept = [...document.querySelectorAll('#rqBody [data-req]')].map((c) => ({ id: c.dataset.req, way: (c.querySelector('[data-way].on') || { dataset: {} }).dataset.way, values: [...c.querySelectorAll('input')].map((i) => i.value) }));
    const focused = document.activeElement && document.activeElement.closest('#rqBody [data-req]') ? document.activeElement : null;
    if (focused && focused.tagName === 'INPUT') return;
    shown = html;
    $('#rqBody').innerHTML = html;
    kept.forEach((k) => {
      const card = document.querySelector(`#rqBody [data-req="${k.id}"]`);
      if (!card) return;
      if (k.way) card.querySelector(`[data-way="${k.way}"]`).click();
      card.querySelectorAll('input').forEach((i, n) => { i.value = k.values[n] || ''; });
    });
  }

  async function load() {
    let token = null; try { token = localStorage.getItem('cf_token'); } catch (e) { /* ignore */ }
    const [me, b, l] = await Promise.all([token ? api('/api/auth/me') : { ok: false }, api(`/api/food-requests/board?donations=${encodeURIComponent(F.donorKeys().join(','))}`), api('/api/listings?status=posted')]);
    user = me.ok ? me.data.user : null;
    if (b.ok) board = b.data.requests;
    if (l.ok) food = l.data.listings.filter((x) => Date.parse(x.useBefore) > Date.now());
    if (givesFood()) { const g = await api('/api/requests'); general = g.ok ? g.data.requests : []; } else general = [];
    render();
  }
  document.addEventListener('click', async (e) => {
    if (e.target.closest('[data-switch]')) { try { localStorage.removeItem('cf_token'); } catch (err) { /* ignore */ } location.href = '/app/?signin=1'; return; }
    const r = e.target.closest('[data-role]');
    if (r) { role = r.dataset.role; try { localStorage.setItem(KEY, role); } catch (err) { /* ignore */ } render(true); return; }
    const h = e.target.closest('[data-help-any]');
    if (h) { h.disabled = true; const out = await api(`/api/requests/${encodeURIComponent(h.dataset.helpAny)}/accept`, {}); if (!out.ok) alert(out.data.error || 'Could not accept'); load(); }
  });
  document.addEventListener('cffood:update', load);
  load();
})();
