// Cart drawer shared by all pages. Demo only: stored in localStorage, "order" just clears it.
(() => {
  const KEY = 'rm-cart';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  let items = load();
  const save = () => { localStorage.setItem(KEY, JSON.stringify(items)); render(); };

  document.body.insertAdjacentHTML('beforeend', `
    <div class="scrim" id="scrim"></div>
    <aside class="drawer" id="drawer" aria-label="Cart" aria-hidden="true">
      <div class="drawer-head"><strong>Cart</strong><button class="link" id="cart-close">Close ✕</button></div>
      <div class="drawer-body" id="cart-body"></div>
      <div class="drawer-foot">
        <div class="total"><span>Total</span><strong id="cart-total"></strong></div>
        <button class="btn solid" id="order">Order <i></i></button>
        <p class="fine">Demo shop: nothing is charged or stored.</p>
      </div>
    </aside>
    <div class="thanks" id="thanks"><div><h2>Thank you!</h2><p>This is a demo, so no speaker is on its way, but your design would be.</p><a class="btn solid" href="shop.html">Back to shop <i></i></a></div></div>`);

  const $ = id => document.getElementById(id);
  const open = v => { $('drawer').classList.toggle('open', v); $('scrim').classList.toggle('open', v); $('drawer').setAttribute('aria-hidden', !v); document.documentElement.classList.toggle('lock', v); };

  function render() {
    const n = items.reduce((s, i) => s + i.qty, 0);
    document.querySelectorAll('[data-cart-count]').forEach(e => e.textContent = n);
    $('cart-total').textContent = RM.euro(items.reduce((s, i) => s + i.qty * i.price, 0));
    $('order').disabled = !items.length;
    $('cart-body').innerHTML = items.length ? items.map((it, k) => `
      <div class="line">
        <div class="thumb">${RM.speakerSVG(it.colors, { lite: true })}</div>
        <div class="info"><strong>${it.name}</strong>
          <div class="dots">${['body', 'tray', 'lining', 'remote'].map(p => `<span title="${p}" style="background:${it.colors[p]}"></span>`).join('')}</div>
          <div class="qty"><button data-q="${k}:-1" aria-label="Less">−</button>${it.qty}<button data-q="${k}:1" aria-label="More">+</button></div>
        </div><strong>${RM.euro(it.price * it.qty)}</strong>
      </div>`).join('') : '<p class="empty">Your cart is empty.</p>';
  }

  $('cart-body').addEventListener('click', e => {
    const q = e.target.dataset.q; if (!q) return;
    const [k, d] = q.split(':').map(Number);
    items[k].qty += d; if (items[k].qty < 1) items.splice(k, 1); save();
  });
  $('order').onclick = () => { items = []; save(); open(false); $('thanks').classList.add('open'); };
  $('cart-close').onclick = $('scrim').onclick = () => open(false);
  document.addEventListener('keydown', e => e.key === 'Escape' && open(false));
  document.querySelectorAll('[data-cart-open]').forEach(b => b.onclick = () => open(true));

  window.RMCart = {
    add(item) {
      const same = items.find(i => i.name === item.name && ['body', 'tray', 'lining', 'remote'].every(p => i.colors[p] === item.colors[p]));
      same ? same.qty++ : items.push({ ...item, qty: 1 });
      save(); open(true);
    },
  };
  render();
})();
