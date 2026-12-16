/* shop.js: the InnerVerse Shop (/shop and /shop/<product>), rebuilt 2026-12-16. build/shop.py writes the pages.
   - The cart lives in this browser (localStorage) and opens as a drawer from the header's bag.
   - Check out makes a Fourthwall cart through the Storefront API and sends the visitor to
     shop.innerversepodcast.com/checkout, where payment, shipping and tax happen.
   - Prices and sold-out sizes are asked of the API again, so a change made in Fourthwall since the
     last build shows right away.
   - On a product page: color and size, the pictures for the chosen color, quantity, add to cart. */
(function () {
  'use strict';
  var cfgEl = document.getElementById('ivs-config');
  if (!cfgEl) return;
  var C = {};
  try { C = JSON.parse(cfgEl.textContent); } catch (e) { return; }
  var KEY = 'ivs-cart-v2';
  var $ = function (id) { return document.getElementById(id); };

  function money(v) {
    v = Number(v) || 0;
    return '$' + (Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : v.toFixed(2));
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function api(path, opts) {
    if (!C.token) return Promise.reject(new Error('no key'));
    var u = C.api + path + (path.indexOf('?') < 0 ? '?' : '&') + 'storefront_token=' + encodeURIComponent(C.token) + '&currency=' + C.currency;
    return fetch(u, opts).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  }
  function kind(v) { return v && typeof v === 'object' ? v.type : v; }
  function inStock(st) { st = st || {}; return kind(st) !== 'LIMITED' || (st.inStock || 0) > 0; }
  /* Our own copy of a picture at a width, or Fourthwall's address when the build had none. */
  function picSrc(key, orig, w) {
    if (!key) return orig;
    var ws = C.widths || [240, 480, 800, 1200], pick = ws[ws.length - 1];
    for (var i = 0; i < ws.length; i++) { if (ws[i] >= w) { pick = ws[i]; break; } }
    return C.pics + key + '-' + pick + '.webp';
  }
  function picSet(key, upto) {
    if (!key) return '';
    return (C.widths || []).filter(function (w) { return !upto || w <= upto; }).map(function (w) { return C.pics + key + '-' + w + '.webp ' + w + 'w'; }).join(', ');
  }

  /* ---------------- the cart ---------------- */
  var cart = { items: [] };
  try { var saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved && saved.items) cart = saved; } catch (e) {}
  cart.items = (cart.items || []).filter(function (i) { return i && i.v && i.q > 0; });
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }
  function count() { return cart.items.reduce(function (n, i) { return n + i.q; }, 0); }
  function total() { return cart.items.reduce(function (n, i) { return n + i.q * (Number(i.p) || 0); }, 0); }

  var bag = $('iv-nav-bag'), bagN = $('iv-nav-bag-n');
  function paintBag() {
    var n = count();
    if (bagN) { bagN.textContent = n > 99 ? '99+' : String(n); bagN.hidden = !n; }
    if (bag) bag.setAttribute('aria-label', n ? 'Cart, ' + n + (n === 1 ? ' item' : ' items') : 'Cart, empty');
  }

  var drawer = $('ivs-drawer'), lines = $('ivs-lines'), added = $('ivs-added'), sub = $('ivs-subtotal');
  var checkout = $('ivs-checkout'), err = $('ivs-error'), lastFocus = null;

  function lineHtml(i, k) {
    var href = C.shop + '/' + encodeURIComponent(i.s || '');
    return '<li class="ivs-line" data-k="' + k + '">'
      + '<a class="ivs-line-pic" href="' + esc(href) + '" tabindex="-1" aria-hidden="true">' + (i.img ? '<img src="' + esc(i.img) + '" alt="" loading="lazy">' : '') + '</a>'
      + '<a class="ivs-line-name" href="' + esc(href) + '">' + esc(i.n) + '</a>'
      + '<span class="ivs-line-price">' + money(i.p * i.q) + '</span>'
      + (i.o ? '<span class="ivs-line-opt">' + esc(i.o) + '</span>' : '')
      + '<div class="ivs-line-acts"><div class="ivs-qty" role="group" aria-label="Quantity of ' + esc(i.n) + '">'
      + '<button type="button" class="ivs-qty-btn" data-d="-1" aria-label="One fewer"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"></path></svg></button>'
      + '<input class="ivs-qty-n" type="number" min="1" max="20" inputmode="numeric" value="' + i.q + '" aria-label="Quantity">'
      + '<button type="button" class="ivs-qty-btn" data-d="1" aria-label="One more"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M12 5v14"></path></svg></button>'
      + '</div><button type="button" class="ivs-remove">Remove</button></div></li>';
  }
  function paintCart() {
    paintBag();
    if (!drawer) return;
    drawer.classList.toggle('is-empty', !cart.items.length);
    if (lines) lines.innerHTML = cart.items.map(lineHtml).join('') + alsoHtml();
    if (sub) sub.textContent = money(total());
  }
  function setQty(k, q) {
    var it = cart.items[k];
    if (!it) return;
    q = Math.max(0, Math.min(20, Math.round(q) || 0));
    if (!q) cart.items.splice(k, 1); else it.q = q;
    save(); paintCart();
  }
  if (lines) {
    lines.addEventListener('click', function (e) {
      var li = e.target.closest('.ivs-line'); if (!li) return;
      var k = +li.getAttribute('data-k'), b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('ivs-remove')) { setQty(k, 0); if (added) added.textContent = ''; }
      else if (b.hasAttribute('data-d')) setQty(k, cart.items[k].q + (+b.getAttribute('data-d')));
    });
    lines.addEventListener('change', function (e) {
      if (!e.target.classList.contains('ivs-qty-n')) return;
      var li = e.target.closest('.ivs-line'); setQty(+li.getAttribute('data-k'), +e.target.value);
    });
  }

  /* Under the cart's lines: three more things to look at. Same brand as the newest line first, then a
     kind of thing not in the cart yet (a hoodie in the cart brings up a hat and a mug). */
  var ALSO = [];
  try { ALSO = JSON.parse(($('ivs-also-data') || {}).textContent || '[]'); } catch (e) {}
  var COMMON = ['innerverse', 'inner', 'whirled', 'women', 'womens', 'black', 'ceramic', 'interior', 'classic', 'relaxed'];
  function words(n) {
    return String(n || '').toLowerCase().split(/[^a-z]+/).filter(function (w) { return w.length > 4 && COMMON.indexOf(w) < 0; });
  }
  function alsoHtml() {
    if (!cart.items.length || !ALSO.length) return '';
    var inCart = {}, groups = {}, by = {};
    ALSO.forEach(function (a) { by[a.s] = a; });
    cart.items.forEach(function (i) { inCart[i.s] = 1; if (by[i.s]) groups[by[i.s].g] = 1; });
    var last = by[cart.items[0].s] || {};
    var lastWords = words(last.n);
    var left = ALSO.filter(function (a) { return !inCart[a.s]; }).map(function (a, n) {
      var shared = words(a.n).some(function (w) { return lastWords.indexOf(w) >= 0; });
      return { a: a, base: (a.b === last.b ? 4 : 0) + (groups[a.g] ? 0 : 2) + (shared ? 1.5 : 0) - n / 100 };
    });
    /* one at a time, so two of the same kind (two mugs) only come up when nothing else fits */
    var picks = [], used = {};
    while (picks.length < 3 && left.length) {
      left.sort(function (x, y) { return (y.base - (used[y.a.g] || 0) * 3) - (x.base - (used[x.a.g] || 0) * 3); });
      var x = left.shift();
      picks.push(x); used[x.a.g] = (used[x.a.g] || 0) + 1;
    }
    if (!picks.length) return '';
    return '<li class="ivs-also"><p class="ivs-also-h">You might also like</p><ul class="ivs-also-list">'
      + picks.map(function (x) {
        var a = x.a, href = C.shop + '/' + encodeURIComponent(a.s);
        return '<li><a class="ivs-also-item" href="' + esc(href) + '"><span class="ivs-also-pic">'
          + (a.k || a.o ? '<img src="' + esc(picSrc(a.k, a.o, 240)) + '"' + (a.k ? ' srcset="' + esc(picSet(a.k, 480)) + '" sizes="120px"' : '') + ' alt="" loading="lazy">' : '')
          + '</span><span class="ivs-also-name">' + esc(a.n) + '</span><span class="ivs-also-price">' + esc(a.p) + '</span></a></li>';
      }).join('') + '</ul></li>';
  }
  /* Keep shopping: on the list, just close the cart; elsewhere, go to the list. */
  if (drawer) drawer.addEventListener('click', function (e) {
    var k = e.target.closest('[data-keep]');
    if (k && $('ivs-grid')) { e.preventDefault(); closeCart(); }
  });

  function lockPage(on) {
    /* no jump when the page's scrollbar goes away under the open cart */
    var root = document.documentElement, nav = document.getElementById('iv-nav');
    var gap = on ? Math.max(0, window.innerWidth - root.clientWidth) : 0;
    root.classList.toggle('ivs-locked', on);
    document.body.style.paddingRight = gap ? gap + 'px' : '';
    if (nav) nav.style.paddingRight = gap ? gap + 'px' : '';
  }
  function openCart(note) {
    if (!drawer) return;
    if (added) added.textContent = note || '';
    if (err) err.textContent = '';
    paintCart();
    lastFocus = document.activeElement;
    if (drawer.hidden) lockPage(true);
    drawer.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { drawer.classList.add('is-open'); }); });
    var panel = drawer.querySelector('.ivs-panel');
    if (panel) panel.focus({ preventScroll: true });
  }
  function closeCart() {
    if (!drawer || drawer.hidden) return;
    drawer.classList.remove('is-open');
    lockPage(false);
    setTimeout(function () { if (!drawer.classList.contains('is-open')) drawer.hidden = true; }, 320);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  if (drawer) {
    drawer.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeCart(); });
    document.addEventListener('keydown', function (e) {
      if (drawer.hidden) return;
      if (e.key === 'Escape') { closeCart(); return; }
      if (e.key !== 'Tab') return;
      /* keep the keyboard inside the open cart */
      var f = [].filter.call(drawer.querySelectorAll('a[href],button:not([disabled]),input'), function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && (document.activeElement === f[0] || !drawer.contains(document.activeElement))) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
  }
  if (bag) bag.addEventListener('click', function (e) { if (drawer) { e.preventDefault(); openCart(); } });

  if (checkout) {
    checkout.addEventListener('click', function () {
      if (!cart.items.length) return;
      checkout.disabled = true;
      checkout.textContent = 'Opening checkout…';
      if (err) err.textContent = '';
      api('/carts', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: cart.items.map(function (i) { return { variantId: i.v, quantity: i.q }; }) }) })
        .then(function (c) {
          if (!c || !c.id) throw new Error('no cart');
          location.href = 'https://' + C.domain + '/checkout/?cartCurrency=' + C.currency + '&cartId=' + encodeURIComponent(c.id);
        })['catch'](function () {
          checkout.disabled = false;
          checkout.textContent = 'Check out';
          if (err) err.textContent = 'Checkout did not open. Please try again in a moment. If it keeps happening, a size in your cart may have sold out.';
        });
    });
    /* back from checkout with the browser's back button: the button works again */
    window.addEventListener('pageshow', function () { checkout.disabled = false; checkout.textContent = 'Check out'; });
  }
  window.addEventListener('storage', function (e) {
    if (e.key !== KEY) return;
    try { cart = JSON.parse(e.newValue || '{"items":[]}'); } catch (x) { cart = { items: [] }; }
    paintCart();
  });
  paintCart();

  /* ---------------- the list ---------------- */
  var grid = $('ivs-grid');
  var pills = document.querySelectorAll('.ivs-pill');
  var tabs = document.querySelectorAll('.ivs-tab');
  /* Two filters work together: the brand tabs (InnerVerse, Inner Whirled) and the type pills. */
  var pick = { brand: 'all', group: 'all' };
  function press(list, attr, v) {
    [].forEach.call(list, function (b) { var on = b.getAttribute(attr) === v; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  function showGroup() {
    if (!grid) return;
    var cards = [].slice.call(grid.children);
    function inBrand(li) { return pick.brand === 'all' || li.getAttribute('data-brand') === pick.brand; }
    /* A type the chosen brand has nothing in steps aside, so no pill leads to an empty page. */
    [].forEach.call(pills, function (p) {
      var g = p.getAttribute('data-group');
      p.hidden = g !== 'all' && !cards.some(function (li) { return inBrand(li) && li.getAttribute('data-group') === g; });
      if (p.hidden && g === pick.group) pick.group = 'all';
    });
    press(tabs, 'data-brand', pick.brand);
    press(pills, 'data-group', pick.group);
    var shown = 0;
    cards.forEach(function (li) {
      var hide = !inBrand(li) || (pick.group !== 'all' && li.getAttribute('data-group') !== pick.group);
      li.hidden = hide; if (!hide) shown++;
    });
    var none = $('ivs-none'); if (none) none.hidden = !!shown;
    try {
      var u = new URL(location.href);
      if (pick.brand === 'all') u.searchParams['delete']('brand'); else u.searchParams.set('brand', pick.brand);
      if (pick.group === 'all') u.searchParams['delete']('type'); else u.searchParams.set('type', pick.group);
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }
  if (grid && (pills.length || tabs.length)) {
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-group],[data-brand]');
      if (!b || b.tagName !== 'BUTTON') return;
      if (b.classList.contains('ivs-link')) { pick.brand = 'all'; pick.group = 'all'; }  /* "Show everything" */
      else if (b.hasAttribute('data-brand')) pick.brand = b.getAttribute('data-brand');
      else pick.group = b.getAttribute('data-group');
      showGroup();
    });
    var q = new URLSearchParams(location.search);
    var wb = q.get('brand'), wt = q.get('type');
    if (wb && document.querySelector('.ivs-tab[data-brand="' + wb + '"]')) pick.brand = wb;
    if (wt && document.querySelector('.ivs-pill[data-group="' + wt + '"]')) pick.group = wt;
    if (pick.brand !== 'all' || pick.group !== 'all') showGroup();
    var tabRow = document.querySelector('.ivs-tabs');
    if (tabRow) requestAnimationFrame(function () { requestAnimationFrame(function () { tabRow.classList.add('is-ready'); }); });
  }
  /* What Fourthwall says now: the lowest price, a product that sold out. A product missing from
     this answer keeps its card: Fourthwall's answers can be minutes out of date (on 2026-12-16 some
     left out a product just made public), and the next build drops a product that was taken down. */
  function refreshCards(list) {
    var by = {};
    list.forEach(function (p) { by[p.slug] = p; });
    [].forEach.call(document.querySelectorAll('.ivs-card[data-slug]'), function (li) {
      var p = by[li.getAttribute('data-slug')];
      if (!p) return;
      var vs = (p.variants || []), prices = vs.map(function (v) { return Number((v.unitPrice || {}).value) || 0; }).filter(Boolean);
      if (prices.length) {
        var lo = Math.min.apply(null, prices), hi = Math.max.apply(null, prices);
        var el = li.querySelector('[data-price]'); if (el) el.textContent = (hi - lo < 0.005 ? '' : 'From ') + money(lo);
      }
      var avail = kind(p.state) === 'AVAILABLE' && vs.some(function (v) { return inStock(v.stock); });
      var pic = li.querySelector('.ivs-pic'), flag = li.querySelector('.ivs-flag');
      if (!avail && pic && !flag) pic.insertAdjacentHTML('beforeend', '<span class="ivs-flag">Sold out</span>');
      if (avail && flag) flag.remove();
    });
  }
  if (document.querySelector('.ivs-card[data-slug]')) {
    api('/collections/all/products?size=50').then(function (d) {
      var list = (d && d.results) || [];
      if (list.length) refreshCards(list.filter(function (p) { return kind(p.access) == null || kind(p.access) === 'PUBLIC'; }));
    })['catch'](function () {});
  }

  /* ---------------- a product ---------------- */
  var dataEl = $('ivs-product');
  if (!dataEl) return;
  var P;
  try { P = JSON.parse(dataEl.textContent); } catch (e) { return; }
  var V = P.variants || [];
  var colors = [], sizes = [];
  V.forEach(function (v) {
    if (v.color && colors.indexOf(v.color) < 0) colors.push(v.color);
    if (v.size && sizes.indexOf(v.size) < 0) sizes.push(v.size);
  });
  var state = { color: colors[0] || '', size: sizes.length === 1 ? sizes[0] : '' };
  /* open on the first color that has anything in stock */
  for (var ci = 0; ci < colors.length; ci++) { if (V.some(function (v) { return v.color === colors[ci] && v.stock; })) { state.color = colors[ci]; break; } }

  function variant(color, size) {
    for (var i = 0; i < V.length; i++) {
      var v = V[i];
      if ((!colors.length || v.color === color) && (!sizes.length || v.size === size)) return v;
    }
    return null;
  }
  function picsFor(color) {
    for (var i = 0; i < V.length; i++) { if (V[i].color === color && V[i].imgs && V[i].imgs.length) return V[i].imgs; }
    return P.images.map(function (_, n) { return n; });
  }

  /* --- the pictures --- */
  var track = $('ivs-track'), thumbs = $('ivs-thumbs'), countEl = $('ivs-count'), prev = $('ivs-prev'), next = $('ivs-next');
  var shownPics = picsFor(colors[0] || ''), at = 0;  /* what the page was built with */
  function imgTag(n, w, upto, sizesAttr, eager) {
    var key = P.keys[n] || '', orig = P.images[n], set = picSet(key, upto);
    return '<img src="' + esc(picSrc(key, orig, w)) + '"' + (set && sizesAttr ? ' srcset="' + esc(set) + '" sizes="' + sizesAttr + '"' : '')
      + ' alt="" width="1536" height="2048"' + (eager ? '' : ' loading="lazy"') + ' decoding="async">';
  }
  function paintPics() {
    if (!track) return;
    track.innerHTML = shownPics.map(function (n, k) {
      return '<li class="ivs-slide" data-n="' + n + '">' + imgTag(n, 800, null, '(max-width: 900px) 100vw, 560px', k === 0) + '</li>';
    }).join('');
    var first = track.querySelector('img'); if (first) first.alt = P.name + (state.color ? ', ' + state.color : '');
    if (thumbs) thumbs.innerHTML = shownPics.length > 1 ? shownPics.map(function (n, k) {
      return '<li><button type="button" class="ivs-thumb" data-k="' + k + '" aria-label="Picture ' + (k + 1) + '">' + imgTag(n, 240, 240, '', false) + '</button></li>';
    }).join('') : '';
    if (thumbs) thumbs.hidden = shownPics.length < 2;
    track.scrollLeft = 0;
    at = 0;
    paintAt();
  }
  function paintAt() {
    if (countEl) { countEl.textContent = (at + 1) + ' / ' + shownPics.length; countEl.hidden = shownPics.length < 2; }
    if (prev) prev.disabled = at <= 0;
    if (next) next.disabled = at >= shownPics.length - 1;
    if (prev && next) prev.hidden = next.hidden = shownPics.length < 2;
    if (thumbs) [].forEach.call(thumbs.querySelectorAll('.ivs-thumb'), function (b, k) {
      var on = k === at; b.classList.toggle('is-on', on);
      if (on) { b.setAttribute('aria-current', 'true'); var r = b.parentNode; if (r.scrollIntoView && thumbs.scrollWidth > thumbs.clientWidth) thumbs.scrollTo({ left: r.offsetLeft - thumbs.clientWidth / 2 + r.offsetWidth / 2, behavior: 'smooth' }); }
      else b.removeAttribute('aria-current');
    });
  }
  function go(k) {
    if (!track) return;
    k = Math.max(0, Math.min(shownPics.length - 1, k));
    track.scrollTo({ left: k * track.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  if (track) {
    var ticking = false;
    track.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var k = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
        if (k !== at) { at = k; paintAt(); }
      });
    }, { passive: true });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
    });
  }
  if (prev) prev.addEventListener('click', function () { go(at - 1); });
  if (next) next.addEventListener('click', function () { go(at + 1); });
  if (thumbs) thumbs.addEventListener('click', function (e) { var b = e.target.closest('.ivs-thumb'); if (b) go(+b.getAttribute('data-k')); });
  window.addEventListener('resize', function () { if (track) track.scrollLeft = at * track.clientWidth; });

  /* --- color, size, price --- */
  var priceEl = $('ivs-price'), addBtn = $('ivs-add'), hint = $('ivs-hint'), qEl = $('ivs-q');
  var colorName = $('ivs-color-name'), sizeName = $('ivs-size-name'), sizesBox = $('ivs-sizes');
  function priceText() {
    var v = state.size || !sizes.length ? variant(state.color, state.size) : null;
    if (v) return money(v.price) + (v.was && Number(v.was) > Number(v.price) ? ' <s>' + money(v.was) + '</s>' : '');
    var ps = V.filter(function (x) { return !colors.length || x.color === state.color; }).map(function (x) { return Number(x.price) || 0; }).filter(Boolean);
    if (!ps.length) return '';
    var lo = Math.min.apply(null, ps), hi = Math.max.apply(null, ps);
    return (hi - lo < 0.005 ? '' : 'From ') + money(lo);
  }
  function paintOptions() {
    [].forEach.call(document.querySelectorAll('.ivs-swatch'), function (b) {
      var c = b.getAttribute('data-color'), on = c === state.color;
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('is-out', !V.some(function (v) { return v.color === c && v.stock; }));
    });
    if (colorName) colorName.textContent = state.color;
    [].forEach.call(document.querySelectorAll('.ivs-size'), function (b) {
      var s = b.getAttribute('data-size'), v = variant(state.color, s), out = !v || !v.stock, on = s === state.size;
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('is-out', out); b.setAttribute('aria-disabled', out ? 'true' : 'false');
      b.title = out ? s + ' is sold out in ' + (state.color || 'this style') : '';
    });
    if (sizeName) sizeName.textContent = sizes.length > 1 ? state.size : '';
    if (priceEl) priceEl.innerHTML = priceText();
    paintFit();
    var v = (state.size || sizes.length < 2) ? variant(state.color, state.size) : null;
    if (addBtn) {
      var gone = P.state !== 'AVAILABLE' || !V.some(function (x) { return x.stock; });
      if (gone) { addBtn.disabled = true; addBtn.textContent = 'Sold out'; }
      else if (sizes.length > 1 && !state.size) { addBtn.disabled = false; addBtn.textContent = 'Choose a size'; }
      else if (!v || !v.stock) { addBtn.disabled = true; addBtn.textContent = 'Sold out in this ' + (sizes.length > 1 ? 'size' : 'color'); }
      else { addBtn.disabled = false; addBtn.textContent = 'Add to cart'; }
    }
  }
  document.addEventListener('click', function (e) {
    var sw = e.target.closest('.ivs-swatch');
    if (sw) {
      var c = sw.getAttribute('data-color');
      if (c === state.color) return;
      state.color = c;
      var v = variant(c, state.size);
      if (state.size && (!v || !v.stock)) state.size = '';
      if (hint) hint.textContent = '';
      var nextPics = picsFor(c);
      if (nextPics.join() !== shownPics.join()) { shownPics = nextPics; paintPics(); }
      paintOptions();
      return;
    }
    var sz = e.target.closest('.ivs-size');
    if (sz) {
      if (sz.getAttribute('aria-disabled') === 'true') { if (hint) hint.textContent = sz.title; return; }
      state.size = sz.getAttribute('data-size');
      if (hint) hint.textContent = '';
      paintOptions();
      return;
    }
    var open = e.target.closest('[data-open]');
    if (open) {
      var d = $(open.getAttribute('data-open'));
      if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }
  });
  function qty() { return Math.max(1, Math.min(20, Math.round(+((qEl || {}).value)) || 1)); }
  if ($('ivs-minus')) $('ivs-minus').addEventListener('click', function () { qEl.value = Math.max(1, qty() - 1); });
  if ($('ivs-plus')) $('ivs-plus').addEventListener('click', function () { qEl.value = Math.min(20, qty() + 1); });
  if (qEl) qEl.addEventListener('change', function () { qEl.value = qty(); });

  if (addBtn) addBtn.addEventListener('click', function () {
    if (sizes.length > 1 && !state.size) {
      if (hint) hint.textContent = 'Pick a size first';
      if (sizesBox) {
        sizesBox.classList.remove('ivs-nudge'); void sizesBox.offsetWidth; sizesBox.classList.add('ivs-nudge');
        var firstOk = sizesBox.querySelector('.ivs-size[aria-disabled="false"]'); if (firstOk) firstOk.focus();
      }
      return;
    }
    var v = variant(state.color, state.size);
    if (!v || !v.stock) return;
    var q = qty(), n0 = (picsFor(state.color)[0]);
    var opt = [colors.length > 1 ? state.color : '', sizes.length > 1 ? state.size : ''].filter(Boolean).join(', ');
    var found = null;
    cart.items.forEach(function (i) { if (i.v === v.id) found = i; });
    if (found) found.q = Math.min(20, found.q + q);
    else cart.items.unshift({ v: v.id, q: q, s: P.slug, n: P.name, o: opt, p: Number(v.price) || 0,
      img: n0 != null ? picSrc(P.keys[n0], P.images[n0], 240) : '' });
    save();
    openCart((q > 1 ? 'Added ' + q + ' to your cart: ' : 'Added to your cart: ') + P.name + (opt ? ' (' + opt + ')' : ''));
    if (qEl) qEl.value = 1;
  });

  /* What Fourthwall says now about this product's prices and stock. */
  api('/products/' + encodeURIComponent(P.slug)).then(function (p) {
    if (!p || !p.variants) return;
    var by = {};
    p.variants.forEach(function (v) { by[v.id] = v; });
    V.forEach(function (v) {
      var live = by[v.id];
      if (!live) { v.stock = false; return; }
      if (live.unitPrice && live.unitPrice.value) v.price = live.unitPrice.value;
      v.was = live.compareAtPrice ? live.compareAtPrice.value : null;
      v.stock = inStock(live.stock);
    });
    if (p.state) P.state = kind(p.state) || P.state;
    var v = variant(state.color, state.size);
    if (state.size && (!v || !v.stock)) state.size = '';
    paintOptions();
  })['catch'](function () {});

  /* --- the size chart: inches or cm, the chosen size's row, and its numbers under the sizes --- */
  var chartEl = document.querySelector('.ivs-chart'), fitEl = $('ivs-size-fit'), unit = 'in';
  try { if (localStorage.getItem('ivs-unit') === 'cm') unit = 'cm'; } catch (e) {}
  var NAMES = { chest: 'chest', length: 'length', sleeve: 'sleeve', waist: 'waist', hips: 'hips' };
  function paintFit() {
    if (!chartEl) return;
    chartEl.setAttribute('data-unit', unit);
    [].forEach.call(document.querySelectorAll('.ivs-unit'), function (b) {
      var on = b.getAttribute('data-unit') === unit; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var row = null;
    [].forEach.call(chartEl.querySelectorAll('tbody tr'), function (tr) {
      var on = !!state.size && tr.getAttribute('data-size') === state.size; tr.classList.toggle('is-on', on); if (on) row = tr;
    });
    if (!fitEl) return;
    if (!row) { fitEl.hidden = true; fitEl.textContent = ''; return; }
    var parts = [].map.call(row.querySelectorAll('td'), function (td) {
      var k = td.getAttribute('data-k'), v = td.querySelector('.ivs-' + unit).textContent + ' ' + unit;
      return (NAMES[k] || k) + ' ' + v + (k === 'chest' ? ' across' : '');
    });
    fitEl.textContent = 'Size ' + state.size + ': ' + parts.join(', ') + '.';
    fitEl.hidden = false;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.ivs-unit');
    if (b) {
      unit = b.getAttribute('data-unit') === 'cm' ? 'cm' : 'in';
      try { localStorage.setItem('ivs-unit', unit); } catch (e2) {}
      paintFit();
      return;
    }
    /* a row of the chart picks that size */
    var tr = chartEl && e.target.closest('.ivs-chart tbody tr');
    if (tr) {
      var btn = document.querySelector('.ivs-size[data-size="' + tr.getAttribute('data-size') + '"]');
      if (btn && btn.getAttribute('aria-disabled') !== 'true') btn.click();
    }
  });

  if (picsFor(state.color).join() !== shownPics.join()) { shownPics = picsFor(state.color); paintPics(); } else paintAt();
  paintOptions();
})();
