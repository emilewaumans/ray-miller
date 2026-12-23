(() => {
  const P = RM.presets;
  // fill every floating slot with a preset render (hero images load eagerly, the rest lazily)
  document.querySelectorAll('[data-p]').forEach(el => el.appendChild(RM.media(P[+el.dataset.p % P.length], !!el.closest('.hero'))));
  // concept: the yellow speaker is replaced by the yellow remote
  const rem = new Image(); rem.alt = 'Ray-Miller remote'; rem.decoding = 'async'; rem.loading = 'lazy';
  rem.src = `img/${matchMedia('(max-width: 800px)').matches ? 'm/' : ''}remote.webp`;
  document.querySelector('.concept .r2').replaceChildren(rem);
  const row = document.getElementById('row');
  [0, 1, 4, 3].forEach(i => { const d = document.createElement('div'); d.appendChild(RM.media(P[i])); row.appendChild(d); });

  // "attach": body and tray are two stacked SVGs so the tray moves as its own GPU layer (no repaint while scrolling)
  const ex = document.getElementById('exp');
  ex.innerHTML = RM.speakerSVG(P[0].colors, { part: 'body', items: true }) + RM.speakerSVG(P[0].colors, { part: 'tray', items: true });
  const [bodySvg, traySvg] = ex.querySelectorAll('.rm-svg');
  traySvg.classList.add('layer-tray');
  const rings = [0, 1, 2].map(() => { const r = document.createElement('i'); r.className = 'pulse'; ex.appendChild(r); return r; });
  document.getElementById('rec').innerHTML = RM.speakerSVG(P[0].colors, { items: true });

  if (!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true }); // URL-bar show/hide must not re-measure the page mid-scroll
  gsap.set(rings, { xPercent: -50, yPercent: -50, scale: 0.3, opacity: 0 });

  const mm = gsap.matchMedia();
  mm.add({ all: 'all', phone: '(max-width: 800px)', reduce: '(prefers-reduced-motion: reduce)' }, ctx => {
    const { phone, reduce } = ctx.conditions;
    if (reduce) return;
    const smooth = phone ? 0.25 : 0.6, k = phone ? 0.45 : 1; // phones: lighter, less lag, smaller travel
    const scrub = (el, vars, trigger, start = 'top bottom', end = 'bottom top') =>
      gsap.to(el, { ...vars, ease: 'none', scrollTrigger: { trigger, start, end, scrub: smooth } });

    // Hero: each render drifts at its own speed/direction against the page scroll.
    scrub('.f1', { yPercent: -90 * k, rotate: -12 * k }, '#hero', 'top top');
    scrub('.f3', { yPercent: 70 * k, rotate: 14 * k }, '#hero', 'top top');
    scrub('.f4', { yPercent: -120 * k, rotate: -8 * k }, '#hero', 'top top');
    if (!phone) scrub('.hero .mark', { xPercent: -6 }, '#hero', 'top top');

    // Concept
    scrub('.concept .r1', { yPercent: 22 * k, rotate: 5 * k }, '.concept');
    scrub('.concept .r2', { yPercent: -22 * k, rotate: -5 * k }, '.concept');
    if (!phone) scrub('.concept .big', { xPercent: 5 }, '.concept');

    // Attach: the tray falls onto the speaker; the click, ripple and light flash fire when it lands.
    const snap = () => {
      gsap.fromTo(rings, { scale: 0.3, opacity: 1 }, { scale: 2.4, opacity: 0, duration: 1.3, ease: 'power2.out', stagger: 0.18, overwrite: true });
      gsap.fromTo(bodySvg, { scaleY: 0.985 }, { scaleY: 1, duration: 0.7, ease: 'elastic.out(1, 0.35)', transformOrigin: '50% 100%' });
      gsap.fromTo(traySvg, { yPercent: 1.6 }, { yPercent: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
      gsap.fromTo(bodySvg.querySelectorAll('.rm-glow'), { attr: { 'stroke-opacity': 1 } }, { attr: { 'stroke-opacity': 0.35 }, duration: 1.1, ease: 'power2.out' });
    };
    gsap.fromTo(traySvg, { yPercent: -46 }, { yPercent: 0, ease: 'power3.in', onComplete: snap,
      scrollTrigger: { trigger: '#exp', start: 'top 100%', end: 'center 70%', scrub: 0.15 } });
    if (!phone) scrub('.magnet .big', { xPercent: -6 }, '.magnet');

    // Yours: colors cycle through the presets with scroll (CSS fades the fills).
    const rec = document.querySelector('#rec .rm-svg'), tag = document.getElementById('tag');
    let last = -1;
    ScrollTrigger.create({
      trigger: '.yours', start: 'top 70%', end: 'center 50%',
      onUpdate: s => {
        const i = Math.min(P.length - 1, Math.floor(s.progress * P.length));
        if (i === last) return; last = i;
        const c = P[i].colors;
        rec.style.setProperty('--rm-body', c.body); rec.style.setProperty('--rm-tray', c.tray); rec.style.setProperty('--rm-lining', c.lining);
        tag.textContent = P[i].name;
      },
    });
    if (!phone) scrub('.yours .big', { xPercent: 6 }, '.yours');

    // Finale: renders slide in.
    document.querySelectorAll('#row > div').forEach((el, i) => phone
      ? gsap.fromTo(el, { yPercent: 25 + (i % 2) * 15, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 50%', scrub: smooth } })
      : gsap.fromTo(el, { yPercent: 60 + i * 20, xPercent: i < 2 ? -40 : 40 }, { yPercent: 25, xPercent: 0, ease: 'none', scrollTrigger: { trigger: '#finale', start: 'top 80%', end: 'top 30%', scrub: smooth } }));
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
