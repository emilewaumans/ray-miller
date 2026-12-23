(() => {
  const $ = id => document.getElementById(id);
  const base = RM.get(new URLSearchParams(location.search).get('preset'));
  const state = { ...(base ? base.colors : RM.get('sage').colors) };
  state.remote = state.remote || state.body;
  const name = base ? base.name : 'Custom';
  const lists = { body: RM.palette, tray: RM.palette, lining: RM.leather, remote: RM.palette };

  $('stage').innerHTML = RM.speakerSVG(state, { items: true });
  const svg = $('stage').firstElementChild;
  $('title').textContent = base ? `${base.name} (editable)` : 'Your design';
  $('price').textContent = RM.euro(RM.PRICE);
  document.title = `${name} - Customize - Ray-Miller`;

  function paint() {
    svg.style.setProperty('--rm-body', state.body);
    svg.style.setProperty('--rm-tray', state.tray);
    svg.style.setProperty('--rm-lining', state.lining);
    svg.style.setProperty('--rm-remote', state.remote);
    for (const part in lists) {
      $('n-' + part).textContent = state[part].toUpperCase();
      $('sw-' + part).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === state[part]));
    }
  }
  for (const part in lists) {
    $('sw-' + part).innerHTML = lists[part].map(c => `<button data-c="${c}" style="background:${c}" aria-label="${part} ${c}"></button>`).join('');
    $('sw-' + part).onclick = e => { const c = e.target.dataset.c; if (c) { state[part] = c; paint(); } };
  }
  paint();
  $('items').onchange = e => { svg.querySelector('.rm-items').style.display = e.target.checked ? '' : 'none'; };

  const item = () => ({ name: `${name} speaker + remote`, colors: { ...state }, price: RM.PRICE });
  $('add').onclick = () => RMCart.add(item());
  $('buy').onclick = () => { RMCart.add(item()); document.getElementById('order').click(); };

  RM.presets.filter(p => p !== base).slice(0, 3).forEach(p => {
    const a = document.createElement('a');
    a.className = 'card'; a.href = `customize.html?preset=${p.id}`;
    a.appendChild(RM.media(p));
    a.insertAdjacentHTML('beforeend', `<div class="meta"><div class="swatches">${Object.values(p.colors).map(c => `<span style="background:${c}"></span>`).join('')}</div><span>${p.name}</span><span class="price">${RM.euro(RM.PRICE)}</span></div>`);
    $('similar').appendChild(a);
  });
})();
