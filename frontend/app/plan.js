/* Detailed donation form: map, measured distance and vehicle planner (same behaviour as the website form) */
(() => {
  const $id = (i) => document.getElementById(i);
  if (!$id('p-custom-toggle') || !$id('p-pick-map') || typeof L === 'undefined') return;
  const FAR_KM = 10, CAMPUS = { lat: 12.9716, lng: 77.5946 };
  const VEH = { Bike: { icon: '🏍️', kg: 15, kmh: 30 }, Auto: { icon: '🛺', kg: 40, kmh: 25 }, Car: { icon: '🚗', kg: 60, kmh: 30 }, Van: { icon: '🚐', kg: 150, kmh: 28 }, 'Mini truck': { icon: '🚚', kg: 500, kmh: 25 } };
  const suggest = (kg) => Object.keys(VEH).find((k) => VEH[k].kg >= kg) || 'Mini truck';
  const kmB = (a, b) => { const R = 6371, r = (x) => (x * Math.PI) / 180; const dl = r(b.lat - a.lat), dg = r(b.lng - a.lng); const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const pad = (n) => String(n).padStart(2, '0');
  const localDT = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  let customPoint = null, picking = false, farFor = '';
  const orgs = {};

  const pickup = () => { const lat = parseFloat($id('pickupLat').value), lng = parseFloat($id('pickupLng').value); return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : CAMPUS; };
  const kg = () => (Number($id('quantityMeals').value) || 0) * 0.35;
  const customOn = () => $id('p-custom-toggle').checked;
  const mode = () => document.querySelector('input[name="p-tmode"]:checked').value;
  function measured() {
    if (customOn()) return customPoint ? { d: kmB(pickup(), customPoint), name: ($id('p-cf-name').value.trim() || 'The ashram'), p: customPoint } : null;
    const o = $id('targetOrg') && orgs[$id('targetOrg').value];
    return o && o.lat != null ? { d: kmB(pickup(), o), name: o.name, p: o } : null;
  }

  /* map */
  const pmap = L.map('p-pick-map', { scrollWheelZoom: false }).setView([CAMPUS.lat, CAMPUS.lng], 12);
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18, maxNativeZoom: 16, attribution: 'Tiles &copy; Esri' }).addTo(pmap);
  const pin = (e) => L.divIcon({ html: `<div class="pm-pin">${e}</div>`, className: '', iconSize: [38, 38], iconAnchor: [19, 19] });
  const mPick = L.marker([CAMPUS.lat, CAMPUS.lng], { icon: pin('🍲'), draggable: true }).addTo(pmap);
  let mTarget = null, mLine = null;
  function setPickup(lat, lng) {
    $id('pickupLat').value = Number(lat.toFixed(5)); $id('pickupLng').value = Number(lng.toFixed(5));
    $id('pickupLat').dispatchEvent(new Event('input', { bubbles: true }));
  }
  function setAshram(ll) {
    customPoint = { lat: Number(ll.lat.toFixed(5)), lng: Number(ll.lng.toFixed(5)) }; picking = false;
    $id('p-cf-geo').textContent = 'Ashram location set from the map.'; update();
  }
  pmap.on('click', (e) => (picking ? setAshram(e.latlng) : setPickup(e.latlng.lat, e.latlng.lng)));
  mPick.on('dragend', () => { const p = mPick.getLatLng(); setPickup(p.lat, p.lng); });
  if (window.ResizeObserver) new ResizeObserver(() => pmap.invalidateSize()).observe($id('p-pick-map'));

  function setVehicle(v) {
    $id('p-tv-type').value = v;
    $id('p-v-chips').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
    const w = $id('p-v-warn');
    if (kg() > VEH[v].kg) { w.hidden = false; w.textContent = `A ${v.toLowerCase()} carries about ${VEH[v].kg} kg and you have ${Math.round(kg())} kg. Choose ${suggest(kg())} or bigger.`; } else w.hidden = true;
  }
  function useVehicleMode() {
    const r = document.querySelector('input[name="p-tmode"][value="vehicle"]');
    if (!r.checked) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  function update() {
    const m = measured(), a = pickup(), box = $id('p-far');
    mPick.setLatLng([a.lat, a.lng]);
    if (mTarget) { pmap.removeLayer(mTarget); mTarget = null; }
    if (mLine) { pmap.removeLayer(mLine); mLine = null; }
    if (!m) { box.hidden = true; box.classList.remove('near'); farFor = ''; return; }
    if (m.p) {
      mTarget = L.marker([m.p.lat, m.p.lng], { icon: pin('🏠') }).addTo(pmap).bindTooltip(m.name);
      mLine = L.polyline([[a.lat, a.lng], [m.p.lat, m.p.lng]], { color: '#287b50', weight: 4, dashArray: '6 8' }).addTo(pmap);
      pmap.fitBounds(L.latLngBounds([[a.lat, a.lng], [m.p.lat, m.p.lng]]).pad(0.3), { maxZoom: 16 });
    }
    const v = suggest(kg()), far = m.d > FAR_KM, mins = Math.round(((m.d * 1.3) / VEH[v].kmh) * 60) + 10;
    box.hidden = false; box.classList.toggle('near', !far);
    box.innerHTML = far
      ? `<div class="far-ico">🚚</div><div><strong>${esc(m.name)} is ${m.d.toFixed(1)} km from your pickup.</strong><p>Too far for a volunteer on foot to carry ${Math.round(kg())} kg. Please arrange a vehicle. Suggested: <b>${VEH[v].icon} ${esc(v)}</b>, about ${mins} min including loading.</p></div>`
      : `<div class="far-ico">📍</div><div><strong>${esc(m.name)} is ${m.d.toFixed(1)} km from your pickup.</strong><p>About ${Math.round(((m.d * 1.3) / 25) * 60) + 5} min by road. A volunteer can collect it, or you can bring it yourself.</p></div>`;
    const key = ($id('targetOrg') && $id('targetOrg').value) || `custom:${customPoint && customPoint.lat}`;
    if (far && farFor !== key) {
      farFor = key; useVehicleMode(); setVehicle(v);
      if (!$id('p-tv-eta').value) $id('p-tv-eta').value = localDT(new Date(Date.now() + (mins + 20) * 60000));
    }
  }

  /* address search goes through our own backend (cached); if it fails the donor taps the ashram on the map */
  async function find() {
    const addr = $id('p-cf-address').value.trim(), st = $id('p-cf-geo');
    if (addr.length < 4) { st.textContent = 'Type the ashram address first.'; return; }
    st.textContent = 'Finding it on the map…'; customPoint = null;
    const r = await api('/api/geo/search?q=' + encodeURIComponent(addr));
    if (r.ok && r.data.found) { customPoint = { lat: r.data.lat, lng: r.data.lng }; st.textContent = `Found: ${r.data.label}.`; }
    else if (r.ok) st.textContent = 'We could not find that address. Add the area and city, or tap "Place it on the map".';
    else st.textContent = `${(r.data && r.data.error) || 'Map search is not reachable right now'}. Tap "Place it on the map" instead.`;
    update();
  }
  $id('p-cf-find').addEventListener('click', find);
  $id('p-cf-address').addEventListener('change', find);
  $id('p-cf-address').addEventListener('input', () => { customPoint = null; });
  $id('p-cf-pick').addEventListener('click', () => { picking = true; $id('p-cf-geo').textContent = 'Now tap the map where the ashram is.'; $id('p-pick-map').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  $id('p-custom-toggle').addEventListener('change', () => { if (customOn() && mode() === 'volunteer') useVehicleMode(); update(); });
  $id('p-v-chips').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setVehicle(b.dataset.v); });
  $id('quantityMeals').addEventListener('input', () => { setVehicle($id('p-tv-type').value); update(); });
  if ($id('targetOrg')) $id('targetOrg').addEventListener('change', update);
  const orig = window.updatePickupHint;
  if (typeof orig === 'function') window.updatePickupHint = function patched(...args) { const r = orig.apply(this, args); update(); return r; };
  api('/api/organizations').then((r) => { if (r.ok) { r.data.organizations.forEach((o) => { orgs[o.id] = { lat: o.lat, lng: o.lng, name: o.name }; }); update(); } });
  $id('p-v-chips').querySelector('[data-v="Mini truck"]').classList.add('on');

  /** Used by the form's submit: an error message, or an empty string when the delivery plan is fine. */
  window.planCheck = () => {
    const m = measured();
    if (customOn() && mode() === 'volunteer') return 'For an ashram that is not on the platform, please arrange a vehicle or choose "I will bring it".';
    if (m && m.d > FAR_KM && mode() === 'volunteer') return `${m.name} is ${m.d.toFixed(1)} km from your pickup. Please arrange a vehicle or choose "I will bring it".`;
    return '';
  };
  window.planCustom = () => (customPoint ? { lat: customPoint.lat, lng: customPoint.lng } : null);
})();
