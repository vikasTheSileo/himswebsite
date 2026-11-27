/* Sileo Care - interactions (vanilla JS, no dependencies) */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia('(hover: hover)').matches;

  /* ---------- Header: scrolled state, progress bar, mobile menu ---------- */
  function initHeader() {
    var header = $('#siteHeader');
    var bar = $('#scrollProgress');
    var toggle = $('#menuToggle');
    var nav = $('#siteNav');
    var mq = window.matchMedia('(max-width: 960px)');
    var ticking = false;

    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      header.classList.toggle('is-scrolled', y > 20);
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();

    function setMenu(open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('is-open', open);
      document.body.classList.toggle('is-locked', open);
    }
    function syncInert() {
      /* On mobile the closed menu is hidden via CSS visibility, so it is not focusable. */
      if (!mq.matches) { setMenu(false); }
    }
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { setMenu(false); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });
    (mq.addEventListener ? mq.addEventListener('change', syncInert) : mq.addListener(syncInert));
  }

  /* ---------- Scroll spy ---------- */
  function initScrollSpy() {
    var links = $$('.nav-link');
    var map = {};
    links.forEach(function (l) { map[l.getAttribute('href').slice(1)] = l; });
    if (!('IntersectionObserver' in window)) { return; }
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) { return; }
        var id = en.target.id;
        /* The demo section belongs to the Get Started CTA, keep Modules highlighted */
        var key = map[id] ? id : ((id === 'demorequest' || id === 'howitworks') ? 'modules' : null);
        if (!key) { return; }
        links.forEach(function (l) {
          var active = l === map[key];
          l.classList.toggle('is-active', active);
          if (active) { l.setAttribute('aria-current', 'true'); } else { l.removeAttribute('aria-current'); }
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { spy.observe(s); });
  }

  /* ---------- Scroll reveal with stagger ---------- */
  function initReveal() {
    $$('.h2.reveal, .cta-title.reveal').forEach(function (t) {
      splitWords(t);
      t.classList.remove('reveal');
      t.classList.add('split-title');
    });
    var items = $$('.reveal, .split-title');
    if (!items.length) { return; }
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    /* stagger siblings that share a parent */
    var groups = new Map();
    items.forEach(function (el) {
      if (!groups.has(el.parentNode)) { groups.set(el.parentNode, []); }
      groups.get(el.parentNode).push(el);
    });
    groups.forEach(function (els) {
      els.forEach(function (el, i) { el.style.setProperty('--rd', Math.min(i * 80, 400) + 'ms'); });
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-visible');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.01, rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Animated counters ---------- */
  function initCounters() {
    var counters = $$('.counter');
    if (!counters.length) { return; }
    function run(el) {
      var target = parseInt(el.getAttribute('data-target'), 10);
      if (reduceMotion || isNaN(target)) { el.textContent = target; return; }
      var start = null, dur = 1400;
      function step(ts) {
        if (start === null) { start = ts; }
        var p = Math.min((ts - start) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased);
        if (p < 1) { requestAnimationFrame(step); }
      }
      el.textContent = '0';
      requestAnimationFrame(step);
    }
    if (!('IntersectionObserver' in window)) { return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { run(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { io.observe(c); });
  }

  /* ---------- Hero slider: word-reveal headlines, controls, swipe ---------- */
  function splitWords(el) {
    var n = 0;
    function walk(node, parent) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) { return; }
            if (/^\s+$/.test(part)) { parent.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w';
            var i = document.createElement('span'); i.textContent = part; i.style.setProperty('--i', n++);
            w.appendChild(i); parent.appendChild(w);
          });
        } else if (child.nodeType === 1) {
          var clone = child.cloneNode(false);
          parent.appendChild(clone);
          walk(child, clone);
        }
      });
    }
    var holder = document.createDocumentFragment();
    var wrap = document.createElement('span');
    walk(el, wrap);
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    el.textContent = '';
    while (wrap.firstChild) { el.appendChild(wrap.firstChild); }
    Array.prototype.forEach.call(el.children, function (c) { c.setAttribute('aria-hidden', 'true'); });
    return holder;
  }

  function initHeroSlider() {
    var root = $('#heroSlider');
    var hero = $('#home');
    if (!root) { return; }
    var slides = $$('.hs-slide', root);
    var steps = $$('.hs-step', root);
    var pauseBtn = $('#hsPause');
    var ms = 4500;
    var index = 0, timer = null, leaveTimer = null;
    var userPaused = reduceMotion, hoverPaused = false, offscreen = false;
    root.style.setProperty('--hs-ms', ms + 'ms');
    slides.forEach(function (s) { splitWords($('.hero-title', s)); });

    function shouldPlay() { return !userPaused && !hoverPaused && !offscreen && !document.hidden; }

    function show(next) {
      next = (next + slides.length) % slides.length;
      if (next === index) { return; }
      var prev = slides[index];
      prev.classList.remove('is-active');
      prev.classList.add('is-leaving');
      prev.setAttribute('aria-hidden', 'true');
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(function () {
        slides.forEach(function (s) { if (s !== slides[index]) { s.classList.remove('is-leaving'); } });
      }, 700);
      index = next;
      slides[index].classList.remove('is-leaving');
      slides[index].classList.add('is-active');
      slides[index].setAttribute('aria-hidden', 'false');
      hero.setAttribute('data-slide', String(index));
      steps.forEach(function (st, n) {
        st.classList.toggle('is-active', n === index);
        st.classList.toggle('is-done', n < index);
        if (n === index) { st.setAttribute('aria-current', 'true'); } else { st.removeAttribute('aria-current'); }
      });
      restart();
    }
    function restart() {
      clearTimeout(timer);
      root.classList.remove('is-playing');
      void root.offsetWidth;
      if (shouldPlay()) {
        root.classList.add('is-playing');
        timer = setTimeout(function () { show(index + 1); }, ms);
      }
    }

    steps.forEach(function (st, n) { st.addEventListener('click', function () { show(n); restart(); }); });
    $('#hsPrev').addEventListener('click', function () { show(index - 1); });
    $('#hsNext').addEventListener('click', function () { show(index + 1); });
    pauseBtn.addEventListener('click', function () {
      userPaused = !userPaused;
      pauseBtn.setAttribute('aria-label', userPaused ? 'Play slides' : 'Pause slides');
      pauseBtn.firstElementChild.className = userPaused ? 'bi bi-play-fill' : 'bi bi-pause-fill';
      restart();
    });
    root.addEventListener('mouseenter', function () { hoverPaused = true; restart(); });
    root.addEventListener('mouseleave', function () { hoverPaused = false; restart(); });
    root.addEventListener('focusin', function () { hoverPaused = true; restart(); });
    root.addEventListener('focusout', function () { hoverPaused = false; restart(); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { show(index + 1); } else if (e.key === 'ArrowLeft') { show(index - 1); }
    });
    document.addEventListener('visibilitychange', restart);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { offscreen = !en[0].isIntersecting; restart(); }).observe(hero);
    }
    /* swipe */
    var sx = null, sy = null;
    root.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; } });
    root.addEventListener('pointerup', function (e) {
      if (sx === null) { return; }
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { show(index + (dx < 0 ? 1 : -1)); }
      sx = sy = null;
    });
    if (reduceMotion) {
      pauseBtn.setAttribute('aria-label', 'Play slides');
      pauseBtn.firstElementChild.className = 'bi bi-play-fill';
    }
    restart();
  }

  /* ---------- Hero pointer effects: spotlight + depth parallax ---------- */
  function initHeroFx() {
    var hero = $('#home');
    var visual = $('.hero-visual');
    if (!hero || reduceMotion || !canHover) { return; }
    var raf = null, px = 0, py = 0;
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      px = e.clientX - r.left; py = e.clientY - r.top;
      if (raf) { return; }
      raf = requestAnimationFrame(function () {
        raf = null;
        hero.style.setProperty('--gx', px + 'px');
        hero.style.setProperty('--gy', py + 'px');
        var vr = visual.getBoundingClientRect();
        var nx = Math.max(-1, Math.min(1, (px - (vr.left - r.left + vr.width / 2)) / (r.width / 2)));
        var ny = Math.max(-1, Math.min(1, (py - (vr.top - r.top + vr.height / 2)) / (r.height / 2)));
        visual.style.setProperty('--mx', nx.toFixed(3));
        visual.style.setProperty('--my', ny.toFixed(3));
      });
    });
    hero.addEventListener('pointerleave', function () {
      visual.style.setProperty('--mx', 0);
      visual.style.setProperty('--my', 0);
    });
  }

  /* ---------- Marquee: duplicate the list for a seamless loop ---------- */
  function initMarquee() {
    var track = $('.marquee-track');
    var list = $('.marquee-list');
    if (!track || !list) { return; }
    var clone = list.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
  }

  /* ---------- Module tabs (WAI-ARIA tabs pattern) ----------
     Desktop: one panel at a time, switched by the sticky side menu.
     Mobile (<= 960px): every panel is shown stacked and the sticky tab strip follows the
     module in view while scrolling; tapping a tab scrolls to that module. */
  function initTabs() {
    var tablist = $('#moduleTabs');
    if (!tablist) { return; }
    var switcher = tablist.closest('.switcher');
    var tabs = $$('[role="tab"]', tablist);
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var mq = window.matchMedia('(max-width: 960px)');
    var header = $('#siteHeader');
    var current = 0, spy = null, lockUntil = 0;

    /* feature counts + big index number */
    panels.forEach(function (p, i) {
      var n = $$('.checks li', p).length;
      var c = $('.panel-count', p);
      if (c) { c.textContent = n + (n === 1 ? ' feature' : ' features'); }
      p.setAttribute('data-no', (i + 1 < 10 ? '0' : '') + (i + 1));
      $$('.checks li', p).forEach(function (li, k) { li.style.setProperty('--i', k); });
    });

    function stacked() { return mq.matches; }

    function setActive(i) {
      current = i;
      tabs.forEach(function (t, n) {
        var on = n === i;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[n].classList.toggle('is-active', on);
        if (!stacked()) { panels[n].hidden = !on; }
      });
      /* keep the active tab visible inside the horizontal strip (scrolls the strip only, not the page) */
      if (tablist.scrollWidth > tablist.clientWidth + 2) {
        var t = tabs[i];
        var left = t.offsetLeft - (tablist.clientWidth - t.offsetWidth) / 2;
        tablist.scrollTo({ left: left, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }

    function scrollToPanel(i) {
      lockUntil = Date.now() + 900;          /* ignore the scroll spy while we scroll programmatically */
      panels[i].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }

    function activate(i, focus) {
      setActive(i);
      if (stacked()) { scrollToPanel(i); }
      if (focus) { tabs[i].focus({ preventScroll: true }); }
    }

    /* ---- mobile scroll spy ---- */
    function buildSpy() {
      if (spy) { spy.disconnect(); spy = null; }
      if (!stacked() || !('IntersectionObserver' in window)) { return; }
      var line = Math.max(header.getBoundingClientRect().bottom + tablist.getBoundingClientRect().height + 28, window.innerHeight * 0.4);
      var bottom = Math.max(window.innerHeight - line - 1, 0);
      spy = new IntersectionObserver(function (entries) {
        if (Date.now() < lockUntil) { return; }
        entries.forEach(function (en) {
          if (!en.isIntersecting) { return; }
          var i = panels.indexOf(en.target);
          if (i > -1 && i !== current) { setActive(i); }
        });
      }, { rootMargin: '-' + Math.round(line) + 'px 0px -' + Math.round(bottom) + 'px 0px', threshold: 0 });
      panels.forEach(function (p) { spy.observe(p); });
    }

    function applyMode() {
      var s = stacked();
      switcher.classList.toggle('is-stacked', s);
      panels.forEach(function (p, n) { p.hidden = s ? false : n !== current; });
      buildSpy();
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { activate(i); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, next = null;
        if (k === 'ArrowDown' || k === 'ArrowRight') { next = (i + 1) % tabs.length; }
        else if (k === 'ArrowUp' || k === 'ArrowLeft') { next = (i - 1 + tabs.length) % tabs.length; }
        else if (k === 'Home') { next = 0; }
        else if (k === 'End') { next = tabs.length - 1; }
        if (next !== null) { e.preventDefault(); activate(next, true); }
      });
    });

    /* footer quick links open a specific module */
    $$('a[data-tab]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var i = tabs.findIndex(function (t) { return t.id === 'tab-' + a.getAttribute('data-tab'); });
        if (i < 0) { return; }
        if (stacked()) { e.preventDefault(); setActive(i); scrollToPanel(i); } else { setActive(i); }
      });
    });

    var onChange = function () { applyMode(); setActive(current); };
    (mq.addEventListener ? mq.addEventListener('change', onChange) : mq.addListener(onChange));
    window.addEventListener('resize', function () { if (stacked()) { buildSpy(); } });
    applyMode();
  }

  /* ---------- FAQ accordion (one item open at a time) ---------- */
  function initAccordion() {
    var buttons = $$('.acc-q');
    function setOpen(btn, open) {
      btn.setAttribute('aria-expanded', String(open));
      btn.closest('.acc-item').classList.toggle('is-open', open);
    }
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var willOpen = btn.getAttribute('aria-expanded') !== 'true';
        buttons.forEach(function (other) { if (other !== btn) { setOpen(other, false); } });
        setOpen(btn, willOpen);
      });
    });
  }

  /* ---------- Website lead forms ---------- */
  function initForms() {
    var apiBase = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://localhost:5000/api/website/'
      : 'https://himsapi.thesileo.com/api/website/';
    function messageFor(input) {
      var v = input.validity;
      if (v.valueMissing) {
        return input.type === 'checkbox' ? 'Please accept the Terms & Conditions to continue.' : 'This field is required.';
      }
      if (v.typeMismatch) { return 'Please enter a valid email address.'; }
      if (v.patternMismatch) { return 'Please enter a valid phone number.'; }
      return 'Please check this field.';
    }
    function check(input) {
      var field = input.closest('.field');
      var err = document.getElementById(input.id + '-err');
      var ok = input.checkValidity();
      field.classList.toggle('is-invalid', !ok);
      input.setAttribute('aria-invalid', String(!ok));
      if (err) {
        err.textContent = ok ? '' : messageFor(input);
        if (!ok) { input.setAttribute('aria-describedby', err.id); } else { input.removeAttribute('aria-describedby'); }
      }
      return ok;
    }
    $$('form[novalidate]').forEach(function (form) {
      var inputs = $$('input, textarea', form);
      var note = $('.form-note', form);
      inputs.forEach(function (i) {
        if (i.hasAttribute('data-phone-field')) {
          i.addEventListener('input', function () {
            i.value = i.value.replace(/\D/g, '').slice(0, 10);
            if (i.closest('.field').classList.contains('is-invalid')) { check(i); }
          });
          i.addEventListener('keydown', function (event) {
            if (event.key.length === 1 && !/[0-9]/.test(event.key)) { event.preventDefault(); }
          });
        }
        if (i.hasAttribute('data-name-field')) {
          i.addEventListener('input', function () {
            i.value = i.value.replace(/[^A-Za-z .'-]/g, '');
            if (i.closest('.field').classList.contains('is-invalid')) { check(i); }
          });
        }
        i.addEventListener('blur', function () { if (i.value || i.type === 'checkbox') { check(i); } });
        i.addEventListener('input', function () { if (i.closest('.field').classList.contains('is-invalid')) { check(i); } });
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var firstBad = null;
        inputs.forEach(function (i) { if (!check(i) && !firstBad) { firstBad = i; } });
        if (firstBad) { firstBad.focus(); note.textContent = ''; return; }
        var submit = $('button[type="submit"]', form);
        if (submit) { submit.disabled = true; }
        note.textContent = 'Sending...';
        var payload = form.id === 'contactForm'
          ? {
              firstName: $('#cf-first', form).value.trim(),
              lastName: $('#cf-last', form).value.trim(),
              email: $('#cf-email', form).value.trim(),
              phone: $('#cf-phone', form).value.trim(),
              subject: $('#cf-subject', form).value.trim(),
              message: $('#cf-message', form).value.trim(),
              terms: $('#cf-terms', form).checked
            }
          : {
              name: $('#df-name', form).value.trim(),
              email: $('#df-email', form).value.trim(),
              phone: $('#df-phone', form).value.trim(),
              organization: $('#df-org', form).value.trim() || null
            };
        var endpoint = form.id === 'contactForm' ? 'contact' : 'demo';
        fetch(apiBase + endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload)
        }).then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (body) {
            if (!response.ok || body.status === false) {
              throw new Error(body.message || 'Unable to send your request.');
            }
            return body;
          });
        }).then(function () {
          note.textContent = 'Thanks! We will get back to you shortly.';
          form.reset();
          if (form.hasAttribute('data-celebrate')) {
            form.classList.add('is-sent');
            setTimeout(function () { form.classList.remove('is-sent'); }, 5200);
          }
          setTimeout(function () { note.textContent = ''; }, 6000);
        }).catch(function (error) {
          note.textContent = error.message || 'Unable to send your request. Please try again.';
        }).finally(function () {
          if (submit) { submit.disabled = false; }
        });
      });
    });
  }

  /* ---------- Spotlight on bento tiles + hero parallax ---------- */
  function initEffects() {
    if (canHover && !reduceMotion) {
      $$('.tile').forEach(function (tile) {
        tile.addEventListener('pointermove', function (e) {
          var r = tile.getBoundingClientRect();
          tile.style.setProperty('--mx', (e.clientX - r.left) + 'px');
          tile.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
      });
    }
    var el = $('[data-parallax]');
    if (el && !reduceMotion) {
      var ticking = false;
      window.addEventListener('scroll', function () {
        if (ticking) { return; }
        ticking = true;
        requestAnimationFrame(function () {
          var y = window.scrollY;
          if (y < window.innerHeight * 1.2) { el.style.setProperty('--py', (y * -0.08).toFixed(1) + 'px'); }
          ticking = false;
        });
      }, { passive: true });
    }
  }

/* ---------- Section parallax shapes + in-view flag ---------- */
  function initSectionFx() {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { en.target.classList.toggle('in-view', en.isIntersecting); });
      }, { rootMargin: '10% 0px 10% 0px' });
      $$('main > section').forEach(function (s) { io.observe(s); });
    }
    var decos = $$('.deco[data-speed]');
    if (!decos.length || reduceMotion) { return; }
    var ticking = false;
    function update() {
      var vh = window.innerHeight;
      decos.forEach(function (el) {
        var r = el.parentNode.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) { return; }
        var y = (r.top + r.height / 2 - vh / 2) * parseFloat(el.getAttribute('data-speed'));
        el.style.translate = '0 ' + y.toFixed(1) + 'px';
      });
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

