/* December seasonal layer.
   Active only during December (visitor's local time): hangs a string of
   Christmas lights beneath the navbar, adds a faint snowfall in the brand
   palette and a Nollaig Shona greeting in the homepage hero and footer.
   All motion is skipped under prefers-reduced-motion and the snow pauses
   when the tab is hidden. Styles live in style.css (.xmas-* rules). */
(function () {
  'use strict';

  var now = new Date();
  if (now.getMonth() !== 11) return; /* January = 0, December = 11 */

  var root = document.documentElement;
  root.classList.add('is-christmas');

  var reduceMotion = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false, addEventListener: null, addListener: null };

  /* -------------------------------------------------------------------
     String of lights hung from the navbar bottom edge
     ------------------------------------------------------------------- */
  var SWAG_W = 240;
  var SWAG_COUNT = 24; /* 5,760px wide, centred: covers ultra-wide screens */
  var BULB_T = [0.1, 0.3, 0.5, 0.7, 0.9]; /* positions along the swag curve */
  var PALETTE = [
    'blue', 'gold', 'red', 'cyan', 'warm',
    'green', 'blue', 'gold', 'cyan', 'red'
  ];

  function hash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function buildGarland() {
    var garland = document.createElement('div');
    garland.className = 'xmas-garland';
    garland.setAttribute('aria-hidden', 'true');

    var frag = document.createDocumentFragment();
    var bulbIndex = 0;

    for (var s = 0; s < SWAG_COUNT; s++) {
      var swag = document.createElement('div');
      swag.className = 'xmas-swag';

      /* Cascade the current pulse from left to right across swags */
      var phase = (s * 0.11) % 2.2;
      swag.style.setProperty('--xmas-delay', (-(2.2 - phase)).toFixed(2) + 's');

      swag.innerHTML =
        '<svg class="xmas-swag-wire" viewBox="0 0 240 40" width="240" height="40" aria-hidden="true" focusable="false">' +
          '<path class="xmas-wire" d="M0 3 Q120 66 240 3"></path>' +
          '<path class="xmas-wire-current" d="M0 3 Q120 66 240 3"></path>' +
        '</svg>';

      for (var b = 0; b < BULB_T.length; b++) {
        var t = BULB_T[b];
        var x = SWAG_W * t;
        /* Quadratic Bezier y for P0(0,3) P1(120,66) P2(240,3) */
        var y = 3 + 2 * t * (1 - t) * (66 - 3);
        var color = PALETTE[(bulbIndex + s * 2) % PALETTE.length];

        var h1 = hash(bulbIndex + 1);
        var h2 = hash(bulbIndex * 2.3 + 7);

        var bulb = document.createElement('span');
        bulb.className = 'xmas-bulb xmas-bulb--' + color;
        bulb.style.left = x.toFixed(1) + 'px';
        bulb.style.top = y.toFixed(1) + 'px';
        bulb.style.setProperty('--xmas-dur', (2.4 + h1 * 2.4).toFixed(2) + 's');
        bulb.style.setProperty('--xmas-delay', (-(h2 * 4.8)).toFixed(2) + 's');
        bulb.style.setProperty('--xmas-sway', (4.2 + h2 * 2.8).toFixed(2) + 's');
        bulb.style.setProperty('--xmas-sway-delay', (-(h1 * 5)).toFixed(2) + 's');
        swag.appendChild(bulb);
        bulbIndex++;
      }

      frag.appendChild(swag);
    }

    garland.appendChild(frag);
    document.body.appendChild(garland);
  }

  /* -------------------------------------------------------------------
     Greetings
     ------------------------------------------------------------------- */
  function addHeroGreeting() {
    var hero = document.querySelector('.hero .hero-content');
    if (!hero) return;

    var greeting = document.createElement('p');
    greeting.className = 'xmas-greeting';
    greeting.innerHTML =
      '<span class="xmas-greeting-icon" aria-hidden="true">&#10022;</span>' +
      '<span class="xmas-greeting-text">Nollaig Shona &middot; Merry Christmas from Maher Electrical</span>' +
      '<span class="xmas-greeting-icon" aria-hidden="true">&#10022;</span>';

    var heading = hero.querySelector('h1');
    if (heading) hero.insertBefore(greeting, heading);
    else hero.insertBefore(greeting, hero.firstChild);
  }

  function addFooterGreeting() {
    var copy = document.querySelector('.footer .footer-copy');
    if (!copy || !copy.parentNode) return;

    var greeting = document.createElement('p');
    greeting.className = 'xmas-footer';
    greeting.innerHTML =
      '<span class="xmas-star" aria-hidden="true">&#10022;</span> ' +
      'Nollaig Shona Dhaoibh &mdash; wishing you a bright &amp; safe Christmas from Maher Electrical ' +
      '<span class="xmas-star" aria-hidden="true">&#10022;</span>';

    copy.parentNode.insertBefore(greeting, copy);
  }

  /* -------------------------------------------------------------------
     Soft snowfall in white, ice-cyan and a little warm gold
     ------------------------------------------------------------------- */
  function initSnow() {
    if (reduceMotion.matches) return;

    var canvas = document.createElement('canvas');
    canvas.className = 'xmas-snow';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);

    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) {
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      return;
    }

    var COLORS = ['255,255,255', '222,244,255', '125,249,255', '255,233,176'];
    var flakes = [];
    var width = 0;
    var height = 0;
    var rafId = 0;
    var lastTime = 0;

    function makeFlake(randomY) {
      var depth = Math.random(); /* 0 distant .. 1 near: size, speed, alpha */
      return {
        x: Math.random(),
        y: randomY ? Math.random() : -0.04,
        r: 0.7 + depth * 1.7,
        speed: 0.012 + depth * 0.024, /* viewport heights per second */
        wind: (Math.random() - 0.5) * 0.012,
        swayAmp: 0.004 + depth * 0.011,
        swaySpeed: 0.6 + depth * 0.8,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.24 + depth * 0.42,
        color: COLORS[Math.floor(Math.random() * COLORS.length)]
      };
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var target = Math.round(Math.min(64, Math.max(24, width / 24)));
      if (flakes.length < target) {
        while (flakes.length < target) flakes.push(makeFlake(true));
      } else if (flakes.length > target) {
        flakes.length = target;
      }
    }

    function draw(time) {
      rafId = 0;
      if (document.hidden) return;

      if (!lastTime) lastTime = time;
      var dt = Math.min(0.05, (time - lastTime) / 1000);
      lastTime = time;

      ctx.clearRect(0, 0, width, height);

      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.speed * dt;
        f.x += f.wind * dt;
        if (f.y > 1.04) {
          f.y = -0.04;
          f.x = Math.random();
        }
        if (f.x < -0.03) f.x = 1.03;
        if (f.x > 1.03) f.x = -0.03;

        var drawX = (f.x + Math.sin(time * 0.001 * f.swaySpeed + f.phase) * f.swayAmp) * width;
        var drawY = f.y * height;

        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + f.color + ',' + f.alpha.toFixed(3) + ')';
        ctx.arc(drawX, drawY, f.r, 0, 6.2832);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(draw);
    }

    function start() {
      if (rafId || document.hidden) return;
      lastTime = 0;
      rafId = window.requestAnimationFrame(draw);
    }

    function stop() {
      if (!rafId) return;
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 180);
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else start();
    });

    function handleMotionChange(event) {
      if (!event.matches) return;
      stop();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener('change', handleMotionChange);
    } else if (reduceMotion.addListener) {
      reduceMotion.addListener(handleMotionChange);
    }

    resize();
    start();
  }

  buildGarland();
  addHeroGreeting();
  addFooterGreeting();
  initSnow();
})();
