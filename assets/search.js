/* ATRICL site search. Lazy-loaded by the header search icon (see the inline loader next to #site-search-btn).
   Static Pagefind index in /assets/search/pagefind/ (rebuild: python3 tools/search/build-index.py). No third-party calls. */
(function () {
  if (window.atriclSearch) return;
  var hi = (document.documentElement.lang || '').toLowerCase().indexOf('hi') === 0;
  var base = '/assets/search/';
  var T = hi ? {
    title: 'साइट में खोजें', label: 'खोज', ph: 'प्रोडक्ट या ब्रांड खोजें…', close: 'बंद करें',
    pop: 'लोग अक्सर खोजते हैं', go: 'सीधे जाएँ', none: 'के लिए कोई नतीजा नहीं मिला।',
    help: 'दूसरे शब्द आज़माएँ, जैसे MCB, पंखा या केबल। या ', helpLink: 'हमसे सीधे पूछें', loading: 'खोज रहे हैं…',
    err: 'खोज अभी लोड नहीं हो पाई। कृपया पेज रीफ़्रेश करें या हमसे संपर्क करें।',
    count: function (n) { return n + ' नतीजे मिले'; },
    keys: '<kbd>↑</kbd> <kbd>↓</kbd> चुनें · <kbd>Enter</kbd> खोलें · <kbd>Esc</kbd> बंद',
    chips: [['MCB', 'MCB'], ['पंखा', 'पंखा'], ['स्विचगियर', 'स्विचगियर'], ['केबल', 'केबल'], ['Khul', 'Khul BLDC'], ['APFC', 'APFC']],
    quick: [['/hi/products.html', 'प्रोडक्ट'], ['/hi/brands.html', 'ब्रांड'], ['/hi/catalogs.html', 'कैटलॉग'], ['/hi/faq', 'सवाल-जवाब'], ['/hi/contact.html', 'कोटेशन माँगें']],
    contact: '/hi/contact.html',
    tags: { blog: 'जानकारी', brand: 'ब्रांड', product: 'प्रोडक्ट', faq: 'सवाल-जवाब', glossary: 'शब्दावली', area: 'सेवा क्षेत्र', page: 'पेज' }
  } : {
    title: 'Search the site', label: 'Search', ph: 'Search products or brands…', close: 'Close',
    pop: 'Popular searches', go: 'Go straight to', none: 'No results for',
    help: 'Try another word, like MCB, fan or cable. Or ', helpLink: 'ask us directly', loading: 'Searching…',
    err: 'Search could not load right now. Please refresh the page or contact us.',
    count: function (n) { return n + (n === 1 ? ' result' : ' results'); },
    keys: '<kbd>↑</kbd> <kbd>↓</kbd> select · <kbd>Enter</kbd> open · <kbd>Esc</kbd> close',
    chips: [['MCB', 'MCB'], ['Khul', 'Khul BLDC fan'], ['APFC', 'APFC'], ['cable', 'Cable'], ['switchgear', 'Switchgear'], ['LED', 'LED lighting']],
    quick: [['/products.html', 'Products'], ['/brands.html', 'Brands'], ['/catalogs.html', 'Catalogs'], ['/faq', 'FAQ'], ['/contact.html', 'Request a quote']],
    contact: '/contact.html',
    tags: { blog: 'Knowledge', brand: 'Brand', product: 'Products', faq: 'FAQ', glossary: 'Glossary', area: 'Service area', page: 'Page' }
  };

  var root, input, body, status, pf, pfp, lastTrigger, built = false, timer, seq = 0, inerted = [];

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function loadCss() {
    return new Promise(function (res) {
      if (document.getElementById('ss-css')) return res();
      var l = el('link'); l.id = 'ss-css'; l.rel = 'stylesheet'; l.href = '/assets/search.css';
      l.onload = l.onerror = function () { res(); };
      document.head.appendChild(l);
    });
  }

  function loadPagefind() {
    if (pfp) return pfp;
    pfp = import(base + 'pagefind/pagefind.js').then(function (m) {
      pf = m; return pf.options({ excerptLength: 22 });
    }).then(function () { pf.init(); return pf; });
    return pfp;
  }

  function build() {
    built = true;
    root = el('div', 'ss-root'); root.id = 'site-search-root'; root.hidden = true;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', T.title);
    root.innerHTML =
      '<div class="ss-backdrop" data-ss-close></div>' +
      '<div class="ss-panel">' +
      '<form class="ss-form" role="search" action="#" novalidate>' +
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>' +
      '<input class="ss-input" id="ss-input" type="search" name="q" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="' + esc(T.label) + '" placeholder="' + esc(T.ph) + '" aria-controls="ss-body">' +
      '<button type="button" class="ss-close" data-ss-close>' + esc(T.close) + '</button>' +
      '</form>' +
      '<div class="ss-body" id="ss-body"></div>' +
      '<div class="ss-foot"><span class="ss-keys">' + T.keys + '</span><span>ATRICL</span></div>' +
      '<div class="ss-sr" role="status" aria-live="polite" id="ss-status"></div>' +
      '</div>';
    document.body.appendChild(root);
    input = root.querySelector('#ss-input'); body = root.querySelector('#ss-body'); status = root.querySelector('#ss-status');

    root.addEventListener('click', function (e) { if (e.target.closest('[data-ss-close]')) close(); });
    root.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var a = body.querySelector('.ss-link'); if (a) a.click(); });
    input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 120); });
    root.addEventListener('keydown', onKey);
    body.addEventListener('click', function (e) {
      var c = e.target.closest('.ss-chip'); if (!c) return;
      input.value = c.getAttribute('data-q'); input.focus(); run();
    });
    home();
  }

  function focusables() {
    return Array.prototype.filter.call(root.querySelectorAll('input,button,a[href]'), function (n) { return !n.disabled && n.offsetParent !== null; });
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') {                      // focus trap
      var f = focusables(); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      var links = Array.prototype.slice.call(body.querySelectorAll('.ss-link'));
      if (!links.length) return;
      var i = links.indexOf(document.activeElement);
      e.preventDefault();
      if (e.key === 'ArrowDown') links[Math.min(i + 1, links.length - 1)].focus();
      else if (i <= 0) input.focus(); else links[i - 1].focus();
    }
  }

  function home() {
    var h = '<p class="ss-label">' + esc(T.pop) + '</p><ul class="ss-chips">';
    T.chips.forEach(function (c) { h += '<li><button type="button" class="ss-chip" data-q="' + esc(c[0]) + '">' + esc(c[1]) + '</button></li>'; });
    h += '</ul><p class="ss-label">' + esc(T.go) + '</p><ul class="ss-quick">';
    T.quick.forEach(function (q) { h += '<li><a href="' + q[0] + '">' + esc(q[1]) + '</a></li>'; });
    body.innerHTML = h + '</ul>'; status.textContent = '';
  }

  function tagFor(p) {
    var t = T.tags;
    p = p.replace(/^\/hi\//, '/');
    if (p.indexOf('/blog/') === 0) return p === '/blog/' ? t.page : t.blog;
    if (/^\/service-area-/.test(p)) return t.area;
    if (/^\/(brands-|cs-electric|ledure-lighting)/.test(p)) return t.brand;
    if (/^\/products/.test(p)) return t.product;
    if (/^\/faq/.test(p)) return t.faq;
    if (/^\/glossary/.test(p)) return t.glossary;
    return t.page;
  }

  function run() {
    var q = input.value.trim(), my = ++seq;
    if (!q) { home(); return; }
    loadPagefind().then(function () { return pf.search(q); }).then(function (s) {
      if (my !== seq) return null;
      return Promise.all(s.results.slice(0, 8).map(function (r) { return r.data(); }));
    }).then(function (items) {
      if (!items || my !== seq) return;
      if (!items.length) {
        body.innerHTML = '<p class="ss-empty">' + esc(T.none) + ' “' + esc(q) + '”. ' + esc(T.help) + '<a href="' + T.contact + '">' + esc(T.helpLink) + '</a>.</p>';
        status.textContent = T.none + ' ' + q; return;
      }
      var h = '<ul class="ss-list">';
      items.forEach(function (d) {
        var p = (d.meta && d.meta.path) || d.url.replace(/\.html$/, '');
        var title = (d.meta && d.meta.title) || p;
        h += '<li><a class="ss-link" href="' + esc(p) + '"><span class="ss-title"><span>' + esc(title) + '</span><span class="ss-tag">' + esc(tagFor(p)) + '</span></span>' +
          '<p class="ss-snip">' + d.excerpt + '</p><p class="ss-url">atricl.com' + esc(p === '/' ? '' : p) + '</p></a></li>';
      });
      body.innerHTML = h + '</ul>'; body.scrollTop = 0;
      status.textContent = T.count(items.length);
    }).catch(function () {
      if (my === seq) body.innerHTML = '<p class="ss-empty">' + esc(T.err) + '</p>';
    });
  }

  function setInert(on) {
    if (on) {
      Array.prototype.forEach.call(document.body.children, function (n) {
        if (n === root || n.tagName === 'SCRIPT' || n.hasAttribute('inert')) return;
        n.setAttribute('inert', ''); inerted.push(n);
      });
    } else { inerted.forEach(function (n) { n.removeAttribute('inert'); }); inerted = []; }
  }

  function open() {
    if (root && !root.hidden) { input.focus(); return; }
    lastTrigger = document.activeElement;
    loadCss().then(function () {
      if (!built) build();
      root.hidden = false;
      document.documentElement.style.overflow = 'hidden';
      setInert(true);
      var b = document.getElementById('site-search-btn'); if (b) b.setAttribute('aria-expanded', 'true');
      input.focus(); input.select();
      loadPagefind().catch(function () {});           // warm the index while the user types
    });
  }

  function close() {
    if (!root || root.hidden) return;
    root.hidden = true; setInert(false);
    document.documentElement.style.overflow = '';
    var b = document.getElementById('site-search-btn'); if (b) b.setAttribute('aria-expanded', 'false');
    if (lastTrigger && lastTrigger !== document.body && lastTrigger.focus && document.contains(lastTrigger)) lastTrigger.focus(); else if (b) b.focus();
  }

  window.atriclSearch = { open: open, close: close };
})();
