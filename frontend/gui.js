/* Picture-first controls: turn dropdowns into big cards and add quick-tap buttons. The original inputs stay as the source of truth. */
(() => {
  const fire = (el) => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };

  /** A <select> becomes a row of big picture cards. */
  function cardify(sel, icons) {
    const wrap = document.createElement('div');
    wrap.className = 'gui-cards';
    const sync = () => wrap.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === sel.value));
    [...sel.options].filter((o) => o.value).forEach((o) => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.v = o.value;
      b.innerHTML = `<span>${icons[o.value] || '•'}</span>${o.textContent}`;
      b.addEventListener('click', () => { sel.value = o.value; fire(sel); sync(); });
      wrap.appendChild(b);
    });
    sel.classList.add('gui-hidden');
    sel.removeAttribute('required');
    sel.parentNode.insertBefore(wrap, sel);
    sel.addEventListener('change', sync);
    if (sel.form) sel.form.addEventListener('reset', () => setTimeout(sync, 0));
    sync();
    return wrap;
  }

  /** A row of quick-tap buttons. items: [{ label, active(), run() }]; refreshes when any watched input changes. */
  function chips(container, items, watch = []) {
    container.classList.add('gui-chips');
    const draw = () => {
      container.innerHTML = '';
      items.forEach((it) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = it.label;
        if (it.active && it.active()) b.classList.add('on');
        b.addEventListener('click', () => { it.run(); draw(); });
        container.appendChild(b);
      });
    };
    watch.forEach((w) => { w.addEventListener('input', draw); w.addEventListener('change', draw); });
    draw();
    return { refresh: draw };
  }

  /** Keeps the highlighted radio card in step (CSS :has does the same where supported). */
  document.addEventListener('change', (e) => {
    if (!e.target.matches || !e.target.matches('.mode-card input')) return;
    document.querySelectorAll(`.mode-card input[name="${e.target.name}"]`).forEach((i) => i.closest('.mode-card').classList.toggle('on', i.checked));
  });

  window.CFGUI = { cardify, chips, fire };

  /* the platform's Detailed Form gets the same treatment automatically */
  document.addEventListener('DOMContentLoaded', () => {
    const hours = document.getElementById('hoursValid'), type = document.getElementById('foodType'), qty = document.getElementById('quantityMeals');
    if (!hours || !type || !qty) return;
    cardify(type, { Veg: '🍛', 'Non-Veg': '🍗', Vegan: '🥗', Bakery: '🥖' });
    cardify(hours, { '1.5': '⏳', '2.5': '🕑', '4': '🕓' });
    const row = document.createElement('div');
    qty.parentNode.appendChild(row);
    chips(row, [20, 50, 100, 200, 500].map((n) => ({ label: `${n} meals`, active: () => Number(qty.value) === n, run: () => { qty.value = n; fire(qty); } })), [qty]);
  });
})();
