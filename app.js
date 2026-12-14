/* ==========================================================================
   app.js — renderer + hash router. No dependencies, no build step.
   Reads window.PORTFOLIO from data.js and paints the DOM.
   ========================================================================== */

(function () {
  'use strict';

  var RAW = window.PORTFOLIO || {};
  var VIS = window.PortfolioVisibility;
  // 'external' is set by the external build; anything else is the internal site.
  var MODE = window.PORTFOLIO_MODE === 'external' ? 'external' : 'internal';
  var IS_INTERNAL = MODE === 'internal';
  var preview = true;
  if (IS_INTERNAL) { try { if (location.search.indexOf('view=internal') !== -1) preview = false; } catch (e) {} }
  var DATA, P, WORK;
  function isExternalView() { return !IS_INTERNAL || preview; }
  function computeData() {
    if (isExternalView()) {
      // Fail closed: if the filter is missing, show nothing rather than everything.
      DATA = VIS ? VIS.externalView(RAW) : { person: { name: (RAW.person || {}).name }, work: [] };
    } else {
      DATA = RAW;
    }
    P = DATA.person || {};
    WORK = arr(DATA.work);
  }
  function showChips() { return IS_INTERNAL && !preview && !!VIS; }
  function statusChip(item) {
    if (!showChips()) return '';
    var st = VIS.statusOf(item);
    return '<span class="chip chip--status chip--' + st + '">' + esc(VIS.STATUS_LABEL[st]) + '</span>';
  }
  var root = document.getElementById('root');
  var docEl = document.documentElement;

  /* --- helpers ----------------------------------------------------------- */

  function arr(x) { return Array.isArray(x) ? x : []; }

  // Typographer's quotes: straight " and ' become curly, apostrophes become ’.
  function smart(s) {
    s = String(s == null ? '' : s);
    if (/^(https?:|mailto:)/.test(s)) return s;
    return s
      .replace(/(^|[\s(\[{—–\/])"/g, '$1“').replace(/"/g, '”')
      .replace(/(^|[\s(\[{—–\/])'/g, '$1‘').replace(/'/g, '’');
  }

  function esc(s) {
    return smart(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Minimal inline markup: [label](https://...), **bold**, *italic*, and `code`. Escapes everything else.
  function rich(s) {
    return esc(s)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a class="link" href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  function paras(text) {
    if (!text) return '';
    return String(text)
      .split(/\n\s*\n/)
      .filter(function (p) { return p.trim(); })
      .map(function (p) { return '<p>' + rich(p.trim()) + '</p>'; })
      .join('');
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // Keep compound tokens like 0-to-1 on one line (U+2011 non-breaking hyphens).
  function nb(s) { return String(s == null ? '' : s).replace(/0-to-1/g, '0\u2011to\u20111'); }

  // "Current: X | Previous: Y" -> two labelled lines.
  function roleLines(role, cls) {
    if (!role) return '';
    var m = /^\s*Current:\s*(.+?)\s*\|\s*Previous:\s*(.+?)\s*$/.exec(role);
    if (!m) return '<p class="' + cls + '">' + esc(role) + '</p>';
    return '<dl class="roles ' + cls + '">' +
      '<div class="roles__row"><dt class="roles__k">Now</dt><dd class="roles__v">' + esc(m[1]) + '</dd></div>' +
      '<div class="roles__row"><dt class="roles__k">Before</dt><dd class="roles__v">' + esc(m[2]) + '</dd></div>' +
    '</dl>';
  }

  function byId(id) {
    var w = arr(DATA.work);
    for (var i = 0; i < w.length; i++) {
      if (w[i].id === id) return { item: w[i], index: i };
    }
    return null;
  }


  var ARROW = '<svg class="arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' +
              '<path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ARROW_L = '<svg class="arrow arrow--l" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' +
              '<path d="M13 8H4M7.5 4.5 4 8l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICONS = {
    auto:  '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 3.5a6.5 6.5 0 0 1 0 13z" fill="currentColor"/></svg>',
    dark:  '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M15.5 12.3A6.5 6.5 0 0 1 7.7 4.5a6.5 6.5 0 1 0 7.8 7.8z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    light: '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="3.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 2.5v1.75M10 15.75v1.75M2.5 10h1.75M15.75 10h1.75M4.7 4.7l1.24 1.24M14.06 14.06l1.24 1.24M4.7 15.3l1.24-1.24M14.06 5.94l1.24-1.24" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
  };
  var THEME_LABEL = { auto: 'Theme: auto', dark: 'Theme: dark', light: 'Theme: light' };

  /* --- theme ------------------------------------------------------------- */

  function themePref() { return docEl.getAttribute('data-theme-pref') || 'auto'; }
  function currentDisplay() { return docEl.getAttribute('data-display') === 'serif' ? 'serif' : 'sans'; }
  function toggleDisplay() {
    var next = currentDisplay() === 'serif' ? 'sans' : 'serif';
    docEl.setAttribute('data-display', next);
    try { localStorage.setItem('display', next); } catch (e) {}
    var b = document.getElementById('type-toggle-btn');
    if (b) {
      b.setAttribute('aria-pressed', next === 'serif' ? 'true' : 'false');
      b.title = next === 'serif' ? 'Display headlines: Newsreader (switch to IBM Plex Sans)' : 'Display headlines: IBM Plex Sans (switch to Newsreader)';
    }
  }

  function setTheme(t) {
    docEl.setAttribute('data-theme-pref', t);
    if (t === 'auto') docEl.removeAttribute('data-theme');
    else docEl.setAttribute('data-theme', t);
    try { localStorage.setItem('theme', t); } catch (e) {}
    var btn = document.getElementById('theme-toggle-btn');
    if (btn) {
      btn.innerHTML = ICONS[t];
      btn.setAttribute('aria-label', THEME_LABEL[t] + '. Switch theme');
      btn.setAttribute('title', THEME_LABEL[t]);
    }
  }

  function cycleTheme() {
    var order = ['auto', 'dark', 'light'];
    setTheme(order[(order.indexOf(themePref()) + 1) % order.length]);
  }

  /* --- masthead ---------------------------------------------------------- */

  function masthead() {
    var t = themePref();
    return '' +
      '<header class="masthead">' +
        '<div class="shell masthead__inner">' +
          '<a class="wordmark" href="#/">' +
            '<span class="wordmark__dot" aria-hidden="true"></span>' +
            '<span class="wordmark__name">' + esc(P.name) + '</span>' +
            (P.shortRole ? '<span class="wordmark__role">' + esc(P.shortRole) + '</span>' : '') +
          '</a>' +
          '<nav class="nav" aria-label="Primary">' +
            '<a href="#/">Work</a>' +
            '<a href="#/about">About</a>' +
            '<a href="#/principles">Principles</a>' +
          '</nav>' +
          '<div class="masthead__util">' +
            (P.location ? '<span class="masthead__loc">' + esc(P.location) + '</span>' : '') +
            '<button class="icon-btn" id="theme-toggle-btn" type="button" aria-label="' +
              THEME_LABEL[t] + '. Switch theme" title="' + THEME_LABEL[t] + '">' + ICONS[t] + '</button>' +
          '</div>' +
        '</div>' +
      '</header>';
  }

  function contactLinks(cls) {
    var ls = arr(P.links);
    if (!ls.length) return '';
    return '<ul class="' + (cls || 'contact') + '">' + ls.map(function (l) {
      var ext = /^https?:/.test(l.href) ? ' target="_blank" rel="noopener"' : '';
      return '<li><a class="link" href="' + esc(l.href) + '"' + ext + '>' + esc(l.label) + '</a></li>';
    }).join('') +
      '<li><a class="link" href="maggie-gram-cv.pdf" target="_blank" rel="noopener">CV</a></li>' +
    '</ul>';
  }

  /* --- footer ------------------------------------------------------------ */

  function footer() {
    var links = arr(P.links).map(function (l) {
      var ext = /^https?:/.test(l.href) ? ' target="_blank" rel="noopener"' : '';
      return '<li><a class="link" href="' + esc(l.href) + '"' + ext + '>' + esc(l.label) + '</a></li>';
    }).join('') +
      '<li><a class="link" href="maggie-gram-cv.pdf" target="_blank" rel="noopener">CV</a></li>';

    return '' +
      '<footer class="footer">' +
        '<div class="shell">' +
          '<div class="footer__grid">' +
            (IS_INTERNAL && !preview ? '<div class="footer__col footer__col--wide">' +
              '<p class="footer__note footer__status"><a class="link" href="#/status">External readiness status</a></p>' +
            '</div>' : '') +
            '<div class="footer__col">' +
              '<p class="meta">Contact</p>' +
              '<ul class="footer__list">' + links + '</ul>' +
            '</div>' +
            (P.updated ? '<div class="footer__col">' +
              '<p class="meta">Updated</p>' +
              '<p class="footer__note">' + esc(P.updated) + '</p>' +
            '</div>' : '') +
          '</div>' +
          '<p class="footer__mark" aria-hidden="true">' + esc(P.name) + '</p>' +
        '</div>' +
      '</footer>';
  }

  /* --- index page -------------------------------------------------------- */

  var activeFilter = 'All';

  function disciplines() {
    var set = ['All'];
    WORK.forEach(function (w) {
      if (w.discipline && set.indexOf(w.discipline) === -1) set.push(w.discipline);
    });
    return set;
  }

  function entryRow(w, i, kind) {
    var thumb = w.thumb || (arr(w.media)[0] && arr(w.media)[0].thumb);
    return '' +
      '<a class="entry entry--' + kind + (thumb ? ' entry--thumb' : '') + ' reveal" href="#/work/' + esc(w.id) + '">' +
        '<span class="entry__n">' + pad(i + 1) + '</span>' +
        '<span class="entry__title">' +
          (w.label ? '<span class="entry__label">' + esc(w.label) + '</span>' : '') +
          '<span class="entry__t">' + esc(w.title) + '</span>' +
          '<span class="entry__meta">' +
            '<span class="entry__year">' + esc(w.year) + '</span>' +
          '</span>' +
          (showChips() ? '<span class="entry__status">' + statusChip(w) + '</span>' : '') +
        '</span>' +
        (kind !== 'earlier' && w.oneLine ? '<span class="entry__note">' + nb(esc(w.oneLine)) + '</span>' : '<span class="entry__note"></span>') +
        (thumb ? '<span class="entry__thumb"><img src="' + esc(thumb) + '" alt="" loading="lazy"></span>' : '') +
        '<span class="entry__go">' + ARROW + '</span>' +
      '</a>';
  }

  // Case studies are grouped by tier (set in data.js). Order within a tier
  // follows the order of DATA.work.
  var TIERS = [
    { key: 'lead',    title: 'Selected work',        note: '' },
    { key: 'more',    title: 'More case studies',    note: 'Security, strategy, building' },
    { key: 'earlier', title: 'Earlier and adjacent', note: 'In brief' }
  ];

  function sectionHead(title, note, count, extra) {
    return '' +
      '<div class="section__head reveal">' +
        '<h2 class="h2">' + esc(title) + '</h2>' +
        (note ? '<p class="section__note">' + esc(note) + '</p>' : '') +
        (extra || '') +
      '</div>';
  }

  function emptyState(title, body) {
    return '<div class="empty-state reveal"><span class="empty-state__dot" aria-hidden="true"></span>' +
      '<div><p class="empty-state__t">' + esc(title) + '</p>' +
      (body ? '<p class="empty-state__b">' + esc(body) + '</p>' : '') + '</div></div>';
  }

  function tierSections() {
    if (!WORK.length) {
      return '<section class="shell section" id="work" aria-labelledby="tier-empty">' +
        sectionHead('Selected work', '', 0).replace('<h2 class="h2">', '<h2 class="h2" id="tier-empty">') +
        emptyState('No items reviewed for external use yet',
          IS_INTERNAL ? 'Label an item external or external-version and add an externalReviewed date to see it here.' : '') +
      '</section>';
    }
    if (disciplines().indexOf(activeFilter) === -1) activeFilter = 'All';
    var out = '';
    var anyShown = false;
    TIERS.forEach(function (t, ti) {
      var count = 0;
      var rows = WORK.map(function (w, i) {
        if ((w.tier || 'more') !== t.key) return '';
        if (activeFilter !== 'All' && w.discipline !== activeFilter) return '';
        count++;
        return entryRow(w, i, t.key);
      }).join('');
      if (ti === 0) {
        // The first section always renders so the filter bar stays put.
        anyShown = anyShown || count > 0;
        out += '<section class="shell section section--' + t.key + '" id="work" aria-labelledby="tier-' + t.key + '">' +
          sectionHead(t.title, t.note, count).replace('<h2 class="h2">', '<h2 class="h2" id="tier-' + t.key + '">') +
          (WORK.length > 6 ? '<div class="filters reveal" id="filters" role="group" aria-label="Filter by discipline">' + filterButtons() + '</div>' : '') +
          (count ? '<div class="index index--' + t.key + '">' + rows + '</div>'
                 : '<p class="empty">Nothing in this tier for ' + esc(activeFilter) + '. More below.</p>') +
        '</section>';
        return;
      }
      if (!count) return;
      anyShown = true;
      out += '<section class="shell section section--' + t.key + '" aria-labelledby="tier-' + t.key + '">' +
        sectionHead(t.title, t.note, count).replace('<h2 class="h2">', '<h2 class="h2" id="tier-' + t.key + '">') +
        '<div class="index index--' + t.key + '">' + rows + '</div>' +
      '</section>';
    });
    return out;
  }

  function filterButtons() {
    return disciplines().map(function (d) {
      var n = d === 'All' ? WORK.length : WORK.filter(function (w) { return w.discipline === d; }).length;
      return '<button class="pill" type="button" data-filter="' + esc(d) + '" aria-pressed="' +
             (d === activeFilter) + '"><span>' + esc(d) + '</span><span class="pill__n">' + n + '</span></button>';
    }).join('');
  }

  function indexPage() {
    var also = arr(DATA.alsoWork);
    var principles = arr(DATA.principles);

    return '' +
      '<main id="main" class="page">' +
        '<section class="shell opening">' +
          '<div class="opening__meta reveal">' +
            roleLines(P.role, 'meta meta--dim') +
          '</div>' +
          '<h1 class="display reveal">' + nb(esc(P.headline || P.name)) + '</h1>' +
          '<div class="opening__statement reveal">' +
            (P.statement ? '<div class="lede lede--prose">' + nb(paras(P.statement)) + '</div>' : '') +
            '<div class="opening__actions">' +
              contactLinks('contact contact--hero') +
            '</div>' +
          '</div>' +
        '</section>' +

        tierSections() +

        (also.length ?
        '<section class="shell section section--also" aria-labelledby="also-h">' +
          sectionHead('Also', '', also.length).replace('<h2 class="h2">', '<h2 class="h2" id="also-h">') +
          '<div class="also">' +
            also.map(function (a, i) {
              return '<article class="also__card reveal">' +
                '<div class="also__top">' +
                  (a.kind ? '<span class="also__kind">' + esc(a.kind) + '</span>' : '<span></span>') +
                  '<span class="also__year">' + esc(a.year) + '</span></div>' +
                '<h3 class="also__t">' + rich(a.title) + '</h3>' +
                (a.sub ? '<p class="also__sub">' + esc(a.sub) + '</p>' : '') +
                (a.note ? '<p class="also__note">' + rich(a.note) + '</p>' : '') +
              '</article>';
            }).join('') +
          '</div>' +
        '</section>' : '') +

        (principles.length ?
        '<section class="shell section section--principles-teaser" aria-label="Working principles">' +
          '<a class="principles-teaser" href="#/principles">' +
            '<span class="principles-teaser__k">Working principles</span>' +
            '<span class="principles-teaser__t">How I design for AI systems</span>' +
            '<span class="principles-teaser__go">Read principles ' + ARROW + '</span>' +
          '</a>' +
        '</section>' : '') +
      '</main>';
  }

  function figure(d, cls, eager) {
    if (!d || !d.src) return '';
    return '<figure class="' + cls + '">' +
      '<button type="button" class="case__figure-frame figure-zoom" data-svg="' + esc(d.src) + '" aria-label="Enlarge diagram" title="Click to enlarge">' +
        '<span class="svg-slot" data-svg-src="' + esc(d.src) + '" role="img" aria-label="' + esc(d.alt || 'Diagram') + '"></span>' +
        '<span class="figure-zoom__hint" aria-hidden="true">Enlarge</span>' +
      '</button>' +
      (d.caption ? '<figcaption class="case__caption">' + esc(d.caption) + '</figcaption>' : '') +
    '</figure>';
  }

  var SVG_CACHE = {};
  function hydrateSvgs() {
    Array.prototype.forEach.call(root.querySelectorAll('.svg-slot[data-svg-src]'), function (slot) {
      var src = slot.getAttribute('data-svg-src');
      function put(txt) {
        var doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
        var svg = doc.documentElement;
        if (!svg || svg.nodeName.toLowerCase() !== 'svg') return;
        svg.removeAttribute('width'); svg.removeAttribute('height');
        svg.setAttribute('class', 'diagram');
        svg.setAttribute('focusable', 'false');
        svg.setAttribute('aria-hidden', 'true');
        slot.innerHTML = '';
        slot.appendChild(document.importNode(svg, true));
      }
      if (SVG_CACHE[src]) { put(SVG_CACHE[src]); return; }
      fetch(src).then(function (r) { return r.text(); }).then(function (txt) {
        SVG_CACHE[src] = txt; put(txt);
      }).catch(function () {
        slot.innerHTML = '<img src="' + esc(src) + '" alt="">';
      });
    });
  }

  var LB = { items: [], index: -1 };
  function openLightbox(src, caption) {
    var dlg = document.getElementById('lightbox');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'lightbox';
      dlg.className = 'lightbox';
      dlg.innerHTML = '<button type="button" class="lightbox__close icon-btn" aria-label="Close">&times;</button>' +
        '<button type="button" class="lightbox__nav lightbox__nav--prev icon-btn" aria-label="Previous">' + ARROW_L + '</button>' +
        '<button type="button" class="lightbox__nav lightbox__nav--next icon-btn" aria-label="Next">' + ARROW + '</button>' +
        '<div class="lightbox__body"><span class="svg-slot lightbox__slot"></span><p class="lightbox__caption case__caption"></p><p class="lightbox__count meta"></p></div>';
      document.body.appendChild(dlg);
      dlg.querySelector('.lightbox__close').addEventListener('click', function () { dlg.close(); });
      dlg.querySelector('.lightbox__nav--prev').addEventListener('click', function () { lbStep(-1); });
      dlg.querySelector('.lightbox__nav--next').addEventListener('click', function () { lbStep(1); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') lbStep(1); if (e.key === 'ArrowLeft') lbStep(-1); });
    }
    var hasNav = LB.items.length > 1 && LB.index >= 0;
    dlg.classList.toggle('has-nav', hasNav);
    dlg.querySelector('.lightbox__count').textContent = hasNav ? (LB.index + 1) + ' / ' + LB.items.length : '';
    var slot = dlg.querySelector('.lightbox__slot');
    slot.innerHTML = '';
    slot.setAttribute('data-svg-src', src);
    dlg.querySelector('.lightbox__caption').textContent = caption || '';
    dlg.showModal();
    if (!/\.svg$/i.test(src)) {
      slot.innerHTML = '<img src="' + esc(src) + '" alt="">';
      return;
    }
    var txt = SVG_CACHE[src];
    function put(t) {
      var svg = new DOMParser().parseFromString(t, 'image/svg+xml').documentElement;
      svg.removeAttribute('width'); svg.removeAttribute('height');
      svg.setAttribute('class', 'diagram');
      slot.appendChild(document.importNode(svg, true));
    }
    if (txt) put(txt); else fetch(src).then(function (r) { return r.text(); }).then(function (t) { SVG_CACHE[src] = t; put(t); });
  }

  function lbStep(d) {
    if (!LB.items.length || LB.index < 0) return;
    LB.index = (LB.index + d + LB.items.length) % LB.items.length;
    var src = LB.items[LB.index];
    var g = root.querySelector('.gallery__item[data-img="' + src.replace(/"/g, '\\"') + '"]');
    openLightbox(src, g ? g.getAttribute('aria-label') : '');
  }

  /* --- case study page --------------------------------------------------- */

  function specPanel(w, toc) {
    function row(k, v) {
      if (!v) return '';
      return '<div class="spec__row"><dt class="spec__k">' + esc(k) + '</dt>' +
             '<dd class="spec__v">' + v + '</dd></div>';
    }

    var out = '';
    out += row('Role', esc(w.role));
    out += row('Period', esc(w.period || w.year));
    out += row('With', esc(w.team));
    out += row('Status', esc(w.status));
    if (arr(w.stack).length) {
      out += row('Built with', '<div class="chips">' + w.stack.map(function (s) {
        return '<span class="chip chip--quiet">' + esc(s) + '</span>';
      }).join('') + '</div>');
    }
    if (arr(w.artifacts).length) {
      out += row('Artifacts', '<ul class="spec__list">' + w.artifacts.map(function (a) {
        return '<li><a class="link" href="' + esc(a.href) + '">' + esc(a.label) + '</a></li>';
      }).join('') + '</ul>');
    }

    var tocHtml = toc && toc.length ?
      '<nav class="toc" aria-label="On this page"><p class="meta">On this page</p><ol>' +
        toc.map(function (t) {
          return '<li><a href="#/work/' + esc(w.id) + '" data-target="' + t.id + '">' +
                 '<span class="toc__n">' + t.n + '</span>' + esc(t.title) + '</a></li>';
        }).join('') +
      '</ol></nav>' : '';

    return '<aside class="rail">' + tocHtml + '<dl class="spec">' + out + '</dl></aside>';
  }

  function block(id, n, title, inner, mod) {
    return '' +
      '<section class="block' + (mod ? ' block--' + mod : '') + ' reveal" id="' + id + '" aria-labelledby="' + id + '-h">' +
        '<div class="block__head">' +
          '<span class="block__n">' + n + '</span>' +
          '<h2 class="h3" id="' + id + '-h">' + esc(title) + '</h2>' +
        '</div>' +
        inner +
      '</section>';
  }

  function stepNum(s) { var m = /step\s*(\d)/i.exec(String(s || '')); return m ? parseInt(m[1], 10) : null; }

  function mediaFigure(m, cls) {
    var statusLabel = m.status === 'shipped' ? 'Shipped' : m.status === 'exploration' ? 'Exploration' : 'Abstracted';
    return '<figure class="' + (cls || 'media') + '">' +
      '<button type="button" class="media__frame figure-zoom" data-img="' + esc(m.src) + '" aria-label="Enlarge screen" title="Click to enlarge">' +
        '<img src="' + esc(m.src) + '" alt="' + esc(m.alt || '') + '" loading="lazy">' +
        '<span class="figure-zoom__hint" aria-hidden="true">Enlarge</span>' +
      '</button>' +
      '<figcaption class="media__cap">' +
        (m.argument ? '<span class="media__arg">' + esc(m.argument) + '</span>' : '') +
        (m.caption ? '<span class="media__txt">' + esc(m.caption) + '</span>' : '') +
        '<span class="media__stamp">' + statusLabel + '</span>' +
      '</figcaption>' +
    '</figure>';
  }

  function splitWalkthroughMedia(steps, media) {
    var byStep = {};
    var used = {};
    var maxStep = arr(steps).length;
    arr(media).forEach(function (m) {
      if (String(m.step) === 'hero') return;
      var n = stepNum(m.step);
      if (n && n <= maxStep && !byStep[n]) {
        byStep[n] = m;
        used[m.src] = true;
      }
    });
    var extra = arr(media).filter(function (m) { return !used[m.src]; });
    return { byStep: byStep, extra: extra };
  }

  function walkthrough(steps, media) {
    var byStep = splitWalkthroughMedia(steps, media).byStep;
    return '<ol class="walk">' + steps.map(function (s, i) {
      var m = byStep[i + 1];
      return '' +
        '<li class="step">' +
          '<span class="step__n">' + pad(i + 1) + '</span>' +
          '<div class="step__body">' +
            '<div class="step__head">' +
              '<h3 class="step__t">' + esc(s.t) + '</h3>' +
              (s.tag ? '<span class="chip">' + esc(s.tag) + '</span>' : '') +
            '</div>' +
            '<div class="prose">' + paras(s.b) + '</div>' +
            (m ? '<div class="step__media">' + mediaFigure(m) + '</div>' : '') +
          '</div>' +
        '</li>';
    }).join('') + '</ol>';
  }

  // Tier 3: compact gallery of every screen for the case; opens the lightbox with prev/next.
  function gallery(media, cls) {
    var ms = arr(media);
    if (!ms.length) return '';
    return '<div class="' + (cls || 'gallery') + '">' + ms.map(function (m, i) {
      return '<button type="button" class="gallery__item figure-zoom" data-img="' + esc(m.src) + '" data-gallery-index="' + i + '" aria-label="' + esc(m.alt || 'Screen') + '">' +
        '<span class="gallery__frame"><img src="' + esc(m.thumb || m.src) + '" alt="" loading="lazy"></span>' +
        '<span class="gallery__cap">' + esc(m.argument || m.alt || '') + '</span>' +
        '<span class="gallery__stamp">' + esc((m.status === 'shipped' ? 'Shipped' : m.status === 'exploration' ? 'Exploration' : 'Abstracted')) + '</span>' +
      '</button>';
    }).join('') + '</div>';
  }

  function pager(i) {
    var prev = WORK[i - 1];
    var next = WORK[i + 1];
    var left = prev
      ? '<a class="pager__a" href="#/work/' + esc(prev.id) + '"><span class="pager__k">' + ARROW_L + 'Previous</span>' +
        '<span class="pager__t">' + esc(prev.title) + '</span></a>'
      : '<a class="pager__a" href="#/"><span class="pager__k">' + ARROW_L + 'Back</span><span class="pager__t">Index</span></a>';
    var right = next
      ? '<a class="pager__a pager__a--right" href="#/work/' + esc(next.id) + '"><span class="pager__k">Next' + ARROW + '</span>' +
        '<span class="pager__t">' + esc(next.title) + '</span></a>'
      : '<a class="pager__a pager__a--right" href="#/"><span class="pager__k">End' + ARROW + '</span>' +
        '<span class="pager__t">Back to index</span></a>';
    return '<nav class="shell pager" aria-label="More case studies">' + left + right + '</nav>';
  }

  function casePage(id) {
    var found = byId(id);
    if (!found) {
      var inRaw = arr(RAW.work).some(function (x) { return x.id === id; });
      if (IS_INTERNAL && preview && inRaw) {
        return messagePage('External preview', 'Not in the external version',
          'This case study has not been reviewed for external use, so the external site will not include it.');
      }
      return notFound();
    }
    var w = found.item;
    var i = found.index;

    var toc = [];
    var n = 0;
    function add(key, title, inner, mod) {
      if (!inner) return '';
      n++;
      toc.push({ id: 's-' + key, n: pad(n), title: title });
      return block('s-' + key, pad(n), title, inner, mod);
    }

    var body = '';
    body += add('context', 'Context', paras(w.context) && '<div class="prose">' + paras(w.context) + '</div>');
    body += add('problem', 'The problem', paras(w.problem) && '<div class="prose">' + paras(w.problem) + '</div>');
    var applied = arr(w.principlesApplied);
    var approach = (paras(w.approach) ? '<div class="prose">' + paras(w.approach) + '</div>' : '') +
      (applied.length
        ? '<ul class="applied">' + applied.map(function (t) {
            return '<li>' + rich(t) + '</li>';
          }).join('') + '</ul>'
        : '');
    body += add('approach', 'Approach', approach);
    body += add('walkthrough', 'Walkthrough', arr(w.walkthrough).length ? walkthrough(w.walkthrough, w.media) : '');
    var extraScreens = splitWalkthroughMedia(w.walkthrough, w.media).extra;
    if (extraScreens.length) {
      body += add('screens', 'More screens', '<p class="gallery__lede">Additional screens from this work, reconstructed with synthetic data. Click any screen to enlarge.</p>' + gallery(extraScreens));
    }
    var decs = arr(w.decisions);
    body += add('decisions', 'Decisions worth examining', decs.length
      ? '<ul class="decisions">' + decs.map(function (d) {
          return '<li class="decision">' + (d.t ? '<h3 class="decision__t">' + rich(d.t) + '</h3>' : '') + '<p class="decision__b">' + rich(d.b) + '</p></li>';
        }).join('') + '</ul>'
      : '');
    var results = arr(w.results);
    var outcome = (paras(w.outcome) ? '<div class="prose">' + paras(w.outcome) + '</div>' : '') +
      (results.length
        ? '<div class="results">' + results.map(function (r) {
            return '<div class="result"><span class="result__n">' + esc(r.n) + '</span>' +
                   '<span class="result__k">' + esc(r.k) + '</span></div>';
          }).join('') + '</div>'
        : '');
    body += add('outcome', 'Outcome', outcome);
    body += add('learned', 'What it taught me', paras(w.learned) && '<div class="prose">' + paras(w.learned) + '</div>', 'learned');
    if (P.evidenceNote) body += '<aside class="evidence-note"><p class="meta">A note on evidence</p><p>' + rich(P.evidenceNote) + '</p></aside>';

    var chips = [w.year].filter(Boolean);

    var hero = [];
    return '' +
      '<main id="main" class="page">' +
        '<article class="case">' +
          '<header class="shell case__head">' +
            '<div class="case__top reveal">' +
              '<a class="back" href="#/">' + ARROW_L + 'Index</a>' +
              '<span class="meta meta--dim">Case study ' + pad(i + 1) + ' of ' + pad(WORK.length) + '</span>' +
            '</div>' +
            '<h1 class="h1 reveal">' + esc(w.title) + '</h1>' +
            '<div class="case__dek reveal">' +
              (w.subtitle ? '<p class="case__sub">' + esc(w.subtitle) + '</p>' : '') +
              '<div class="chips">' + chips.map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join('') + statusChip(w) + '</div>' +
            '</div>' +
            (w.summary ? '<p class="lede case__lede reveal">' + rich(w.summary) + '</p>' : '') +
          '</header>' +
          (w.diagram && w.diagram.src ? figure(w.diagram, 'shell case__figure reveal', true) : '') +
          (hero.length ? '<div class="shell hero-media reveal">' + hero.map(function (m) { return mediaFigure(m); }).join('') + '</div>' : '') +
          '<div class="shell case__body">' +
            specPanel(w, toc) +
            '<div class="case__main">' + body + '</div>' +
          '</div>' +
        '</article>' +
        pager(i) +
      '</main>';
  }

  /* --- about / method ---------------------------------------------------- */

  function simpleHead(kicker, title, lede) {
    return '' +
      '<header class="shell case__head case__head--simple">' +
        '<div class="case__top reveal">' +
          '<a class="back" href="#/">' + ARROW_L + 'Index</a>' +
          '<span class="meta meta--dim">' + esc(kicker) + '</span>' +
        '</div>' +
        '<h1 class="h1 reveal">' + esc(title) + '</h1>' +
        (lede ? '<p class="lede case__lede reveal">' + rich(lede) + '</p>' : '') +
      '</header>';
  }

  function aboutPage() {
    var links = arr(P.links).map(function (l) {
      var ext = /^https?:/.test(l.href) ? ' target="_blank" rel="noopener"' : '';
      return '<li><a class="link" href="' + esc(l.href) + '"' + ext + '>' + esc(l.label) + '</a></li>';
    }).join('');
    var hero = [];
    return '' +
      '<main id="main" class="page">' +
        '<article class="case">' +
          simpleHead('About', P.name || 'About', 'Product designer') +
          '<div class="shell case__body">' +
            '<aside class="rail"><dl class="spec">' +
              roleLines(P.role, 'spec__roles') +
              (links ? '<div class="spec__row"><dt class="spec__k">Contact</dt><dd class="spec__v"><ul class="spec__list">' + links + '</ul></dd></div>' : '') +
              '<div class="spec__row"><dt class="spec__k">CV</dt><dd class="spec__v"><a class="link" href="maggie-gram-cv.pdf" target="_blank" rel="noopener">Download CV (PDF)</a></dd></div>' +
            '</dl></aside>' +
            '<div class="case__main">' +
              (P.bio ? '<div class="prose prose--bio reveal">' + nb(paras(P.bio)) + '</div>'
                     : emptyState('No about text reviewed for external use yet', '')) +
            '</div>' +
          '</div>' +
        '</article>' +
      '</main>';
  }

  function methodPage() {
    var M = DATA.method || {};
    var steps = arr(M.steps);
    var hero = [];
    return '' +
      '<main id="main" class="page">' +
        '<article class="case">' +
          simpleHead('Method', M.title || 'Method', M.lede) +
          '<div class="shell case__body">' +
            '<aside class="rail">' +
              (steps.length ? '<nav class="toc" aria-label="Steps"><p class="meta">Steps</p><ol>' +
                steps.map(function (s, i) {
                  return '<li><a href="#/method" data-target="m-' + (i + 1) + '"><span class="toc__n">' + pad(i + 1) + '</span>' + esc(s.t) + '</a></li>';
                }).join('') + '</ol></nav>' : '') +
              '<dl class="spec"><div class="spec__row"><dt class="spec__k">Applies to</dt><dd class="spec__v">Every case study in this index.</dd></div></dl>' +
            '</aside>' +
            '<div class="case__main">' +
              (steps.length ? '' : emptyState('No method text reviewed for external use yet', '')) +
              '<ol class="walk walk--method">' + steps.map(function (s, i) {
                return '<li class="step reveal" id="m-' + (i + 1) + '">' +
                  '<span class="step__n">' + pad(i + 1) + '</span>' +
                  '<div class="step__body">' +
                    '<div class="step__head"><h2 class="step__t">' + esc(s.t) + '</h2></div>' +
                    '<div class="prose">' + paras(s.b) + '</div>' +
                  '</div>' +
                '</li>';
              }).join('') + '</ol>' +
            '</div>' +
          '</div>' +
        '</article>' +
      '</main>';
  }

  function principlesPage() {
    var principles = arr(DATA.principles);
    var hero = [];
    return '' +
      '<main id="main" class="page">' +
        '<article class="case">' +
          simpleHead(
            'Principles',
            'How I design for AI systems',
            'Six working principles'
          ) +
          '<section class="shell section section--principles-page">' +
            (principles.length
              ? '<ol class="principles">' +
                  principles.map(function (pr, i) {
                    return '<li class="principle reveal">' +
                      '<span class="principle__n">' + pad(i + 1) + '</span>' +
                      '<h2 class="principle__t">' + rich(pr.t) + '</h2>' +
                      '<p class="principle__b">' + rich(pr.b) + '</p>' +
                    '</li>';
                  }).join('') +
                '</ol>'
              : emptyState('No working principles reviewed for external use yet', '')) +
            (WORK.length ? '<div class="principles-cta reveal"><a class="btn" href="#work">See the work' + ARROW + '</a></div>' : '') +
          '</section>' +
        '</article>' +
      '</main>';
  }

  function messagePage(kicker, title, body) {
    return '<main id="main" class="page"><article class="case">' +
      simpleHead(kicker, title, body) +
      '<div class="shell"><a class="btn" href="#/">Return to the index' + ARROW + '</a></div>' +
      '</article></main>';
  }

  /* --- status (internal only) ------------------------------------------- */

  function flagsFor(keys) {
    var all = Array.isArray(window.LEAK_REVIEW) ? window.LEAK_REVIEW : [];
    return all.filter(function (f) { return f && keys.indexOf(String(f.item)) !== -1; });
  }

  function statusPage() {
    if (!VIS) return messagePage('Status', 'Status unavailable', 'visibility.js did not load.');
    var groups = [
      { title: 'Case studies', items: arr(RAW.work).map(function (w) {
          return { item: w, name: w.title, sub: w.subtitle, keys: [w.id, w.title], href: '#/work/' + w.id };
        }) },
      { title: 'Also', items: arr(RAW.alsoWork).map(function (a) {
          return { item: a, name: a.title, sub: a.sub, keys: [a.id, a.title] };
        }) },
      { title: 'Facts', items: arr((RAW.person || {}).facts).map(function (f) {
          return { item: f, name: f.n + ' — ' + f.k, keys: [f.id, f.k, f.n] };
        }) },
      { title: 'Links', items: arr((RAW.person || {}).links).map(function (l) {
          return { item: l, name: l.label, sub: l.href, keys: [l.id, l.label, l.href] };
        }) },
      { title: 'Working principles', items: arr(RAW.principles).map(function (pr) {
          return { item: pr, name: pr.t, keys: [pr.id, pr.t] };
        }) }
    ];
    if (RAW.method) groups.push({ title: 'Method', items: [{ item: RAW.method, name: RAW.method.title || 'Method', keys: ['method', RAW.method.title] }] });

    var totals = { internal: 0, ready: 0, needs: 0 };
    var openFlags = 0;
    var body = groups.map(function (g) {
      if (!g.items.length) return '';
      var rows = g.items.map(function (r) {
        var st = VIS.statusOf(r.item);
        totals[st]++;
        var flags = flagsFor(r.keys.filter(function (k) { return k != null; }).map(String));
        openFlags += flags.length;
        return '<li class="srow">' +
          '<div class="srow__name">' +
            (r.href ? '<a class="link" href="' + esc(r.href) + '">' + esc(r.name) + '</a>' : '<span>' + esc(r.name) + '</span>') +
            (r.sub ? '<span class="srow__sub">' + esc(r.sub) + '</span>' : '') +
          '</div>' +
          '<span class="srow__label"><span class="srow__k">Label</span>' + esc(VIS.labelOf(r.item)) +
            (r.item.visibility ? '' : ' <span class="srow__dim">(unlabelled)</span>') + '</span>' +
          '<span class="srow__date"><span class="srow__k">Reviewed</span>' + (r.item.externalReviewed ? esc(r.item.externalReviewed) : '<span class="srow__dim">—</span>') + '</span>' +
          '<span class="srow__chip"><span class="chip chip--status chip--' + st + '">' + esc(VIS.STATUS_LABEL[st]) + '</span></span>' +
          (flags.length ? '<ul class="flags">' + flags.map(function (f) {
            return '<li class="flag"><span class="flag__c">' + esc(f.confidence || 'flag') + '</span>' +
              '<div><p class="flag__q">“' + esc(f.quote) + '”</p><p class="flag__r">' + esc(f.reason) + '</p></div></li>';
          }).join('') + '</ul>' : '') +
        '</li>';
      }).join('');
      return '<section class="sgroup reveal" aria-label="' + esc(g.title) + '">' +
        '<h2 class="h3 sgroup__t">' + esc(g.title) + '<span class="count">' + pad(g.items.length) + '</span></h2>' +
        '<ul class="slist">' + rows + '</ul></section>';
    }).join('');

    var reviewLoaded = Array.isArray(window.LEAK_REVIEW);
    var summary = '<div class="results status__sum reveal">' +
      '<div class="result"><span class="result__n">' + totals.ready + '</span><span class="result__k">External-ready</span></div>' +
      '<div class="result"><span class="result__n">' + totals.needs + '</span><span class="result__k">Need an external version</span></div>' +
      '<div class="result"><span class="result__n">' + totals.internal + '</span><span class="result__k">Internal only</span></div>' +
      '<div class="result"><span class="result__n">' + (reviewLoaded ? openFlags : '—') + '</span><span class="result__k">' +
        (reviewLoaded ? 'Open model-review flags' : 'Model review not run yet') + '</span></div>' +
    '</div>';

    return '<main id="main" class="page"><article class="case">' +
      simpleHead('Status', 'External readiness',
        'Every item and whether it can appear on the external site. Nothing goes external without a label and a review date.') +
      '<div class="shell status">' + summary + body + '</div>' +
      '</article></main>';
  }

  function notFound() {
    return '<main id="main" class="page"><article class="case">' +
      simpleHead('404', 'Not found', 'That page does not exist.') +
      '<div class="shell"><a class="btn" href="#/">Return to the index' + ARROW + '</a></div>' +
      '</article></main>';
  }

  /* --- behaviour --------------------------------------------------------- */

  var io = null;
  function setupReveal(instant) {
    if (io) io.disconnect();
    var els = root.querySelectorAll('.reveal');
    if (instant || !docEl.classList.contains('motion-ok') || !('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(els, function (el) { el.classList.add('is-in'); });
      return;
    }
    io = new IntersectionObserver(function (entries) {
      var delay = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.transitionDelay = Math.min(delay, 240) + 'ms';
        delay += 40;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });
    var vh = window.innerHeight || 800;
    Array.prototype.forEach.call(els, function (el) {
      // Anything already on screen shows immediately; only below-the-fold items animate in.
      var r = el.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) { el.classList.add('is-in'); return; }
      io.observe(el);
    });
    // Safety net: never leave content hidden (print, crawlers, odd viewports).
    setTimeout(function () {
      Array.prototype.forEach.call(root.querySelectorAll('.reveal:not(.is-in)'), function (el) { el.classList.add('is-in'); });
    }, 1500);
  }

  var tocIo = null;
  function setupToc() {
    if (tocIo) { tocIo.disconnect(); tocIo = null; }
    var links = root.querySelectorAll('.toc a');
    if (!links.length) return;
    Array.prototype.forEach.call(links, function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var t = document.getElementById(a.getAttribute('data-target'));
        if (t) {
          t.scrollIntoView({ behavior: docEl.classList.contains('motion-ok') ? 'smooth' : 'auto', block: 'start' });
          var h = t.querySelector('h2');
          if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
        }
      });
    });
    if (!('IntersectionObserver' in window)) return;
    var map = {};
    Array.prototype.forEach.call(links, function (a) { map[a.getAttribute('data-target')] = a; });
    tocIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        Array.prototype.forEach.call(links, function (a) { a.removeAttribute('aria-current'); });
        var a = map[e.target.id];
        if (a) a.setAttribute('aria-current', 'location');
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    Object.keys(map).forEach(function (id) {
      var s = document.getElementById(id);
      if (s) tocIo.observe(s);
    });
  }

  var bar = document.getElementById('progress-bar');
  function onScroll() {
    var isCase = root.querySelector('.case__main .block');
    var mh = root.querySelector('.masthead');
    if (mh) mh.classList.toggle('is-scrolled', window.scrollY > 8);
    if (!bar) return;
    if (!isCase) { bar.style.transform = 'scaleX(0)'; return; }
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
    bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* --- router ------------------------------------------------------------ */

  function render(opts) {
    opts = opts || {};
    computeData();
    var hash = window.location.hash.replace(/^#/, '') || '/';
    if (hash === 'work' || hash === 'main') hash = '/';
    var page;

    if (hash === '/' || hash === '') page = indexPage();
    else if (hash === '/about') page = aboutPage();
    else if (hash === '/principles') page = principlesPage();
    else if (hash === '/method') page = isExternalView() ? principlesPage() : methodPage();
    else if (hash === '/status' && IS_INTERNAL) page = statusPage();
    else if (hash.indexOf('/work/') === 0) page = casePage(hash.slice(6));
    else page = notFound();

    root.innerHTML = masthead() + page + footer();

    // Mark current nav item.
    var current = hash === '/' || hash.indexOf('/work/') === 0 ? '#/' : '#' + hash;
    Array.prototype.forEach.call(root.querySelectorAll('.nav a'), function (a) {
      if (a.getAttribute('href') === current) a.setAttribute('aria-current', 'page');
    });

    document.getElementById('theme-toggle-btn').addEventListener('click', cycleTheme);
    var typeBtn = document.getElementById('type-toggle-btn');
    if (typeBtn) typeBtn.addEventListener('click', toggleDisplay);

    // Internal ↔ External preview (internal site only).
    if (IS_INTERNAL) {
      Array.prototype.forEach.call(root.querySelectorAll('[data-preview]'), function (b) {
        b.addEventListener('click', function () {
          var next = b.getAttribute('data-preview') === 'external';
          if (next === preview) return;
          preview = next;
          try { localStorage.setItem('preview', preview ? 'external' : 'internal'); } catch (e) {}
          activeFilter = 'All';
          var y = window.scrollY;
          render({ keepScroll: true });
          window.scrollTo(0, y);
          var again = root.querySelector('.seg__b[data-preview="' + (preview ? 'external' : 'internal') + '"]');
          if (again) again.focus({ preventScroll: true });
        });
      });
    }

    // In-page anchor on the index ("See the work"), or jump to index #work from another page.
    Array.prototype.forEach.call(root.querySelectorAll('a[href="#work"]'), function (a) {
      a.addEventListener('click', function (e) {
        var t = document.getElementById('work');
        if (t) {
          e.preventDefault();
          t.scrollIntoView({ behavior: docEl.classList.contains('motion-ok') ? 'smooth' : 'auto' });
        }
      });
    });

    // Filter bar behaviour (index page only).
    var fbar = document.getElementById('filters');
    if (fbar) {
      fbar.addEventListener('click', function (e) {
        var btn = e.target.closest('.pill');
        if (!btn) return;
        activeFilter = btn.getAttribute('data-filter');
        var scroll = window.scrollY;
        render({ keepScroll: true });
        window.scrollTo(0, scroll);
        var again = root.querySelector('.pill[data-filter="' + activeFilter.replace(/"/g, '\\"') + '"]');
        if (again) again.focus({ preventScroll: true });
      });
    }

    // Title + scroll position.
    var title = (P.name || 'Portfolio') + (P.shortRole ? ' — ' + P.shortRole : '');
    if (hash.indexOf('/work/') === 0) {
      var f = byId(hash.slice(6));
      if (f) title = f.item.title + ' — ' + P.name;
    } else if (hash === '/about') title = 'About — ' + P.name;
    else if (hash === '/principles' || hash === '/method') title = 'Principles — ' + P.name;
    else if (hash === '/status' && IS_INTERNAL) title = 'Status — ' + P.name;
    document.title = title;

    var rawHash = window.location.hash.replace(/^#/, '');
    if (rawHash === 'work') {
      var workEl = document.getElementById('work');
      if (workEl) workEl.scrollIntoView({ behavior: 'auto' });
    } else if (hash !== lastHash && !opts.keepScroll) {
      window.scrollTo(0, 0);
    }
    lastHash = hash;

    hydrateSvgs();
    Array.prototype.forEach.call(root.querySelectorAll('.figure-zoom'), function (b) {
      b.addEventListener('click', function () {
        var cap = b.parentNode.querySelector('.case__caption, .media__txt');
        var img = b.getAttribute('data-img');
        // Build the flip-through list from this page's media so prev/next works from any entry point.
        var list = [];
        Array.prototype.forEach.call(root.querySelectorAll('.gallery__item[data-img]'), function (g) { if (list.indexOf(g.getAttribute('data-img')) === -1) list.push(g.getAttribute('data-img')); });
        LB.items = list; LB.index = img ? list.indexOf(img) : -1;
        openLightbox(b.getAttribute('data-svg') || img, cap ? cap.textContent : (b.getAttribute('aria-label') || ''));
      });
    });

    setupReveal(!!opts.keepScroll);
    setupToc();
    onScroll();
  }

  var lastHash = null;

  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onMq = function () { if (themePref() === 'auto') setTheme('auto'); };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
    else if (mq.addListener) mq.addListener(onMq);
  }

  window.addEventListener('hashchange', function () { render(); });
  render();
})();
