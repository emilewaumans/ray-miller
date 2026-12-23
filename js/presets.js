// Shared data + helpers. Renders live in img/<id>.webp (transparent cutouts); a drawn placeholder shows if one is missing.
window.RM = (() => {
  const PRICE = 149;
  // Only the colors that exist in the renders: speaker/tray = blue, yellow, red, green; lining = brown, black, white.
  const palette = ['#E9B02E', '#34527F', '#D6532B', '#A2A68B'];
  const leather = ['#9C6445', '#2B2B2B', '#ECE8E1'];
  const presets = [
    { id: 'midnight',   name: 'Midnight',   colors: { body: '#34527F', tray: '#34527F', lining: '#2B2B2B' } },
    { id: 'sunshine',   name: 'Sunshine',   colors: { body: '#E9B02E', tray: '#E9B02E', lining: '#ECE8E1' } },
    { id: 'denim',      name: 'Denim',      colors: { body: '#34527F', tray: '#34527F', lining: '#9C6445' } },
    { id: 'terracotta', name: 'Terracotta', colors: { body: '#D6532B', tray: '#D6532B', lining: '#9C6445' } },
    { id: 'sage',       name: 'Sage',       colors: { body: '#A2A68B', tray: '#A2A68B', lining: '#9C6445' } },
    { id: 'honey',      name: 'Honey',      colors: { body: '#E9B02E', tray: '#E9B02E', lining: '#9C6445' } },
  ];

  // Isometric speaker (rounded box, perforated sides) + magnetic tray. Colors come from CSS vars so they change live.
  function speakerSVG(c) {
    const W = 7.4, D = 5.2, H = 3.4, S = 33;
    const P = (x, y, z) => [169 + (x - y) * 0.866 * S, 135 + (x + y) * 0.5 * S - z * S];
    const pt = (x, y, z) => P(x, y, z).map(n => n.toFixed(1)).join(',');
    // rounded-rectangle footprint, counter-clockwise, inset by i
    const foot = i => {
      const r = Math.max(0.25, 1.0 - i), pts = [];
      [[W - i - r, i + r, -90], [W - i - r, D - i - r, 0], [i + r, D - i - r, 90], [i + r, i + r, 180]].forEach(([cx, cy, a0]) => {
        for (let k = 0; k <= 6; k++) { const a = (a0 + 15 * k) * Math.PI / 180; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
      });
      return pts;
    };
    const top = (pts, z, attrs) => `<polygon points="${pts.map(([x, y]) => pt(x, y, z)).join(' ')}" ${attrs}/>`;
    // side wall of an extruded footprint: only segments facing the viewer, shaded by their normal
    const walls = (pts, z0, z1, v, dots) => {
      let out = '', holes = '';
      pts.forEach((a, k) => {
        const b = pts[(k + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
        if (!len) return;
        const nx = dy / len, ny = -dx / len;
        if (nx + ny <= 0.02) return;
        const shade = (0.25 + 0.11 * (nx - ny)).toFixed(2);
        const q = [pt(a[0], a[1], z0), pt(b[0], b[1], z0), pt(b[0], b[1], z1), pt(a[0], a[1], z1)].join(' ');
        out += `<polygon points="${q}" fill="var(${v})" stroke="var(${v})" stroke-width=".7"/><polygon points="${q}" fill="#000" opacity="${shade}"/>`;
        if (dots) {
          const n = Math.max(1, Math.round(len / 0.3));
          for (let m = 0; m < n; m++) for (let z = z0 + 0.45; z < z1 - 0.3; z += 0.3) {
            const u = (m + 0.5 + (Math.round((z - z0) / 0.3) % 2) * 0.5) / (n + 0.5);
            const [sx, sy] = P(a[0] + dx * u, a[1] + dy * u, z).map(v => v.toFixed(1));
            holes += `<circle cx="${sx}" cy="${sy}" r="1.1" fill="#000" opacity=".26"/>`;
          }
        }
      });
      return out + holes;
    };
    const body = foot(0), trayOuter = foot(0.1), hole = foot(0.4);
    const zT = H + 0.38;
    const bar = `<line x1="${pt(1.6, D, 2.7).split(',')[0]}" y1="${pt(1.6, D, 2.7).split(',')[1]}" x2="${pt(3.4, D, 2.7).split(',')[0]}" y2="${pt(3.4, D, 2.7).split(',')[1]}" stroke="#8CF0A0" stroke-width="3" stroke-linecap="round"/>`;
    const style = c ? `style="--rm-body:${c.body};--rm-tray:${c.tray};--rm-lining:${c.lining}"` : '';
    return `<svg class="rm-svg" viewBox="0 0 400 360" ${style} xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ray-Miller speaker with magnetic tray">
      <ellipse cx="${P(W / 2, D / 2, 0)[0].toFixed(1)}" cy="${P(W / 2, D / 2, 0)[1].toFixed(1)}" rx="180" ry="66" fill="#000" opacity=".07"/>
      <g id="rm-body">${walls(body, 0, H, '--rm-body', true)}${top(body, H, 'fill="var(--rm-body)" stroke="var(--rm-body)" stroke-width=".7"')}${bar}</g>
      <g id="rm-tray">${walls(trayOuter, H, zT, '--rm-tray', false)}${top(trayOuter, zT, 'fill="var(--rm-tray)" stroke="var(--rm-tray)" stroke-width=".7"')}
        ${top(hole, zT, 'fill="var(--rm-tray)"')}${top(hole, zT, 'fill="#000" opacity=".3"')}${top(hole, zT - 0.09, 'fill="var(--rm-lining)"')}</g>
    </svg>`;
  }

  // Real render if img/<id>.webp exists, otherwise the drawn placeholder.
  function media(p) {
    const d = document.createElement('div');
    d.className = 'media';
    const img = new Image();
    img.alt = `${p.name} speaker`;
    img.onload = () => { d.innerHTML = ''; d.appendChild(img); window.ScrollTrigger && ScrollTrigger.refresh(); };
    d.innerHTML = speakerSVG(p.colors);
    img.src = `img/${p.id}.webp`;
    return d;
  }

  const euro = n => '€' + n;
  const get = id => presets.find(p => p.id === id);
  return { PRICE, palette, leather, presets, speakerSVG, media, euro, get };
})();
