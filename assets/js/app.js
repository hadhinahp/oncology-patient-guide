/* Oncology Patient & Caregiver Guide — portal interface logic.
   Vanilla JS, no dependencies, no network calls.
   localStorage is used ONLY for non-sensitive reading progress and text size. */
(function () {
  'use strict';
  var CFG = window.PORTAL_CONFIG || {};
  var KEY = 'kpjOnco.';
  /* Bahasa Malaysia page (ms.html): the same script, with its few built-in messages in BM */
  var MS = document.documentElement.lang === 'ms';
  function L(en, ms) { return MS ? ms : en; }
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(KEY + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var views = $$('.view');
  var sections = $$('.view-section').map(function (el) {
    return { id: el.getAttribute('data-id'), title: el.getAttribute('data-title'), el: el };
  });
  var total = sections.length;
  var baseTitle = document.title;

  /* ---------------- Text size ---------------- */
  var textBtn = $('#btn-text'), textPop = $('#text-pop');
  function setText(v) {
    document.documentElement.setAttribute('data-text', v);
    try { localStorage.setItem(KEY + 'text', v); } catch (e) {}
    $$('#text-pop [data-text]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-text') === String(v))); });
    /* every text-size group (top bar, and the menu on smaller screens) */
    $$('[data-ts="down"]').forEach(function (b) { b.disabled = String(v) === '0'; });
    $$('[data-ts="up"]').forEach(function (b) { b.disabled = String(v) === '2'; });
    $$('[data-ts="reset"]').forEach(function (b) { b.setAttribute('aria-pressed', String(String(v) === '0')); });
    var live = $('#ts-live'); if (live) live.textContent = (MS ? ['Saiz teks biasa', 'Teks besar', 'Teks paling besar'] : ['Standard text size', 'Large text', 'Largest text'])[+v] || '';
  }
  $$('[data-ts]').forEach(function (b) {
    b.addEventListener('click', function () {
      var cur = +(document.documentElement.getAttribute('data-text') || 0), d = b.getAttribute('data-ts');
      setText(String(d === 'reset' ? 0 : Math.max(0, Math.min(2, cur + (d === 'up' ? 1 : -1)))));
    });
  });
  setText(document.documentElement.getAttribute('data-text') || '0');
  function closePop() { if (textPop && textBtn) { textPop.classList.remove('is-open'); textBtn.setAttribute('aria-expanded', 'false'); } }
  if (textBtn && textPop) textBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = !textPop.classList.contains('is-open');
    textPop.classList.toggle('is-open', open); textBtn.setAttribute('aria-expanded', String(open));
    if (open) { var b = $('[aria-pressed="true"]', textPop); if (b) b.focus(); }
  });
  if (textPop) textPop.addEventListener('click', function (e) {
    e.stopPropagation();
    var b = e.target.closest('[data-text]'); if (b) setText(b.getAttribute('data-text'));
  });
  document.addEventListener('click', closePop);

  /* ---------------- Language toggle ----------------
     When the Bahasa Malaysia page is switched on (data-bm="on"), EN and BM open index.html / ms.html at the
     same place in the guide, and the choice is remembered on this device only (like text size).
     Otherwise BM shows "coming soon". */
  var bm = $('#lang-bm'), bmNote = $('#lang-note'), bmTimer;
  var langOn = document.documentElement.getAttribute('data-bm') === 'on';
  if (langOn && !MS) { try { if (localStorage.getItem(KEY + 'lang') === 'ms') { location.replace('ms.html' + location.hash); return; } } catch (e) {} }
  $$('.lang-toggle__btn').forEach(function (b) {
    var isMs = b.getAttribute('lang') === 'ms';
    b.setAttribute('aria-pressed', String(isMs === MS));
    b.addEventListener('click', function () {
      if (isMs === MS) return;
      if (langOn) {
        try { localStorage.setItem(KEY + 'lang', isMs ? 'ms' : 'en'); } catch (e) {}
        location.href = (isMs ? 'ms.html' : 'index.html') + location.hash; return;
      }
      if (bmNote) { bmNote.hidden = false; clearTimeout(bmTimer); bmTimer = setTimeout(function () { bmNote.hidden = true; }, 4000); }
    });
  });

  /* ---------------- Sidebar (sticky on desktop, drawer on smaller screens) ---------------- */
  var sidebar = $('#sidebar'), scrim = $('.scrim'), contentsBtn = $('#btn-contents'), lastFocus = null;
  var wide = window.matchMedia('(min-width: 1080px)');
  function sidebarIsDrawer() { return !wide.matches; }
  function openDrawer() {
    if (!sidebarIsDrawer()) return;
    lastFocus = document.activeElement;
    sidebar.classList.add('is-open'); scrim.classList.add('is-on');
    contentsBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    var cur = $('.side-item.is-current a, .side-grp--link.is-current a', sidebar) || $('.sidebar__close', sidebar);
    if (cur) cur.focus();
  }
  function closeDrawer(restore) {
    if (!sidebar.classList.contains('is-open')) return;
    sidebar.classList.remove('is-open'); scrim.classList.remove('is-on');
    contentsBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (restore !== false && lastFocus) lastFocus.focus();
  }
  contentsBtn.addEventListener('click', function () { if (sidebar.classList.contains('is-open')) closeDrawer(); else openDrawer(); });
  $$('[data-close-sidebar]').forEach(function (el) { el.addEventListener('click', function () { closeDrawer(); }); });
  function toggleSub(btn, open) {
    var list = document.getElementById(btn.getAttribute('aria-controls'));
    btn.setAttribute('aria-expanded', String(open));
    if (list) list.hidden = !open;
  }
  sidebar.addEventListener('click', function (e) {
    var t = e.target.closest('.side-ch__toggle, .side-grp__toggle');
    if (t) {
      var open = t.getAttribute('aria-expanded') !== 'true';
      toggleSub(t, open);
      var li = t.closest('.side-ch, .side-grp');
      if (open) li.setAttribute('data-user-open', ''); else li.removeAttribute('data-user-open');
      return;
    }
    if (e.target.closest('a') && sidebarIsDrawer()) closeDrawer(false);
  });
  function setCurrentChapter(id, navHref) {
    $$('.side-ch', sidebar).forEach(function (li) {
      var cur = li.getAttribute('data-ch') === id;
      li.classList.toggle('is-current', cur);
      var link = $('.side-ch__link', li);
      if (link) { if (cur) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current'); }
      var btn = $('.side-ch__toggle', li);
      if (btn && cur) toggleSub(btn, true);
      else if (btn && !li.hasAttribute('data-user-open')) toggleSub(btn, false);
    });
    $$('.side-grp', sidebar).forEach(function (li) {
      var cur = (' ' + (li.getAttribute('data-chs') || '') + ' ').indexOf(' ' + id + ' ') > -1;
      li.classList.toggle('is-current', cur);
      var btn = $('.side-grp__toggle', li);
      if (btn && cur) toggleSub(btn, true);
      else if (btn && !li.hasAttribute('data-user-open')) toggleSub(btn, false);
    });
    $$('.side-item, .side-grp--link', sidebar).forEach(function (li) {
      var a = $('a', li), cur = (li.getAttribute('data-ch') || (a && a.getAttribute('data-ch'))) === id;
      li.classList.toggle('is-current', cur);
      if (a) { if (cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
    });
    /* top-level links (Home, Important safety information, About): only the one matching the route; none on Search */
    $$('.side-link', sidebar).forEach(function (a) { var cur = !id && !!navHref && a.getAttribute('href') === navHref; a.classList.toggle('is-current', cur); if (cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { var wasOpen = textPop && textPop.classList.contains('is-open'); closeDrawer(); closePop(); if (wasOpen) textBtn.focus(); }
    if (e.key === 'Tab' && sidebar.classList.contains('is-open')) {
      var f = $$('a,button', sidebar).filter(function (x) { return x.offsetParent !== null; });
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  if (wide.addEventListener) wide.addEventListener('change', function () { closeDrawer(false); });

  /* scroll-spy: highlight the topic being read in the sidebar */
  var spy = null;
  function watchTopics(sectionEl) {
    if (spy) { spy.disconnect(); spy = null; }
    if (!('IntersectionObserver' in window)) return;
    var id = sectionEl.getAttribute('data-id');
    var links = $$('#sub-' + id + ' a', sidebar);
    if (!links.length) return;
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('data-sub')] = a; });
    spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          links.forEach(function (a) { a.classList.remove('is-active'); });
          map[en.target.id].classList.add('is-active');
        }
      });
    }, { rootMargin: '-20% 0px -65% 0px' });
    Object.keys(map).forEach(function (k) { var el = document.getElementById(k); if (el) spy.observe(el); });
  }

  /* ---------------- Progress (navigation only) ---------------- */
  function visited() { var v = store.get('visited', []); return Array.isArray(v) ? v : []; }
  function markVisited(id) {
    var v = visited(); if (v.indexOf(id) === -1) { v.push(id); store.set('visited', v); }
    store.set('last', id);
  }
  function refreshProgressUI() {
    var v = visited();
    var sm = $('#side-meter'); if (sm) sm.style.width = Math.round(v.length / total * 100) + '%';
    var sp = $('#side-progress'); if (sp && v.length) sp.textContent = L('You have opened ' + v.length + ' of ' + total + ' chapters.', 'Anda telah membaca ' + v.length + ' daripada ' + total + ' topik.');
    $$('[data-visited-for]').forEach(function (el) { el.hidden = v.indexOf(el.getAttribute('data-visited-for')) === -1; });
    var last = store.get('last', null), card = $('#resume-card');
    var s = sections.filter(function (x) { return x.id === last; })[0];
    if (s && card) {
      card.hidden = false;
      $('#resume-title').textContent = L('Chapter ', 'Bab ') + s.id + ' · ' + s.title;
      $('#resume-meta').textContent = L('You have opened ' + v.length + ' of ' + total + ' chapters.', 'Anda telah membaca ' + v.length + ' daripada ' + total + ' topik.');
      var ring = $('#resume-ring'); if (ring) ring.style.strokeDashoffset = String(97.4 * (1 - v.length / total));
      $('#resume-link').setAttribute('href', '#/section/' + s.id);
      var cta = $('#cta-start'); if (cta) cta.lastChild.textContent = L('Start from the beginning', 'Mula dari awal');
    }
  }

  /* ---------------- Bottom bar ---------------- */
  var bar = $('#bottom-bar');
  function setBar(idx) {
    if (idx < 0) { bar.classList.remove('is-on'); return; }
    bar.classList.add('is-on');
    var prev = sections[idx - 1], next = sections[idx + 1];
    var bp = $('#bb-prev'), bn = $('#bb-next');
    bp.setAttribute('href', prev ? '#/section/' + prev.id : '#/');
    $('#bb-prev').lastChild.textContent = prev ? L('Previous', 'Sebelumnya') : L('Home', 'Laman Utama');
    bn.setAttribute('href', next ? '#/section/' + next.id : '#/');
    bn.firstChild.textContent = next ? L('Next', 'Seterusnya') : L('Finish', 'Selesai');
    $('#bb-pos').textContent = (idx + 1) + ' / ' + total;
  }

  /* ---------------- Router ---------------- */
  function show(view, focusSel) {
    views.forEach(function (v) { v.classList.toggle('is-active', v === view); });
    var h = focusSel ? $(focusSel) : view.querySelector('h1');
    window.scrollTo(0, 0);
    if (h) { if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }
  function route() {
    var hash = location.hash || '#/';
    closeDrawer(false); closePop();
    if (hash === '#topics') {
      show($('#view-home')); setBar(-1); setCurrentChapter(null, '#/'); refreshProgressUI();
      var t = $('#topics'); t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }); t.focus({ preventScroll: true });
      document.title = L('Explore by topic | ', 'Terokai mengikut topik | ') + baseTitle; return;
    }
    var m = hash.match(/^#\/section\/(\d{2})(?:\/([\w-]+))?/);
    if (m) {
      var idx = -1; sections.forEach(function (s, i) { if (s.id === m[1]) idx = i; });
      if (idx > -1) {
        var s = sections[idx];
        var already = s.el.classList.contains('is-active');
        if (!already || !m[2]) show(s.el);
        setBar(idx); markVisited(s.id); setCurrentChapter(s.id); watchTopics(s.el);
        document.title = s.title + ' | ' + baseTitle;
        refreshProgressUI();
        if (m[2]) {
          var target = document.getElementById(m[2]);
          if (target) {
            var det = target.closest('details'); if (det) det.open = true;
            if (target.tagName === 'DETAILS') target.open = true;
            setTimeout(function () {
              target.scrollIntoView({ behavior: (reduceMotion || !already) ? 'auto' : 'smooth', block: 'start' });
              var h = target.querySelector('h2,h3,summary') || target;
              if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
              h.focus({ preventScroll: true });
            }, already ? 0 : 40);
          }
        }
        return;
      }
    }
    var tool = hash.match(/^#\/tool\/([a-z0-9-]+)/);
    if (tool && toolsOn()) { setCurrentChapter(null, null); openTool(tool[1]); setBar(-1); return; }
    var path = hash.replace(/^#/, '').split('?')[0];
    var target = views.filter(function (v) { return v.getAttribute('data-route') === path; })[0];
    var routeOk = !!(target && (target.getAttribute('data-tools') == null || toolsOn()));
    setCurrentChapter(null, routeOk ? '#' + path : '#/');
    if (routeOk) {
      show(target); setBar(-1);
      var h1 = target.querySelector('h1');
      document.title = (path === '/' ? '' : (h1 ? h1.textContent + ' | ' : '')) + baseTitle;
      if (path === '/search') setTimeout(function () { $('#q').focus(); }, 30);
      if (path === '/tools/review') renderReview();
    } else {
      show($('#view-home')); setBar(-1);
      document.title = baseTitle;
    }
    refreshProgressUI();
  }
  window.addEventListener('hashchange', route);

  /* ---------------- Search ----------------
     The index is built in the page, from the chapter text already in the DOM (v4 spreads).
     Nothing is sent anywhere and search words are never stored (no storage, no URL). */
  var SKIP = '.callout__label, [data-enh], [data-ui], .enh-ui, .topic__num, .visually-hidden, [aria-hidden="true"], '
    + '.v4-topline, .v4-facts-wrap, .v4-contact, [data-toc="Need guidance and support?"], [data-toc="Perlukan bimbingan dan sokongan?"], script, style, template, button, h1';
  var BLOCK = 'p, li, td, th, dt, dd, figcaption, caption, h2, h3, h4, h5, summary, blockquote, div, section, aside, figure, details, tr, article';
  var TARGET = 'section[id], details[id], div[id], aside[id], tr[id], figure[id], li[id]';
  function norm(t) { return t.toLowerCase().replace(/[‐-―−]/g, '-').replace(/[‘’]/g, "'"); }
  function clean(t) { return t.replace(/\s+/g, ' ').trim().replace(/^Text shown in the illustration\s*/, ''); }
  function cardHeading(el, root) {
    for (var n = el; n && n !== root; n = n.parentElement) {
      if (n.getAttribute('data-toc')) return n.getAttribute('data-toc');
      var lb = n.getAttribute('aria-labelledby'), le = lb && document.getElementById(lb.split(' ')[0]);
      if (le && clean(le.textContent)) return clean(le.textContent);
      if (/^(SECTION|DETAILS|ASIDE)$/.test(n.tagName)) {
        var h = n.querySelector(':scope > h2, :scope > h3, :scope > header h2, :scope > summary');
        if (h && clean(h.textContent)) return clean(h.textContent);
        if (n.getAttribute('aria-label')) return n.getAttribute('aria-label');
      }
    }
    return '';
  }
  var index = [];
  sections.forEach(function (s) {
    var root = s.el.querySelector('.spread') || s.el.querySelector('.prose');
    if (!root) return;
    var units = {}, order = [], blocks = [], byEl = [];
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    for (var tn = walker.nextNode(); tn; tn = walker.nextNode()) {
      var pe = tn.parentElement;
      if (!pe || !tn.nodeValue.trim() || pe.closest(SKIP)) continue;
      var blk = pe.closest(BLOCK) || root, i = byEl.indexOf(blk);
      if (i < 0) { byEl.push(blk); blocks.push({ el: blk, parts: [] }); i = blocks.length - 1; }
      blocks[i].parts.push(tn.nodeValue);
    }
    var heads = $$('h2, h3, h4', root).filter(function (h) { return !h.closest('.v4-contact, .v4-facts-wrap, [data-enh]') && clean(h.textContent); });
    blocks.forEach(function (b) {
      var t = clean(b.parts.join(' '));
      if (t.length < 2) return;
      var tg = b.el.closest(TARGET), id = (tg && tg !== root && root.contains(tg)) ? tg.id : '', key = id, head = '';
      if (id) head = cardHeading(tg, root);
      else { /* text outside an id'd card: label it with the nearest heading above it, and link to that heading */
        var ph = null;
        heads.forEach(function (h) { if (h === b.el || (h.compareDocumentPosition(b.el) & 4)) ph = h; });
        if (ph) { head = clean(ph.textContent); var pt = ph.id ? ph : ph.closest('[id]'); id = (pt && pt !== root && root.contains(pt)) ? pt.id : ''; key = 'h' + heads.indexOf(ph); }
      }
      if (!units[key]) {
        units[key] = { chap: s, id: id, head: head.replace(/^\d{1,2}\s*(?=[A-Z][a-z])/, ''), blocks: [] }; /* drop number badges ("1 Xerostomia") */
        order.push(key);
      }
      units[key].blocks.push({ t: t, l: norm(t) });
    });
    order.forEach(function (id, n) {
      var u = units[id];
      u.n = n; u.hl = norm(u.head);
      u.lower = u.blocks.map(function (b) { return b.l; }).join(' · ');
      index.push(u);
    });
  });
  var chapLower = {};
  sections.forEach(function (s) { chapLower[s.id] = norm(s.title); });
  function esc(t) { return t.replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function reEsc(w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function highlight(text, words) {
    if (!words.length) return esc(text);
    /* mark the whole word that starts with a search term ("drain" marks "drainage") */
    var re = new RegExp('(?:^|[^a-z0-9])((?:' + words.slice().sort(function (a, b) { return b.length - a.length; }).map(function (w) { return (LEAD[w] || '') + reEsc(w); }).join('|') + ')[a-z0-9]*)', 'gi');
    var out = '', last = 0, m;
    while ((m = re.exec(text))) {
      var st = m.index + m[0].length - m[1].length;
      out += esc(text.slice(last, st)) + '<mark>' + esc(m[1]) + '</mark>'; last = st + m[1].length;
      if (!m[0].length) re.lastIndex++;
    }
    return out + esc(text.slice(last));
  }
  function terms(raw) {
    return norm(raw).replace(/[^\w\s'-]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1; }).map(function (w) {
      w = w.replace(/lymphedema/, 'lymphoedema').replace(/^edema/, 'oedema');
      if (!MS && w.length > 4 && /[^sui]s$/.test(w)) w = w.slice(0, -1); /* plural -> stem: drains, ports, piccs (not fibrosis, sinus) */
      return w;
    }).filter(function (w, i, a) { return a.indexOf(w) === i; });
  }
  /* terms match at the start of a word, so "port" finds "port" and "ports" but not "support" */
  var reCache = {}, LEAD = { port: '(?:chemo)?' }; /* "port" also finds "chemoport" */
  function wre(w) { return reCache[w] || (reCache[w] = new RegExp('(?:^|[^a-z0-9])' + (LEAD[w] || '') + reEsc(w), 'g')); }
  function at(hay, w) { var re = wre(w); re.lastIndex = 0; var m = re.exec(hay); return m ? m.index + m[0].length - w.length : -1; }
  function count(hay, w) { var re = wre(w), c = 0; re.lastIndex = 0; while (c < 20 && re.exec(hay)) c++; return c; }
  function find(words) {
    var hits = [];
    index.forEach(function (u) {
      var cl = chapLower[u.chap.id], own = false, score = 0;
      for (var k = 0; k < words.length; k++) {
        var w = words[k], inB = count(u.lower, w), inH = at(u.hl, w) > -1, inC = at(cl, w) > -1;
        if (!inB && !inH && !inC) return;
        if (inB || inH) own = true;
        score += inB + (inH ? 12 : 0) + (inC ? 4 : 0);
      }
      /* a word found only in the chapter title would list every card of that chapter: require the card itself to match */
      if (own) hits.push({ u: u, score: score });
    });
    return hits;
  }
  function snippet(u, words) {
    var best = u.blocks[0], bestN = -1;
    u.blocks.forEach(function (b) {
      var n = 0; words.forEach(function (w) { if (at(b.l, w) > -1) n++; });
      if (n && (b.t === u.head || b.t.length < 40)) n -= 0.5; /* prefer a sentence over a repeat of the card title */
      if (n > bestN) { best = b; bestN = n; }
    });
    var t = best.t, l = best.l, pos = -1;
    words.forEach(function (w) { var p = at(l, w); if (p > -1 && (pos < 0 || p < pos)) pos = p; });
    if (pos < 0) pos = 0;
    var start = Math.max(0, pos - 60), end = Math.min(t.length, start + 200);
    if (start > 0) { var sp = t.indexOf(' ', start); if (sp > -1 && sp < pos) start = sp + 1; }
    if (end < t.length) { var ep = t.lastIndexOf(' ', end); if (ep > pos) end = ep; }
    return (start > 0 ? '… ' : '') + t.slice(start, end) + (end < t.length ? ' …' : '');
  }
  var PER_CHAPTER = 3;
  var q = $('#q'), results = $('#results'), status = $('#search-status'), suggest = $('#search-suggest'),
      empty = $('#search-empty'), qClear = $('#q-clear'), timer, announceTimer;
  function announce(msg) { clearTimeout(announceTimer); announceTimer = setTimeout(function () { status.textContent = msg; }, 350); }
  function runSearch() {
    var raw = q.value.trim(), words = terms(raw);
    results.innerHTML = '';
    if (qClear) qClear.hidden = !q.value;
    if (!words.length) {
      if (suggest) suggest.hidden = false; if (empty) empty.hidden = true;
      announce(raw ? L('Type at least 2 letters.', 'Taip sekurang-kurangnya 2 huruf.') : L('Type at least 2 letters, or choose a suggestion below.', 'Taip sekurang-kurangnya 2 huruf, atau pilih cadangan di bawah.'));
      return;
    }
    var hits = find(words);
    if (suggest) suggest.hidden = hits.length > 0; if (empty) empty.hidden = hits.length > 0;
    if (!hits.length) { announce(L('No matches for “' + raw + '”. See the tips below.', 'Tiada padanan untuk “' + raw + '”. Lihat petua di bawah.')); return; }
    var groups = {}, gorder = [];
    hits.forEach(function (h) {
      var id = h.u.chap.id;
      if (!groups[id]) { groups[id] = { chap: h.u.chap, hits: [] }; gorder.push(id); }
      groups[id].hits.push(h);
    });
    gorder.sort(); /* chapter order, as in the booklet */
    var frag = document.createDocumentFragment();
    gorder.forEach(function (id) {
      var g = groups[id];
      g.hits.sort(function (a, b) { return b.score - a.score || a.u.n - b.u.n; });
      var sec = document.createElement('section');
      sec.className = 'v4s-group';
      sec.setAttribute('aria-labelledby', 'sr-' + id);
      sec.innerHTML = '<h2 class="v4s-group__h" id="sr-' + id + '"><span class="v4s-num" aria-hidden="true">' + id + '</span><span class="v4s-group__t">'
        + '<span class="visually-hidden">' + L('Chapter ', 'Bab ') + id + ': </span>' + esc(g.chap.title) + '</span><span class="v4s-group__n">'
        + g.hits.length + (MS ? ' padanan' : (g.hits.length === 1 ? ' match' : ' matches')) + '</span></h2>';
      var ul = document.createElement('ul'); ul.className = 'v4s-list';
      g.hits.forEach(function (h, i) {
        var u = h.u, li = document.createElement('li');
        if (i >= PER_CHAPTER) li.hidden = true;
        li.innerHTML = '<a class="v4-card v4s-card" href="#/section/' + id + (u.id ? '/' + u.id : '') + '">'
          + '<span class="v4s-card__k">' + L('Chapter ', 'Bab ') + id + ' · ' + esc(g.chap.title) + '</span>'
          + '<span class="v4s-card__t">' + highlight(u.head || L('Introduction', 'Pengenalan'), words) + '</span>'
          + '<span class="v4s-card__s">' + highlight(snippet(u, words), words) + '</span>'
          + '<span class="v4s-card__go" aria-hidden="true"><svg class="icon"><use href="#i-right"/></svg></span></a>';
        ul.appendChild(li);
      });
      sec.appendChild(ul);
      if (g.hits.length > PER_CHAPTER) {
        var more = document.createElement('button');
        more.type = 'button'; more.className = 'v4s-more';
        more.textContent = L('Show ' + (g.hits.length - PER_CHAPTER) + ' more in Chapter ' + id, 'Tunjukkan ' + (g.hits.length - PER_CHAPTER) + ' lagi dalam Bab ' + id);
        more.addEventListener('click', function () {
          var hidden = $$('li[hidden]', ul); hidden.forEach(function (x) { x.hidden = false; });
          more.parentNode.removeChild(more); var a = hidden[0] && $('a', hidden[0]); if (a) a.focus();
        });
        sec.appendChild(more);
      }
      frag.appendChild(sec);
    });
    results.appendChild(frag);
    announce(MS ? hits.length + ' padanan dalam ' + gorder.length + ' bab untuk “' + raw + '”.' : hits.length + (hits.length === 1 ? ' match' : ' matches') + ' in ' + gorder.length + (gorder.length === 1 ? ' chapter' : ' chapters') + ' for “' + raw + '”.');
  }
  q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(runSearch, 150); });
  var sForm = $('#search-form');
  if (sForm) sForm.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(timer); runSearch(); });
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && q.value) { e.stopPropagation(); q.value = ''; runSearch(); }
  });
  if (qClear) qClear.addEventListener('click', function () { q.value = ''; runSearch(); q.focus(); });
  $$('.v4s-chip[data-q]').forEach(function (b) {
    if (!find(terms(b.getAttribute('data-q'))).length) { b.parentNode.hidden = true; return; } /* offer only terms that return results */
    b.addEventListener('click', function () { q.value = b.getAttribute('data-q'); runSearch(); q.focus(); });
  });

  /* ---------------- Lightbox ---------------- */
  var lb = $('#lightbox'), lbImg = $('#lb-img'), lbBody = $('#lb-body'), lbZoom = $('#lb-zoom');
  var lbOpener = null;
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-full]'); if (!b) return;
    e.preventDefault();
    lbOpener = b;
    lbImg.src = b.getAttribute('data-full');
    lbImg.alt = b.getAttribute('data-alt') || '';
    $('#lb-title').textContent = b.getAttribute('data-title') || '';
    $('#lb-open').href = b.getAttribute('data-full');
    lbBody.classList.remove('is-zoomed'); lbZoom.setAttribute('aria-pressed', 'false');
    if (lb.showModal) lb.showModal(); else window.open(b.getAttribute('data-full'), '_blank');
  });
  lbZoom.addEventListener('click', function () {
    var z = lbBody.classList.toggle('is-zoomed'); lbZoom.setAttribute('aria-pressed', String(z));
    lbZoom.setAttribute('aria-label', z ? 'Fit to screen' : 'Zoom in');
  });
  $('#lb-close').addEventListener('click', function () { lb.close(); });
  lb.addEventListener('close', function () { lbImg.removeAttribute('src'); if (lbOpener) lbOpener.focus(); });
  lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });

  /* ---------------- Print ---------------- */
  document.addEventListener('click', function (e) { if (e.target.closest('[data-print]')) { e.preventDefault(); window.print(); } });

  /* ---------------- Supplementary clinical tools (feature-flagged) ---------------- */
  function toolsOn() { return !!(CFG.clinicalTools && window.ToolEngine && window.TOOLS_DATA); }
  var mounted = null;
  function allowedTool(id) {
    if (!toolsOn()) return null;
    var en = CFG.enabledTools || [];
    var t = window.TOOLS_DATA.tools.filter(function (x) { return x.id === id; })[0];
    if (!t) return null;
    if (!CFG.internal && en.indexOf(id) === -1) return null;
    return t;
  }
  function openTool(id) {
    var t = allowedTool(id), view = $('#view-tool');
    if (!t || !view) { location.replace('#/'); return; }
    if (mounted && mounted.destroy) mounted.destroy();
    var box = $('#tool-mount'); box.innerHTML = '';
    show(view);
    mounted = window.ToolEngine.mount(box, t, window.TOOLS_DATA, {
      internal: !!CFG.internal,
      onExit: function () { location.hash = '#/tools'; }
    });
    document.title = t.title + ' | ' + baseTitle;
  }
  window.addEventListener('hashchange', function () {
    if (!/^#\/tool\//.test(location.hash) && mounted && mounted.destroy) { mounted.destroy(); mounted = null; }
  });
  function renderReview() {
    var box = $('#review-mount'); if (!box || !toolsOn() || !CFG.internal) return;
    box.innerHTML = '';
    window.ToolEngine.renderReview(box, window.TOOLS_DATA, window.TOOLS_TESTS || []);
  }

  /* ---------------- Clear progress ---------------- */
  var clr = $('#clear-progress');
  if (clr) clr.addEventListener('click', function () {
    try { localStorage.removeItem(KEY + 'visited'); localStorage.removeItem(KEY + 'last'); } catch (e) {}
    setText('0'); /* the privacy note promises text size is cleared too */
    try { localStorage.removeItem(KEY + 'text'); localStorage.removeItem(KEY + 'lang'); } catch (e) {}
    var card = $('#resume-card'); if (card) card.hidden = true;
    var cta = $('#cta-start'); if (cta) cta.lastChild.textContent = L('Start reading the guide', 'Mula membaca panduan');
    refreshProgressUI();
    $('#clear-msg').textContent = L('Your reading progress and text size have been cleared.', 'Kemajuan bacaan dan saiz teks anda telah dipadamkan.');
  });

  /* ---------------- Start ---------------- */
  route();
})();
