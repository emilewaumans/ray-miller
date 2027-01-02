// Shared data + helpers. Renders live in img/<id>.webp (+ img/m/<id>.webp for phones); a drawn speaker shows while loading or if missing.
window.RM = (() => {
  // Every price on the site comes from here. PRICE = speaker + remote + tray, TRAY = what you save without the tray,
  // DUO = a speaker with a tray and one without, FRIEND = off a friend's first order, CREDIT = store credit for the one who invited them, per friend, for at most FRIENDS friends.
  const PRICE = 499, TRAY = 100, DUO = 849, FRIEND = 20, CREDIT = 40, FRIENDS = 4;
  const price = c => c.tray ? PRICE : PRICE - TRAY;
  // Only the colors that exist in the renders: speaker/tray/remote = orange, navy, yellow, warm white; lining = brown, black, warm white.
  const palette = ['#D2592C', '#374869', '#E8B732', '#F2ECE0'];
  const leather = ['#9C6445', '#2B2B2B', '#F2ECE0'];
  const presets = [
    { id: 'midnight', name: 'Midnight', colors: { body: '#374869', tray: '#374869', lining: '#2B2B2B', remote: '#374869' } },
    { id: 'sunshine', name: 'Sunshine', colors: { body: '#E8B732', tray: '#E8B732', lining: '#F2ECE0', remote: '#E8B732' } },
    { id: 'denim', name: 'Denim', colors: { body: '#374869', tray: '#374869', lining: '#9C6445', remote: '#374869' } },
    { id: 'terracotta', name: 'Terracotta', colors: { body: '#D2592C', tray: '#D2592C', lining: '#9C6445', remote: '#D2592C' } },
    { id: 'ivory', name: 'Ivory', colors: { body: '#F2ECE0', tray: '#F2ECE0', lining: '#9C6445', remote: '#F2ECE0' } },
    { id: 'honey', name: 'Honey', colors: { body: '#E8B732', tray: '#E8B732', lining: '#9C6445', remote: '#E8B732' } },
  ];

  // Stacked render layers (img/layers). The file names say "red" for orange and "blue" for navy.
  // 'grey' = no color picked yet (designer only).
  const file = { '#D2592C': 'red', '#374869': 'blue', '#E8B732': 'yellow', '#F2ECE0': 'white', grey: 'grey' };
  const hide = { '#9C6445': 'brown', '#2B2B2B': 'black', '#F2ECE0': 'white', grey: 'grey' };
  // unknown colors (a cart saved before the palette changed) fall back to white
  // tray: null = without the tray ("-bare": the top of the speaker is visible and the remote lies on it)
  const layerNames = c => { const bare = c.tray ? '' : '-bare'; return [`body-${file[c.body] || 'white'}${bare}`, c.tray && `tray-${file[c.tray] || 'white'}-${hide[c.lining] || 'brown'}`, `remote-${file[c.remote || c.body] || 'white'}${bare}`, c.tray && 'items']; };
  const srcset = n => `img/layers/m/${n}.webp 640w, img/layers/${n}.webp 1600w`;
  function layers(c, { items = false, sizes = '100vw' } = {}) {
    return '<div class="layers">' + layerNames(c).slice(0, items ? 4 : 3).map((n, i) =>
      n ? `<img sizes="${sizes}" srcset="${srcset(n)}" alt="${i ? '' : 'Ray-Miller speaker'}">` : '<img hidden alt="">').join('') + '</div>';
  }
  function paintLayers(el, c) {
    const n = layerNames(c);
    el.querySelectorAll('img').forEach((img, i) => { img.hidden = !n[i]; if (n[i] && img.getAttribute('srcset') !== srcset(n[i])) img.srcset = srcset(n[i]); });
  }

  /* Isometric speaker, drawn to match the renders: rounded body with smooth top band + perforated grille,
     touch-control pill with light bar, dark plinth, lipped tray with stitched leather, optional items on the tray.
     Colors come from CSS vars (--rm-body/--rm-tray/--rm-lining) so they recolor live.
     opts.part: 'all' | 'body' | 'tray' (two stacked svgs let the tray move as its own GPU layer)
     opts.dock: a phone standing in the slot at the back; opts.items: show phone / pill / earbud case / keys; opts.lite: no filters (cart thumbnails). */
  let uid = 0;
  function speakerSVG(c, opts = {}) {
    const part = opts.part || 'all', items = !!opts.items, lite = !!opts.lite;
    const id = 'rm' + (++uid) + '-';
    const W = 7.4, D = 5.2, H = 3.4, S = 33, zT = H + 0.38, zL = zT - 0.09;
    const f = n => n.toFixed(1);
    const P = (x, y, z) => [169 + (x - y) * 0.866 * S, 135 + (x + y) * 0.5 * S - z * S];
    const xy = (x, y, z) => { const p = P(x, y, z); return f(p[0]) + ',' + f(p[1]); };
    // rounded rectangle footprint (counter-clockwise)
    const rr = (x0, y0, x1, y1, r) => {
      r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2); const pts = [];
      [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]].forEach(([cx, cy, a0]) => {
        for (let k = 0; k <= 6; k++) { const a = (a0 + 15 * k) * Math.PI / 180; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
      });
      return pts;
    };
    const circle = (cx, cy, r, n = 18) => Array.from({ length: n }, (_, k) => [cx + r * Math.cos(k * 2 * Math.PI / n), cy + r * Math.sin(k * 2 * Math.PI / n)]);
    const top = (pts, z, attrs) => `<polygon points="${pts.map(([x, y]) => xy(x, y, z)).join(' ')}" ${attrs}/>`;
    // wall segments, with a flag for the ones facing the viewer
    const segAll = pts => pts.map((a, k) => {
      const b = pts[(k + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      const nx = dy / (len || 1), ny = -dx / (len || 1);
      return { a, b, dx, dy, len, nx, ny, vis: len > 0 && nx + ny > 0.02 };
    });
    const segs = pts => segAll(pts).filter(s => s.vis);
    const outline = (pts, z) => segs(pts).map(s => `M${xy(s.a[0], s.a[1], z)}L${xy(s.b[0], s.b[1], z)}`).join('');
    let gi = 0;
    // The visible wall is ONE polygon (no seams between the little curve segments), shaded by a left-to-right gradient.
    const walls = (pts, z0, z1, fill, o = {}) => {
      const all = segAll(pts), n = all.length;
      let start = all.findIndex((s, k) => s.vis && !all[(k - 1 + n) % n].vis);
      if (start < 0) return { out: '', dots: '' };
      const run = []; for (let k = start; all[k % n].vis && run.length < n; k++) run.push(all[k % n]);
      const bot = run.map(s => [s.a[0], s.a[1], z0]).concat([[run[run.length - 1].b[0], run[run.length - 1].b[1], z0]]);
      const tp = bot.map(([x, y]) => [x, y, z1]).reverse();
      const poly = bot.concat(tp).map(([x, y, z]) => xy(x, y, z)).join(' ');
      const sx = bot.map(([x, y]) => P(x, y, z0)[0]), gid = `${id}x${gi++}`, d = o.dark || 0;
      let out = `<polygon points="${poly}" fill="${fill}" stroke="${fill}" stroke-width=".7" stroke-linejoin="round"/>`
        + `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${f(Math.min(...sx))}" y1="0" x2="${f(Math.max(...sx))}" y2="0"><stop offset="0" stop-color="#000" stop-opacity="${(0.05 + d).toFixed(2)}"/><stop offset=".5" stop-color="#000" stop-opacity="${(0.2 + d).toFixed(2)}"/><stop offset="1" stop-color="#000" stop-opacity="${Math.min(0.9, 0.46 + d).toFixed(2)}"/></linearGradient>`
        + `<polygon points="${poly}" fill="url(#${gid})"/><polygon points="${poly}" fill="url(#${id}w)"/>`;
      let dots = '';
      if (o.dots) run.forEach(s => {
        const cnt = Math.max(1, Math.round(s.len / 0.14));
        for (let m = 0; m < cnt; m++) for (let z = o.z0, row = 0; z <= o.z1; z += 0.14, row++) {
          const u = (m + 0.5 + (row % 2) * 0.5) / (cnt + 0.5), p = P(s.a[0] + s.dx * u, s.a[1] + s.dy * u, z);
          dots += `M${f(p[0])} ${f(p[1])}h.01`;
        }
      });
      return { out, dots };
    };

    const defs = `<defs>
      <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
      <linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="70" y1="10" x2="330" y2="250"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient>
      <linearGradient id="${id}s2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".26"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
      ${lite ? '' : `<filter id="${id}b" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
      <filter id="${id}sb" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter>
      <filter id="${id}n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.1 -.42"/><feComposite in2="SourceGraphic" operator="in"/></filter>`}
    </defs>`;

    // ---- body ----
    const bodyPts = rr(0, 0, W, D, 1.0), plinthPts = rr(0.14, 0.14, W - 0.14, D - 0.14, 0.86);
    const plinth = walls(plinthPts, -0.3, 0.03, 'var(--rm-body)', { dark: 0.4 });
    const wb = walls(bodyPts, 0, H, 'var(--rm-body)', { dots: true, z0: 0.5, z1: H - 0.7 });
    const light = (u0, u1, z) => `M${xy(u0, D, z)}L${xy(u1, D, z)}`;
    const pill = rr(2.1, 1.55, 5.3, 2.15, 0.3).map(([u, z]) => xy(u, D, z)).join(' ');
    // controls, left to right: skip back, volume up, play/pause, volume down, skip forward
    const I = (u, z) => xy(u, D, z), zc = 1.85, h = 0.09;
    const tri = (u, dir) => `M${I(u - dir * h, zc - h)}L${I(u + dir * h, zc)}L${I(u - dir * h, zc + h)}Z`;
    const bar = (u, hh = h) => `M${I(u, zc - hh)}L${I(u, zc + hh)}`;
    const icons = [
      bar(2.38) + tri(2.5, -1),
      `M${I(3.0, zc)}L${I(3.2, zc)}` + bar(3.1, 0.1),
      tri(3.64, 1) + bar(3.76, 0.08) + bar(3.82, 0.08),
      `M${I(4.2, zc)}L${I(4.4, zc)}`,
      tri(4.84, 1) + bar(4.96),
    ].join('');
    const shadowEl = lite
      ? `<ellipse cx="${f(P(W / 2, D / 2, 0)[0])}" cy="${f(P(W / 2, D / 2, 0)[1] + 8)}" rx="180" ry="62" fill="#000" opacity=".08"/>`
      : `<ellipse cx="${f(P(W / 2, D / 2, 0)[0])}" cy="${f(P(W / 2, D / 2, 0)[1] + 10)}" rx="172" ry="58" fill="#000" opacity=".3" filter="url(#${id}b)"/>`;
    const bodyG = `<g class="rm-bodyg">${plinth.out}${wb.out}
      <path d="${wb.dots}" stroke="#fff" stroke-opacity=".12" stroke-width="1" stroke-linecap="round" transform="translate(-.8 -.8)"/>
      <path d="${wb.dots}" stroke="#000" stroke-opacity=".3" stroke-width="1.5" stroke-linecap="round"/>
      <path d="${outline(bodyPts, 0.03)}" stroke="#000" stroke-opacity=".3" stroke-width="1.3" fill="none"/>
      <path d="${outline(bodyPts, H - 0.42)}" stroke="#000" stroke-opacity=".32" stroke-width="1.2" fill="none"/>
      <path d="${outline(bodyPts, H - 0.4)}" stroke="#fff" stroke-opacity=".16" stroke-width="1" fill="none"/>
      ${top(bodyPts, H, 'fill="var(--rm-body)" stroke="var(--rm-body)" stroke-width=".7"')}${top(bodyPts, H, `fill="url(#${id}s)"`)}
      <path d="${outline(bodyPts, H)}" stroke="#fff" stroke-opacity=".4" stroke-width="1.2" fill="none"/>
      <polygon points="${pill}" fill="#000" opacity=".13"/>
      <polygon points="${pill}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1" transform="translate(0 1)"/>
      <path d="${icons}" fill="#000" fill-opacity=".42" stroke="#000" stroke-opacity=".42" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="rm-glow" d="${light(2.1, 5.3, 2.5)}" stroke="#8CF0A0" stroke-opacity=".35" stroke-width="7" stroke-linecap="round"/>
      <path class="rm-bar" d="${light(2.1, 5.3, 2.5)}" stroke="#8CF0A0" stroke-width="2.6" stroke-linecap="round"/>
    </g>`;

    // ---- tray ----
    const trayPts = rr(0.1, 0.1, W - 0.1, D - 0.1, 0.9), holePts = rr(0.4, 0.4, W - 0.4, D - 0.4, 0.6), stitch = rr(0.62, 0.62, W - 0.62, D - 0.62, 0.45);
    const wt = walls(trayPts, H, zT, 'var(--rm-tray)');

    let itemsG = '', remoteG = '';
    if (items) {
      const item = (x0, y0, x1, y1, r, h, side, topFill, extra = '') => {
        const pts = rr(x0, y0, x1, y1, r), w = walls(pts, zL, zL + h, side);
        const sh = `<polygon points="${pts.map(([x, y]) => xy(x + 0.24, y + 0.18, zL)).join(' ')}" fill="#000" opacity=".32"${lite ? '' : ` filter="url(#${id}sb)"`}/>`;
        return sh + w.out + top(pts, zL + h, `fill="${topFill}"`) + extra + top(pts.map(([x, y]) => [x, y]), zL + h + 0.01, 'class="rm-chg" fill="none" stroke="#8CF0A0" stroke-linecap="round"');
      };
      const phoneTop = rr(1.0, 1.0, 3.7, 2.4, 0.25), zp = zL + 0.14;
      const phone = '<g class="it-phone">' + item(0.95, 0.95, 3.75, 2.45, 0.3, 0.14, '#aeb1b8', '#b9bcc2',
        top(phoneTop, zp + 0.005, 'fill="#101216"') + top(phoneTop, zp + 0.006, `fill="url(#${id}g)"`) + top(rr(1.08, 1.5, 1.26, 1.9, 0.09), zp + 0.008, 'fill="#000"')) + '</g>';
      // remote: its own color (--rm-remote), always visible; long pill, inset button strip, red dot
      const zr = zL + 0.23, strip = rr(1.55, 3.28, 3.55, 3.52, 0.12);
      remoteG = '<g class="it-remote">' + item(1.25, 3.0, 3.85, 3.8, 0.4, 0.22, 'var(--rm-remote)', 'var(--rm-remote)',
        top(rr(1.25, 3.0, 3.85, 3.8, 0.4), zr, `fill="url(#${id}s2)"`) + top(strip, zr, 'fill="#000" opacity=".16"')
        + `<path d="M${xy(1.8, 3.4, zr)}h.01M${xy(2.2, 3.4, zr)}h.01M${xy(2.6, 3.4, zr)}h.01M${xy(3.0, 3.4, zr)}h.01M${xy(3.35, 3.4, zr)}h.01" stroke="#fff" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/>`
        + top(circle(1.55, 3.18, 0.04, 8), zr, 'fill="#e23b2e"')) + '</g>';
      const caseR = rr(4.35, 2.85, 5.6, 4.1, 0.45);
      const caseItem = '<g class="it-case">' + item(4.35, 2.85, 5.6, 4.1, 0.45, 0.4, '#e4e1db', '#f5f3ef',
        top(caseR, zL + 0.405, `fill="url(#${id}s2)"`) + `<path d="${outline(caseR, zL + 0.2)}" stroke="#000" stroke-opacity=".16" stroke-width="1" fill="none"/>` + top(circle(4.97, 3.95, 0.05, 8), zL + 0.41, 'fill="#000" opacity=".35"')) + '</g>';
      // keys: brass ring + three keys fanning out
      const brass = '#b9a16c', kz = zL + 0.05, ring = circle(4.45, 1.55, 0.36, 20);
      const key = ang => {
        const a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), x0 = 4.45 + c * 0.3, y0 = 1.55 + s * 0.3, len = 1.5, w = 0.1;
        const shaft = [[x0 - s * w, y0 + c * w], [x0 + c * len - s * w, y0 + s * len + c * w], [x0 + c * len + s * w, y0 + s * len - c * w], [x0 + s * w, y0 - c * w]];
        const hx = x0 + c * (len + 0.2), hy = y0 + s * (len + 0.2);
        const sd = (pts, fill) => top(pts.map(([x, y]) => [x + 0.14, y + 0.12]), zL, `fill="#000" opacity=".3"`) + top(pts, kz, `fill="${fill}" stroke="#7d6a3e" stroke-width=".6"`);
        return sd(shaft, brass) + sd(circle(hx, hy, 0.26, 14), brass) + top(circle(hx, hy, 0.09, 8), kz + 0.01, 'fill="#000" opacity=".4"');
      };
      const keys = key(5) + key(32) + key(60) + top(ring, kz + 0.02, `fill="none" stroke="${brass}" stroke-width="2"`);
      itemsG = `<g class="rm-items">${phone}${caseItem}<g class="it-keys">${keys}</g></g>`;
    }

    // slot at the back of the tray: holds a phone or tablet upright
    const groove = rr(1.1, 0.52, 6.6, 0.92, 0.2);
    const slotG = top(groove, zL, 'fill="#000" opacity=".3"') + `<path d="${outline(groove, zL)}" stroke="#fff" stroke-opacity=".28" stroke-width="1" fill="none"/>`;
    let dockG = '';
    if (opts.dock) {
      // leans back in the slot: y shrinks by K for every unit of height
      const K = 0.28, W0 = 4.45, PW = 1.7, PH = 3.4, zb = zL - 0.05;
      // flat drawing (100 units = 1 speaker unit, origin top-left of the phone) mapped onto the leaning plane
      const face = y => { const o = P(W0, y - K * PH, zb + PH), k = S / 100; return `matrix(${[0.866 * k, 0.5 * k, -0.866 * K * k, (1 + 0.5 * K) * k, o[0], o[1]].map(n => n.toFixed(4)).join(' ')})`; };
      const slab = (y, fill) => `<rect transform="${face(y)}" width="170" height="340" rx="28" fill="${fill}"/>`;
      dockG = `<g class="it-dock">${slab(0.64, '#8d9097')}${slab(0.72, '#8d9097')}${slab(0.8, '#c3c6cc')}
        <g transform="${face(0.8)}" font-family="'Inter Tight', Arial, sans-serif" fill="#fff" text-anchor="middle">
          <rect x="7" y="7" width="156" height="326" rx="22" fill="#15161b"/>
          <rect x="58" y="15" width="54" height="15" rx="7.5" fill="#000"/>
          <linearGradient id="${id}art" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E8B732"/><stop offset="1" stop-color="#D2592C"/></linearGradient>
          <rect x="22" y="44" width="126" height="126" rx="12" fill="url(#${id}art)"/>
          <circle cx="85" cy="107" r="30" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="5"/><circle cx="85" cy="107" r="7"/>
          <text x="85" y="199" font-size="20" font-weight="700">Slow Sunday</text>
          <text x="85" y="219" font-size="15" fill-opacity=".65">The Millers</text>
          <rect x="22" y="234" width="126" height="5" rx="2.5" fill-opacity=".28"/><rect x="22" y="234" width="52" height="5" rx="2.5"/>
          <text x="22" y="254" font-size="11" fill-opacity=".6" text-anchor="start">1:24</text><text x="148" y="254" font-size="11" fill-opacity=".6" text-anchor="end">3:30</text>
          <path d="M52 278v24l-16-12zM70 278v24l-16-12zM77 276h6v28h-6zM89 276h6v28h-6zM100 278v24l16-12zM118 278v24l16-12z"/>
          <rect x="55" y="320" width="60" height="4" rx="2" fill-opacity=".6"/>
        </g></g>`.replace(/\n\s*/g, '');
    }

    const trayG = `<g class="rm-trayg">${wt.out}
      ${top(trayPts, zT, 'fill="var(--rm-tray)" stroke="var(--rm-tray)" stroke-width=".7"')}${top(trayPts, zT, `fill="url(#${id}s)"`)}
      <path d="${outline(trayPts, zT)}" stroke="#fff" stroke-opacity=".5" stroke-width="1.3" fill="none"/>
      <path d="${outline(trayPts, H + 0.02)}" stroke="#000" stroke-opacity=".3" stroke-width="1.2" fill="none"/>
      ${top(holePts, zT, 'fill="var(--rm-tray)"')}${top(holePts, zT, 'fill="#000" opacity=".34"')}
      ${top(holePts, zL, 'fill="var(--rm-lining)"')}${top(holePts, zL, `fill="url(#${id}s2)"`)}
      ${lite ? '' : top(holePts, zL, `fill="#000" filter="url(#${id}n)" opacity=".32"`)}
      <polygon points="${stitch.map(([x, y]) => xy(x, y, zL)).join(' ')}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1" stroke-dasharray="2 2.6"/>
      ${slotG}${dockG}${itemsG}${remoteG}</g>`;

    const style = c ? `style="--rm-body:${c.body};--rm-tray:${c.tray};--rm-lining:${c.lining};--rm-remote:${c.remote || c.body}"` : '';
    const sh0 = opts.noShadow ? '' : shadowEl;
    const inner = part === 'body' ? sh0 + bodyG : part === 'tray' ? trayG : sh0 + bodyG + trayG;
    return `<svg class="rm-svg rm-${part}" viewBox="0 0 400 360" ${style} xmlns="http://www.w3.org/2000/svg" ${part === 'tray' ? 'aria-hidden="true"' : 'role="img" aria-label="Ray-Miller speaker with magnetic tray"'}>${defs}${inner}</svg>`;
  }

  // Real render if available (small file on phones), otherwise the drawn placeholder.
  const small = () => matchMedia('(max-width: 800px)').matches;
  function media(p, eager) {
    const d = document.createElement('div');
    d.className = 'media';
    const img = new Image();
    img.alt = `${p.name} speaker`;
    img.decoding = 'async';
    if (!eager) img.loading = 'lazy';
    d.innerHTML = speakerSVG(p.colors, { lite: true });
    d.appendChild(img); // must be in the DOM or lazy loading never starts; the box has a fixed aspect so nothing shifts
    img.onload = () => { img.classList.add('ready'); setTimeout(() => d.querySelector('.rm-svg')?.remove(), 400); };
    img.src = `img/${small() ? 'm/' : ''}${p.id}.webp`;
    return d;
  }

  // shop grid ("Design your own" + 6 presets), shared by shop.html and the homepage
  function renderGrid(grid) {
    presets.forEach(p => {
      const a = document.createElement('a');
      a.className = 'card'; a.href = `customize.html?preset=${p.id}`;
      a.appendChild(media(p));
      a.insertAdjacentHTML('beforeend', `<div class="meta"><div><div class="swatches">${Object.values(p.colors).map(c => `<span style="background:${c}"></span>`).join('')}</div>${p.name}</div><span class="price">${euro(PRICE)}</span></div>`);
      grid.appendChild(a);
    });
    const own = document.createElement('a');
    own.className = 'card own'; own.href = 'customize.html';
    // a new mix every 2 seconds, so you see that every part can change color
    const [orange, navy, yellow, ivory] = palette, [brown, , white] = leather;
    const looks = [['ivory', ivory, orange, white, navy], ['midnight', navy, yellow, white, orange], ['orange', orange, navy, white, yellow], ['sunshine', yellow, navy, brown, ivory]];
    own.innerHTML = `<div class="media">${looks.map(([id], i) => `<img class="${i ? '' : 'ready'}" loading="lazy" decoding="async" src="img/${small() ? 'm/' : ''}mix-${id}.webp" alt="${i ? '' : 'Speaker in changing colors'}">`).join('')}</div><div class="meta"><div><div class="swatches">${looks[0].slice(1).map(c => `<span style="background:${c}"></span>`).join('')}</div><h3>Design your own</h3><p>Speaker, tray, leather and remote: you pick every color.</p></div><span class="btn solid">Start designing <i></i></span></div>`;
    const pics = own.querySelectorAll('.media img'), dots = own.querySelectorAll('.swatches span');
    let at = 0;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => {
      const next = (at + 1) % looks.length;
      if (!pics[next].complete || !pics[next].naturalWidth) return; // not loaded yet: keep the current one
      pics[at].classList.remove('ready'); pics[next].classList.add('ready'); at = next;
      dots.forEach((d, i) => { d.style.background = looks[at][i + 1]; });
    }, 2000);
    grid.prepend(own); // first card
  }

  const euro = n => '€' + n;
  // prices in the text: <span data-euro="PRICE">
  const sums = { PRICE, BARE: PRICE - TRAY, TRAY, DUO, FRIEND, CREDIT, FRIENDS, DUO_OFF: 2 * PRICE - TRAY - DUO };
  document.querySelectorAll('[data-euro]').forEach(e => { e.textContent = euro(sums[e.dataset.euro]); });
  const get = id => presets.find(p => p.id === id);
  return { sums, price, palette, leather, presets, speakerSVG, layers, paintLayers, media, renderGrid, euro, get };
})();
