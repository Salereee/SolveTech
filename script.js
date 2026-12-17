/* SolveTech — interacciones y animaciones (GSAP + ScrollTrigger).
   Si GSAP no carga o el usuario pide menos movimiento, el sitio queda
   completo y visible: solo se pierde la animación. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* --- Alto real de la ventana (los emuladores y iOS no siempre coinciden con 100svh) --- */
  function setAppH() { root.style.setProperty('--app-h', window.innerHeight + 'px'); }
  setAppH();
  window.addEventListener('resize', setAppH, { passive: true });

  /* --- Menú móvil, anclas y navbar --- */
  var navLinks = $('.nav-links');
  var navbar = $('.navbar');
  $('.menu-toggle').addEventListener('click', function () { navLinks.classList.toggle('active'); });
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var t = document.querySelector(a.getAttribute('href'));
      if (t) { e.preventDefault(); t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
      navLinks.classList.remove('active');
    });
  });
  window.addEventListener('scroll', function () {
    navbar.classList.toggle('scrolled', (window.scrollY || window.pageYOffset) > 40);
  }, { passive: true });

  /* --- Navegación activa por sección --- */
  var navAnchors = $$('.nav-links a[href^="#"]');
  var navIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) {
        navAnchors.forEach(function (l) { l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id); });
      }
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  $$('section[id]').forEach(function (s) { navIO.observe(s); });

  /* --- Botón flotante: oculto sobre el hero y sobre el pie --- */
  var fabBox = $('#floatingActions');
  var hero = $('#inicio');
  var footer = $('.footer');
  var overHero = true, overFooter = false;
  function syncFab() {
    var show = !overHero && !overFooter;
    var was = fabBox.classList.contains('is-visible');
    fabBox.classList.toggle('is-visible', show);
    if (show && !was && hasGsap && !reduce) {
      window.gsap.fromTo(fabBox.children, { scale: 0.7 }, { scale: 1, duration: 0.6, stagger: 0.08, ease: 'back.out(1.8)', overwrite: 'auto' });
    }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { overHero = e[0].isIntersecting; syncFab(); }, { threshold: 0.35 }).observe(hero);
    new IntersectionObserver(function (e) { overFooter = e[0].isIntersecting; syncFab(); }, { threshold: 0.05 }).observe(footer);
  } else { fabBox.classList.add('is-visible'); }

  /* --- Intro sin animación: se retira enseguida --- */
  var intro = $('#introSplash');
  if (!hasGsap || reduce) {
    if (intro) { window.setTimeout(function () { intro.classList.add('intro-hide'); }, reduce ? 200 : 2400); intro.addEventListener('click', function () { intro.classList.add('intro-hide'); }); }
    var bar0 = $('.scroll-progress span');
    window.addEventListener('scroll', function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar0.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')';
    }, { passive: true });
    $$('.mw').forEach(function (w) { w.style.opacity = 1; });
    return;
  }

  /* =====================================================================
     GSAP
     ===================================================================== */
  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  root.classList.add('gsap-on');

  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* Seguro: si algo se atora, todo queda visible a los 3.5 s */
  var safety = window.setTimeout(function () {
    gsap.set('.hero .eyebrow, .hero .word, .hero .lead-text, .hero-actions, .hero-tags, .hero .frame, .scroll-cue', { clearProps: 'opacity,transform,visibility' });
    if (intro) intro.classList.add('intro-hide');
  }, 3500);

  /* Titulares por palabra */
  $$('[data-split]').forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(function (w) { return '<span class="sw" aria-hidden="true">' + w + '</span>'; }).join(' ');
  });

  /* Estados iniciales (después de que el intro tape la pantalla) */
  gsap.set('.hero .eyebrow, .hero .lead-text, .hero-actions, .hero-tags, .scroll-cue', { opacity: 0, y: 22 });
  gsap.set('.hero .word', { opacity: 0, y: 46, rotate: 2 });
  gsap.set('.hero .frame', { opacity: 0, y: 90, rotationX: 14, rotationY: -16, transformPerspective: 1400 });
  gsap.set('.reveal-s', { opacity: 0, y: 34 });
  gsap.set('[data-split] .sw', { opacity: 0, y: 34 });

  /* ---------- Hero ---------- */
  var heroTl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' }, onComplete: function () { window.clearTimeout(safety); } });
  heroTl
    .to('.hero .eyebrow', { opacity: 1, y: 0, duration: 0.7 })
    .to('.hero .word', { opacity: 1, y: 0, rotate: 0, duration: 1, stagger: 0.07 }, '-=0.35')
    .to('.hero .lead-text, .hero-actions, .hero-tags', { opacity: 1, y: 0, duration: 0.8, stagger: 0.1 }, '-=0.55')
    .to('.hero .frame', { opacity: 1, y: 0, rotationX: 5, rotationY: -9, duration: 1.4, stagger: 0.16, ease: 'power4.out' }, '-=1.1')
    .to('.scroll-cue', { opacity: 1, y: 0, duration: 0.8 }, '-=0.6')
    .add(function () { startFloat(); });

  /* Flotación suave de los marcos */
  var floats = [];
  function startFloat() {
    if (floats.length) return;
    $$('.hero .frame').forEach(function (f, i) {
      floats.push(gsap.to(f, { y: (i % 2 ? 1 : -1) * 10, duration: 3.4 + i * 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    });
  }

  /* ---------- Intro ---------- */
  function playIntro() {
    if (!intro) { heroTl.play(); return; }
    var tl = gsap.timeline({ onComplete: function () { intro.classList.add('intro-hide'); } });
    tl.fromTo('#introSplash img', { opacity: 0, scale: 0.86 }, { opacity: 1, scale: 1, duration: 0.8, ease: 'power3.out' })
      .to('.intro-line', { scaleX: 1, duration: 0.7, ease: 'power2.inOut' }, '-=0.3')
      .addLabel('curtain', '+=0.15')
      .to('#introSplash img, .intro-line', { opacity: 0, y: -16, duration: 0.35, ease: 'power2.in' }, 'curtain')
      .to(intro, { yPercent: -100, duration: 0.9, ease: 'power4.inOut' }, 'curtain+=0.1')
      .add(function () { heroTl.play(); }, 'curtain+=0.45');
    intro.addEventListener('click', function () { tl.seek('curtain+=0.3'); });
  }
  playIntro();

  /* Brillo que sigue al cursor + inclinación de los marcos (solo mouse) */
  if (fine) {
    var spot = $('.hero-spot');
    var sx = gsap.quickTo(spot, 'x', { duration: 0.6, ease: 'power3' });
    var sy = gsap.quickTo(spot, 'y', { duration: 0.6, ease: 'power3' });
    var stage = $('.hero-stage');
    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      sx(e.clientX - r.left); sy(e.clientY - r.top);
      gsap.to(spot, { opacity: 1, duration: 0.6, overwrite: 'auto' });
      if (stage && window.innerWidth >= 1024) {
        var nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
        $$('.hero .frame').forEach(function (f, i) {
          gsap.to(f, { rotationY: -9 + nx * 10, rotationX: 5 - ny * 8, x: nx * (14 + i * 10), duration: 1.1, ease: 'power3.out', overwrite: 'auto' });
        });
      }
    });
    hero.addEventListener('mouseleave', function () { gsap.to(spot, { opacity: 0, duration: 0.8 }); });

    /* Botones magnéticos */
    $$('.magnetic').forEach(function (b) {
      var mx = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' });
      var my = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        mx((e.clientX - r.left - r.width / 2) * 0.22); my((e.clientY - r.top - r.height / 2) * 0.32);
      });
      b.addEventListener('mouseleave', function () { mx(0); my(0); });
    });
  }

  /* ---------- Scroll global ---------- */
  gsap.to('.scroll-progress span', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.2 } });

  var mm = gsap.matchMedia();

  /* Hero: el contenido se aleja al bajar; los resplandores hacen parallax (escritorio) */
  mm.add('(min-width: 1024px)', function () {
    gsap.to('.hero .hero-copy', { y: -70, opacity: 0.1, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 20%', scrub: true } });
    gsap.to('.hero-stage', { y: -120, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero-glow-a', { y: 160, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero-glow-b', { y: -120, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  });

  /* Marquee que reacciona a la velocidad del scroll */
  var mq = gsap.to('.marquee-track', { xPercent: -50, duration: 40, ease: 'none', repeat: -1 });
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: function (self) {
      var v = Math.min(Math.abs(self.getVelocity()) / 260, 6);
      gsap.to(mq, { timeScale: 1 + v, duration: 0.2, overwrite: true });
      gsap.to(mq, { timeScale: 1, duration: 1.2, delay: 0.2 });
    }
  });

  /* Manifiesto: cada palabra se enciende con el scroll */
  var manifesto = $('[data-manifesto]');
  ScrollTrigger.create({
    trigger: manifesto, start: 'top 82%', end: 'bottom 48%', scrub: true,
    onUpdate: function (self) { manifesto.style.setProperty('--p', self.progress.toFixed(4)); }
  });

  /* Reveals genéricos */
  ScrollTrigger.batch('.reveal-s', {
    start: 'top 90%', once: true,
    onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 0.95, ease: 'power3.out', stagger: 0.1, overwrite: true }); }
  });
  $$('[data-split]').forEach(function (el) {
    ScrollTrigger.create({
      trigger: el, start: 'top 85%', once: true,
      onEnter: function () { gsap.to($$('.sw', el), { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09 }); }
    });
  });

  /* Planes */
  gsap.set('.pricing-card', { opacity: 0, y: 50 });
  ScrollTrigger.batch('.pricing-card', {
    start: 'top 90%', once: true,
    onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.14 }); }
  });

  /* Contacto: el resplandor respira */
  gsap.to('.contact-glow', { scale: 1.18, opacity: 0.75, duration: 3.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });

  /* ---------- Servicios ---------- */
  var servicios = $('.services');
  var cards = $$('.service-card');
  var counter = $('[data-count]');

  mm.add('(min-width: 1024px)', function () {
    servicios.classList.add('is-pinned');
    gsap.set(cards, { opacity: 0, y: 70, scale: 0.96 });
    gsap.set(cards[0], { opacity: 1, y: 0, scale: 1 });
    var tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: {
        trigger: $('.services .pin-box'), start: 'top top', end: '+=' + Math.round(window.innerHeight * 2.2),
        pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: function (self) { counter.textContent = '0' + (Math.min(2, Math.floor(self.progress * 3 * 0.999)) + 1); }
      }
    });
    tl.to({}, { duration: 0.6 })
      .to(cards[0], { opacity: 0, y: -60, scale: 0.96, duration: 1 })
      .to(cards[1], { opacity: 1, y: 0, scale: 1, duration: 1 }, '<0.25')
      .to({}, { duration: 0.6 })
      .to(cards[1], { opacity: 0, y: -60, scale: 0.96, duration: 1 })
      .to(cards[2], { opacity: 1, y: 0, scale: 1, duration: 1 }, '<0.25')
      .to({}, { duration: 0.6 });
    return function () {
      servicios.classList.remove('is-pinned');
      gsap.set(cards, { clearProps: 'all' });
    };
  });

  mm.add('(max-width: 1023px)', function () {
    /* Móvil: el texto sube y la tarjeta se descubre con clip-path, ligado al scroll */
    cards.forEach(function (c) {
      gsap.fromTo(c, { opacity: 0.2, y: 40, clipPath: 'inset(0 0 38% 0 round 22px)' }, {
        opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0 round 22px)', ease: 'none',
        scrollTrigger: { trigger: c, start: 'top 92%', end: 'top 55%', scrub: true }
      });
    });
    return function () { gsap.set(cards, { clearProps: 'all' }); };
  });

  /* ---------- Portafolio ---------- */
  var port = $('.portfolio');
  var track = $('.portfolio-track');
  var works = $$('.work');
  var pcount = $('[data-pcount]');
  var pbar = $('.portfolio-progress .bar span');

  mm.add('(min-width: 1024px)', function () {
    port.classList.add('is-pinned');
    var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
    gsap.to(track, {
      x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: {
        trigger: $('.portfolio .pin-box'), start: 'top top',
        end: function () { return '+=' + dist(); },
        pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: function (self) {
          pcount.textContent = '0' + (Math.min(2, Math.round(self.progress * 2)) + 1);
          pbar.style.transform = 'scaleX(' + self.progress.toFixed(3) + ')';
        }
      }
    });
    return function () {
      port.classList.remove('is-pinned');
      gsap.set(track, { clearProps: 'all' });
    };
  });

  mm.add('(max-width: 1023px)', function () {
    gsap.set(works, { opacity: 0, y: 50 });
    ScrollTrigger.batch(works, {
      start: 'top 90%', once: true,
      onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12 }); }
    });
    works.forEach(function (w) {
      gsap.fromTo($('img', w), { scale: 1.12 }, {
        scale: 1, ease: 'none',
        scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom 40%', scrub: true }
      });
    });
    return function () { gsap.set(works, { clearProps: 'all' }); gsap.set($$('img', track), { clearProps: 'all' }); };
  });

  /* Recalcular cuando cargan fuentes e imágenes */
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(function () { ScrollTrigger.refresh(); }); }
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
