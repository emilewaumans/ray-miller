// Cart drawer and the deals (Duo, refer a friend), shared by all pages. Demo only: stored in localStorage, "order" just clears it.
(() => {
  const KEY = 'rm-cart';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  let items = load();
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  // refer a friend: a link with ?friend=CODE gives the discount on a first order. Your own code doesn't count.
  // shortcut: the credit for the one who invited and the limit of 4 friends are only explained, keeping track needs a real shop with accounts
  const friend = new URLSearchParams(location.search).get('friend');
  if (/^[A-Z0-9]{6}$/.test(friend || '') && friend !== get('rm-code') && !get('rm-ordered')) try { localStorage.setItem('rm-friend', friend); } catch {}
  const invited = () => get('rm-friend') && !get('rm-ordered');
  const save = () => { localStorage.setItem(KEY, JSON.stringify(items)); render(); };

  document.body.insertAdjacentHTML('beforeend', `
    <div class="scrim" id="scrim"></div>
    <aside class="drawer" id="drawer" aria-label="Cart" aria-hidden="true">
      <div class="drawer-head"><strong>Cart</strong><button class="link" id="cart-close">Close ✕</button></div>
      <div class="drawer-body" id="cart-body"></div>
      <div class="drawer-foot">
        <div id="cart-deals"></div>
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
    // every speaker with a tray pairs up with one without
    const count = tray => items.reduce((s, i) => s + (!!i.colors.tray === tray ? i.qty : 0), 0), duos = Math.min(count(true), count(false));
    const off = [duos && ['Duo deal' + (duos > 1 ? ' × ' + duos : ''), duos * RM.sums.DUO_OFF], n && invited() && ['From your friend', RM.sums.FRIEND]].filter(Boolean);
    $('cart-deals').innerHTML = off.map(([name, sum]) => `<div class="total off"><span>${name}</span><span>−${RM.euro(sum)}</span></div>`).join('')
      + (count(true) > count(false) ? `<p class="fine">Add a <a href="customize.html?tray=0">second speaker without a tray</a> and save ${RM.euro(RM.sums.DUO_OFF)}.</p>` : '');
    $('cart-total').textContent = RM.euro(items.reduce((s, i) => s + i.qty * RM.price(i.colors), 0) - off.reduce((s, o) => s + o[1], 0));
    $('order').disabled = !items.length;
    $('cart-body').innerHTML = items.length ? items.map((it, k) => `
      <div class="line">
        <div class="thumb">${RM.layers(it.colors, { sizes: '80px' })}</div>
        <div class="info"><strong>${it.name}</strong>
          <div class="dots">${['body', 'tray', 'lining', 'remote'].filter(p => it.colors[p]).map(p => `<span title="${p}" style="background:${it.colors[p]}"></span>`).join('')}</div>
          <div class="qty"><button data-q="${k}:-1" aria-label="Less">−</button>${it.qty}<button data-q="${k}:1" aria-label="More">+</button></div>
        </div><strong>${RM.euro(RM.price(it.colors) * it.qty)}</strong>
      </div>`).join('') : '<p class="empty">Your cart is empty.</p>';
  }

  $('cart-body').addEventListener('click', e => {
    const q = e.target.dataset.q; if (!q) return;
    const [k, d] = q.split(':').map(Number);
    items[k].qty += d; if (items[k].qty < 1) items.splice(k, 1); save();
  });
  $('order').onclick = () => { try { localStorage.setItem('rm-ordered', 1); } catch {} items = []; save(); open(false); $('thanks').classList.add('open'); };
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

  const deals = $('deals');
  if (!deals) return;
  const { DUO, FRIEND, CREDIT, FRIENDS, PRICE, BARE } = RM.sums, e = RM.euro, mixes = Object.fromEntries(RM.presets.map(p => [p.id, p.colors]));
  deals.innerHTML = `<h2>Better together.</h2><div class="deals">
    <article class="deal"><img loading="lazy" decoding="async" width="1200" height="1080" srcset="img/m/duo.webp 640w, img/duo.webp 1200w" sizes="(max-width: 800px) 100vw, 40vw" alt="Two stacked speakers with one tray on top and two remotes">
      <h3>The Duo <span><s>${e(PRICE + BARE)}</s> ${e(DUO)}</span></h3>
      <p>Two speakers, two remotes and one charging tray. Stack them, or give each one its own room. Once they are linked, every remote controls all of them.</p>
      <div><button class="btn solid" id="duo">Add the Duo <i></i></button><a class="btn" href="customize.html">Design your own <i></i></a></div>
      <p class="fine">Any colors work. Put one speaker with a tray and one without in your cart, and the deal is taken off.</p></article>
    <article class="deal give"><b class="big">Give ${e(FRIEND)}<br>Get ${e(CREDIT)}</b>
      <h3>Share it with ${FRIENDS} friends</h3>
      <p>${invited() ? `A friend gave you ${e(FRIEND)} off. It comes off your first order by itself.` : `Send your link to up to ${FRIENDS} friends. Each of them gets ${e(FRIEND)} off a first order, and you get ${e(CREDIT)} store credit for every friend who orders. That is up to ${e(FRIENDS * CREDIT)} for you.`}</p>
      <div><button class="btn solid" id="invite">Get my link <i></i></button></div>
      <input id="invite-link" readonly hidden aria-label="Your link for a friend">
      <p class="fine">Demo shop: no real credit is paid out.</p></article></div>`;
  $('duo').onclick = () => {
    RMCart.add({ name: 'Ivory speaker + tray + remote', colors: { ...mixes.ivory } });
    RMCart.add({ name: 'Midnight speaker + remote', colors: { ...mixes.midnight, tray: null, lining: null } });
  };
  $('invite').onclick = async () => {
    const code = get('rm-code') || Array.from(crypto.getRandomValues(new Uint8Array(6)), n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join('');
    try { localStorage.setItem('rm-code', code); } catch {}
    const field = $('invite-link');
    field.value = new URL('shop.html?friend=' + code, location.href).href; field.hidden = false; field.select();
    try { await navigator.clipboard.writeText(field.value); $('invite').textContent = 'Link copied'; } catch { $('invite').textContent = 'Copy the link below'; }
  };
})();