/* ---------- Request a Demo: tilt, hotspots, progress meter, spotlight ---------- */
  function initDemo() {
    var section = $('#demorequest');
    if (!section) { return; }

    /* spotlight + 3D tilt follow the pointer */
    var tilt = $('#deviceTilt');
    if (canHover && !reduceMotion) {
      var raf = null, pt = null;
      section.addEventListener('pointermove', function (e) {
        pt = e;
        if (raf) { return; }
        raf = requestAnimationFrame(function () {
          raf = null;
          var r = section.getBoundingClientRect();
          section.style.setProperty('--gx', (pt.clientX - r.left) + 'px');
          section.style.setProperty('--gy', (pt.clientY - r.top) + 'px');
          if (tilt) {
            var t = tilt.getBoundingClientRect();
            var nx = Math.max(-1, Math.min(1, (pt.clientX - (t.left + t.width / 2)) / (t.width / 1.2)));
            var ny = Math.max(-1, Math.min(1, (pt.clientY - (t.top + t.height / 2)) / (t.height / 1.2)));
            tilt.style.setProperty('--tx', nx.toFixed(3));
            tilt.style.setProperty('--ty', ny.toFixed(3));
          }
        });
      });
      section.addEventListener('pointerleave', function () {
        if (tilt) { tilt.style.setProperty('--tx', 0); tilt.style.setProperty('--ty', 0); }
      });
    }

    /* hotspots: tap / Enter toggles the tooltip (hover and focus work through CSS) */
    var spots = $$('.hotspot');
    function closeAll(except) { spots.forEach(function (s) { if (s !== except) { s.classList.remove('is-open'); } }); }
    spots.forEach(function (s) {
      s.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = !s.classList.contains('is-open');
        closeAll(s);
        s.classList.toggle('is-open', open);
      });
    });
    document.addEventListener('click', function () { closeAll(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); } });

    /* form completion meter */
    var form = $('#demoForm');
    if (form) {
      var required = $$('[required]', form);
      var bar = $('.meter-bar span', form);
      var text = $('.meter-text', form);
      var update = function () {
        var done = required.filter(function (i) { return i.value.trim() !== '' && i.checkValidity(); }).length;
        bar.style.transform = 'scaleX(' + (done / required.length) + ')';
        text.textContent = done === required.length
          ? 'All set. Send it over!'
          : done + ' of ' + required.length + ' required fields completed';
        form.classList.toggle('is-ready', done === required.length);
      };
      form.addEventListener('input', update);
      form.addEventListener('reset', function () { setTimeout(update, 0); });
      update();
    }
  }

  function init() {
    var year = $('#footerYear');
    if (year) { year.textContent = new Date().getFullYear(); }
    initHeader();
    initScrollSpy();
    initReveal();
    initCounters();
    initHeroSlider();
    initHeroFx();
    initMarquee();
    initTabs();
    initAccordion();
    initForms();
    initEffects();
    initSectionFx();
    initDemo();
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
