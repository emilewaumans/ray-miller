(() => {
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search), base = RM.get(query.get('preset'));
  // without a preset every part starts grey, until the visitor picks its color
  const state = { ...(base ? base.colors : { body: 'grey', tray: 'grey', lining: 'grey', remote: 'grey' }) };
  state.remote = state.remote || state.body;
  const name = base ? base.name : 'Custom';
  const lists = { body: RM.palette, tray: RM.palette, lining: RM.leather, remote: RM.palette };

  $('stage').innerHTML = RM.layers(state, { items: true, sizes: '(max-width: 800px) 100vw, 560px' });
  const stack = $('stage').firstElementChild;
  $('title').textContent = base ? `${base.name} (editable)` : 'Your design';
  document.title = `${name} - Customize - Ray-Miller`;

  // what gets shown and ordered; the tray colors stay in state, so they are back when the tray is switched on again
  const design = () => $('has-tray').checked ? { ...state } : { ...state, tray: null, lining: null };
  $('has-tray').checked = query.get('tray') !== '0';
  $('has-tray').onchange = $('items').onchange = () => paint();

  function paint() {
    const tray = $('has-tray').checked, colors = design();
    RM.paintLayers(stack, colors);
    stack.lastElementChild.hidden = !tray || !$('items').checked;
    $('tray-parts').hidden = !tray; $('no-tray').hidden = tray; $('tray-status').textContent = tray ? 'Included' : 'Not included';
    $('price').textContent = RM.euro(RM.price(colors));
    for (const part in lists) {
      $('n-' + part).textContent = state[part] === 'grey' ? 'Choose a color' : state[part].toUpperCase();
      $('sw-' + part).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === state[part]));
    }
    $('buy').disabled = $('add').disabled = Object.values(colors).includes('grey'); // grey can't be ordered
  }
  for (const part in lists) {
    $('sw-' + part).innerHTML = lists[part].map(c => `<button data-c="${c}" style="background:${c}" aria-label="${part} ${c}"></button>`).join('');
    $('sw-' + part).onclick = e => { const c = e.target.dataset.c; if (c) { state[part] = c; paint(); } };
  }
  paint();

  const item = () => { const colors = design(); return { name: `${name} speaker${colors.tray ? ' + tray' : ''} + remote`, colors }; };
  $('add').onclick = () => RMCart.add(item());
  $('buy').onclick = () => { RMCart.add(item()); document.getElementById('order').click(); };

  RM.presets.filter(p => p !== base).slice(0, 3).forEach(p => {
    const a = document.createElement('a');
    a.className = 'card'; a.href = `customize.html?preset=${p.id}`;
    a.appendChild(RM.media(p));
    a.insertAdjacentHTML('beforeend', `<div class="meta"><div class="swatches">${Object.values(p.colors).map(c => `<span style="background:${c}"></span>`).join('')}</div><span>${p.name}</span><span class="price">${RM.euro(RM.price(p.colors))}</span></div>`);
    $('similar').appendChild(a);
  });
})();
