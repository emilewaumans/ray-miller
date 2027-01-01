(() => {
  const $ = s => document.querySelector(s), phoneQ = matchMedia('(max-width: 800px)');
  const dir = phoneQ.matches ? 'm/' : '';
  // hero: two mix-and-match speakers and one in a single color, made from img/layers
  const [orange, navy, yellow, ivory] = RM.palette, [brown, black, white] = RM.leather;
  const mixes = [
    { id: 'mix-ivory', name: 'Warm white, orange tray, navy remote', colors: { body: ivory, tray: orange, lining: white, remote: navy } },
    { id: 'mix-navy', name: 'Navy with brown leather', colors: { body: navy, tray: navy, lining: brown, remote: navy } },
    { id: 'mix-orange', name: 'Orange, navy tray, yellow remote', colors: { body: orange, tray: navy, lining: white, remote: yellow } },
  ];
  document.querySelectorAll('[data-mix]').forEach(el => el.appendChild(RM.media(mixes[+el.dataset.mix], true)));
  RM.renderGrid($('#grid'));

  // Rendered scroll animations: 60 frames (or data-last + 1) in img/anim/<name>/ (m/ for phones), drawn on a canvas.
  // They load when the scene is almost in view: first frame, then every 8th, then the rest. Until a frame is in, the nearest loaded one shows.
  const still = matchMedia('(prefers-reduced-motion: reduce)'), seqs = {};
  const near = (el, fn) => new IntersectionObserver((e, io) => { if (e.some(x => x.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '10% 0px' }).observe(el);
  document.querySelectorAll('[data-seq]').forEach(box => {
    const cv = document.createElement('canvas'), cx = cv.getContext('2d'), frames = [], LAST = +(box.dataset.last || 59);
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', box.dataset.alt);
    box.appendChild(cv);
    let want = 0, shown = -1;
    const draw = () => {
      let best = -1;
      frames.forEach((im, i) => { if (best < 0 || Math.abs(i - want) < Math.abs(best - want)) best = i; });
      if (best < 0 || best === shown) return;
      const im = frames[best];
      if (cv.width !== im.naturalWidth) { cv.width = im.naturalWidth; cv.height = im.naturalHeight; }
      cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0); shown = best;
    };
    const load = i => new Promise(done => {
      const im = new Image();
      im.onload = () => { frames[i] = im; draw(); done(); };
      im.onerror = done; // a missing frame is skipped
      im.src = `img/anim/${box.dataset.seq}/${dir}${String(i).padStart(3, '0')}.webp`;
    });
    near(box, async () => {
      if (still.matches) return load(LAST);
      const all = [...Array(LAST + 1).keys()], coarse = all.filter(i => i && (i % 8 === 0 || i === LAST));
      await load(0); await Promise.all(coarse.map(load));
      all.filter(i => i && !coarse.includes(i)).forEach(load);
    });
    seqs[box.dataset.seq] = f => { want = Math.round(f); draw(); };
  });

  // 05: the light bar close-up, one picture per state
  $('#bar').innerHTML = [...Array(7).keys()].map(i => `<img loading="lazy" decoding="async" src="img/${dir}bar-${i}.webp" alt="">`).join('');

  // 09: the customizer layers, one stack per look
  const des = $('#vis-design');
  const looks = [['Ivory', ivory, ivory, brown, ivory], ['Midnight, yellow remote', navy, navy, black, yellow], ['Sunshine, navy tray', yellow, navy, white, yellow], ['Orange, ivory remote', orange, orange, brown, ivory], ['Yours: any mix', ivory, orange, white, navy]];
  let look = still.matches ? looks.length - 1 : 0;
  const paintLook = () => [...des.children].forEach((el, i) => el.classList.toggle('on', i === look));
  near(des, () => { des.innerHTML = looks.map(([, body, tray, lining, remote]) => RM.layers({ body, tray, lining, remote }, { sizes: phoneQ.matches ? '210px' : '50vw' })).join(''); paintLook(); });

  // timeline on the right: marks the section in the middle of the screen. The links are plain anchors, so a click jumps there at once.
  const steps = $('#steps'), links = [...steps.children];
  let hush;
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    steps.classList.toggle('names', e.target.classList.contains('scene'));
    steps.classList.add('say'); clearTimeout(hush); hush = setTimeout(() => steps.classList.remove('say'), 1400); // phones: show the name for a moment
  }), { rootMargin: '-50% 0px' });
  links.forEach(a => io.observe($(a.hash)));

  if (!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true }); // URL-bar show/hide must not re-measure the page mid-scroll
  const mm = gsap.matchMedia();
  mm.add({ all: 'all', phone: '(max-width: 800px)', reduce: '(prefers-reduced-motion: reduce)' }, ctx => {
    const { phone, reduce } = ctx.conditions;
    const smooth = phone ? 0.25 : 0.6, k = phone ? 0.45 : 1; // phones: lighter, less lag, smaller travel
    const scrub = (el, vars, trigger, start = 'top bottom', end = 'bottom top') =>
      gsap.to(el, { ...vars, ease: 'none', scrollTrigger: { trigger, start, end, scrub: smooth } });
    // a sticky scene: one scrubbed timeline across the scroll distance, then it holds the finished state.
    // Reduced motion: no scrubbing, jump straight to the finished state.
    const scene = (id, tl) => reduce ? tl.progress(1) : ScrollTrigger.create({ trigger: id, start: 'top top', end: 'bottom bottom', animation: tl, scrub: 0.8 });
    const timeline = onUpdate => gsap.timeline({ defaults: { ease: 'none' }, paused: reduce, onUpdate });

    // Hero: each render drifts at its own speed/direction against the page scroll.
    if (!reduce) {
      scrub('.f1', { yPercent: -90 * k, rotate: -12 * k }, '#hero', 'top top');
      scrub('.f3', { yPercent: 70 * k, rotate: 14 * k }, '#hero', 'top top');
      scrub('.f4', { yPercent: -120 * k, rotate: -8 * k }, '#hero', 'top top');
      if (!phone) scrub('.hero .mark', { xPercent: -6 }, '#hero', 'top top');
    }

    // 02 The remote comes off the speaker (frames 0-48), a hand lies over it (50-74) and the volume falls to level 1. The only gesture it has.
    {
      const lvl = $('#lvl'), waves = lvl.querySelectorAll('.w'), o = { v: 7, f: 0 };
      const tl = timeline(() => { const v = Math.round(o.v); lvl.style.setProperty('--v', .10 + .108 * o.v); lvl.setAttribute('aria-label', 'Volume ' + v); waves.forEach((e, i) => e.style.opacity = (o.v - [.2, 2.6, 4.8][i]) / .8); seqs.fly(o.f); });
      tl.to(o, { f: 48, duration: 3 }).to(o, { f: 89, duration: 3 }, 3.4).to(o, { v: 1, duration: 0.9 }, 4.7).to({}, { duration: 0.8 });
      scene('#remote', tl);
    }

    // 01 The lifted tray snaps on (frames 0-20), then keys (24-36), earbuds (38-58), phone (58-78) and tablet (78-92) land one by one. The earbuds and the phone get a "Charging" label that fills up.
    {
      const o = { f: 0 }, tl = timeline(() => seqs.tray2(o.f));
      [[21, 1.6], [37, 1.2], [58, 1.6], [78, 1.6], [92, 1.2]].forEach(([f, duration]) => tl.to(o, { f, duration }, '>0.35'));
      document.querySelectorAll('#chips li').forEach((b, i) => {
        const c = { v: 0 }, label = document.querySelectorAll('.chg')[i];
        tl.to(c, { v: 1, duration: 2.2, onUpdate() { b.querySelector('b').style.transform = `scaleX(${c.v})`; b.querySelector('em').textContent = Math.round(c.v * 100) + '%'; label.style.setProperty('--v', c.v); label.classList.toggle('on', c.v > 0); } }, [4.8, 6.8][i]);
      });
      tl.to({}, { duration: 0.8 });
      scene('#tray', tl);
    }

    // 03 A tower of four gets built (frames 0-56), changes color three times (57-86), then three speakers move aside (87-146) and show that they are connected.
    {
      const pills = document.querySelectorAll('#pills li'), o = { f: 0 }, links = $('#links');
      const tl = timeline(() => {
        const n = o.f < 62 ? 0 : o.f < 92 ? 1 : 2; pills.forEach((p, i) => p.classList.toggle('on', i === n)); seqs.tower(o.f);
        links.classList.toggle('on', o.f > 145); links.querySelectorAll('.waves').forEach(w => w.classList.toggle('on', o.f > 145));
      });
      tl.to(o, { f: 56, duration: 3.4 });
      [66, 76, 86].forEach(f => tl.to(o, { f, duration: 0.8 }, '+=0.7'));
      tl.to(o, { f: 146, duration: 3.4 }, '+=0.7').to({}, { duration: 2 });
      scene('#stack', tl);
    }

    // 04 The remote goes from room to room, the lamp and the music go with it.
    {
      const [, kitchen, bedroom] = document.querySelectorAll('#vis-rooms > img'), waves = document.querySelectorAll('#vis-rooms .waves'), carry = $('.carry');
      const at = [[44, 83], [60, 42], [91, 84]].map(([xPercent, yPercent]) => ({ xPercent, yPercent }));
      const tl = timeline(() => { const t = tl.time(), n = t < 1.4 ? 0 : t > 2.3 && t < 4 ? 1 : t > 4.9 ? 2 : -1; waves.forEach((w, i) => w.classList.toggle('on', i === n)); });
      waves[0].classList.add('on');
      gsap.set(carry, at[0]);
      tl.to(carry, { ...at[1], duration: 1.4, ease: 'sine.inOut' }, 1.2).to(kitchen, { opacity: 1, duration: 0.6 }, 1.8)
        .to(carry, { ...at[2], duration: 1.4, ease: 'sine.inOut' }, 3.8).to(bedroom, { opacity: 1, duration: 0.6 }, 4.4).to({}, { duration: 1.4 }, 5.2);
      scene('#rooms', tl);
    }

    // 05 Old speakers, record player, TV and phone connect one by one (frames 0-56), then the phone (57-62), the TV (63-68) and the record player (69-101) play.
    // The close-up shows the light bar: blue = connected, green = playing. The dotted Bluetooth line appears when the phone connects, at frame 50.
    {
      const o = { f: 0 }, src = $('#src'), waves = src.querySelectorAll('.waves'), bar = $('#bar'), states = bar.children;
      const tl = timeline(() => {
        const f = o.f, n = [32, 44, 52, 60, 66, 72].filter(x => f >= x).length; // state of the bar: 0 nothing, 1-3 connected, 4-6 playing
        seqs.connect(f); $('#bt').classList.toggle('on', f >= 50);
        src.classList.toggle('on', f >= 22); bar.classList.toggle('on', f >= 22);
        [...states].forEach((im, i) => im.classList.toggle('on', i <= n)); waves.forEach((w, i) => w.classList.toggle('on', n === i + 4));
      });
      tl.to(o, { f: 56, duration: 6 });
      [62, 68, 74].forEach((f, i) => tl.to(o, { f, duration: 0.7 }, i ? '+=1.4' : '+=0.5'));
      scene('#connect', tl.to(o, { f: 101, duration: 2.4 }));
    }

    // 06 The back: the speaker turns (0-26), the lid comes off (30-42), flips and snaps on above the ports (62), the camera moves in (60-84), then the numbers appear.
    {
      const o = { f: 0 }, pins = $('#pins'), tl = timeline(() => { seqs.ports(o.f); pins.classList.toggle('on', o.f >= 85); });
      [[28, 1.6], [42, 1.2], [62, 1.9], [89, 1.9]].forEach(([f, duration]) => tl.to(o, { f, duration }, '>0.35'));
      scene('#ports', tl.to({}, { duration: 2 }));
    }

    // 07 The battery: turn over (0-30), a coin opens the screws (31-60), lid off, a hand grabs the loop (94) and pulls the battery out (120), new one in, lid on, turn back (184-204).
    {
      const o = { f: 0 }, tl = timeline(() => seqs.battery2(o.f));
      [[31, 1.7], [60, 2.4], [78, 1.2], [94, 1.4], [120, 1.9], [150, 2.1], [176, 1.8], [184, 0.7], [204, 1.5]].forEach(([f, duration]) => tl.to(o, { f, duration }, '>0.35'));
      scene('#battery', tl.to({}, { duration: 0.8 }));
    }

    // 08 The app: four screens, one after another. Reduced motion stays on the first.
    {
      const items = document.querySelectorAll('#does li'), screens = document.querySelectorAll('#vis-app img');
      const show = n => { items.forEach((e, i) => e.classList.toggle('on', i === n)); screens.forEach((e, i) => e.classList.toggle('on', i <= n)); };
      const tl = timeline(() => show(Math.min(3, Math.floor(tl.time()))));
      scene('#app', tl.to({}, { duration: 4 }));
      if (reduce) show(0);
    }

    // 09 Design: speaker, tray, leather and remote change color as you scroll.
    {
      const tag = $('#tag');
      const show = i => { look = i; tag.textContent = looks[i][0]; paintLook(); };
      show(0);
      const tl = timeline(() => show(Math.min(looks.length - 1, Math.floor(tl.time()))));
      tl.to({}, { duration: looks.length });
      scene('#design', tl);
      if (reduce) show(looks.length - 1);
    }

    // gentle fade-in for the small features
    if (!reduce) gsap.from('.tile', { opacity: 0, y: 24 * k, duration: 0.5, stagger: 0.05, ease: 'power2.out', scrollTrigger: { trigger: '.tiles', start: 'top 85%', once: true } });
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
