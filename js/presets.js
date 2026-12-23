// Shared data + helpers. Renders live in img/<id>.webp (+ img/m/<id>.webp for phones); a drawn speaker shows while loading or if missing.
window.RM = (() => {
  const PRICE = 149;
  // Only the colors that exist in the renders: speaker/tray = yellow, blue, red, green; lining = brown, black, white.
  const palette = ['#E9B02E', '#34527F', '#D6532B', '#A2A68B'];
  const leather = ['#9C6445', '#2B2B2B', '#ECE8E1'];
  const presets = [
    { id: 'midnight',   name: 'Midnight',   colors: { body: '#34527F', tray: '#34527F', lining: '#2B2B2B', remote: '#34527F' } },
    { id: 'sunshine',   name: 'Sunshine',   colors: { body: '#E9B02E', tray: '#E9B02E', lining: '#ECE8E1', remote: '#E9B02E' } },
    { id: 'denim',      name: 'Denim',      colors: { body: '#34527F', tray: '#34527F', lining: '#9C6445', remote: '#34527F' } },
    { id: 'terracotta', name: 'Terracotta', colors: { body: '#D6532B', tray: '#D6532B', lining: '#9C6445', remote: '#D6532B' } },
    { id: 'sage',       name: 'Sage',       colors: { body: '#A2A68B', tray: '#A2A68B', lining: '#9C6445', remote: '#A2A68B' } },
    { id: 'honey',      name: 'Honey',      colors: { body: '#E9B02E', tray: '#E9B02E', lining: '#9C6445', remote: '#E9B02E' } },
  ];

  /* Isometric speaker, drawn to match the renders: rounded body with smooth top band + perforated grille,
     touch-control pill with light bar, dark plinth, lipped tray with stitched leather, optional items on the tray.
     Colors come from CSS vars (--rm-body/--rm-tray/--rm-lining) so they recolor live.
     opts.part: 'all' | 'body' | 'tray' (two stacked svgs let the tray move as its own GPU layer)
     opts.items: show phone / pill / earbud case / keys; opts.lite: no filters (cart thumbnails). */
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
        return sh + w.out + top(pts, zL + h, `fill="${topFill}"`) + extra;
      };
      const phoneTop = rr(1.0, 1.0, 3.7, 2.4, 0.25), zp = zL + 0.14;
      const phone = item(0.95, 0.95, 3.75, 2.45, 0.3, 0.14, '#aeb1b8', '#b9bcc2',
        top(phoneTop, zp + 0.005, 'fill="#101216"') + top(phoneTop, zp + 0.006, `fill="url(#${id}g)"`) + top(rr(1.08, 1.5, 1.26, 1.9, 0.09), zp + 0.008, 'fill="#000"'));
      // remote: its own color (--rm-remote), always visible; long pill, inset button strip, red dot
      const zr = zL + 0.23, strip = rr(1.55, 3.28, 3.55, 3.52, 0.12);
      remoteG = item(1.25, 3.0, 3.85, 3.8, 0.4, 0.22, 'var(--rm-remote)', 'var(--rm-remote)',
        top(rr(1.25, 3.0, 3.85, 3.8, 0.4), zr, `fill="url(#${id}s2)"`) + top(strip, zr, 'fill="#000" opacity=".16"')
        + `<path d="M${xy(1.8, 3.4, zr)}h.01M${xy(2.2, 3.4, zr)}h.01M${xy(2.6, 3.4, zr)}h.01M${xy(3.0, 3.4, zr)}h.01M${xy(3.35, 3.4, zr)}h.01" stroke="#fff" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/>`
        + top(circle(1.55, 3.18, 0.04, 8), zr, 'fill="#e23b2e"'));
      const caseR = rr(4.35, 2.85, 5.6, 4.1, 0.45);
      const caseItem = item(4.35, 2.85, 5.6, 4.1, 0.45, 0.4, '#e4e1db', '#f5f3ef',
        top(caseR, zL + 0.405, `fill="url(#${id}s2)"`) + `<path d="${outline(caseR, zL + 0.2)}" stroke="#000" stroke-opacity=".16" stroke-width="1" fill="none"/>` + top(circle(4.97, 3.95, 0.05, 8), zL + 0.41, 'fill="#000" opacity=".35"'));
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
      itemsG = `<g class="rm-items">${phone}${caseItem}${keys}</g>`;
    }

    const trayG = `<g class="rm-trayg">${wt.out}
      ${top(trayPts, zT, 'fill="var(--rm-tray)" stroke="var(--rm-tray)" stroke-width=".7"')}${top(trayPts, zT, `fill="url(#${id}s)"`)}
      <path d="${outline(trayPts, zT)}" stroke="#fff" stroke-opacity=".5" stroke-width="1.3" fill="none"/>
      <path d="${outline(trayPts, H + 0.02)}" stroke="#000" stroke-opacity=".3" stroke-width="1.2" fill="none"/>
      ${top(holePts, zT, 'fill="var(--rm-tray)"')}${top(holePts, zT, 'fill="#000" opacity=".34"')}
      ${top(holePts, zL, 'fill="var(--rm-lining)"')}${top(holePts, zL, `fill="url(#${id}s2)"`)}
      ${lite ? '' : top(holePts, zL, `fill="#000" filter="url(#${id}n)" opacity=".32"`)}
      <polygon points="${stitch.map(([x, y]) => xy(x, y, zL)).join(' ')}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1" stroke-dasharray="2 2.6"/>
      ${itemsG}${remoteG}</g>`;

    const style = c ? `style="--rm-body:${c.body};--rm-tray:${c.tray};--rm-lining:${c.lining};--rm-remote:${c.remote || c.body}"` : '';
    const inner = part === 'body' ? shadowEl + bodyG : part === 'tray' ? trayG : shadowEl + bodyG + trayG;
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

  const euro = n => '€' + n;
  const get = id => presets.find(p => p.id === id);
  return { PRICE, palette, leather, presets, speakerSVG, media, euro, get };
})();
