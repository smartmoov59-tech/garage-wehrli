/* ==========================================================
   Garage Wehrli Stéphan — animations et réservation
   Site 100 % statique : aucune donnée envoyée, aucun back-end.
   ========================================================== */
(function () {
  'use strict';

  /* ---------- À COMPLÉTER si le garage fournit ces infos ---------- */
  const CFG = {
    nom: 'Garage Wehrli Stéphan',
    telAffiche: '03 83 51 37 20',
    telHref: '+33383513720',
    adresse: '141 rue Lucien Galtier, 54410 Laneuveville-devant-Nancy',
    // Un numéro en 03 est un fixe : il ne reçoit pas les SMS.
    // Renseigner ici un portable pour activer le bouton « Envoyer par SMS » (ex. '+33612345678').
    sms: '',
    // Renseigner une adresse pour activer le bouton « Envoyer par e-mail ».
    email: '',
    // Jours où le garage est fermé (0 = dimanche, 1 = lundi…) : ils ne sont pas proposés.
    joursFermes: [0],
    // Horaires d'ouverture, quand ils seront connus. Exemple :
    // { 1: '8h – 12h · 14h – 18h30', 2: '…', 3: '…', 4: '…', 5: '…', 6: '8h – 12h', 0: 'Fermé' }
    horaires: null,
    nbJoursProposes: 10
  };

  const html = document.documentElement;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  let lenis = null;

  /* ---------- Outils ---------- */
  const splitCache = new WeakMap();
  function splitChars(el) {
    if (splitCache.has(el)) return splitCache.get(el);
    const txt = el.textContent.trim();
    el.setAttribute('aria-label', txt);
    el.textContent = '';
    const chars = [];
    txt.split(' ').forEach((word, wi, arr) => {
      const w = document.createElement('span');
      w.className = 'w';
      w.setAttribute('aria-hidden', 'true');
      Array.from(word).forEach(ch => {
        const m = document.createElement('span');
        m.className = 'c-mask';
        const c = document.createElement('span');
        c.className = 'c';
        c.textContent = ch;
        m.appendChild(c);
        w.appendChild(m);
        chars.push(c);
      });
      el.appendChild(w);
      if (wi < arr.length - 1) el.appendChild(document.createTextNode(' '));
    });
    splitCache.set(el, chars);
    return chars;
  }
  function splitWords(el) {
    if (splitCache.has(el)) return splitCache.get(el);
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    const out = words.map((w, i) => {
      const s = document.createElement('span');
      s.textContent = w;
      s.style.display = 'inline-block';
      el.appendChild(s);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
      return s;
    });
    splitCache.set(el, out);
    return out;
  }
  function lockScroll(on) {
    if (lenis) { on ? lenis.stop() : lenis.start(); }
    else document.body.style.overflow = on ? 'hidden' : '';
  }

  /* ---------- Compte-tours (SVG généré) ---------- */
  function buildGauge(svg) {
    if (!svg) return;
    const g = svg.querySelector('.gauge__ticks');
    const cx = 100, cy = 95, r = 78;
    for (let i = 0; i <= 20; i++) {
      const a = (-120 + i * 12) * Math.PI / 180;
      const major = i % 4 === 0;
      const r2 = r - (major ? 17 : 9);
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', (cx + r * Math.sin(a)).toFixed(2));
      l.setAttribute('y1', (cy - r * Math.cos(a)).toFixed(2));
      l.setAttribute('x2', (cx + r2 * Math.sin(a)).toFixed(2));
      l.setAttribute('y2', (cy - r2 * Math.cos(a)).toFixed(2));
      if (major) l.setAttribute('class', 'major');
      g.appendChild(l);
    }
    const rr = r + 6, a1 = 84 * Math.PI / 180, a2 = 120 * Math.PI / 180;
    svg.querySelector('.gauge__red').setAttribute('d',
      'M' + (cx + rr * Math.sin(a1)).toFixed(2) + ' ' + (cy - rr * Math.cos(a1)).toFixed(2) +
      ' A' + rr + ' ' + rr + ' 0 0 1 ' + (cx + rr * Math.sin(a2)).toFixed(2) + ' ' + (cy - rr * Math.cos(a2)).toFixed(2));
    gsap.set(svg.querySelector('.gauge__needle'), { rotation: -120, svgOrigin: '100 95' });
  }

  /* ---------- Lenis ---------- */
  function setupLenis() {
    if (reduce || typeof Lenis === 'undefined') return;
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  function goTo(hash) {
    const target = hash === '#top' ? 0 : $(hash);
    if (target === null || target === undefined) return;
    if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
    else if (target === 0) window.scrollTo({ top: 0, behavior: 'smooth' });
    else target.scrollIntoView({ behavior: 'smooth' });
    if (history.replaceState) history.replaceState(null, '', hash);
  }
  function setupAnchors() {
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const h = a.getAttribute('href');
      if (h.length < 2) return;
      e.preventDefault();
      if (menuOpen) { toggleMenu(false); setTimeout(() => goTo(h), 650); }
      else goTo(h);
    });
  }

  /* ---------- Menu plein écran ---------- */
  let menuOpen = false;
  function toggleMenu(force) {
    const burger = $('#burger'), menu = $('#menu');
    menuOpen = typeof force === 'boolean' ? force : !menuOpen;
    burger.setAttribute('aria-expanded', String(menuOpen));
    menu.setAttribute('aria-hidden', String(!menuOpen));
    gsap.killTweensOf('.menu__slats i, .menu__nav a, .menu__tel');
    if (menuOpen) {
      lockScroll(true);
      gsap.set(menu, { visibility: 'visible' });
      gsap.set('.menu__slats i', { transformOrigin: 'top' });
      gsap.timeline()
        .to('.menu__slats i', { scaleY: 1, duration: .7, stagger: .07, ease: 'power4.inOut' })
        .fromTo('.menu__nav a', { x: -70, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .8, stagger: .06, ease: 'expo.out' }, .35)
        .fromTo('.menu__tel', { autoAlpha: 0 }, { autoAlpha: 1, duration: .5 }, .8);
    } else {
      gsap.timeline({ onComplete: () => { gsap.set(menu, { visibility: 'hidden' }); lockScroll(false); } })
        .to('.menu__nav a, .menu__tel', { autoAlpha: 0, duration: .25 })
        .set('.menu__slats i', { transformOrigin: 'bottom' })
        .to('.menu__slats i', { scaleY: 0, duration: .5, stagger: .05, ease: 'power4.inOut' }, .1);
    }
  }
  function setupMenu() {
    $('#burger').addEventListener('click', () => toggleMenu());
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen) toggleMenu(false); });
    matchMedia('(min-width:900px)').addEventListener('change', e => { if (e.matches && menuOpen) toggleMenu(false); });
  }

  /* ---------- Curseur écrou ---------- */
  function setupCursor() {
    if (!finePointer || reduce) return;
    const c = $('.cursor');
    const svg = $('svg', c), lab = $('span', c);
    const xTo = gsap.quickTo(c, 'x', { duration: .35, ease: 'power3' });
    const yTo = gsap.quickTo(c, 'y', { duration: .35, ease: 'power3' });
    let shown = false, last = 0, rot = 0;
    window.addEventListener('pointermove', e => {
      xTo(e.clientX); yTo(e.clientY);
      rot += (e.clientX - last) * .8; last = e.clientX;
      gsap.to(svg, { rotation: rot, duration: .6, ease: 'power3' });
      if (!shown) { shown = true; gsap.to(c, { opacity: 1, duration: .3 }); }
    }, { passive: true });
    document.addEventListener('pointerleave', () => { shown = false; gsap.to(c, { opacity: 0, duration: .3 }); });
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('a,button,[data-cursor],label,input,textarea');
      const label = t && t.dataset ? t.dataset.cursor : null;
      c.classList.toggle('is-label', !!label);
      if (label) lab.textContent = label;
      gsap.to(c, { scale: label ? 1.9 : (t ? 1.35 : 1), duration: .35, ease: 'power3' });
    });
  }

  /* ---------- Boutons magnétiques et tilt 3D ---------- */
  function setupMagnetic() {
    if (!finePointer || reduce) return;
    $$('.magnetic').forEach(el => {
      const xTo = gsap.quickTo(el, 'x', { duration: .7, ease: 'elastic.out(1,.55)' });
      const yTo = gsap.quickTo(el, 'y', { duration: .7, ease: 'elastic.out(1,.55)' });
      el.addEventListener('pointermove', e => {
        const b = el.getBoundingClientRect();
        xTo((e.clientX - (b.left + b.width / 2)) * .28);
        yTo((e.clientY - (b.top + b.height / 2)) * .38);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }
  function tilt(el, max) {
    gsap.set(el, { transformPerspective: 900 });
    const rx = gsap.quickTo(el, 'rotationX', { duration: .5, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: .5, ease: 'power3' });
    el.addEventListener('pointermove', e => {
      const b = el.getBoundingClientRect();
      const px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
      ry((px - .5) * max * 2); rx(-(py - .5) * max * 2);
      el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
      el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }
  function setupTilt() {
    if (!finePointer || reduce) return;
    $$('.card[data-tilt]').forEach(el => tilt(el, 9));
    $$('.g').forEach(el => tilt(el, 5));
    $$('[data-tilt-soft]').forEach(el => tilt(el, 3));
  }

  /* ---------- Vidéos : lecture seulement quand visibles ---------- */
  function setupVideos() {
    const vids = $$('video');
    if (reduce) { vids.forEach(v => { v.removeAttribute('autoplay'); v.pause(); }); return; }
    const io = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
      else v.pause();
    }), { threshold: .05 });
    vids.forEach(v => io.observe(v));
  }

  /* ---------- Loader : rideau métallique ---------- */
  function runLoader(done) {
    const loader = $('#loader');
    if (!loader) { done(); return; }
    if (reduce) { loader.remove(); done(); return; }
    lockScroll(true);
    const num = $('#loaderNum');
    const needle = $('#loaderGauge .gauge__needle');
    const st = { v: 0 };
    gsap.timeline({ onComplete: () => { loader.remove(); lockScroll(false); } })
      .to(st, { v: 100, duration: 2.1, ease: 'power2.inOut', onUpdate: () => { num.textContent = Math.round(st.v); } }, 0)
      .to(needle, { rotation: 108, svgOrigin: '100 95', duration: 2.1, ease: 'power2.inOut' }, 0)
      .to('.loader__center', { scale: .92, autoAlpha: 0, duration: .45, ease: 'power2.in' }, 2.25)
      .to('.loader__curtain', { yPercent: -100, duration: 1.3, ease: 'power4.inOut' }, 2.5)
      .add(done, 3.0);
  }

  /* ---------- Hero ---------- */
  let heroChars = [];
  function prepareHero() {
    $$('[data-hero-split]').forEach(el => { heroChars = heroChars.concat(splitChars(el)); });
    if (reduce) return;
    gsap.set(heroChars, { yPercent: 118, rotation: 5 });
    gsap.set('[data-hero-fade]', { y: 40, autoAlpha: 0 });
    gsap.set('.hero__word', { autoAlpha: 0, scale: 1.12 });
    gsap.set('.fg', { autoAlpha: 0, scale: .6 });
    $('#nav').classList.add('nav--hidden');
  }
  function heroIntro() {
    if (reduce) return;
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .to(heroChars, { yPercent: 0, rotation: 0, duration: 1.5, stagger: .05 }, 0)
      .to('[data-hero-fade]', { y: 0, autoAlpha: 1, duration: 1.2, stagger: .13 }, .3)
      .to('.hero__word', { autoAlpha: 1, scale: 1, duration: 2.2 }, 0)
      .to('.fg', { autoAlpha: .85, scale: 1, duration: 1.6, stagger: .15 }, .2)
      .add(() => $('#nav').classList.remove('nav--hidden'), .7);
    gsap.to('[data-float]', { y: -12, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }

  /* ---------- Navigation, progression, FAB ---------- */
  function setupNavScroll() {
    const nav = $('#nav'), fab = $('.fab');
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: self => {
        const y = self.scroll();
        nav.classList.toggle('nav--solid', y > 60);
        if (!menuOpen) nav.classList.toggle('nav--hidden', y > 360 && self.direction === 1);
        fab.classList.toggle('is-on', y > innerHeight * .7);
      }
    });
    gsap.to('.progress i', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .2 } });
  }

  /* ---------- Animations liées au défilement (tous écrans) ---------- */
  function setupScrollFx() {
    // Titres lettre par lettre
    $$('[data-split]').forEach(h => {
      const chars = splitChars(h);
      gsap.from(chars, { yPercent: 115, rotation: 4, duration: 1.2, ease: 'expo.out', stagger: .028,
        scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
    });

    // Texte qui se révèle mot à mot
    const lead = $('[data-scrub]');
    if (lead) {
      gsap.fromTo(splitWords(lead), { opacity: .14 }, { opacity: 1, ease: 'none', stagger: .12,
        scrollTrigger: { trigger: lead, start: 'top 82%', end: 'bottom 48%', scrub: .5 } });
    }
    gsap.from('.garage__chips li', { y: 30, autoAlpha: 0, stagger: .1, duration: .9, ease: 'expo.out',
      scrollTrigger: { trigger: '.garage__chips', start: 'top 92%', once: true } });

    // Révélation en cercle + parallax dans les cadres
    $$('[data-circle]').forEach(f => {
      gsap.fromTo(f, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(100% at 50% 50%)', duration: 1.7, ease: 'power3.out', clearProps: 'clipPath',
        scrollTrigger: { trigger: f, start: 'top 80%', once: true } });
    });
    $$('[data-parallax]').forEach(img => {
      gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // Hero : parallax multicouche
    const h = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    h.to('.hero__video', { yPercent: 16, scale: 1.1, ease: 'none' }, 0)
     .to('.hero__word', { yPercent: -26, ease: 'none' }, 0)
     .to('.hero__content', { yPercent: -14, autoAlpha: 0, ease: 'none' }, 0)
     .to('.plate--hero', { yPercent: -80, ease: 'none' }, 0);
    $$('.fg').forEach(el => h.to(el, { yPercent: parseFloat(el.dataset.speed) * 320, ease: 'none' }, 0));

    // Bandeaux défilants qui réagissent au scroll
    const bands = [];
    $$('.band__track').forEach((track, i) => {
      track.innerHTML += track.innerHTML;
      const rev = track.hasAttribute('data-reverse');
      const tw = gsap.fromTo(track, { xPercent: rev ? -50 : 0 }, { xPercent: rev ? 0 : -50, duration: 34 + i * 8, ease: 'none', repeat: -1 });
      bands.push(tw);
    });
    ScrollTrigger.create({
      trigger: '.bands', start: 'top bottom', end: 'bottom top',
      onUpdate: self => {
        const boost = self.direction * Math.min(1 + Math.abs(self.getVelocity()) / 220, 9);
        bands.forEach(tw => {
          gsap.to(tw, { timeScale: boost, duration: .25, overwrite: true });
          gsap.to(tw, { timeScale: 1, duration: 1.4, delay: .3, overwrite: false });
        });
      }
    });

    // Chiffres animés
    $$('[data-count]').forEach(el => {
      const end = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), from = +(el.dataset.from || 0);
      const o = { v: from };
      const fmt = v => v.toFixed(dec).replace('.', ',');
      gsap.to(o, { v: end, duration: 2.4, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.v); },
        scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
    gsap.from('.chiffres__list li', { y: 70, autoAlpha: 0, stagger: .13, duration: 1.1, ease: 'expo.out',
      scrollTrigger: { trigger: '.chiffres__list', start: 'top 88%', once: true } });
    gsap.to('.chiffres__gear', { rotation: 140, ease: 'none',
      scrollTrigger: { trigger: '.chiffres', start: 'top bottom', end: 'bottom top', scrub: true } });

    // Galerie : cartes qui se dévoilent par rideau
    gsap.set('.g', { clipPath: 'inset(100% 0% 0% 0%)', y: 50 });
    ScrollTrigger.batch('.g', {
      start: 'top 94%', once: true,
      onEnter: els => gsap.to(els, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 1.2, ease: 'expo.out', stagger: .12, clearProps: 'clipPath' })
    });

    // Avis
    gsap.fromTo('.stars__fg', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.8, ease: 'power3.out',
      scrollTrigger: { trigger: '.avis__score', start: 'top 88%', once: true } });
    gsap.from('.quote', { y: 90, rotation: 5, autoAlpha: 0, stagger: .14, duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: '.avis__rail', start: 'top 88%', once: true } });

    // Liste « avant de venir » : cases cochées une à une
    ScrollTrigger.create({
      trigger: '.checklist', start: 'top 85%', once: true,
      onEnter: () => $$('.checklist li').forEach((li, i) => setTimeout(() => li.classList.add('on'), 350 + i * 260))
    });

    // Réservation et accès
    gsap.from('.resa__paper', { y: 80, autoAlpha: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.resa__paper', start: 'top 88%', once: true } });
    gsap.from('.plate--big', { x: -120, rotation: -6, autoAlpha: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.plate--big', start: 'top 90%', once: true } });
    gsap.fromTo('.map', { clipPath: 'inset(-30px -30px 100% -30px)' }, { clipPath: 'inset(-30px -30px -30px -30px)', duration: 1.5, ease: 'expo.out', clearProps: 'clipPath', scrollTrigger: { trigger: '.map', start: 'top 88%', once: true } });

    // Pied de page : grand nom
    const big = $('.foot__giant span');
    if (big) {
      gsap.from(splitChars(big), { yPercent: 105, duration: 1.4, ease: 'expo.out', stagger: .07,
        scrollTrigger: { trigger: '.foot__giant', start: 'top 92%', once: true } });
    }
  }

  /* ---------- Sections pinnées (bureau uniquement) ---------- */
  function setupPins() {
    // 1) Vidéo qui s'ouvre en écrou
    (function () {
      const wrap = $('.capot__media'), vid = $('.capot__video');
      const HEX0 = 'polygon(36% 33%, 64% 33%, 76% 50%, 64% 67%, 36% 67%, 24% 50%)';
      const HEX1 = 'polygon(0% 0%, 100% 0%, 100% 50%, 100% 100%, 0% 100%, 0% 50%)';
      gsap.set(wrap, { clipPath: HEX0 });
      gsap.set(vid, { scale: 1.4 });
      gsap.set('.capot__after', { y: 34 });
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.capot', start: 'top top', end: '+=175%', pin: '.capot__pin', scrub: .6, anticipatePin: 1 } })
        .to(wrap, { clipPath: HEX1, ease: 'power2.inOut', duration: 1 }, 0)
        .to(vid, { scale: 1, duration: 1 }, 0)
        .to('.capot__t--1', { xPercent: -80, ease: 'power2.in', duration: .8 }, .35)
        .to('.capot__t--2', { xPercent: 80, ease: 'power2.in', duration: .8 }, .35)
        .to('.capot__title', { autoAlpha: 0, duration: .3 }, .85)
        .to('.capot__after', { autoAlpha: 1, y: 0, duration: .45 }, 1.05)
        .to({}, { duration: .35 });
    })();

    // 2) Parcours : étapes pinnées + compte-tours
    (function () {
      html.classList.add('pin-story');
      const steps = $$('.step'), n = steps.length;
      const needle = $('#storyGauge .gauge__needle');
      const num = $('#storyNum');
      const dots = $$('.story__ticks i');
      gsap.set(steps.slice(1), { autoAlpha: 0 });
      gsap.set(needle, { rotation: -120, svgOrigin: '100 95' });
      const tl = gsap.timeline({ defaults: { ease: 'none' } });
      // Une étape = une scène : l'ancienne sort entièrement (texte puis photo, vers le haut)
      // AVANT que le texte de la nouvelle n'entre. Sinon le nouveau texte (qui occupe la
      // colonne de l'ancienne photo, car les étapes alternent) s'affiche par-dessus.
      const t0 = .8, GAP = 1.3;
      const stepT = i => t0 + (i - 1) * GAP;
      steps.forEach((s, i) => {
        if (i === 0) return;
        const prev = steps[i - 1], t = stepT(i);
        const pPhoto = prev.querySelector('.step__photo');
        const sTxt = s.querySelectorAll('.step__txt > *');
        tl.to(prev.querySelectorAll('.step__txt > *'), { yPercent: -35, autoAlpha: 0, stagger: .04, duration: .28, ease: 'power2.in' }, t - .1)
          .fromTo(pPhoto, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: .4, ease: 'power2.in', immediateRender: false }, t - .1)
          .set(s, { autoAlpha: 1 }, t - .1)
          .set(prev, { autoAlpha: 0 }, t + .32)
          .fromTo(s.querySelector('.step__photo'), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .55, ease: 'power3.out' }, t + .3)
          .fromTo(s.querySelector('.step__photo img'), { scale: 1.3 }, { scale: 1, duration: .9, ease: 'power2.out' }, t + .3)
          .fromTo(sTxt, { yPercent: 45, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, stagger: .06, duration: .4, ease: 'power3.out' }, t + .42);
      });
      const D = stepT(n - 1) + 1.0 + .7;
      tl.to(needle, { rotation: 104, svgOrigin: '100 95', duration: D, ease: 'none' }, 0);
      tl.to({}, { duration: D - tl.duration() > 0 ? D - tl.duration() : .01 });
      ScrollTrigger.create({
        animation: tl, trigger: '.story__pin', start: 'top top', end: () => '+=' + Math.round(innerHeight * D * .9),
        pin: true, scrub: .6, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: self => {
          const time = self.progress * tl.duration();
          let idx = 0;
          for (let i = 1; i < n; i++) if (time >= stepT(i) + .2) idx = i;
          num.textContent = String(idx + 1).padStart(2, '0');
          dots.forEach((d, i) => d.classList.toggle('on', i === idx));
        }
      });
      dots[0] && dots[0].classList.add('on');
    })();

    // 3) Prestations : défilement horizontal piloté par le scroll vertical
    (function () {
      html.classList.add('pin-services');
      const track = $('#track');
      const dist = () => Math.max(0, track.scrollWidth - innerWidth);
      const st = { trigger: '.services__pin', start: 'top top', end: () => '+=' + dist(), invalidateOnRefresh: true };
      gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: Object.assign({ pin: true, scrub: .8, anticipatePin: 1 }, st) });
      gsap.to('.services__bar i', { scaleX: 1, ease: 'none', scrollTrigger: Object.assign({ scrub: true }, st) });
      gsap.from('.card', { y: 90, rotation: 4, autoAlpha: 0, stagger: .07, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: '.services__pin', start: 'top 75%', once: true } });
    })();
  }

  /* ---------- Galerie : lightbox ---------- */
  function setupLightbox() {
    const dlg = $('#lightbox'), img = $('#lbImg'), cap = $('#lbCap');
    const items = $$('.g');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    let cur = 0;
    const show = i => {
      cur = (i + items.length) % items.length;
      const src = items[cur].querySelector('img');
      img.src = src.currentSrc || src.src;
      img.alt = src.alt;
      cap.textContent = items[cur].querySelector('.g__cap').textContent;
    };
    items.forEach((b, i) => b.addEventListener('click', () => { show(i); dlg.showModal(); lockScroll(true); }));
    $('.lightbox__close').addEventListener('click', () => dlg.close());
    $('.lightbox__nav--prev').addEventListener('click', () => show(cur - 1));
    $('.lightbox__nav--next').addEventListener('click', () => show(cur + 1));
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => lockScroll(false));
    dlg.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key === 'ArrowRight') show(cur + 1);
    });
  }

  /* ---------- Avis : carrousel ---------- */
  function setupRail() {
    const rail = $('#rail');
    if (!rail) return;
    const step = dir => {
      const card = $('.quote', rail);
      const gap = parseFloat(getComputedStyle(rail).columnGap) || 24;
      rail.scrollBy({ left: dir * (card.offsetWidth + gap), behavior: reduce ? 'auto' : 'smooth' });
    };
    $('#railPrev').addEventListener('click', () => step(-1));
    $('#railNext').addEventListener('click', () => step(1));
    rail.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
  }

  /* ---------- Horaires (si renseignés) ---------- */
  function setupHours() {
    if (!CFG.horaires) return;
    const names = { 1: 'Lundi', 2: 'Mardi', 3: 'Mercredi', 4: 'Jeudi', 5: 'Vendredi', 6: 'Samedi', 0: 'Dimanche' };
    const tb = $('#hoursTable tbody');
    [1, 2, 3, 4, 5, 6, 0].forEach(d => {
      if (!CFG.horaires[d]) return;
      const tr = document.createElement('tr');
      tr.innerHTML = '<td>' + names[d] + '</td><td>' + CFG.horaires[d] + '</td>';
      tb.appendChild(tr);
    });
    $('#hoursTable').hidden = false;
    $('#hoursMsg').hidden = true;
  }

  /* ---------- Réservation : fiche d'atelier ---------- */
  function setupBooking() {
    const form = $('#ficheForm'), ticket = $('#ticket'), body = $('#ticketBody'), note = $('#actNote');
    if (!form) return;
    const pad = n => String(n).padStart(2, '0');
    const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const fWd = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });
    const fMo = new Intl.DateTimeFormat('fr-FR', { month: 'short' });
    const fLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

    // Jours proposés (à partir de demain, hors jours de fermeture)
    const days = $('#days');
    const d = new Date(); d.setHours(0, 0, 0, 0);
    let added = 0, guard = 0;
    while (added < CFG.nbJoursProposes && guard++ < 40) {
      d.setDate(d.getDate() + 1);
      if (CFG.joursFermes.indexOf(d.getDay()) > -1) continue;
      days.insertAdjacentHTML('beforeend',
        '<label class="day"><input type="radio" name="jour" value="' + iso(d) + '"><span><b>' +
        fWd.format(d).replace('.', '') + '</b><i>' + d.getDate() + '</i><small>' + fMo.format(d) + '</small></span></label>');
      added++;
    }
    $('#ficheNo').textContent = 'N° ' + (1000 + Math.floor(Math.random() * 9000));

    const setErr = (name, msg) => {
      const p = $('[data-err="' + name + '"]', form);
      if (p) p.textContent = msg || '';
      const f = p && p.closest('.field, div');
      if (f) f.classList.toggle('has-err', !!msg);
    };
    let data = null;

    form.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(form);
      const nom = (fd.get('nom') || '').trim();
      const tel = (fd.get('tel') || '').trim();
      const veh = (fd.get('veh') || '').trim();
      const immat = (fd.get('immat') || '').trim().toUpperCase();
      const msg = (fd.get('msg') || '').trim();
      const motifs = fd.getAll('motif');
      const jour = fd.get('jour');
      const creneau = fd.get('creneau') || 'matin';
      let first = null;
      const bad = (name, text, el) => { setErr(name, text); if (!first) first = el; };
      ['nom', 'tel', 'veh', 'motif', 'jour'].forEach(n => setErr(n, ''));
      if (nom.length < 2) bad('nom', 'Indiquez votre nom.', $('#f-nom'));
      if (tel.replace(/\D/g, '').length < 9) bad('tel', 'Indiquez un numéro où vous joindre.', $('#f-tel'));
      if (veh.length < 2) bad('veh', 'Indiquez la marque et le modèle.', $('#f-veh'));
      if (!motifs.length) bad('motif', 'Choisissez au moins un motif.', $('#motifs input'));
      if (!jour) bad('jour', 'Choisissez un jour.', $('#days input'));
      if (first) { first.focus(); return; }

      const [y, m, dd] = jour.split('-').map(Number);
      const date = new Date(y, m - 1, dd);
      const jourLong = fLong.format(date);
      data = { nom, tel, veh, immat, motifs, msg, date, jourLong, creneau };

      const lines = [
        'DEMANDE DE RENDEZ-VOUS',
        CFG.nom,
        '',
        'Nom        : ' + nom,
        'Téléphone  : ' + tel,
        'Véhicule   : ' + veh + (immat ? ' (' + immat + ')' : ''),
        'Motif      : ' + motifs.join(', '),
        'Jour       : ' + jourLong,
        'Créneau    : ' + creneau
      ];
      if (msg) lines.push('Symptôme   : ' + msg);
      lines.push('', 'Demande à confirmer par le garage.');
      data.text = lines.join('\n');
      body.textContent = data.text;

      // Boutons d'envoi selon les coordonnées disponibles
      const enc = encodeURIComponent(data.text);
      const sms = $('#actSms'), mail = $('#actMail'), share = $('#actShare');
      if (CFG.sms) { sms.href = 'sms:' + CFG.sms + '?&body=' + enc; sms.hidden = false; }
      if (CFG.email) { mail.href = 'mailto:' + CFG.email + '?subject=' + encodeURIComponent('Demande de rendez-vous : ' + nom) + '&body=' + enc; mail.hidden = false; }
      if (navigator.share) share.hidden = false;
      note.textContent = '';

      // Affichage : la fiche « sort de l'imprimante »
      form.hidden = true;
      ticket.hidden = false;
      if (!reduce) {
        gsap.fromTo('.ticket__paper', { clipPath: 'inset(0 0 100% 0)', y: -30 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 1.6, ease: 'steps(28)', clearProps: 'clipPath' });
        gsap.fromTo('.ticket__actions > *', { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .07, duration: .7, delay: 1.3, ease: 'expo.out' });
      }
      const top = $('#reserver').getBoundingClientRect().top + window.scrollY - 20;
      if (lenis) lenis.scrollTo(top, { duration: 1.2 }); else window.scrollTo({ top, behavior: 'smooth' });
    });

    $('#actEdit').addEventListener('click', () => {
      ticket.hidden = true; form.hidden = false;
      if (!reduce) gsap.from(form, { y: 30, autoAlpha: 0, duration: .8, ease: 'expo.out' });
    });

    $('#actCopy').addEventListener('click', async () => {
      if (!data) return;
      try { await navigator.clipboard.writeText(data.text); }
      catch (e) {
        const ta = document.createElement('textarea');
        ta.value = data.text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (e2) { /* rien */ }
        ta.remove();
      }
      note.textContent = 'Fiche copiée : collez-la dans un message ou lisez-la au téléphone.';
    });

    $('#actShare').addEventListener('click', () => {
      if (data && navigator.share) navigator.share({ title: 'Demande de rendez-vous : ' + CFG.nom, text: data.text }).catch(() => {});
    });

    $('#actIcs').addEventListener('click', () => {
      if (!data) return;
      const h1 = data.creneau === 'matin' ? 9 : 14;
      const dt = (dateObj, h) => dateObj.getFullYear() + pad(dateObj.getMonth() + 1) + pad(dateObj.getDate()) + 'T' + pad(h) + '0000';
      const esc = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
      const now = new Date();
      const stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + 'T' + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + pad(now.getUTCSeconds()) + 'Z';
      const fold = line => { const out = []; while (line.length > 72) { out.push(line.slice(0, 72)); line = ' ' + line.slice(72); } out.push(line); return out.join('\r\n'); };
      const lines = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Garage Wehrli Stephan//Reservation//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        'UID:' + Date.now() + '@garage-wehrli',
        'DTSTAMP:' + stamp,
        'DTSTART:' + dt(data.date, h1),
        'DTEND:' + dt(data.date, h1 + 1),
        'SUMMARY:' + esc('Rendez-vous garage (à confirmer) : ' + CFG.nom),
        'LOCATION:' + esc(CFG.adresse),
        'DESCRIPTION:' + esc(data.text + '\n\nÀ confirmer par téléphone : ' + CFG.telAffiche),
        'STATUS:TENTATIVE',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Rendez-vous garage demain', 'TRIGGER:-P1D', 'END:VALARM',
        'END:VEVENT', 'END:VCALENDAR'
      ].map(fold);
      const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'rdv-garage-wehrli.ics';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      note.textContent = 'Fichier d\u2019agenda téléchargé (rendez-vous à confirmer par téléphone).';
    });
  }

  /* ---------- Rabats : rivets ---------- */
  function addRivets() {
    $$('.flap').forEach(f => {
      const r = document.createElement('span');
      r.className = 'rivet';
      r.setAttribute('aria-hidden', 'true');
      f.after(r);
    });
  }

  /* ---------- Démarrage ---------- */
  function init() {
    gsap.registerPlugin(ScrollTrigger);
    setupLenis();
    buildGauge($('#loaderGauge'));
    buildGauge($('#storyGauge'));
    addRivets();
    setupAnchors();
    setupMenu();
    setupBooking();
    setupLightbox();
    setupRail();
    setupHours();
    setupVideos();
    setupCursor();
    setupMagnetic();
    setupTilt();
    $('#year').textContent = new Date().getFullYear();
    prepareHero();

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => { setupNavScroll(); setupScrollFx(); });
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      setupPins();
      return () => html.classList.remove('pin-story', 'pin-services');
    });

    if (reduce) {
      $$('[data-count]').forEach(el => { el.textContent = String(el.dataset.count).replace('.', ','); });
      $$('.checklist li').forEach(li => li.classList.add('on'));
      $('.fab').classList.add('is-on');
    }

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);

    runLoader(heroIntro);
    html.classList.add('ready');
  }

  try {
    init();
  } catch (err) {
    console.error(err);
    const l = $('#loader'); if (l) l.remove();
    html.classList.remove('pin-story', 'pin-services');
    lockScroll(false);
    document.body.style.overflow = '';
  }
})();
