(() => {
  const P = RM.presets, $ = s => document.querySelector(s), phoneQ = matchMedia('(max-width: 800px)');
  const dir = phoneQ.matches ? 'm/' : '';
  // fill every floating slot with a preset render (hero images load eagerly, the rest lazily)
  document.querySelectorAll('[data-p]').forEach(el => el.appendChild(RM.media(P[+el.dataset.p % P.length], !!el.closest('.hero'))));
  const rimg = $('#rimg'); rimg.loading = 'lazy'; rimg.src = `img/${dir}remote.webp`;
  RM.renderGrid($('#grid'));

  // Render slots: drop img/<name>.webp (and img/m/ for phones) and it replaces the drawn placeholder. Missing file = no change.
  const slot = (box, name, after) => {
    const img = new Image(); img.className = 'slot-img'; img.alt = ''; img.decoding = 'async';
    img.onload = () => { box.appendChild(img); box.classList.add('rendered'); after && after(img); };
    img.src = `img/${dir}${name}.webp`;
  };

  // ---- scene visuals (drawn placeholders) ----
  const sage = P[4].colors;
  const ex = $('#exp');
  ex.innerHTML = RM.speakerSVG(sage, { part: 'body' }) + RM.speakerSVG(sage, { part: 'tray', items: true, dock: true });
  const traySvg = ex.querySelectorAll('.rm-svg')[1];
  traySvg.classList.add('layer-tray');
  const rings = [0, 1, 2].map(() => { const r = document.createElement('i'); r.className = 'pulse'; ex.appendChild(r); return r; });
  const stk = $('#stk');
  stk.innerHTML = RM.speakerSVG(sage, { part: 'body' })
    + RM.speakerSVG(P[0].colors, { part: 'body', noShadow: true })
    + RM.speakerSVG(P[1].colors, { part: 'body', noShadow: true })
    + RM.speakerSVG(sage, { part: 'tray' })
    + '<svg class="links" viewBox="0 0 200 40" aria-hidden="true"><path d="M12 36Q55 -6 96 34"/><path d="M104 34Q145 -6 188 36"/><path d="M6 30Q100 -50 194 30"/></svg>';
  const [s1, s2, s3, st] = stk.querySelectorAll('.rm-svg');
  s2.classList.add('b2'); s3.classList.add('b3');
  document.querySelectorAll('.room .spk').forEach((el, i) => { el.innerHTML = RM.speakerSVG(P[[4, 0, 1][i]].colors, { lite: true }); });
  $('#mimg').src = `img/${dir}remote.webp`;
  $('#core').innerHTML = RM.speakerSVG(sage, {});
  const des = $('#vis-design');
  des.innerHTML = RM.speakerSVG(sage, { items: true });
  slot($('#vis-charge'), 'charging');
  slot($('#vis-remote'), 'remote-palm');

  if (!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true }); // URL-bar show/hide must not re-measure the page mid-scroll
  gsap.set(rings, { xPercent: -50, yPercent: -50, scale: 0.3, opacity: 0 });

  let fitRow;
  const mm = gsap.matchMedia();
  mm.add({ all: 'all', phone: '(max-width: 800px)', reduce: '(prefers-reduced-motion: reduce)' }, ctx => {
    const { phone, reduce } = ctx.conditions;
    const smooth = phone ? 0.25 : 0.6, k = phone ? 0.45 : 1; // phones: lighter, less lag, smaller travel
    const scrub = (el, vars, trigger, start = 'top bottom', end = 'bottom top') =>
      gsap.to(el, { ...vars, ease: 'none', scrollTrigger: { trigger, start, end, scrub: smooth } });
    // a sticky scene: one scrubbed timeline across the scroll distance, then it holds the finished state.
    // Reduced motion: no scrubbing, jump straight to the finished state.
    const scene = (id, tl, remeasure = false) => reduce ? tl.progress(1) : ScrollTrigger.create({ trigger: id, start: 'top top', end: 'bottom bottom', animation: tl, scrub: 0.3, invalidateOnRefresh: remeasure });
    const timeline = onUpdate => gsap.timeline({ defaults: { ease: 'none' }, paused: reduce, onUpdate });

    // Hero: each render drifts at its own speed/direction against the page scroll.
    if (!reduce) {
      scrub('.f1', { yPercent: -90 * k, rotate: -12 * k }, '#hero', 'top top');
      scrub('.f3', { yPercent: 70 * k, rotate: 14 * k }, '#hero', 'top top');
      scrub('.f4', { yPercent: -120 * k, rotate: -8 * k }, '#hero', 'top top');
      if (!phone) scrub('.hero .mark', { xPercent: -6 }, '#hero', 'top top');
    }

    // 01 Remote: palm lands on it, volume falls to level 1. The only gesture it has.
    {
      const segs = [...document.querySelectorAll('#vol .segs i')], vt = $('#volt'), o = { v: 7 };
      segs.forEach((s, i) => s.style.setProperty('--n', i));
      const draw = () => { const v = Math.round(o.v); segs.forEach((s, i) => s.classList.toggle('off', i >= v)); vt.textContent = 'Volume ' + v; };
      draw();
      const tl = timeline();
      tl.fromTo('.hand', { yPercent: -70, opacity: 0, rotate: -8 }, { yPercent: 0, opacity: 0.95, rotate: 0, ease: 'power2.out', duration: 1 })
        .to(o, { v: 1, duration: 1, onUpdate: draw }, 0.9);
      if (reduce) tl.progress(1);
      else ScrollTrigger.create({ trigger: '#vis-remote', start: 'top 85%', end: 'center 50%', animation: tl, scrub: smooth });
    }

    // 02 Tray drops on (magnet pulse), items land and charge, then the phone moves into the back slot.
    {
      let seated = false;
      const snap = () => {
        gsap.fromTo(rings, { scale: 0.3, opacity: 1 }, { scale: 2.4, opacity: 0, duration: 1.3, ease: 'power2.out', stagger: 0.18, overwrite: true });
      };
      const tl = timeline(() => { const on = tl.time() >= 1.4; if (on && !seated && !reduce) snap(); seated = on; });
      const bars = document.querySelectorAll('#chips li');
      gsap.set('#vis-charge .rm-chg', { opacity: 0 });
      tl.fromTo(traySvg, { yPercent: phone ? -30 : -45 }, { yPercent: 0, ease: 'power3.in', duration: 1.4 }, 0);
      ['.it-phone', '.it-case', '.it-remote'].forEach((sel, i) => {
        const at = 2 + i * 1.4;
        tl.fromTo(`#vis-charge ${sel}`, { y: -90, opacity: 0 }, { y: 0, opacity: 1, ease: 'power3.in', duration: 0.9 }, at)
          .to(`#vis-charge ${sel} .rm-chg`, { opacity: 1, duration: 0.4 }, at + 0.9);
        const o = { v: 0 }, b = bars[i];
        tl.to(o, { v: 1, duration: 2, onUpdate() { b.querySelector('b').style.transform = `scaleX(${o.v})`; b.querySelector('em').textContent = Math.round(o.v * 100) + '%'; } }, at + 0.9);
      });
      tl.to('#vis-charge .it-phone', { opacity: 0, y: -40, duration: 0.6 }, 8)
        .fromTo('#vis-charge .it-dock', { y: -110, opacity: 0 }, { y: 0, opacity: 1, ease: 'power3.in', duration: 1 }, 8.4)
        .to({}, { duration: 1 });
      scene('#tray', tl);
    }

    // 03 Stack up to three, then stand them side by side and link them without a cable.
    {
      const STEP = 33.9, pills = document.querySelectorAll('#pills li'), links = $('#stk .links');
      // size of each speaker in the row, so three fit the column
      const s = () => Math.min(0.8, $('#stack .stick').clientWidth * 0.94 / (stk.offsetWidth * 2.75));
      fitRow = () => stk.style.setProperty('--s', s());
      fitRow(); ScrollTrigger.addEventListener('refreshInit', fitRow);
      let cur = 0;
      const mark = n => { if (n === cur) return; cur = n; pills.forEach((p, i) => p.classList.toggle('on', i === n)); };
      const tl = timeline(() => { const t = tl.time(); mark(t > 8.4 ? 3 : t > 5.8 ? 2 : t > 2.2 ? 1 : 0); });
      gsap.set([s2, s3], { opacity: 0 });
      [[s2, 1, 0.4], [s3, 2, 4.0]].forEach(([el, n, at]) => {
        tl.to(st, { yPercent: -(STEP * (n - 1)) - 42, xPercent: 24, ease: 'power2.out', duration: 1.2 }, at)
          .fromTo(el, { yPercent: -STEP * n - 85, opacity: 0 }, { yPercent: -STEP * n, opacity: 1, ease: 'power3.in', duration: 1.1 }, at + 1)
          .to(st, { yPercent: -STEP * n, xPercent: 0, ease: 'power3.inOut', duration: 1.1 }, at + 2.2);
      });
      const row = (el, side, at) => tl.to(el, { xPercent: () => side * 92 * s(), yPercent: -36, scale: s, ease: 'power3.inOut', duration: 1.8 }, at);
      row(s1, -1, 8); row(s2, 0, 8); row(st, 0, 8); row(s3, 1, 8);
      tl.to(links, { opacity: 1, duration: 0.6 }, 9.8).to({}, { duration: 1.4 });
      scene('#stack', tl, true); // row positions depend on the column width
    }

    // 04 Rooms: the remote walks from room to room and the music goes with it.
    {
      const rooms = document.querySelectorAll('.room');
      let cur = 0;
      const tl = timeline(() => {
        const t = tl.time(), n = t > 4.2 ? 2 : t > 1.8 ? 1 : 0;
        if (n !== cur) { cur = n; rooms.forEach((r, i) => r.classList.toggle('on', i === n)); }
      });
      // offsets are percentages of the whole plan
      tl.to('#mover', { xPercent: 66, yPercent: -48, ease: 'power2.inOut', duration: 1.4 }, 1)
        .to('#mover', { yPercent: 0, ease: 'power2.inOut', duration: 1.4 }, 3.4)
        .to({}, { duration: 1.2 });
      scene('#rooms', tl);
    }

    // 05 Connect: two old speakers first, then record player, TV and phone. Everything stays on.
    {
      const tl = timeline();
      const dim = '.dev.d-l, .dev.d-r, .dev.d-lp, .dev.d-tv, .dev.d-ph';
      gsap.set(dim, { opacity: 0.25 });
      gsap.set('.dev .led, .bt, #all', { opacity: 0 });
      gsap.set('.cable', { strokeDashoffset: 1, opacity: 0 });
      ['l', 'r', 'lp', 'tv', 'ph'].forEach((d, i) => {
        const at = 0.3 + i * 1.5;
        if (d === 'ph') tl.to('.bt', { opacity: 1, duration: 0.8 }, at);
        else tl.set(`.c-${d}`, { opacity: 1 }, at).to(`.c-${d}`, { strokeDashoffset: 0, duration: 0.8 }, at);
        tl.to(`.d-${d}`, { opacity: 1, duration: 0.3 }, at + 0.7).to(`.d-${d} .led`, { opacity: 1, duration: 0.2 }, at + 0.8);
      });
      tl.to('#all', { opacity: 1, duration: 0.5 }, 7.6).to({}, { duration: 1 });
      scene('#connect', tl);
    }

    // 06 Design: speaker, tray, leather and remote change color as you scroll.
    {
      const tag = $('#tag'), svg = des.querySelector('.rm-svg'), [orange, navy, yellow, ivory] = RM.palette, [brown, black, white] = RM.leather;
      const looks = [['Ivory', ivory, ivory, brown, ivory], ['Midnight, yellow remote', navy, navy, black, yellow], ['Sunshine, navy tray', yellow, navy, white, yellow], ['Orange, ivory remote', orange, orange, brown, ivory], ['Yours: any mix', ivory, orange, white, navy]];
      let cur = -1;
      const show = i => {
        if (i === cur) return; cur = i;
        const [name, ...v] = looks[i];
        ['body', 'tray', 'lining', 'remote'].forEach((part, n) => svg.style.setProperty(`--rm-${part}`, v[n]));
        tag.textContent = name;
      };
      show(0);
      const tl = timeline(() => show(Math.min(looks.length - 1, Math.floor(tl.time()))));
      tl.to({}, { duration: looks.length });
      scene('#design', tl);
      if (reduce) show(looks.length - 1);
    }

    // gentle fade-in for the small features
    if (!reduce) gsap.from('.tile', { opacity: 0, y: 24 * k, duration: 0.5, stagger: 0.05, ease: 'power2.out', scrollTrigger: { trigger: '.tiles', start: 'top 85%', once: true } });
    return () => ScrollTrigger.removeEventListener('refreshInit', fitRow);
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
