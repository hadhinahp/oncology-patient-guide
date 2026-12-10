/* ---- _kit.js ---- */
/* v3 spread kit: small, data-attribute-driven behaviours shared by every chapter spread.
   Everything is progressive enhancement: without JavaScript all content is visible as static HTML.
   Chapter files (src/spreads/sNN.js) may use window.SpreadKit for bespoke behaviour. */
(function () {
  'use strict';
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var uid = 0;
  function id(p) { uid += 1; return 'kit-' + p + '-' + uid; }

  /* hotspots: <div data-kit="hotspots"> … <button class="sp-hot" data-note="ID"> … <li id="ID"> */
  function hotspots(root) {
    var btns = $$('.sp-hot', root);
    function choose(b) {
      btns.forEach(function (x) {
        var on = x === b;
        x.setAttribute('aria-pressed', String(on));
        var n = document.getElementById(x.getAttribute('data-note'));
        if (n) n.classList.toggle('is-on', on);
      });
      var live = root.querySelector('.sp-hot-live');
      var note = b && document.getElementById(b.getAttribute('data-note'));
      if (live && note) live.textContent = note.textContent.replace(/\s+/g, ' ').trim();
    }
    btns.forEach(function (b) {
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { choose(b); });
    });
    $$('.sp-hotspots__notes > li[id]', root).forEach(function (li) {
      li.addEventListener('click', function () {
        var b = btns.filter(function (x) { return x.getAttribute('data-note') === li.id; })[0];
        if (b) choose(b);
      });
    });
  }

  /* tabs: <div data-kit="tabs"><section class="sp-tabpanel" data-label="…"> … */
  function tabs(root) {
    var panels = $$(':scope > .sp-tabpanel', root);
    if (panels.length < 2) return;
    var list = document.createElement('div');
    list.className = 'sp-tablist';
    list.setAttribute('role', 'tablist');
    if (root.getAttribute('data-label')) list.setAttribute('aria-label', root.getAttribute('data-label'));
    list.setAttribute('data-ui', '');
    var tabsEls = panels.map(function (p, i) {
      var t = document.createElement('button');
      var pid = p.id || (p.id = id('tp'));
      t.type = 'button';
      t.id = id('tab');
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-controls', pid);
      t.textContent = p.getAttribute('data-label') || ('Part ' + (i + 1));
      p.setAttribute('role', 'tabpanel');
      p.setAttribute('aria-labelledby', t.id);
      p.setAttribute('tabindex', '0');
      list.appendChild(t);
      return t;
    });
    function sel(i, focus) {
      tabsEls.forEach(function (t, j) {
        t.setAttribute('aria-selected', String(i === j));
        t.tabIndex = i === j ? 0 : -1;
        panels[j].hidden = i !== j;
      });
      if (focus) tabsEls[i].focus();
    }
    tabsEls.forEach(function (t, i) {
      t.addEventListener('click', function () { sel(i); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = tabsEls.length;
        if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); sel((i + 1) % n, true); }
        if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); sel((i - 1 + n) % n, true); }
        if (k === 'Home') { e.preventDefault(); sel(0, true); }
        if (k === 'End') { e.preventDefault(); sel(n - 1, true); }
      });
    });
    root.insertBefore(list, panels[0]);
    root.classList.add('is-ready');
    sel(0);
  }

  /* steps: <div data-kit="steps"><ol class="sp-steps"><li class="sp-step"> … ; adds Previous/Next and highlights one step */
  function steps(root) {
    var items = $$('.sp-step', root);
    if (items.length < 2) return;
    var nav = document.createElement('div');
    nav.className = 'sp-stepnav';
    nav.setAttribute('data-ui', '');
    var MSk = document.documentElement.lang === 'ms';
    nav.innerHTML = '<button type="button" data-d="-1">' + (MSk ? 'Sebelumnya' : 'Previous') + '</button><span class="sp-stepnav__count" aria-live="polite"></span><button type="button" data-d="1">' + (MSk ? 'Langkah seterusnya' : 'Next step') + '</button>';
    root.appendChild(nav);
    var cur = 0, count = nav.querySelector('.sp-stepnav__count');
    var bp = nav.querySelector('[data-d="-1"]'), bn = nav.querySelector('[data-d="1"]');
    function go(i, scroll) {
      cur = Math.max(0, Math.min(items.length - 1, i));
      items.forEach(function (s, j) { s.classList.toggle('is-on', j === cur); if (j === cur) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); });
      count.textContent = (MSk ? 'Langkah ' + (cur + 1) + ' daripada ' : 'Step ' + (cur + 1) + ' of ') + items.length;
      bp.disabled = cur === 0; bn.disabled = cur === items.length - 1;
      root.dispatchEvent(new CustomEvent('kit:step', { detail: { index: cur } }));
      if (scroll && items[cur].scrollIntoView && window.innerWidth < 760) items[cur].scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }
    bp.addEventListener('click', function () { go(cur - 1, true); });
    bn.addEventListener('click', function () { go(cur + 1, true); });
    items.forEach(function (s, j) { s.addEventListener('click', function () { go(j); }); });
    go(0);
  }

  /* filter: <div data-kit="filter" data-target="SELECTOR"> <button data-tag="x">; items carry data-tags="x y" */
  function filter(root) {
    var scope = root.closest('.sp-panel, .spread') || document;
    var items = $$(root.getAttribute('data-target') || '[data-tags]', scope);
    var btns = $$('button[data-tag]', root);
    function apply(tag) {
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-tag') === tag)); });
      items.forEach(function (it) {
        var tags = (it.getAttribute('data-tags') || '').split(/\s+/);
        it.classList.toggle('is-filtered-out', tag !== 'all' && tags.indexOf(tag) === -1);
      });
    }
    btns.forEach(function (b) { b.type = 'button'; b.addEventListener('click', function () { apply(b.getAttribute('data-tag')); }); });
    apply('all');
  }

  /* reveal on scroll */
  function anim() {
    var els = $$('.spread .sp-anim');
    if (!els.length) return;
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('is-in'); io.unobserve(x.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* when an element with data-inview comes into view, add .is-playing (for CSS/SVG animations) */
  function inview() {
    var els = $$('.spread [data-inview]');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('is-playing'); }); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { x.target.classList.toggle('is-playing', x.isIntersecting); });
    }, { threshold: .25 });
    els.forEach(function (e) { io.observe(e); });
  }

  var KIT = { hotspots: hotspots, tabs: tabs, steps: steps, filter: filter };
  function init() {
    $$('.spread [data-kit]').forEach(function (r) {
      var f = KIT[r.getAttribute('data-kit')];
      if (f && !r.__kit) { r.__kit = true; try { f(r); } catch (e) { if (window.console) console.warn('kit', e); } }
    });
    anim();
    inview();
  }
  window.SpreadKit = { init: init, reduceMotion: reduce, $$: $$, uid: id };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

;
/* ---- s01.js ---- */
/* Chapter 01 · service spotlight explorer. Tap a Nurse Navigator service to spotlight it (others dim but stay readable);
   tap it again, press Escape, or tap outside the board to show all ten equally. All text is visible without JS. */
