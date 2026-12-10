/* Oncology Patient & Caregiver Guide — chapter-specific interactive visuals.
   Progressive enhancement only: every widget is built at runtime from the
   booklet text already in the static HTML. If this file fails or is skipped
   (add ?noenhance=1 to the URL), the original content reads exactly as built.
   Vanilla JS (ES2018), no libraries, no network calls, nothing stored:
   ticks and quick-check answers live in memory and are lost on reload.

   CONTENT RULES: no booklet text is deleted or rewritten. New strings in this
   file are interface text only; all clinical wording shown in widgets is read
   from the page (and every widget is skipped if its source text is missing). */
(function () {
  'use strict';
  if (/[?&]noenhance=1\b/.test(location.search)) {
    document.documentElement.setAttribute('data-noenhance', '');
    return;
  }

  var ILL = 'assets/illustrations/';
  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var uid = 0;

  /* ---------------- helpers ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function txt(n) { return norm(n && n.textContent); }
  function nextId(p) { uid += 1; return 'enh-' + p + '-' + uid; }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'class') n.className = v;
        else if (k === 'text') n.textContent = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v === true ? '' : v);
      });
    }
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function section(nn) { return document.getElementById('section-' + nn); }
  function prose(nn) { var s = section(nn); return s && !s.hasAttribute('data-v3') ? $('.prose', s) : null; }
  function titleOf(t) { return txt($('.topic__title, .tile__title', t)); }
  /* topic or tile whose title matches re (not inside the staff part) */
  function topicBy(scope, re) {
    if (!scope) return null;
    return $$('.topic, .tile', scope).filter(function (t) {
      return !t.closest('.staff-part') && re.test(titleOf(t));
    })[0] || null;
  }
  /* first element matching sel whose normalised text contains needle */
  function findText(scope, sel, needle) {
    if (!scope) return null;
    return $$(sel, scope).filter(function (n) { return txt(n).indexOf(needle) > -1; })[0] || null;
  }
  /* return needle only if it really is booklet text in scope (exact quote guard) */
  function quote(scope, needle) {
    return scope && txt(scope).indexOf(needle) > -1 ? needle : null;
  }
  function scrollFocus(target, focusEl) {
    if (!target) return;
    var f = focusEl || target;
    if (!f.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SUMMARY)$/.test(f.tagName)) f.setAttribute('tabindex', '-1');
    target.scrollIntoView({ behavior: mqReduce.matches ? 'auto' : 'smooth', block: 'start' });
    try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); }
    target.classList.remove('enh-flash');
    void target.offsetWidth;
    target.classList.add('enh-flash');
    setTimeout(function () { target.classList.remove('enh-flash'); }, 1600);
  }
  function diagramImg(file, cls) {
    /* single-file export provides inlined images via window.__ILL */
    var src = (window.__ILL && window.__ILL[file]) || (ILL + file);
    var img = el('img', { src: src, alt: '', width: 720, loading: 'lazy', decoding: 'async', class: cls || null });
    return img;
  }
  /* wrapper div (not a bare figure) so .topic--split does not push it into the image column */
  function diagram(mod, kids) {
    var fig = el('figure', { class: 'enh-diagram__fig' }, kids);
    var wrap = el('div', { class: 'enh-diagram enh-diagram--' + mod, 'data-enh': '' }, [fig]);
    var img = $('img', fig);
    if (img) img.addEventListener('error', function () { img.remove(); wrap.classList.add('enh-diagram--noimg'); });
    return wrap;
  }
  function run(name, fn) {
    try { fn(); } catch (e) { if (window.console) console.warn('[enhance] ' + name + ' skipped:', e); }
  }

  /* ================= A. Chapter reading-progress bar ================= */
  run('progress', function () {
    var bar = el('div', { class: 'enh-progress', 'aria-hidden': 'true' }, [el('span', { class: 'enh-progress__fill' })]);
    document.body.appendChild(bar);
    var fill = bar.firstChild, ticking = false;
    function update() {
      ticking = false;
      var sec = $('.view-section.is-active');
      if (!sec) { bar.classList.remove('is-on'); return; }
      var r = sec.getBoundingClientRect();
      var span = sec.offsetHeight - window.innerHeight;
      var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1;
      bar.classList.add('is-on');
      fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
    function req() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    window.addEventListener('hashchange', function () { setTimeout(update, 60); });
    window.addEventListener('load', req);
    update();
  });

  /* ================= B. Interactive checklists ================= */
  run('checklists', function () {
    $$('.view-section:not([data-v3]) .prose ul').forEach(function (ul) {
      var lis = Array.prototype.filter.call(ul.children, function (c) { return c.tagName === 'LI'; });
      if (lis.length < 2 || lis.length !== ul.children.length) return;
      if (!lis.every(function (li) { return li.classList.contains('mark-yes'); })) return;
      if (!ul.closest('.topic__body')) return;
      if (ul.closest('.callout, .staff-part, .ch-contact, .tiles')) return;
      if (lis.some(function (li) { return $('a, button, input, ul, ol', li); })) return;
      /* a list that completes a sentence ("... venous access for:") is a list of uses, not actions */
      var prev = ul.previousElementSibling;
      if (prev && prev.tagName === 'P' && /:\s*$/.test(txt(prev))) return;

      var count = el('span', { class: 'enh-checkbar__count', 'aria-live': 'polite' });
      var clear = el('button', { type: 'button', class: 'enh-btn enh-btn--quiet', text: 'Clear' });
      var bar = el('div', { class: 'enh-checkbar', 'data-enh': '' }, [
        el('span', { class: 'enh-checkbar__hint', text: 'Tick as you go — not saved' }), count, clear
      ]);
      var boxes = lis.map(function (li) {
        var box = el('input', { type: 'checkbox', class: 'enh-check__box' });
        var label = el('label', { class: 'enh-check' }, [box, el('span', { class: 'enh-check__mark', 'aria-hidden': 'true' })]);
        var span = el('span', { class: 'enh-check__text' });
        while (li.firstChild) span.appendChild(li.firstChild); /* original nodes moved, not copied */
        label.appendChild(span);
        li.appendChild(label);
        li.classList.add('enh-checkli');
        return box;
      });
      function refresh() {
        var n = boxes.filter(function (b) { return b.checked; }).length;
        count.textContent = n + ' of ' + boxes.length;
        clear.disabled = n === 0;
        boxes.forEach(function (b) { b.closest('li').classList.toggle('is-done', b.checked); });
      }
      boxes.forEach(function (b) { b.addEventListener('change', refresh); });
      clear.setAttribute('aria-label', 'Clear all ticks in this list');
      clear.addEventListener('click', function () { boxes.forEach(function (b) { b.checked = false; }); refresh(); boxes[0].focus(); });
      ul.classList.add('enh-checklist');
      ul.parentNode.insertBefore(bar, ul);
      refresh();
    });
  });

  /* ================= C. Chapter 12 stoma colour check ================= */
  run('stoma', function () {
    var p = prose('12'); if (!p) return;
    var topic = topicBy(p, /HEALTHY STOMA/i); if (!topic) return;
    var body = $('.topic__body', topic);
    var okLi = findText(body, 'li', 'Normally pink-red and moist.');
    var repLi = findText(body, 'li', 'Report pale, dusky, purple or black colour.');
    if (!okLi || !repLi) return;
    var okText = 'Normally pink-red and moist.';
    var repText = 'Report pale, dusky, purple or black colour.';
    var warn = $$('aside.callout--warning', p).filter(function (a) {
      return !a.closest('.staff-part') && txt(a).indexOf('GET URGENT HELP') > -1;
    })[0];
    var warnLine = warn ? quote(warn, 'A stoma that turns dark, purple or black') : null;
    if (warn && !warn.id) warn.id = 'enh-s12-urgent';

    var swatches = [
      { c: '#d9606a', name: 'Pink-red', aria: 'Pink-red, example 1 of 2', ok: true },
      { c: '#c4434f', name: 'Pink-red', aria: 'Pink-red, example 2 of 2', ok: true },
      { c: '#f2dcd8', name: 'Pale', ok: false },
      { c: '#8a7489', name: 'Dusky', ok: false },
      { c: '#5e3a6e', name: 'Purple', ok: false, urgent: true },
      { c: '#1f1a2b', name: 'Black', ok: false, urgent: true }
    ];
    var hId = nextId('stoma');
    var out = el('div', { class: 'enh-stoma__out', 'aria-live': 'polite' }, [
      el('p', { class: 'enh-stoma__idle', text: 'Choose a colour above.' })
    ]);
    var btns = [];
    function choose(i) {
      var s = swatches[i];
      btns.forEach(function (b, j) { b.setAttribute('aria-pressed', String(i === j)); });
      out.textContent = '';
      out.className = 'enh-stoma__out ' + (s.ok ? 'is-ok' : 'is-report');
      out.appendChild(el('p', { class: 'enh-stoma__say' }, [
        el('span', { class: 'enh-stoma__icon', 'aria-hidden': 'true', text: s.ok ? '✓' : '!' }),
        el('span', { class: 'enh-stoma__label', text: s.name + ': ' }),
        el('q', { text: s.ok ? okText : repText })
      ]));
      if (s.urgent && warn) {
        var go = el('button', { type: 'button', class: 'enh-link', text: 'See: GET URGENT HELP' });
        go.addEventListener('click', function () { scrollFocus(warn); });
        out.appendChild(el('p', { class: 'enh-stoma__urgent' }, [
          warnLine ? el('q', { text: warnLine }) : null, warnLine ? ' — ' : null, go
        ]));
      }
    }
    var row = el('div', { class: 'enh-stoma__row', role: 'group', 'aria-labelledby': hId });
    swatches.forEach(function (s, i) {
      var b = el('button', { type: 'button', class: 'enh-swatch', 'aria-pressed': 'false', 'aria-label': s.aria || s.name }, [
        el('span', { class: 'enh-swatch__dot', style: 'background:' + s.c, 'aria-hidden': 'true' }),
        el('span', { class: 'enh-swatch__name', 'aria-hidden': 'true', text: s.name })
      ]);
      b.addEventListener('click', function () { choose(i); });
      btns.push(b); row.appendChild(b);
    });
    var widget = el('div', { class: 'enh-stoma', 'data-enh': '' }, [
      el('p', { class: 'enh-kicker', id: hId, text: 'Stoma colour check' }),
      el('p', { class: 'enh-help', text: 'Tap a colour to see what the booklet says. Screen colours are approximate.' }),
      row, out
    ]);
    body.appendChild(widget);
  });

  /* ================= D. Chapter 13 head hotspots ================= */
  run('npc-hotspots', function () {
    var p = prose('13'); if (!p) return;
    /* centres from documentation/Illustration_Asset_Register.md (viewBox 500x560), as % of the viewBox.
       Jaw: the register's TMJ point (222,230) is only ~37 units from the ear, so 44px targets would
       overlap; the pin is moved down the jaw ramus to (236,272) to keep targets apart. */
    var spots = [
      { re: /XEROSTOMIA/i, x: 332 / 5, y: 298 / 5.6 },   /* mouth / salivary area */
      { re: /TRISMUS/i, x: 236 / 5, y: 272 / 5.6 },      /* jaw */
      { re: /FIBROSIS/i, x: 210 / 5, y: 415 / 5.6 },     /* neck (side) */
      { re: /HEARING LOSS/i, x: 190 / 5, y: 211 / 5.6 }, /* ear */
      { re: /SINUSITIS/i, x: 345 / 5, y: 211 / 5.6 }     /* nose / sinus */
    ].map(function (s) { s.topic = topicBy(p, s.re); return s; });
    if (spots.some(function (s) { return !s.topic || !s.topic.id; })) return;

    var panel = el('div', { class: 'enh-head__panel', 'aria-live': 'polite' }, [
      el('p', { class: 'enh-help', text: 'Tap a number on the head to see that effect.' })
    ]);
    var stage = el('div', { class: 'enh-head__stage' }, [diagramImg('dg-head-hotspots.svg', 'enh-head__img')]);
    var btns = [];
    function choose(i) {
      var s = spots[i];
      btns.forEach(function (b, j) { b.setAttribute('aria-pressed', String(i === j)); });
      panel.textContent = '';
      var list = $('ul', s.topic);
      var go = el('button', { type: 'button', class: 'enh-btn', text: 'Go to this section' });
      go.addEventListener('click', function () {
        var h = '#/section/13/' + s.topic.id;
        if (location.hash === h) scrollFocus(s.topic, $('.topic__title, .tile__title', s.topic));
        else location.hash = h;
      });
      panel.appendChild(el('h3', { class: 'enh-head__title', text: titleOf(s.topic) }));
      if (list) { var c = list.cloneNode(true); c.removeAttribute('id'); c.classList.add('enh-head__list'); panel.appendChild(c); }
      panel.appendChild(go);
    }
    spots.forEach(function (s, i) {
      var label = titleOf(s.topic);
      var num = (label.match(/^\d+/) || [String(i + 1)])[0];
      var b = el('button', {
        type: 'button', class: 'enh-pin', 'aria-pressed': 'false', 'aria-label': label,
        style: 'left:' + s.x.toFixed(1) + '%;top:' + s.y.toFixed(1) + '%'
      }, [el('span', { 'aria-hidden': 'true', text: num })]);
      b.addEventListener('click', function () { choose(i); });
      btns.push(b); stage.appendChild(b);
    });
    var hId = nextId('head');
    var widget = el('div', { class: 'enh-head', 'data-enh': '', role: 'group', 'aria-labelledby': hId }, [
      el('p', { class: 'enh-kicker', id: hId, text: 'Where it can affect you' }),
      el('div', { class: 'enh-head__grid' }, [stage, panel])
    ]);
    $('img', stage).addEventListener('error', function () { widget.remove(); });
    var first = spots[0].topic.closest('.tiles') || spots[0].topic;
    first.parentNode.insertBefore(widget, first);
  });

  /* ================= E. Chapter 08 filgrastim flow + storage ================= */
  run('filgrastim', function () {
    var p = prose('08'); if (!p) return;
    var how = topicBy(p, /HOW IT WORKS/i);
    var sentence = 'Filgrastim stimulates the bone marrow to produce and release more neutrophils, improving the body’s ability to fight infection.';
    if (how && quote(how, sentence)) {
      var caps = ['Filgrastim', 'the bone marrow to produce and release more neutrophils', 'the body’s ability to fight infection'];
      if (caps.every(function (c) { return sentence.indexOf(c) > -1; })) {
        $('.topic__body', how).appendChild(diagram('flow', [
          diagramImg('dg-filgrastim-flow.svg'),
          el('figcaption', null, [el('ol', { class: 'enh-steps enh-steps--3' }, caps.map(function (c) { return el('li', { text: c }); }))])
        ]));
      }
    }
    var st = topicBy(p, /STORAGE/i);
    if (st) {
      var items = ['Store in the refrigerator at 2–8°C', 'Do not freeze', 'Protect from light', 'Keep out of reach of children'];
      if (items.every(function (c) { return findText(st, 'li', c); })) {
        $('.topic__body', st).appendChild(diagram('storage', [
          diagramImg('dg-storage.svg'),
          el('figcaption', null, [el('ul', { class: 'enh-steps enh-steps--4' }, items.map(function (c) { return el('li', { text: c }); }))])
        ]));
      }
    }
  });

  /* ================= F. Chapters 06 & 07 flushing schedule ================= */
  run('flush', function () {
    [
      /* ch06: the full sentence sits in the IMPORTANT callout right below, so caption with its key phrase only */
      { nn: '06', half: 'left', s: 'An unused chemoport should be flushed at least once every 3 months.', cap: 'at least once every 3 months' },
      { nn: '07', half: 'right', s: 'If the PICC is not being used regularly, it still needs to be flushed weekly, as advised by your healthcare team.' }
    ].forEach(function (c) {
      var p = prose(c.nn); if (!p) return;
      var t = topicBy(p, /FLUSHING AND MAINTENANCE/i); if (!t) return;
      if (!quote(p, c.s)) return;
      var crop = el('div', { class: 'enh-crop enh-crop--' + c.half }, [diagramImg('dg-flush-schedule.svg')]);
      var cap = c.cap && c.s.indexOf(c.cap) > -1 ? c.cap : c.s;
      var d = diagram('flush', [crop, el('figcaption', null, [el('q', { text: cap })])]);
      $('.topic__body', t).appendChild(d);
    });
  });

  /* ================= G. Chapter 04 precaution timeline ================= */
  run('precaution', function () {
    var p = prose('04'); if (!p) return;
    var t = topicBy(p, /WHY ARE EXTRA PRECAUTIONS NEEDED/i); if (!t) return;
    var para = findText(t, 'p', 'up to 48 hours, and for some medicines up to 7 days'); if (!para) return;
    var s = txt(para);
    var a = '48 hours', b = 'up to 7 days';
    if (s.indexOf(a) < 0 || s.indexOf(b) < 0) return;
    var stage = el('div', { class: 'enh-timeline' }, [
      diagramImg('dg-precaution-timeline.svg'),
      el('span', { class: 'enh-timeline__tag', style: 'left:43.9%', text: a }),
      el('span', { class: 'enh-timeline__tag enh-timeline__tag--end', style: 'left:94.4%', text: b })
    ]);
    /* no repeated caption: the source sentence is the paragraph directly above the diagram */
    para.parentNode.insertBefore(diagram('timeline', [stage]), para.nextSibling);
  });

  /* ================= H. Chapter 09 agent explorer ================= */
  run('agents', function () {
    var p = prose('09'); if (!p) return;
    var t = topicBy(p, /QUICK COMPARISON/i); if (!t) return;
    var wrap = $('.table-wrap', t), table = wrap && $('table', wrap); if (!table) return;
    var heads = $$('thead th', table).map(txt);
    var rows = $$('tbody tr', table);
    if (heads.length < 2 || rows.length < 2) return;
    var base = nextId('agents');
    var list = el('div', { class: 'enh-tabs__list', role: 'tablist', 'aria-label': heads[0] });
    var panel = el('div', { class: 'enh-tabs__panel', role: 'tabpanel', id: base + '-panel', tabindex: '0' });
    var tabs = rows.map(function (r, i) {
      var b = el('button', {
        type: 'button', role: 'tab', class: 'enh-tab', id: base + '-tab-' + i,
        'aria-controls': base + '-panel', 'aria-selected': 'false', tabindex: '-1', text: txt(r.cells[0])
      });
      b.addEventListener('click', function () { select(i); });
      list.appendChild(b);
      return b;
    });
    function select(i, focus) {
      tabs.forEach(function (b, j) { b.setAttribute('aria-selected', String(i === j)); b.tabIndex = i === j ? 0 : -1; });
      panel.setAttribute('aria-labelledby', tabs[i].id);
      panel.textContent = '';
      var cells = rows[i].cells;
      panel.appendChild(el('p', { class: 'enh-tabs__name', text: txt(cells[0]) }));
      var dl = el('dl', { class: 'enh-tabs__dl' });
      for (var k = 1; k < cells.length; k++) {
        var dd = el('dd');
        Array.prototype.forEach.call(cells[k].childNodes, function (n) { dd.appendChild(n.cloneNode(true)); });
        dl.appendChild(el('div', null, [el('dt', { text: heads[k] || '' }), dd]));
      }
      panel.appendChild(dl);
      if (focus) tabs[i].focus();
    }
    list.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(document.activeElement); if (i < 0) return;
      var n = tabs.length, j = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % n;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + n) % n;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = n - 1;
      if (j === null) return;
      e.preventDefault(); select(j, true);
    });
    var explorer = el('div', { class: 'enh-tabs', 'data-enh': '' }, [
      el('p', { class: 'enh-help', text: 'Choose an agent to compare. Use the arrow keys to move between agents.' }),
      list, panel
    ]);
    var det = el('details', { class: 'enh-tabledetails' }, [el('summary', { text: 'Show full comparison table' })]);
    wrap.parentNode.insertBefore(explorer, wrap);
    wrap.parentNode.insertBefore(det, wrap);
    det.appendChild(wrap);
    select(0);
  });

  /* ================= J. Chapter 11 chest-drain journey ================= */
  run('chest-journey', function () {
    var p = prose('11'); if (!p) return;
    var rec = topicBy(p, /RECOVERY AFTER LUNG RESECTION/i);
    var drain = topicBy(p, /UNDERSTANDING YOUR CHEST DRAIN/i);
    if (!rec || !drain) return;
    var h4s = $$('h4', drain);
    var mob = h4s.filter(function (h) { return /^MOBILITY$/i.test(txt(h)); })[0];
    var aft = h4s.filter(function (h) { return /^AFTER REMOVAL$/i.test(txt(h)); })[0];
    if (!mob || !aft) return;
    var stages = [
      { label: titleOf(rec).replace(/^\d+\s*/, ''), target: rec, focus: $('.topic__title', rec) },
      { label: titleOf(drain).replace(/^\d+\s*/, ''), target: drain, focus: $('.topic__title', drain) },
      { label: txt(mob), target: mob, focus: mob },
      { label: txt(aft), target: aft, focus: aft }
    ];
    var hId = nextId('journey');
    var ol = el('ol', { class: 'enh-journey__list' }, stages.map(function (s, i) {
      var b = el('button', { type: 'button', class: 'enh-journey__btn' }, [
        el('span', { class: 'enh-journey__n', 'aria-hidden': 'true', text: String(i + 1) }),
        el('span', { class: 'enh-journey__t', text: s.label })
      ]);
      b.addEventListener('click', function () { scrollFocus(s.target, s.focus); });
      return el('li', null, [b]);
    }));
    var art = el('div', { class: 'enh-journey__art', 'aria-hidden': 'true' }, [diagramImg('dg-chest-drain-journey.svg')]);
    $('img', art).addEventListener('error', function () { art.remove(); });
    var nav = el('nav', { class: 'enh-journey', 'data-enh': '', 'aria-labelledby': hId }, [
      el('p', { class: 'enh-kicker', id: hId, text: 'Your recovery, step by step' }), art, ol
    ]);
    /* top of the patient part: straight after the "FOR PATIENTS & CAREGIVERS" label */
    var aud = $('.aud-label', p);
    if (aud && aud.compareDocumentPosition(rec) & Node.DOCUMENT_POSITION_FOLLOWING) aud.parentNode.insertBefore(nav, aud.nextSibling);
    else rec.parentNode.insertBefore(nav, rec);
  });

  /* ================= K. Quick check (06, 07, 08, 12) ================= */
  run('quick-check', function () {
    /* Pending clinical review: "False" items display negated safety statements (e.g. about
       removing a PICC), which a skimming reader could mistake for advice. Until the clinical
       team approves the items, quick checks are shown ONLY in the internal preview build. */
    if (document.documentElement.getAttribute('data-build') !== 'internal') return;
    /* t: statement shown; src: exact booklet sentence; ans: true when t === src */
    var sets = {
      '06': [
        { k: /FLUSHING AND MAINTENANCE/i, src: 'The chemoport needs regular flushing to help prevent blockage.', ans: true },
        { k: /FLUSHING AND MAINTENANCE/i, t: 'If the chemoport is not being used, it does not need flushing.', src: 'If the chemoport is not being used, it still needs flushing.', ans: false },
        { k: /IMPORTANT MESSAGE FOR PATIENTS/i, src: 'Only trained healthcare professionals should access your chemoport.', ans: true }
      ],
      '07': [
        { k: /FLUSHING AND MAINTENANCE/i, src: 'Never force the flush if there is resistance.', ans: true },
        { k: /FLUSHING AND MAINTENANCE/i, t: 'If the PICC is not being used regularly, it does not need to be flushed.', src: 'If the PICC is not being used regularly, it still needs to be flushed weekly, as advised by your healthcare team.', ans: false },
        { k: /IMPORTANT MESSAGE FOR PATIENTS/i, t: 'Remove or reposition the PICC yourself.', src: 'Do not remove or reposition the PICC yourself.', ans: false }
      ],
      '08': [
        { k: /PRECAUTIONS/i, src: 'Regular blood tests may be needed', ans: true },
        { k: null, kt: 'KEY CAUTIONS', t: 'Suitable for everyone', src: 'Not suitable for everyone', ans: false },
        { k: /STORAGE/i, src: 'Keep out of reach of children', ans: true }
      ],
      '12': [
        { k: /HEALTHY STOMA/i, src: 'Normally pink-red and moist.', ans: true },
        { k: /HEALTHY STOMA/i, t: 'Do not report pale, dusky, purple or black colour.', src: 'Report pale, dusky, purple or black colour.', ans: false },
        { k: /DAILY CARE AT HOME/i, src: 'Keep the skin around the stoma clean and dry.', ans: true }
      ]
    };
    Object.keys(sets).forEach(function (nn) {
      var p = prose(nn); if (!p) return;
      var items = sets[nn].map(function (it) {
        var ctx = it.k ? topicBy(p, it.k) : null;
        var kicker = ctx ? titleOf(ctx).replace(/^\d+\s*/, '') : (it.kt && quote(p, it.kt));
        var scope = ctx || p;
        if (!kicker || !quote(scope, it.src)) return null; /* source sentence must exist verbatim */
        return { kicker: kicker, t: it.t || it.src, src: it.src, ans: it.ans };
      }).filter(Boolean);
      if (items.length < 2) return;
      var hId = nextId('qc');
      var ol = el('ol', { class: 'enh-qc__list' });
      items.forEach(function (it, i) {
        var fb = el('div', { class: 'enh-qc__fb', 'aria-live': 'polite' });
        var qid = hId + '-q' + i;
        var btns = [true, false].map(function (v) {
          var b = el('button', { type: 'button', class: 'enh-btn enh-qc__opt', 'aria-pressed': 'false', 'aria-describedby': qid, text: v ? 'True' : 'False' });
          b.addEventListener('click', function () {
            btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
            var right = v === it.ans;
            fb.className = 'enh-qc__fb ' + (right ? 'is-right' : 'is-wrong');
            fb.textContent = '';
            fb.appendChild(el('p', { class: 'enh-qc__verdict', text: (right ? 'Correct — ' : 'Not quite — ') + (it.ans ? 'this is what the booklet says.' : 'the booklet says:') }));
            fb.appendChild(el('blockquote', { class: 'enh-qc__src' }, [el('p', { text: it.src })]));
          });
          return b;
        });
        ol.appendChild(el('li', { class: 'enh-qc__item' }, [
          el('p', { class: 'enh-qc__kicker', text: it.kicker }),
          el('p', { class: 'enh-qc__stmt', id: qid }, [el('span', { class: 'visually-hidden', text: 'Statement: ' }), el('q', { text: it.t })]),
          el('div', { class: 'enh-qc__opts', role: 'group', 'aria-label': 'Does the booklet say this?' }, btns),
          fb
        ]));
      });
      var reset = el('button', { type: 'button', class: 'enh-btn enh-btn--quiet', text: 'Start again' });
      reset.addEventListener('click', function () {
        $$('.enh-qc__opt', box).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        $$('.enh-qc__fb', box).forEach(function (f) { f.textContent = ''; f.className = 'enh-qc__fb'; });
        var first = $('.enh-qc__opt', box); if (first) first.focus();
      });
      var box = el('section', { class: 'enh-qc', 'data-enh': '', 'aria-labelledby': hId }, [
        el('h2', { class: 'enh-qc__title', id: hId, text: 'Quick check' }),
        el('p', { class: 'enh-help', text: 'Quick check — optional, not a test. Nothing is saved.' }),
        el('p', { class: 'enh-help', text: 'Does the booklet say this? Choose True or False.' }),
        ol, reset
      ]);
      var foot = $('footer.ch-contact', p);
      if (foot) p.insertBefore(box, foot); else p.appendChild(box);
    });
  });

  /* Print: show full tables that the explorer tucked into <details> */
  var reopened = [];
  window.addEventListener('beforeprint', function () {
    reopened = $$('details.enh-tabledetails:not([open])');
    reopened.forEach(function (d) { d.open = true; });
  });
  window.addEventListener('afterprint', function () { reopened.forEach(function (d) { d.open = false; }); reopened = []; });

  document.documentElement.classList.add('enh');
})();
