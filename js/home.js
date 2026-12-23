(() => {
  const P = RM.presets;
  // fill every floating slot with a preset render (placeholder drawing until img/<id>.png exists)
  document.querySelectorAll('[data-p]').forEach(el => el.appendChild(RM.media(P[+el.dataset.p % P.length])));
  const row = document.getElementById('row');
  [0, 1, 4, 3].forEach(i => { const d = document.createElement('div'); d.appendChild(RM.media(P[i])); row.appendChild(d); });
  document.getElementById('exp').innerHTML = RM.speakerSVG(P[0].colors);
  document.getElementById('rec').innerHTML = RM.speakerSVG(P[0].colors);

  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);

  const scrub = (el, vars, trigger, start = 'top bottom', end = 'bottom top') =>
    gsap.to(el, { ...vars, ease: 'none', scrollTrigger: { trigger, start, end, scrub: 0.6 } });

  // Hero: each render drifts at its own speed/direction against the page scroll.
  const hero = '#hero';
  scrub('.f1', { yPercent: -90, rotate: -12 }, hero, 'top top');
  scrub('.f3', { yPercent: 70, rotate: 14 }, hero, 'top top');
  scrub('.f4', { yPercent: -120, rotate: -8 }, hero, 'top top');
  scrub('.hero .mark', { xPercent: -6 }, hero, 'top top');

  // Concept
  scrub('.concept .r1', { yPercent: 22, rotate: 5 }, '.concept');
  scrub('.concept .r2', { yPercent: -22, rotate: -5 }, '.concept');
  scrub('.concept .big', { xPercent: 5 }, '.concept');

  // Magnet: tray drops onto the speaker as you scroll.
  const tray = document.querySelector('#exp #rm-tray'), ex = document.getElementById('exp');
  const rings = [0, 1, 2].map(() => { const r = document.createElement('i'); r.className = 'pulse'; ex.appendChild(r); return r; });
  gsap.set(rings, { xPercent: -50, yPercent: -50, scale: 0.3, opacity: 0 });
  const snap = () => {
    gsap.fromTo(rings, { scale: 0.3, opacity: 1 }, { scale: 2.4, opacity: 0, duration: 1.3, ease: 'power2.out', stagger: 0.18, overwrite: true });
    gsap.fromTo('#exp .rm-svg', { scale: 1.04 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.35)', transformOrigin: '50% 60%' });
  };
  // onComplete fires when the (smoothed) tray tween actually lands, so the pulse matches what you see
  gsap.fromTo(tray, { y: -150 }, { y: 0, ease: 'power2.in', onComplete: snap,
    scrollTrigger: { trigger: '#exp', start: 'top 85%', end: 'top 35%', scrub: 0.6 } });
  scrub('.magnet .big', { xPercent: -6 }, '.magnet');

  // Yours: colors cycle through the presets with scroll.
  const rec = document.querySelector('#rec .rm-svg'), tag = document.getElementById('tag');
  let last = -1;
  ScrollTrigger.create({
    trigger: '.yours', start: 'top 60%', end: 'bottom 70%',
    onUpdate: s => {
      const i = Math.min(P.length - 1, Math.floor(s.progress * P.length));
      if (i === last) return; last = i;
      const c = P[i].colors;
      rec.style.setProperty('--rm-body', c.body); rec.style.setProperty('--rm-tray', c.tray); rec.style.setProperty('--rm-lining', c.lining);
      tag.textContent = P[i].name;
    },
  });
  scrub('.yours .big', { xPercent: 6 }, '.yours');

  // Finale: renders slide in from the sides.
  document.querySelectorAll('#row > div').forEach((el, i) =>
    gsap.fromTo(el, { yPercent: 60 + i * 20, xPercent: i < 2 ? -40 : 40 }, { yPercent: 25, xPercent: 0, ease: 'none', scrollTrigger: { trigger: '#finale', start: 'top 80%', end: 'center 60%', scrub: 0.6 } }));

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
