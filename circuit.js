/* Scroll-charged navbar current, section surges and the desktop circuit rail.
   Loaded on every page with `defer`; all motion is skipped under reduced motion. */
(function () {
  'use strict';

  var navbar = document.getElementById('navbar');
  if (!navbar) return;

  var root = document.documentElement;
  var reduceMotion = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  /* Elements are injected here so every page gets them without markup changes */
  var progress = document.createElement('span');
  progress.className = 'nav-progress';
  progress.setAttribute('aria-hidden', 'true');
  navbar.appendChild(progress);

  var surge = document.createElement('span');
  surge.className = 'nav-surge';
  surge.setAttribute('aria-hidden', 'true');
  navbar.appendChild(surge);

  var RAIL_LABELS = {
    home: 'Home',
    services: 'Services',
    projects: 'Projects',
    areas: 'Areas',
    about: 'About',
    certifications: 'Certifications',
    contact: 'Contact'
  };

  var sections = Array.prototype.slice.call(document.querySelectorAll('main section'));

  var railSections = sections.filter(function (section) {
    return section.id && RAIL_LABELS[section.id];
  });

  var rail = null;
  var railNodes = [];

  if (railSections.length >= 3) {
    rail = document.createElement('nav');
    rail.className = 'circuit-rail';
    rail.setAttribute('aria-label', 'Page sections');

    railSections.forEach(function (section) {
      var link = document.createElement('a');
      link.className = 'circuit-node';
      link.href = '#' + section.id;

      var label = document.createElement('span');
      label.className = 'circuit-node-label';
      label.textContent = RAIL_LABELS[section.id];
      link.appendChild(label);

      rail.appendChild(link);
      railNodes.push(link);
    });

    document.body.appendChild(rail);
  }

  /* Scroll progress line + active section (drives the rail) */
  var currentSection = null;
  var ticking = false;

  function applyActiveSection(section) {
    if (section === currentSection) return;
    currentSection = section;

    if (!rail) return;

    var index = railSections.indexOf(section);

    railNodes.forEach(function (node, i) {
      var active = i === index;
      node.classList.toggle('is-active', active);
      node.classList.toggle('is-passed', index > 0 && i < index);
      if (active) {
        node.setAttribute('aria-current', 'location');
      } else {
        node.removeAttribute('aria-current');
      }
    });

    var count = railNodes.length;
    var ratio = count > 1 && index >= 0 ? index / (count - 1) : 0;
    rail.style.setProperty('--rail-progress', ratio.toFixed(4));
  }

  function update() {
    ticking = false;

    var scrollY = window.pageYOffset || root.scrollTop || 0;
    var max = root.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;

    navbar.style.setProperty('--scroll-progress', ratio.toFixed(4));
    navbar.classList.toggle('has-progress', ratio > 0.004);

    var active = null;
    for (var i = 0; i < sections.length; i++) {
      if (scrollY >= sections[i].offsetTop - 120) active = sections[i];
    }
    applyActiveSection(active);
  }

  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  }

  /* Surge pulse whenever a new section enters the middle band of the viewport */
  var lastSurge = 0;
  var firstSurgeDone = false;

  function fireSurge() {
    if (reduceMotion.matches) return;

    var now = Date.now();
    if (now - lastSurge < 450) return;
    lastSurge = now;

    navbar.classList.remove('surge');
    void surge.offsetWidth; /* restart the CSS animation */
    navbar.classList.add('surge');
  }

  surge.addEventListener('animationend', function () {
    navbar.classList.remove('surge');
  });

  if ('IntersectionObserver' in window && sections.length) {
    var surgeObserver = new IntersectionObserver(function (entries) {
      var entered = entries.some(function (entry) { return entry.isIntersecting; });
      if (!entered) return;

      if (!firstSurgeDone) {
        firstSurgeDone = true;
        window.setTimeout(fireSurge, 500);
        return;
      }
      fireSurge();
    }, { rootMargin: '-42% 0px -48% 0px', threshold: 0 });

    sections.forEach(function (section) {
      surgeObserver.observe(section);
    });
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate, { passive: true });
  window.addEventListener('load', requestUpdate);

  requestUpdate();

  /* Energy flow tabs (Featured Project): pick a stage to light its path and show its spec */
  function initEnergyFlow(flow) {
    var tabs = Array.prototype.slice.call(flow.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;

    var panels = tabs.map(function (tab) {
      return document.getElementById(tab.getAttribute('aria-controls'));
    });
    var wires = Array.prototype.slice.call(flow.querySelectorAll('.energy-wire'));

    function select(index, moveFocus) {
      tabs.forEach(function (tab, i) {
        var active = i === index;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.tabIndex = active ? 0 : -1;

        if (panels[i]) {
          panels[i].classList.toggle('is-active', active);
          panels[i].tabIndex = active ? 0 : -1;
          if (active) {
            panels[i].removeAttribute('aria-hidden');
          } else {
            panels[i].setAttribute('aria-hidden', 'true');
          }
        }
      });

      wires.forEach(function (wire, i) {
        wire.classList.toggle('is-energized', i < index);
      });

      flow.setAttribute('data-active', String(index));
      if (moveFocus) tabs[index].focus();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(i); });
      tab.addEventListener('keydown', function (event) {
        var next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          next = (i + 1) % tabs.length;
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          next = (i - 1 + tabs.length) % tabs.length;
        } else if (event.key === 'Home') {
          next = 0;
        } else if (event.key === 'End') {
          next = tabs.length - 1;
        }
        if (next === null) return;
        event.preventDefault();
        select(next, true);
      });
    });

    select(0);
  }

  Array.prototype.forEach.call(document.querySelectorAll('.energy-flow'), initEnergyFlow);
})();