(function () {
  'use strict';
  function init() {
    try {
      var sec = document.getElementById('section-01');
      if (!sec) return;
      var board = sec.querySelector('.s01-board');
      var live = sec.querySelector('.s01-live');
      if (!board || board.__s01) return;
      board.__s01 = true;
      var tiles = Array.prototype.slice.call(board.querySelectorAll('.s01-svc'));
      var btns = [];
      function set(tile) {
        board.classList.toggle('has-focus', !!tile);
        tiles.forEach(function (t, i) {
          var on = t === tile;
          t.classList.toggle('is-on', on);
          btns[i].setAttribute('aria-pressed', String(on));
        });
        if (live) live.textContent = tile ? tile.querySelector('h3').textContent + '. ' + tile.querySelector('p').textContent : '';
      }
      tiles.forEach(function (t, i) {
        var h = t.querySelector('h3');
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-pressed', 'false');
        while (h.firstChild) b.appendChild(h.firstChild);
        h.appendChild(b);
        btns.push(b);
        function toggle() { set(t.classList.contains('is-on') ? null : t); }
        b.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
        t.addEventListener('click', function (e) {
          if (e.target.closest && e.target.closest('a')) return;
          toggle();
        });
      });
      board.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && board.classList.contains('has-focus')) { set(null); }
      });
      document.addEventListener('click', function (e) {
        if (board.classList.contains('has-focus') && !board.contains(e.target)) set(null);
      });
    } catch (err) { /* fail silently */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

;
/* ---- s01v4.js ---- */
/* v4 · Chapter 01 · service highlight. Selecting a service highlights it (others stay readable).
   Select again, press Escape or select outside to clear. All text is visible without JavaScript. */
(function () {
  'use strict';
  function init() {
    try {
      var sec = document.getElementById('section-01');
      if (!sec || !sec.hasAttribute('data-v4')) return;
      var board = sec.querySelector('.c01-board'), live = sec.querySelector('.c01-live');
      if (!board || board.__c01) return;
      board.__c01 = true;
      var items = Array.prototype.slice.call(board.querySelectorAll('.c01-svc'));
      var btns = items.map(function (li) {
        var h = li.querySelector('h3'), b = document.createElement('button');
        b.type = 'button'; b.setAttribute('aria-pressed', 'false');
        while (h.firstChild) b.appendChild(h.firstChild);
        h.appendChild(b);
        return b;
      });
      /* connector lines from each service icon to the centre photo (wide three-column layout only) */
      var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), groups = [];
      svg.setAttribute('class', 'c01-links'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
      board.insertBefore(svg, board.firstChild);
      items.forEach(function () {
        var g = document.createElementNS(NS, 'g'), p = document.createElementNS(NS, 'path'), a = document.createElementNS(NS, 'circle'), b = document.createElementNS(NS, 'circle');
        a.setAttribute('r', '3'); b.setAttribute('r', '3.5'); g.appendChild(p); g.appendChild(a); g.appendChild(b); svg.appendChild(g); groups.push(g);
      });
      var centre = board.querySelector('.c01-centre');
      function draw() {
        if (window.innerWidth < 1440 || !centre) return;
        var br = board.getBoundingClientRect(), cr = centre.getBoundingClientRect();
        svg.setAttribute('viewBox', '0 0 ' + br.width + ' ' + br.height);
        var cx = cr.left - br.left + cr.width / 2, cy = cr.top - br.top + cr.height / 2, rx = cr.width * 0.42, ry = cr.height * 0.4;
        items.forEach(function (li, i) {
          var ic = li.querySelector('.c01-svc__ico').getBoundingClientRect();
          var left = li.closest('.c01-col--l') !== null;
          var sx = (left ? ic.right : ic.left) - br.left + (left ? 6 : -6), sy = ic.top - br.top + ic.height / 2;
          var ang = Math.atan2(sy - cy, sx - cx), tx = cx + rx * Math.cos(ang), ty = cy + ry * Math.sin(ang);
          var mx = (sx + tx) / 2;
          var g = groups[i], c = g.childNodes;
          c[0].setAttribute('d', 'M' + sx + ',' + sy + ' C' + mx + ',' + sy + ' ' + mx + ',' + ty + ' ' + tx + ',' + ty);
          c[1].setAttribute('cx', sx); c[1].setAttribute('cy', sy); c[2].setAttribute('cx', tx); c[2].setAttribute('cy', ty);
        });
      }
      var raf = 0; function later() { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }
      window.addEventListener('resize', later);
      window.addEventListener('hashchange', function () { setTimeout(draw, 80); });
      var img = centre && centre.querySelector('img'); if (img && !img.complete) img.addEventListener('load', later);
      if (window.ResizeObserver) new ResizeObserver(later).observe(board);
      later();
      function set(li) {
        board.classList.toggle('has-focus', !!li);
        items.forEach(function (x, i) { var on = x === li; x.classList.toggle('is-on', on); btns[i].setAttribute('aria-pressed', String(on)); groups[i].classList.toggle('is-on', on); });
        if (live) live.textContent = li ? li.querySelector('h3').textContent + '. ' + li.querySelector('p').textContent : '';
      }
      items.forEach(function (li) {
        li.addEventListener('click', function (e) { e.stopPropagation(); set(li.classList.contains('is-on') ? null : li); });
      });
      document.addEventListener('click', function () { if (board.classList.contains('has-focus')) set(null); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && board.classList.contains('has-focus')) set(null); });
    } catch (err) { /* fail silently: static content remains */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

;
/* ---- s02.js ---- */
/* Chapter 02 · panel 7 tick-off list. Each of the six booklet items becomes a toggle button the reader can tick off;
   ticks are kept in page memory only and are not saved (privacy rule: no stored responses). All text is visible without JS. */
(function () {
  'use strict';
  var KEY = 'kpj-s02-ticks';
  var MEM = [];
  function load() { return MEM.slice(); }
  function save(v) { MEM = v.slice(); }
  function init() {
    try {
      var sec = document.getElementById('section-02');
      if (!sec) return;
      var list = sec.querySelector('.s02-ask');
      var prog = sec.querySelector('.s02-progress');
      if (!list || list.__s02) return;
      list.__s02 = true;
      var items = Array.prototype.slice.call(list.children);
      var ticked = load();
      function render(announce) {
        var n = 0;
        items.forEach(function (li, i) {
          var on = ticked.indexOf(i) !== -1;
          if (on) n += 1;
          li.classList.toggle('is-done', on);
          li.__btn.setAttribute('aria-pressed', String(on));
        });
        if (prog && announce !== false) prog.textContent = n ? (n + ' of ' + items.length + ' ticked') : '';
      }
      items.forEach(function (li, i) {
        var t = li.querySelector('.s02-ask__t');
        var b = document.createElement('button');
        b.type = 'button';
        t.parentNode.insertBefore(b, t);
        b.appendChild(t);
        li.__btn = b;
        b.addEventListener('click', function () {
          var k = ticked.indexOf(i);
          if (k === -1) ticked.push(i); else ticked.splice(k, 1);
          save(ticked);
          render();
        });
      });
      list.classList.add('is-ready');
      render();
    } catch (err) { /* fail silently */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

;
/* ---- s03.js ---- */
/* Chapter 03: the "Systemic treatments include" list becomes shortcuts to the matching "How does … work?" panels. */
(function () {
  'use strict';
  function init() {
    try {
      var root = document.getElementById('section-03');
      if (!root) return;
      var reduce = window.SpreadKit && window.SpreadKit.reduceMotion;
      Array.prototype.forEach.call(root.querySelectorAll('.s03-types > li[data-go]'), function (li) {
        var target = document.getElementById(li.getAttribute('data-go'));
        if (!target || li.querySelector('button')) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 's03-go';
        var h = target.querySelector('h2');
        b.setAttribute('aria-label', (li.textContent || '').trim() + ': go to "' + (h ? h.textContent.replace(/^\s*\d+\s*/, '').trim() : '') + '"');
        while (li.firstChild) b.appendChild(li.firstChild);
        li.appendChild(b);
        b.addEventListener('click', function () {
          target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
          target.classList.remove('s03-flash');
          void target.offsetWidth;
          target.classList.add('s03-flash');
          var hd = target.querySelector('h2');
          if (hd) { hd.setAttribute('tabindex', '-1'); hd.focus({ preventScroll: true }); }
        });
      });
    } catch (e) { /* fail silently */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

;
/* ---- s04.js ---- */
/* Chapter 04: the "48 hours" / "Up to 7 days" calendars highlight their period on the timeline and in the sentence. */
(function () {
  'use strict';
  function init() {
    try {
      var root = document.getElementById('section-04');
      var box = root && root.querySelector('.s04-time');
      if (!box) return;
      var btns = Array.prototype.slice.call(box.querySelectorAll('.s04-cal[data-span]'));
      function set(span) {
        box.classList.toggle('is-48', span === '48');
        box.classList.toggle('is-7', span === '7');
        btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-span') === span)); });
      }
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          set(b.getAttribute('aria-pressed') === 'true' ? '' : b.getAttribute('data-span'));
        });
      });
    } catch (e) { /* fail silently */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

;
/* ---- s05.js ---- */
/* Chapter 05: "Where can cancer spread?" interactive metastasis atlas (v4, D-19).
   Layer 1  base illustration  src/images/photos/s05-body.jpg (1493 x 2000)
   Layer 2  SVG overlay        built here, viewBox = the image's native 1493 x 2000 pixels
   Layer 3  HTML interface     build/spreads_v4/s05.html (all words live there; none here)

   Coordinates were measured on s05-body.jpg itself (not on the Häggström original).
   The viewer's left is the patient's right.
   ROUTES: the original author's list (Wikimedia Commons file description):
     lung -> adrenal glands, brain, bone; breast -> bone, liver, lung, brain; colon -> liver;
     pancreas -> liver, lungs; melanoma -> brain; ovary -> pleura, liver.
   plus sites added from the US National Cancer Institute on owner approval (A18, CR-V4-05-2):
     lung -> liver, other lung; melanoma -> bone, liver, lung, skin;
     colorectal, ovary, pancreas -> peritoneum; ovary -> lung; colorectal -> lung.
   Do not add routes without owner and clinical approval. */
(function () {
  'use strict';
  var W = 1493, H = 2000, NS = 'http://www.w3.org/2000/svg';

  /* p: marker point; hl: highlight ellipse [cx, cy, rx, ry]; lab: the one label that names this place;
     grp: meaning used when a label is chosen; pri: cancer that starts here */
  var SITES = {
    brain:    { p: [745, 184],  hl: [748, 188, 118, 82],  lab: 'brain' },
    lung:     { p: [612, 808],  hl: [622, 812, 80, 166],  lab: 'lungs', pri: 'lung' },
    lungmet:  { p: [850, 692],  hl: [868, 730, 84, 150],  lab: 'lungs', grp: 'lungs' },
    pleura:   { p: [549, 900],  hl: [552, 872, 18, 100],  lab: 'pleura' },
    liver:    { p: [610, 1002], hl: [640, 1030, 110, 90], lab: 'liver' },
    adrenal:  { p: [659, 1090], hl: [659, 1090, 34, 24],  lab: 'adrenal' },
    peri:     { p: [648, 1236], hl: [735, 1250, 235, 175], lab: 'peri' },
    bone:     { p: [742, 1296], hl: [742, 1296, 60, 36],  lab: 'bone' },
    ovary:    { p: [630, 1483], p2: [852, 1483], hl: [630, 1483, 40, 28], hl2: [852, 1483, 40, 28], lab: 'ovary', pri: 'ovary' },
    breast:   { p: [886, 858],  hl: [888, 858, 70, 72],   lab: 'breast', pri: 'breast' },
    skin:     { p: [1070, 820], hl: [1070, 820, 22, 50],  lab: 'skin', pri: 'skin' },
    skinmet:  { p: [1138, 1250], hl: [1138, 1250, 22, 50], lab: 'skin', grp: 'skin' },
    pancreas: { p: [826, 1074], hl: [812, 1084, 110, 42], lab: 'pancreas', pri: 'pancreas' },
    colo:     { p: [862, 1400], hl: [880, 1330, 44, 110], lab: 'colo', pri: 'colo' }
  };
  /* one label per place: column (l/r) and height in image pixels */
  var LABS = {
    brain: ['l', 184], lungs: ['l', 640], pleura: ['l', 870], liver: ['l', 990], adrenal: ['l', 1110],
    peri: ['l', 1225], bone: ['l', 1345], ovary: ['l', 1483],
    breast: ['r', 880], skin: ['r', 1000], pancreas: ['r', 1120], colo: ['r', 1400]
  };
  /* [destination, bend]: bend curves the path sideways by that share of its length (+ = clockwise) */
  var ROUTES = {
    lung:     [['brain', -0.22], ['bone', 0.12], ['adrenal', -0.34], ['liver', -0.12], ['lungmet', -0.25]],
    breast:   [['brain', 0.3], ['lungmet', 0.4], ['bone', -0.12], ['liver', 0.2]],
    skin:     [['brain', 0.3], ['lungmet', 0.2], ['liver', 0.12], ['bone', -0.2], ['skinmet', -0.08]],
    pancreas: [['lungmet', -0.42], ['liver', -0.2], ['peri', 0.25]],
    colo:     [['liver', 0.24], ['peri', 0.2], ['lungmet', -0.22]],
    ovary:    [['pleura', -0.2], ['liver', 0.14], ['lungmet', 0.15], ['peri', -0.15]]
  };
  var ORDER = ['lung', 'breast', 'skin', 'pancreas', 'colo', 'ovary'];

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var a in attrs) n.setAttribute(a, attrs[a]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function grpOf(s) { return SITES[s].grp || s; }

  function init() {
    var root = document.getElementById('section-05');
    if (!root) return;
    var atlas = root.querySelector('.c05-atlas');
    var stage = root.querySelector('.c05-stage');
    var svg = root.querySelector('.c05-ov');
    if (!atlas || !stage || !svg) return;
    var sel = [].slice.call(root.querySelectorAll('.c05-sel__b'));
    var labs = [].slice.call(root.querySelectorAll('.c05-lab'));
    var LABEL = {}; labs.forEach(function (b) { LABEL[b.getAttribute('data-lab')] = b; });
    function sitesOf(l) { return Object.keys(SITES).filter(function (s) { return SITES[s].lab === l; }); }
    function priOnly(l) { var ss = sitesOf(l); return ss.every(function (s) { return SITES[s].pri; }) ? SITES[ss[0]].pri : null; }
    function grpOfLab(l) { var d = sitesOf(l).filter(function (s) { return !SITES[s].pri; })[0]; return d ? grpOf(d) : null; }
    var entries = [].slice.call(root.querySelectorAll('.c05-entry'));
    var btnAll = root.querySelector('.c05-act--all');
    var btnReset = root.querySelector('.c05-act--reset');
    var hint = root.querySelector('.c05-out__hint');
    var allHint = root.querySelector('.c05-out__allhint');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* colours come from CSS custom properties (one source: chapters_v4.css) */
    var COL = {};
    sel.forEach(function (b) {
      var cs = getComputedStyle(b);
      COL[b.getAttribute('data-k')] = { k: cs.getPropertyValue('--k').trim(), kd: cs.getPropertyValue('--kd').trim() };
    });
    var NEUTRAL = getComputedStyle(atlas).getPropertyValue('--c05-site').trim() || '#6e4281';

    /* ---------- build the overlay once ---------- */
    var defs = el('defs', {}, svg);
    function radial(id, c) {
      var g = el('radialGradient', { id: id }, defs);
      el('stop', { offset: '0', 'stop-color': c, 'stop-opacity': '.42' }, g);
      el('stop', { offset: '.6', 'stop-color': c, 'stop-opacity': '.18' }, g);
      el('stop', { offset: '1', 'stop-color': c, 'stop-opacity': '0' }, g);
    }
    ORDER.forEach(function (k) { radial('c05-rg-' + k, COL[k].k); });
    radial('c05-rg-site', NEUTRAL);

    var gHl = el('g', { 'class': 'c05-hls' }, svg);
    var gLead = el('g', { 'class': 'c05-leads' }, svg);
    var gRoutes = el('g', { 'class': 'c05-routes' }, svg);
    var gMarks = el('g', { 'class': 'c05-marks' }, svg);

    var HL = {}, MK = {}, LEAD = {}, RT = [];
    Object.keys(SITES).forEach(function (s) {
      var d = SITES[s];
      HL[s] = [d.hl, d.hl2].filter(Boolean).map(function (h) {
        return el('ellipse', { cx: h[0], cy: h[1], rx: h[2], ry: h[3], 'class': 'c05-hl' }, gHl);
      });
      MK[s] = [d.p, d.p2].filter(Boolean).map(function (p) {
        var g = el('g', { 'class': 'c05-mk ' + (d.pri ? 'c05-mk--pri' : 'c05-mk--dst'), transform: 'translate(' + p[0] + ' ' + p[1] + ')' }, gMarks);
        el('circle', { 'class': 'c05-mk__halo', r: 1 }, g);
        el('circle', { 'class': 'c05-mk__dot', r: 1 }, g);
        if (d.pri) g.style.setProperty('--c', COL[d.pri].k);
        return g;
      });
      LEAD[s] = el('path', { 'class': 'c05-lead' }, gLead);
    });
    ORDER.forEach(function (k) {
      ROUTES[k].forEach(function (r, i) {
        var g = el('g', { 'class': 'c05-route', 'data-k': k, 'data-to': r[0] }, gRoutes);
        g.style.setProperty('--c', COL[k].k);
        var gid = 'c05-lg-' + k + '-' + r[0];
        var lg = el('linearGradient', { id: gid, gradientUnits: 'userSpaceOnUse' }, defs);
        el('stop', { offset: '0', 'stop-color': COL[k].k, 'stop-opacity': '.35' }, lg);
        el('stop', { offset: '.45', 'stop-color': COL[k].k, 'stop-opacity': '.9' }, lg);
        el('stop', { offset: '1', 'stop-color': COL[k].k, 'stop-opacity': '1' }, lg);
        RT.push({
          k: k, to: r[0], bend: r[1], i: i, g: g, lg: lg,
          halo: el('path', { 'class': 'c05-halo' }, g),
          line: el('path', { 'class': 'c05-line', stroke: 'url(#' + gid + ')' }, g),
          head: el('path', { 'class': 'c05-head' }, g)
        });
      });
    });

    /* ---------- geometry (re-run whenever the stage changes size) ---------- */
    var U = 1; // image pixels per CSS pixel
    function qpt(a, c, b, t) { var u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; }
    function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
    function tAt(a, c, b, from, r, fwd) {
      // first t (from the start or the end) whose point is r away from `from`
      for (var i = 0; i <= 200; i++) { var t = fwd ? i / 200 : 1 - i / 200; if (dist(qpt(a, c, b, t), from) >= r) return t; }
      return fwd ? 0 : 1;
    }
    function layout() {
      var w = stage.clientWidth;
      if (!w) return;
      U = W / w;
      var rPri = 6.5 * U, rDst = 6 * U, ah = 11 * U, aw = 6.5 * U;
      Object.keys(MK).forEach(function (s) {
        MK[s].forEach(function (g) {
          var pri = g.classList.contains('c05-mk--pri');
          g.querySelector('.c05-mk__dot').setAttribute('r', pri ? rPri : rDst);
          g.querySelector('.c05-mk__halo').setAttribute('r', (pri ? rPri : rDst) + 5 * U);
        });
      });
      RT.forEach(function (r) {
        var a = SITES[r.k].p, b = SITES[r.to].p;
        var L = dist(a, b), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
        var c = [(a[0] + b[0]) / 2 + n[0] * r.bend * L, (a[1] + b[1]) / 2 + n[1] * r.bend * L];
        var t0 = tAt(a, c, b, a, rPri + 5 * U, true), t1 = tAt(a, c, b, b, rDst + 4 * U + ah, false);
        var p0 = qpt(a, c, b, t0), p1 = qpt(a, c, b, t1);
        var cc = [(1 - t0) * (1 - t1) * a[0] + ((1 - t0) * t1 + t0 * (1 - t1)) * c[0] + t0 * t1 * b[0],
                  (1 - t0) * (1 - t1) * a[1] + ((1 - t0) * t1 + t0 * (1 - t1)) * c[1] + t0 * t1 * b[1]];
        var d = 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + 'Q' + cc[0].toFixed(1) + ' ' + cc[1].toFixed(1) + ' ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
        r.line.setAttribute('d', d); r.halo.setAttribute('d', d);
        r.lg.setAttribute('x1', p0[0]); r.lg.setAttribute('y1', p0[1]); r.lg.setAttribute('x2', p1[0]); r.lg.setAttribute('y2', p1[1]);
        // arrowhead: base at the path end, pointing along the end tangent
        var tx = p1[0] - cc[0], ty = p1[1] - cc[1], tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
        var tip = [p1[0] + tx * ah, p1[1] + ty * ah];
        r.head.setAttribute('d', 'M' + tip[0].toFixed(1) + ' ' + tip[1].toFixed(1) +
          'L' + (p1[0] - ty * aw - tx * 2 * U).toFixed(1) + ' ' + (p1[1] + tx * aw - ty * 2 * U).toFixed(1) +
          'L' + (p1[0] + ty * aw - tx * 2 * U).toFixed(1) + ' ' + (p1[1] - tx * aw - ty * 2 * U).toFixed(1) + 'Z');
        var len = r.line.getTotalLength ? r.line.getTotalLength() : L;
        r.g.style.setProperty('--len', (len / U).toFixed(1)); // non-scaling stroke: dashes are in screen pixels
      });
      // labels sit in the white margins; a hairline leader joins each one to its marker
      var sr = stage.getBoundingClientRect();
      Object.keys(LABS).forEach(function (l) {
        var b = LABEL[l], side = LABS[l][0], ss = sitesOf(l);
        var lr = b.getBoundingClientRect();
        var x = ((side === 'l' ? lr.right : lr.left) - sr.left) * U + (side === 'l' ? 3 : -3) * U;
        var y = (lr.top + lr.height / 2 - sr.top) * U;
        var xs = ss.map(function (s) { return SITES[s].p[0]; });
        ss.forEach(function (s) {
          var d = SITES[s], m = d.p, gap = (d.pri ? rPri : rDst) + 3 * U, kx;
          if (ss.length > 1) {
            // one label, two places: a shared stem that forks to each marker
            kx = side === 'l' ? Math.max(x + 14 * U, Math.min.apply(null, xs) - 30 * U) : Math.min(x - 14 * U, Math.max.apply(null, xs) + 30 * U);
            // never let the shared stem run past the nearest marker
            kx = side === 'l' ? Math.min(kx, Math.min.apply(null, xs) - gap) : Math.max(kx, Math.max.apply(null, xs) + gap);
          } else {
            kx = x + (side === 'l' ? 1 : -1) * Math.min(14 * U, Math.abs(m[0] - x) * 0.3);
          }
          var dx = m[0] - kx, dy = m[1] - y, dl = Math.hypot(dx, dy) || 1;
          var e = [m[0] - dx / dl * gap, m[1] - dy / dl * gap];
          LEAD[s].setAttribute('d', 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + kx.toFixed(1) + ' ' + y.toFixed(1) + 'L' + e[0].toFixed(1) + ' ' + e[1].toFixed(1));
        });
      });
    }
    Object.keys(LABS).forEach(function (l) {
      var b = LABEL[l], p = priOnly(l);
      b.classList.add('c05-lab--' + LABS[l][0]);
      if (p) { b.classList.add('c05-lab--pri'); b.style.setProperty('--c', COL[p].k); }
      b.style.top = (LABS[l][1] / H * 100).toFixed(3) + '%';
    });

    /* ---------- state ---------- */
    var state = { mode: 'none' };
    function setDelay(node, s) { node.style.setProperty('--d', (reduce ? 0 : s) + 's'); }

    function apply(animate) {
      var cancers = [], dst = {}, routes = [];
      if (state.mode === 'cancer') cancers = [state.k];
      if (state.mode === 'all') cancers = ORDER.slice();
      if (state.mode === 'site') cancers = ORDER.filter(function (k) { return ROUTES[k].some(function (r) { return grpOf(r[0]) === state.site; }); });
      RT.forEach(function (r) {
        var on = cancers.indexOf(r.k) > -1 && (state.mode !== 'site' || grpOf(r.to) === state.site);
        if (on) { routes.push(r); dst[r.to] = r.k; }
      });
      var pri = {}; cancers.forEach(function (k) { Object.keys(SITES).forEach(function (s) { if (SITES[s].pri === k) pri[s] = 1; }); });
      var t0 = animate && !reduce ? 0.32 : 0, step = state.mode === 'all' ? 0.05 : 0.16, draw = state.mode === 'all' ? 0.55 : 0.75;
      var tEnd = t0 + Math.max(0, routes.length - 1) * step + draw;
      if (state.mode === 'none') animate = false;

      atlas.setAttribute('data-mode', state.mode);
      // pathways
      RT.forEach(function (r) {
        var idx = routes.indexOf(r), on = idx > -1;
        if (on && !r.g.classList.contains('is-on')) {
          r.g.classList.add('no-anim', 'is-pre');
          void r.g.getBoundingClientRect();
          r.g.classList.remove('no-anim');
          void r.g.getBoundingClientRect();
          r.g.classList.remove('is-pre');
          setDelay(r.g, animate ? t0 + idx * step : 0);
          r.g.style.setProperty('--dur', (animate && !reduce ? draw : 0) + 's');
          r.g.classList.add('is-on');
        } else if (!on) { r.g.classList.remove('is-on'); }
      });
      // markers, highlights, leaders, then labels
      var siteVis = {};
      Object.keys(SITES).forEach(function (s) {
        var isPri = !!pri[s], isDst = dst.hasOwnProperty(s), any = state.mode !== 'none';
        var c = isPri ? COL[SITES[s].pri].k : isDst ? (state.mode === 'cancer' ? COL[dst[s]].k : NEUTRAL) : null;
        var vis = !any || isPri || isDst;
        var delay = isPri ? 0 : (animate ? tEnd - 0.12 : 0);
        MK[s].forEach(function (g) {
          g.classList.toggle('is-dim', !vis);
          g.classList.toggle('is-act', any && vis);
          if (isDst) g.style.setProperty('--c', c); else if (!SITES[s].pri) g.style.removeProperty('--c');
          setDelay(g, delay);
        });
        var hlOn = (state.mode === 'cancer' || state.mode === 'site') && (isPri || isDst);
        HL[s].forEach(function (h) {
          h.setAttribute('fill', 'url(#c05-rg-' + (isPri ? SITES[s].pri : state.mode === 'cancer' ? dst[s] : 'site') + ')');
          h.classList.toggle('is-on', hlOn);
          setDelay(h, hlOn ? delay : 0);
        });
        LEAD[s].classList.toggle('is-hide', !vis);
        setDelay(LEAD[s], vis ? (isPri ? 0.05 : animate ? tEnd : 0) : 0);
        siteVis[s] = vis ? (isPri ? 'pri' : isDst ? 'dst' : 'on') : '';
      });
      Object.keys(LABS).forEach(function (l) {
        var lab = LABEL[l], ss = sitesOf(l), p = priOnly(l), any = state.mode !== 'none';
        var vis = ss.some(function (s) { return siteVis[s]; });
        var dstOn = ss.some(function (s) { return siteVis[s] === 'dst'; });
        var priOn = ss.some(function (s) { return siteVis[s] === 'pri'; });
        lab.classList.toggle('is-hide', !vis);
        lab.classList.toggle('is-act', any && vis);
        if (!p) {
          var priS = ss.filter(function (s) { return siteVis[s] === 'pri'; })[0];
          var c = state.mode === 'cancer' && (dstOn || priOn) ? COL[state.k].kd : any && dstOn ? NEUTRAL : priS ? COL[SITES[priS].pri].kd : null;
          if (c) lab.style.setProperty('--c', c); else lab.style.removeProperty('--c');
        }
        lab.setAttribute('aria-pressed', String(p ? (state.mode === 'cancer' && state.k === p) : (state.mode === 'site' && grpOfLab(l) === state.site)));
        setDelay(lab, vis ? (priOn && !dstOn ? 0.05 : animate ? tEnd : 0) : 0);
      });
      // controls
      sel.forEach(function (b) { b.setAttribute('aria-pressed', String(state.mode === 'cancer' && b.getAttribute('data-k') === state.k)); });
      btnAll.setAttribute('aria-pressed', String(state.mode === 'all'));
      btnReset.disabled = state.mode === 'none';
      // words
      hint.hidden = state.mode !== 'none';
      allHint.hidden = state.mode !== 'all';
      entries.forEach(function (e) {
        var k = e.getAttribute('data-k'), s = e.getAttribute('data-site');
        e.hidden = !(state.mode === 'all' ? !!k : state.mode === 'cancer' ? k === state.k : state.mode === 'site' ? s === state.site : false);
        if (k) e.style.setProperty('--c', COL[k].kd);
        else e.style.setProperty('--c', NEUTRAL);
      });
    }

    function choose(k) { state = (state.mode === 'cancer' && state.k === k) ? { mode: 'none' } : { mode: 'cancer', k: k }; apply(true); }
    sel.forEach(function (b) {
      var k = b.getAttribute('data-k');
      b.addEventListener('click', function () { choose(k); });
    });
    labs.forEach(function (b) {
      b.addEventListener('click', function () {
        var l = b.getAttribute('data-lab'), p = priOnly(l);
        if (p) { choose(p); return; }
        var g = grpOfLab(l);
        state = (state.mode === 'site' && state.site === g) ? { mode: 'none' } : { mode: 'site', site: g };
        apply(true);
      });
    });
    btnAll.addEventListener('click', function () { state = state.mode === 'all' ? { mode: 'none' } : { mode: 'all' }; apply(true); });
    btnReset.addEventListener('click', function () { sel[0].focus(); state = { mode: 'none' }; apply(false); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.mode !== 'none' && atlas.contains(document.activeElement)) { state = { mode: 'none' }; apply(false); }
    });

    var raf = 0;
    function relayout() { cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); }
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(stage); else window.addEventListener('resize', relayout);
    var img = stage.querySelector('img');
    if (img && !img.complete) img.addEventListener('load', relayout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout); // label widths change when fonts arrive
    atlas.classList.add('c05-ready');
    layout();
    apply(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

;
/* ---- s08.js ---- */
/* Chapter 08 · Filgrastim: links the "How it works" step buttons to the diagram stages. */
(function () {
  'use strict';
  function init() {
    try {
      var sec = document.getElementById('section-08');
      if (!sec) return;
      var flow = sec.querySelector('.s08-flow');
      var fig = flow && flow.querySelector('.s08-flow__fig');
      if (!fig) return;
      function set(i) { fig.setAttribute('data-step', String(i + 1)); }
      flow.addEventListener('kit:step', function (e) { if (e.detail) set(e.detail.index); });
      var steps = flow.querySelectorAll('.sp-step');
      for (var i = 0; i < steps.length; i++) { if (steps[i].classList.contains('is-on')) { set(i); break; } }
    } catch (e) { /* fail silently */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

;
/* ---- s09.js ---- */
/* Chapter 09 · Bone-Targeting Agents: agent explorer.
   Adds a route highlighter (All / IV / SC) and a per-card "highlight in tables" toggle that links each agent card
   with its rows in the denosumab product list and the quick comparison table. Nothing is hidden: non-matching
   cards and rows are only dimmed, so every caution stays readable. */
(function () {
  'use strict';
  function run() {
    try {
      var sec = document.getElementById('section-09');
      if (!sec) return;
      var grid = sec.querySelector('.s09-agents');
      if (!grid || grid.__s09) return;
      grid.__s09 = true;
      var cards = Array.prototype.slice.call(grid.querySelectorAll('.s09-agent'));
      var rows = Array.prototype.slice.call(sec.querySelectorAll('.s09-row'));
      var state = { route: 'all', agent: null };

      var tools = document.createElement('div');
      tools.className = 's09-tools';
      tools.setAttribute('data-ui', '');
      tools.setAttribute('role', 'group');
      tools.setAttribute('aria-label', document.documentElement.lang === 'ms' ? 'Serlahkan ubat mengikut cara pemberian' : 'Highlight agents by route');
      var MSx = document.documentElement.lang === 'ms';
      tools.innerHTML = '<span class="s09-tools__k">' + (MSx ? 'Serlahkan:' : 'Highlight:') + '</span>' +
        '<button type="button" data-route="all">' + (MSx ? 'Semua ubat' : 'All agents') + '</button>' +
        '<button type="button" data-route="iv">IV</button>' +
        '<button type="button" data-route="sc">SC</button>' +
        '<p class="s09-tools__hint">' + (MSx ? 'Pilih kad untuk menyerlahkan ubat yang sama dalam jadual di bawah.' : 'Choose a card to highlight the same agent in the tables below.') + '</p>';
      grid.parentNode.insertBefore(tools, grid);
      var rbtns = Array.prototype.slice.call(tools.querySelectorAll('button'));

      var live = document.createElement('p');
      live.className = 'visually-hidden';
      live.setAttribute('aria-live', 'polite');
      live.setAttribute('data-ui', '');
      grid.parentNode.appendChild(live);

      var picks = cards.map(function (c) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 's09-pick';
        b.setAttribute('data-ui', '');
        b.setAttribute('aria-pressed', 'false');
        var name = (c.querySelector('h3') || {}).textContent || '';
        b.textContent = document.documentElement.lang === 'ms' ? 'Serlahkan dalam jadual' : 'Highlight in tables';
        b.setAttribute('aria-label', MSx ? 'Serlahkan ' + name + ' dalam jadual' : 'Highlight ' + name + ' in the tables');
        b.addEventListener('click', function () { pick(state.agent === c.getAttribute('data-agent') ? null : c.getAttribute('data-agent'), name); });
        c.appendChild(b);
        return b;
      });

      function routeOf(agent) {
        var c = cards.filter(function (x) { return x.getAttribute('data-agent') === agent; })[0];
        return c ? c.getAttribute('data-route') : '';
      }
      function apply() {
        rbtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-route') === state.route)); });
        cards.forEach(function (c, i) {
          var a = c.getAttribute('data-agent');
          var off = (state.route !== 'all' && c.getAttribute('data-route') !== state.route) || (state.agent && state.agent !== a);
          c.classList.toggle('is-dim', !!off);
          c.classList.toggle('is-sel', state.agent === a);
          picks[i].setAttribute('aria-pressed', String(state.agent === a));
        });
        rows.forEach(function (r) {
          var a = r.getAttribute('data-agent');
          var off = (state.route !== 'all' && routeOf(a) !== state.route) || (state.agent && state.agent !== a);
          r.classList.toggle('is-dim', !!off);
          r.classList.toggle('is-hl', state.agent === a);
        });
      }
      function pick(agent, name) {
        state.agent = agent;
        if (agent && state.route !== 'all' && routeOf(agent) !== state.route) state.route = 'all';
        apply();
        live.textContent = document.documentElement.lang === 'ms' ? (agent ? (name + ' diserlahkan') : 'Serlahan dikosongkan') : (agent ? (name + ' highlighted') : 'Highlight cleared');
      }
      rbtns.forEach(function (b) {
        b.addEventListener('click', function () {
          state.route = b.getAttribute('data-route');
          state.agent = null;
          apply();
          live.textContent = b.textContent + (MSx ? ' diserlahkan' : ' highlighted');
        });
      });
      rows.forEach(function (r) {
        r.classList.add('js-pickable');
        r.addEventListener('click', function (e) {
          if (e.target.closest('a, button')) return;
          var a = r.getAttribute('data-agent');
          var c = cards.filter(function (x) { return x.getAttribute('data-agent') === a; })[0];
          pick(state.agent === a ? null : a, c ? (c.querySelector('h3') || {}).textContent : '');
        });
      });
      apply();
    } catch (e) { /* fail silently */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

/* Chapter 09 "How they work": tapping a card highlights its panel of the illustration; tapping it again shows all. */
(function () {
  'use strict';
  function init() {
    try {
      var flow = document.querySelector('#section-09 .c09-flow');
      var fig = flow && flow.querySelector('.c09-flowimg');
      if (!fig) return;
      var cards = Array.prototype.slice.call(flow.querySelectorAll('.c09-mcard'));
      cards.forEach(function (c) {
        c.addEventListener('click', function () {
          var on = c.getAttribute('aria-pressed') !== 'true';
          cards.forEach(function (o) { o.setAttribute('aria-pressed', String(o === c && on)); });
          fig.setAttribute('data-step', on ? c.getAttribute('data-panel') : 'all');
        });
      });
    } catch (e) { /* fail silently */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

;
/* ---- s10.js ---- */
/* Chapter 10 · Breast Cancer & Lymphoedema: "It may affect your" body-part highlighter.
   Each body-part illustration becomes a toggle button; choosing one highlights where that same body part is named
   in the patient "Early warning signs" list. All text stays visible without JavaScript. */
(function () {
  'use strict';
  function run() {
    try {
      var sec = document.getElementById('section-10');
      if (!sec) return;
      var row = sec.querySelector('#s10-parts');
      if (!row || row.__s10) return;
      row.__s10 = true;
      var marks = Array.prototype.slice.call(sec.querySelectorAll('#s10-signs .s10-p[data-part]'));
      var items = Array.prototype.slice.call(row.querySelectorAll('li[data-part]'));
      var hint = document.createElement('p');
      hint.className = 's10-parthint';
      hint.setAttribute('data-ui', '');
      hint.textContent = document.documentElement.lang === 'ms' ? 'Tekan bahagian badan untuk melihat di mana ia disebut dalam tanda amaran awal.' : 'Tap a body area to see where it is mentioned in the early warning signs.';
      row.parentNode.insertBefore(hint, row.nextSibling);
      var live = document.createElement('p');
      live.className = 'visually-hidden';
      live.setAttribute('aria-live', 'polite');
      live.setAttribute('data-ui', '');
      row.parentNode.appendChild(live);
      var current = null;
      var btns = items.map(function (li) {
        var fig = li.querySelector('figure');
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 's10-partbtn';
        b.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-controls', 's10-signs');
        b.setAttribute('data-part', li.getAttribute('data-part'));
        li.insertBefore(b, fig);
        b.appendChild(fig);
        b.addEventListener('click', function () { choose(current === b.getAttribute('data-part') ? null : b.getAttribute('data-part')); });
        return b;
      });
      function choose(part) {
        current = part;
        btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-part') === part)); });
        var n = 0;
        marks.forEach(function (m) { var on = m.getAttribute('data-part') === part; m.classList.toggle('is-on', on); });
        Array.prototype.slice.call(sec.querySelectorAll('#s10-signs li')).forEach(function (li) {
          var on = !!part && !!li.querySelector('.s10-p.is-on');
          li.classList.toggle('is-on', on);
          if (on) n += 1;
        });
        if (!part) { live.textContent = document.documentElement.lang === 'ms' ? 'Serlahan dikosongkan' : 'Highlight cleared'; return; }
        var img = sec.querySelector('.s10-partbtn[data-part="' + part + '"] img');
        var name = img ? img.getAttribute('alt') : part;
        live.textContent = n ? (name + ': ' + n + ' highlighted in early warning signs') : (name + ': not named in early warning signs');
      }
    } catch (e) { /* fail silently */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

;
/* ---- s12.js ---- */
/* Chapter 12 · stoma colour check. Each swatch shows the booklet's own wording, read from the
   static "Healthy stoma" list and the patient "Get urgent help" box, so the text cannot drift. */
(function () {
  'use strict';
  function run() {
    try {
      var root = document.getElementById('section-12');
      if (!root) return;
      var box = root.querySelector('.s12-check');
      if (!box || box.__s12) return;
      box.__s12 = true;
      var out = box.querySelector('.s12-check__out');
      var okEl = root.querySelector('#s12-ok');
      var repEl = root.querySelector('#s12-rep');
      var urgEl = root.querySelector('#s12-urgent-colour');
      var btns = Array.prototype.slice.call(box.querySelectorAll('.s12-sw'));
      var fig = root.querySelector('.s12-healthy__fig img');
      var cap = root.querySelector('.s12-healthy__cap');
      if (!out || !okEl || !repEl || !btns.length) return;
      function t(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
      function choose(b) {
        var kind = b.getAttribute('data-kind');
        btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        /* v4: the big picture shows the chosen colour (owner images s12-req-4) */
        var th = b.querySelector('.s12-sw__img');
        if (fig && th && th.currentSrc) {
          fig.src = th.currentSrc || th.src;
          fig.alt = b.getAttribute('data-alt') || fig.alt;
          if (cap) { cap.textContent = t(b.querySelector('span')); cap.className = 's12-healthy__cap is-' + kind; }
        }
        out.className = 's12-check__out is-' + kind;
        out.textContent = '';
        var p = document.createElement('p');
        p.className = 's12-check__say';
        var ico = document.createElement('span');
        ico.className = 's12-check__ico';
        ico.setAttribute('aria-hidden', 'true');
        ico.textContent = kind === 'ok' ? '✓' : '!';
        var name = document.createElement('strong');
        name.textContent = t(b.querySelector('span')) + ': ';
        p.appendChild(ico); p.appendChild(name);
        /* urgent colours (dusky, purple, black) show only the urgent-help line; "report" is for a pale stoma (owner, 2 Dec 2026, N7) */
        if (!(kind === 'urgent' && urgEl)) p.appendChild(document.createTextNode(kind === 'ok' ? t(okEl) : t(repEl)));
        out.appendChild(p);
        if (kind === 'urgent' && urgEl) {
          var u = document.createElement('p');
          u.className = 's12-check__urgent';
          var a = document.createElement('a');
          a.href = '#/section/12/s12-urgent';
          a.textContent = t(root.querySelector('#s12-urgent h3')) || 'Get urgent help';
          u.appendChild(document.createTextNode(t(urgEl).replace(/\.$/, '') + ' → '));
          u.appendChild(a);
          out.appendChild(u);
        }
      }
      btns.forEach(function (b) { b.addEventListener('click', function () { choose(b); }); });
      box.classList.add('is-ready');
    } catch (e) { /* fail silently */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

;
/* ---- s13.js ---- */
/* Chapter 13 · head map: numbers on the head (and the key) jump to the matching effect row;
   the row currently in view is echoed on the map. Progressive enhancement only. */
(function () {
  'use strict';
  function run() {
    var root = document.getElementById('section-13');
    if (!root) return;
    var map = root.querySelector('.s13-map');
    if (!map) return;
    atlas(root);
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ctrls = Array.prototype.slice.call(root.querySelectorAll('.s13-hot, .c13-lab, .s13-legend button'));
    var rows = Array.prototype.slice.call(root.querySelectorAll('.s13-fx'));
    var live = root.querySelector('.s13-live');
      function mark(cls, row) {
      rows.forEach(function (r) {
        var on = r === row;
        [].slice.call(map.querySelectorAll('[data-region="' + r.getAttribute('data-region') + '"]')).forEach(function (g) { g.classList.toggle(cls, on); });
        if (cls === 'is-on') r.classList.toggle('is-on', on);
        ctrls.forEach(function (c) {
          if (c.getAttribute('data-fx') !== r.id) return;
          if (cls === 'is-on') c.setAttribute('aria-pressed', String(on));
          else c.classList.toggle('is-spy', on);
        });
      });
    }
    ctrls.forEach(function (c) {
      c.type = 'button';
      c.setAttribute('aria-pressed', 'false');
      c.addEventListener('click', function () {
        var row = document.getElementById(c.getAttribute('data-fx'));
        if (!row) return;
        mark('is-on', row);
        var h = row.querySelector('h2');
        if (live && h) live.textContent = h.textContent.replace(/\s+/g, ' ').trim();
        row.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        if (h && h.focus) { try { h.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
      });
    });
    rows.forEach(function (r) {
      r.addEventListener('mouseenter', function () { mark('is-spy', r); });
    });
    if ('IntersectionObserver' in window) {
      var vis = {};
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) { vis[e.target.id] = e.isIntersecting ? e.intersectionRatio : 0; });
        var best = null, bv = 0;
        rows.forEach(function (r) { if ((vis[r.id] || 0) > bv) { bv = vis[r.id]; best = r; } });
        if (best) mark('is-spy', best);
      }, { threshold: [0, .25, .5, .75, 1], rootMargin: '-20% 0px -30% 0px' });
      rows.forEach(function (r) { io.observe(r); });
    }
  }
  /* v4 head atlas (owner image s13-head.jpg, 1336 x 980 incl. white side margins added for the labels).
     Coordinates are image pixels. Placement reviewed 30 Nov 2026 (CR-V4-13-1); hearing marker moved by the owner to the ear canal, just behind the
     visible ear (30 Nov 2026); trismus on the masseter as the visible stand-in for the jaw muscles and joint. */
  var W = 1336, NS = 'http://www.w3.org/2000/svg';
  var SITES = {
    1: { p: [[665, 482], [800, 636]], hl: [[665, 482, 48, 88, 0], [800, 636, 82, 46, -8]], lab: ['l', 600] },
    2: { p: [[732, 522]], hl: [[732, 522, 42, 108, -22]], lab: ['r', 600] },
    3: { p: [[585, 760]], hl: [[600, 745, 58, 175, -22]], lab: ['l', 805] },
    4: { p: [[588, 400]], hl: [[565, 415, 58, 100, 0]], lab: ['l', 400] },
    5: { p: [[866, 446]], hl: [[866, 446, 52, 66, 0]], lab: ['r', 446] }
  };
  function el(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var a in attrs) n.setAttribute(a, attrs[a]); if (parent) parent.appendChild(n); return n; }
  function atlas(root) {
    var box = root.querySelector('.c13-atlas'), stage = root.querySelector('.c13-stage'), svg = root.querySelector('.c13-ov');
    if (!box || !stage || !svg) return;
    var rg = el('radialGradient', { id: 'c13-rg' }, el('defs', {}, svg));
    el('stop', { offset: '0', 'stop-color': '#c2467f', 'stop-opacity': '.5' }, rg);
    el('stop', { offset: '.6', 'stop-color': '#c2467f', 'stop-opacity': '.22' }, rg);
    el('stop', { offset: '1', 'stop-color': '#c2467f', 'stop-opacity': '0' }, rg);
    var gHl = el('g', {}, svg), gLead = el('g', {}, svg), gMk = el('g', {}, svg);
    var LEAD = {}, MK = [], LAB = {};
    Object.keys(SITES).forEach(function (n) {
      var d = SITES[n], g = el('g', { 'class': 'c13-reg', 'data-region': n }, gHl);
      d.hl.forEach(function (e) { el('ellipse', { fill: 'url(#c13-rg)', cx: e[0], cy: e[1], rx: e[2], ry: e[3], transform: 'rotate(' + e[4] + ' ' + e[0] + ' ' + e[1] + ')' }, g); });
      LEAD[n] = d.p.map(function () { return el('path', { 'class': 'c05-lead c13-lead', 'data-region': n }, gLead); });
      d.p.forEach(function (p) {
        var m = el('g', { 'class': 'c05-mk c05-mk--dst c13-mk', 'data-region': n, transform: 'translate(' + p[0] + ' ' + p[1] + ')' }, gMk);
        el('circle', { 'class': 'c05-mk__halo', r: 1 }, m); el('circle', { 'class': 'c05-mk__dot', r: 1 }, m);
        MK.push(m);
      });
    });
    [].slice.call(root.querySelectorAll('.c13-lab')).forEach(function (b) {
      var n = b.getAttribute('data-region'); LAB[n] = b;
      b.classList.add('c05-lab--' + SITES[n].lab[0]);
      b.style.top = (SITES[n].lab[1] / 980 * 100).toFixed(3) + '%';
      function on(v) { [].slice.call(box.querySelectorAll('[data-region="' + n + '"]')).forEach(function (g) { g.classList.toggle('is-hov', v); }); }
      b.addEventListener('mouseenter', function () { on(true); }); b.addEventListener('mouseleave', function () { on(false); });
      b.addEventListener('focus', function () { on(true); }); b.addEventListener('blur', function () { on(false); });
    });
    function layout() {
      var w = stage.clientWidth; if (!w) return;
      var U = W / w, r = 6 * U, sr = stage.getBoundingClientRect();
      MK.forEach(function (m) { m.querySelector('.c05-mk__dot').setAttribute('r', r); m.querySelector('.c05-mk__halo').setAttribute('r', r + 5 * U); });
      Object.keys(SITES).forEach(function (n) {
        var d = SITES[n], b = LAB[n]; if (!b) return;
        var side = d.lab[0], lr = b.getBoundingClientRect();
        var x = ((side === 'l' ? lr.right : lr.left) - sr.left) * U + (side === 'l' ? 3 : -3) * U;
        var y = (lr.top + lr.height / 2 - sr.top) * U, xs = d.p.map(function (p) { return p[0]; }), gap = r + 3 * U;
        d.p.forEach(function (m, i) {
          var kx;
          if (d.p.length > 1) kx = side === 'l' ? Math.min(Math.max(x + 14 * U, Math.min.apply(null, xs) - 30 * U), Math.min.apply(null, xs) - gap) : Math.max(Math.min(x - 14 * U, Math.max.apply(null, xs) + 30 * U), Math.max.apply(null, xs) + gap);
          else kx = x + (side === 'l' ? 1 : -1) * Math.min(14 * U, Math.abs(m[0] - x) * 0.3);
          var dx = m[0] - kx, dy = m[1] - y, dl = Math.hypot(dx, dy) || 1, e = [m[0] - dx / dl * gap, m[1] - dy / dl * gap];
          LEAD[n][i].setAttribute('d', 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + kx.toFixed(1) + ' ' + y.toFixed(1) + 'L' + e[0].toFixed(1) + ' ' + e[1].toFixed(1));
        });
      });
    }
    var raf = 0; function relayout() { cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); }
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(stage); else window.addEventListener('resize', relayout);
    var img = stage.querySelector('img'); if (img && !img.complete) img.addEventListener('load', relayout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
    box.classList.add('c05-ready');
    layout();
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  } catch (e) { /* fail silently */ }
})();

;
/* ---- s14.js ---- */
/* Chapter 14 · symptom-specific management tools: "Go to" chips jump to a condition row; "Highlight referrals"
   chips mark the booklet lines that mention that service (table + MDT list). Nothing is hidden. */
(function () {
  'use strict';
  function run() {
    var root = document.getElementById('section-14');
    if (!root) return;
    var panel = root.querySelector('.s14-mgmt');
    if (!panel) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var $$ = function (s, r) { return Array.prototype.slice.call((r || root).querySelectorAll(s)); };
    var live = root.querySelector('.s14-live');
    var table = root.querySelector('.s14-table');
    var goBtns = $$('[data-go]'), refBtns = $$('[data-ref-btn]');
    var rows = $$('.s14-table tbody tr');

    goBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var row = document.getElementById(b.getAttribute('data-go'));
        if (!row) return;
        goBtns.forEach(function (x) { if (x === b) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
        rows.forEach(function (r) { r.classList.toggle('is-target', r === row); });
        row.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      });
    });

    var current = null;
    function apply(tag) {
      current = tag;
      refBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-ref-btn') === tag)); });
      var n = 0;
      $$('[data-ref]').forEach(function (el) {
        var on = !!tag && (' ' + el.getAttribute('data-ref') + ' ').indexOf(' ' + tag + ' ') > -1;
        el.classList.toggle('is-match', on);
        if (on) n += 1;
      });
      rows.forEach(function (r) { r.classList.toggle('has-match', !!r.querySelector('.is-match')); });
      if (table) table.classList.toggle('s14-has-ref', !!tag);
      if (live) live.textContent = document.documentElement.lang === 'ms' ? (tag ? n + ' perkara diserlahkan.' : 'Serlahan dikosongkan.') : (tag ? n + (n === 1 ? ' item' : ' items') + ' highlighted.' : 'Highlights cleared.');
    }
    refBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-ref-btn');
        apply(current === t ? null : t);
      });
    });
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  } catch (e) { /* fail silently */ }
})();

;
