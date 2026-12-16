/* shop.js: the shop (/shop and /shop/<slug>), 2026-12-16. See build/shop.py.
   The pages are built with every product in the HTML. This script:
   - asks Fourthwall's Storefront API for the live products, so a price or a sold-out size is current;
   - on a product page, works the colour and size choosers, the pictures and Add to cart;
   - keeps the cart in this browser (localStorage), shows it in a drawer, and at checkout makes a
     Fourthwall cart through the API and sends the visitor to shop.innerversepodcast.com/checkout.
   If the API cannot be reached, checkout still works through Fourthwall's own
   /cart/checkout?products=<variant>:<qty> address. */
(function () {
  'use strict';
  var root = document.getElementById('iv-shop');
  var dataEl = document.getElementById('ivs-data');
  if (!root || !dataEl) return;
  var D = {};
  try { D = JSON.parse(dataEl.textContent); } catch (e) { return; }
  var KEY = 'ivs-cart-v1';
  var CUR = D.currency || 'USD';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+[–—]\s+/g, ': ').replace(/[–—]/g, ', '); }
  function money(v) { v = Number(v) || 0; return Math.abs(v - Math.round(v)) < 0.005 ? '$' + Math.round(v) : '$' + v.toFixed(2); }
  function api(path, opts) {
    var u = D.api + path + (path.indexOf('?') < 0 ? '?' : '&') + 'storefront_token=' + encodeURIComponent(D.token) + '&currency=' + CUR;
    return fetch(u, opts).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  }
  function slimLive(p) {
    // The same shape build/shop.py writes, from a live Storefront API product.
    var seen = {}, imgs = [];
    (p.images || []).concat.apply(p.images || [], (p.variants || []).map(function (v) { return v.images || []; })).forEach(function (i) {
      if (i && i.url && !seen[i.url]) { seen[i.url] = 1; imgs.push({ url: i.url, t: i.transformedUrl || i.url }); }
    });
    return {
      id: p.id, slug: p.slug, name: clean(p.name), state: p.state || 'AVAILABLE', images: imgs,
      variants: (p.variants || []).map(function (v) {
        var a = v.attributes || {}, st = v.stock || {};
        return { id: v.id, price: (v.unitPrice || {}).value, was: (v.compareAtPrice || {}).value,
          color: (a.color || {}).name || '', swatch: (a.color || {}).swatch || '', size: (a.size || {}).name || '',
          stock: st.type !== 'LIMITED' || (st.inStock || 0) > 0,
          images: (v.images || []).map(function (i) { return i.url; }) };
      })
    };
  }
  function priceLabel(p) {
    var vals = (p.variants || []).map(function (v) { return Number(v.price) || 0; }).filter(function (x) { return x > 0; });
    if (!vals.length) return '';
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    return hi - lo < 0.005 ? money(lo) : 'From ' + money(lo);
  }
  function anyStock(p) { return p.state === 'AVAILABLE' && (p.variants || []).some(function (v) { return v.stock; }); }

  /* ---------------- the cart (this browser) ---------------- */
  function load() { try { var c = JSON.parse(localStorage.getItem(KEY) || '{}'); return Array.isArray(c.items) ? c : { items: [] }; } catch (e) { return { items: [] }; } }
  function save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* private mode: the cart lasts this page */ } }
  var cart = load();
  var btn = document.getElementById('ivs-cart-btn');
  var badge = document.getElementById('ivs-cart-n');
  var drawer = document.getElementById('ivs-drawer');
  var body = document.getElementById('ivs-drawer-body');
  var foot = document.getElementById('ivs-drawer-foot');
  var sub = document.getElementById('ivs-sub');
  var checkout = document.getElementById('ivs-checkout');
  var lastFocus = null;

  function count() { return cart.items.reduce(function (n, i) { return n + i.q; }, 0); }
  function paint() {
    var n = count();
    if (badge) { badge.textContent = n; badge.hidden = !n; }
    if (btn) btn.setAttribute('aria-label', n ? 'Cart, ' + n + (n === 1 ? ' item' : ' items') : 'Cart, empty');
    if (!body) return;
    if (!cart.items.length) {
      body.innerHTML = '<div class="ivs-empty"><p>Your cart is empty.</p><a class="ivm-btn ivm-btn-secondary" href="' + esc((window.IV_BASE || '') + '/shop') + '">Browse the shop</a></div>';
      foot.hidden = true;
      return;
    }
    body.innerHTML = cart.items.map(function (i, k) {
      var opts = [i.color, i.size].filter(function (x) { return x && x !== 'All-Over Print' && x !== 'One size'; }).join(' / ');
      return '<div class="ivs-line" data-k="' + k + '">' +
        '<a class="ivs-line-pic" href="' + esc((window.IV_BASE || '') + '/shop/' + i.slug) + '">' + (i.img ? '<img src="' + esc(i.img) + '" alt="" width="80" height="80" loading="lazy">' : '') + '</a>' +
        '<div class="ivs-line-text"><a class="ivs-line-name" href="' + esc((window.IV_BASE || '') + '/shop/' + i.slug) + '">' + esc(i.name) + '</a>' +
        (opts ? '<span class="ivs-line-opts">' + esc(opts) + '</span>' : '') +
        '<div class="ivs-line-row"><div class="ivs-qty ivs-qty-sm"><button type="button" data-d="-1" aria-label="One fewer">&minus;</button><span>' + i.q + '</span><button type="button" data-d="1" aria-label="One more">+</button></div>' +
        '<button type="button" class="ivs-line-rm" data-rm>Remove</button></div></div>' +
        '<span class="ivs-line-price">' + money(i.price * i.q) + '</span></div>';
    }).join('');
    sub.textContent = money(cart.items.reduce(function (s, i) { return s + i.price * i.q; }, 0));
    foot.hidden = false;
  }
  function open() {
    if (!drawer) return;
    lastFocus = document.activeElement;
    drawer.hidden = false;
    document.documentElement.classList.add('ivs-locked');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(function () { drawer.classList.add('on'); var x = drawer.querySelector('.ivs-x'); if (x) x.focus(); });
  }
  function close() {
    if (!drawer || drawer.hidden) return;
    drawer.classList.remove('on');
    document.documentElement.classList.remove('ivs-locked');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    setTimeout(function () { drawer.hidden = true; }, 220);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function add(item) {
    var have = cart.items.filter(function (i) { return i.v === item.v; })[0];
    if (have) have.q = Math.min(have.q + item.q, 99);
    else cart.items.push(item);
    save(cart); paint();
  }
  if (btn) btn.addEventListener('click', open);
  if (drawer) {
    drawer.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) { close(); return; }
      var line = e.target.closest('.ivs-line');
      if (!line) return;
      var k = +line.getAttribute('data-k'), it = cart.items[k];
      if (!it) return;
      var d = e.target.closest('[data-d]');
      if (d) { it.q += +d.getAttribute('data-d'); if (it.q < 1) cart.items.splice(k, 1); }
      else if (e.target.closest('[data-rm]')) cart.items.splice(k, 1);
      else return;
      save(cart); paint();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }
  // Another tab changed the cart.
  window.addEventListener('storage', function (e) { if (e.key === KEY) { cart = load(); paint(); } });

  function directUrl() {
    return 'https://' + D.domain + '/cart/checkout?products=' + cart.items.map(function (i) { return i.v + ':' + i.q; }).join(',');
  }
  if (checkout) checkout.addEventListener('click', function () {
    if (!cart.items.length) return;
    checkout.disabled = true;
    checkout.textContent = 'Opening checkout…';
    var go = function (u) { window.location.href = u; };
    if (!D.token) { go(directUrl()); return; }
    api('/carts', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: cart.items.map(function (i) { return { variantId: i.v, quantity: i.q }; }) }) })
      .then(function (c) {
        if (!c || !c.id) throw new Error('no cart');
        go('https://' + D.domain + '/checkout/?cartCurrency=' + CUR + '&cartId=' + encodeURIComponent(c.id));
      })
      .catch(function () { go(directUrl()); });
  });
  // Back from checkout with the browser's back button: the button works again.
  window.addEventListener('pageshow', function () { if (checkout) { checkout.disabled = false; checkout.textContent = 'Check out'; } });
  paint();

  /* ---------------- the list page ---------------- */
  if (D.view === 'list') {
    var pills = root.querySelectorAll('.ivs-pill');
    var cards = root.querySelectorAll('.ivs-card');
    Array.prototype.forEach.call(pills, function (b) {
      b.addEventListener('click', function () {
        var g = b.getAttribute('data-g');
        Array.prototype.forEach.call(pills, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        Array.prototype.forEach.call(cards, function (c) { c.hidden = !!g && c.getAttribute('data-group') !== g; });
      });
    });
    if (D.token) api('/collections/all/products?size=50').then(function (d) {
      var live = {};
      (d.results || []).forEach(function (p) { live[p.slug] = slimLive(p); });
      Array.prototype.forEach.call(cards, function (c) {
        var p = live[c.getAttribute('data-slug')];
        if (!p) { c.hidden = true; c.setAttribute('data-gone', ''); return; } // taken down since the build
        var pr = c.querySelector('.ivs-card-price'); if (pr) pr.textContent = priceLabel(p);
        var flag = c.querySelector('.ivs-card-flag');
        if (!anyStock(p) && !flag) c.querySelector('.ivs-card-pic').insertAdjacentHTML('beforeend', '<span class="ivs-card-flag">Sold out</span>');
        if (anyStock(p) && flag) flag.remove();
      });
    }).catch(function () { /* the built list stands */ });
    return;
  }

  /* ---------------- a product page ---------------- */
  var P = D.product;
  if (!P) return;
  var pick = { color: '', size: '' };
  var qty = 1;
  var mainImg = document.getElementById('ivs-main-img');
  var thumbs = document.getElementById('ivs-thumbs');
  var priceEl = document.getElementById('ivs-price');
  var addBtn = document.getElementById('ivs-add');
  var msg = document.getElementById('ivs-msg');
  var qtyEl = document.getElementById('ivs-qty');
  var colorVal = document.getElementById('ivs-color-val');
  var sizeVal = document.getElementById('ivs-size-val');
  var swatches = root.querySelectorAll('.ivs-swatch');
  var sizeBtns = root.querySelectorAll('.ivs-size');
  var pics = (P.images || []).slice();

  function colors() { var s = {}; return P.variants.filter(function (v) { if (s[v.color]) return false; s[v.color] = 1; return true; }).map(function (v) { return v.color; }); }
  function sizes() { var s = {}; return P.variants.filter(function (v) { if (s[v.size]) return false; s[v.size] = 1; return true; }).map(function (v) { return v.size; }); }
  function match(c, s) {
    return P.variants.filter(function (v) { return (!c || v.color === c) && (!s || v.size === s); });
  }
  function chosen() {
    var needSize = sizeBtns.length > 0;
    var c = pick.color || colors()[0], s = needSize ? pick.size : sizes()[0];
    if (!s && needSize) return null;
    return match(c, s)[0] || null;
  }
  function showPic(i) {
    if (!mainImg || !pics[i]) return;
    mainImg.src = pics[i].t || pics[i].url;
    if (thumbs) Array.prototype.forEach.call(thumbs.children, function (t, k) { if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
  }
  function picsFor(color) {
    // The chosen colour's own pictures first, so the main picture shows that shirt.
    var v = match(color, '')[0];
    var own = (v && v.images) || [];
    if (!own.length) return;
    var byUrl = {};
    (P.images || []).forEach(function (x) { byUrl[x.url] = x; });
    var first = own.map(function (u) { return byUrl[u] || { url: u, t: u }; });
    var rest = (P.images || []).filter(function (x) { return own.indexOf(x.url) < 0; });
    pics = first.concat(rest);
    if (thumbs) thumbs.innerHTML = pics.slice(0, 12).map(function (x, k) {
      return '<button type="button" class="ivs-thumb" data-i="' + k + '" aria-label="Picture ' + (k + 1) + '"><img src="' + esc(x.t || x.url) + '" alt="" width="120" height="120" loading="lazy" decoding="async"></button>';
    }).join('');
    showPic(0);
  }
  function refresh() {
    // Grey out sizes the chosen colour does not come in or has sold out of.
    Array.prototype.forEach.call(sizeBtns, function (b) {
      var s = b.getAttribute('data-v');
      var ok = match(pick.color || colors()[0], s).some(function (v) { return v.stock; });
      b.classList.toggle('ivs-off', !ok);
      b.setAttribute('aria-pressed', pick.size === s ? 'true' : 'false');
      b.setAttribute('aria-label', s + (ok ? '' : ', sold out'));
    });
    Array.prototype.forEach.call(swatches, function (b) {
      var c = b.getAttribute('data-v');
      b.setAttribute('aria-pressed', (pick.color || colors()[0]) === c ? 'true' : 'false');
      b.classList.toggle('ivs-off', !match(c, '').some(function (v) { return v.stock; }));
    });
    if (colorVal) colorVal.textContent = pick.color || colors()[0] || '';
    if (sizeVal) sizeVal.textContent = pick.size || '';
    var v = chosen();
    if (priceEl) priceEl.textContent = v ? money(v.price) : priceLabel(P);
    if (!addBtn) return;
    if (!anyStock(P)) { addBtn.disabled = true; addBtn.textContent = 'Sold out'; return; }
    if (v && !v.stock) { addBtn.disabled = true; addBtn.textContent = 'Sold out in this size'; return; }
    addBtn.disabled = false;
    addBtn.textContent = 'Add to cart';
  }
  Array.prototype.forEach.call(swatches, function (b) {
    b.addEventListener('click', function () { pick.color = b.getAttribute('data-v'); picsFor(pick.color); refresh(); });
  });
  Array.prototype.forEach.call(sizeBtns, function (b) {
    b.addEventListener('click', function () { pick.size = b.getAttribute('data-v'); if (msg) msg.textContent = ''; refresh(); });
  });
  if (thumbs) thumbs.addEventListener('click', function (e) { var t = e.target.closest('.ivs-thumb'); if (t) showPic(+t.getAttribute('data-i')); });
  root.querySelectorAll('.ivs-actions [data-q]').forEach(function (b) {
    b.addEventListener('click', function () { qty = Math.max(1, Math.min(10, qty + +b.getAttribute('data-q'))); qtyEl.textContent = qty; });
  });
  if (addBtn) addBtn.addEventListener('click', function () {
    var v = chosen();
    if (!v) { if (msg) msg.textContent = 'Pick a size first.'; var f = root.querySelector('.ivs-size:not(.ivs-off)'); if (f) f.focus(); return; }
    if (!v.stock) return;
    var picUrl = (v.images && v.images[0]) || (pics[0] && pics[0].url) || '';
    var pic = (P.images || []).filter(function (x) { return x.url === picUrl; })[0];
    add({ v: v.id, q: qty, slug: P.slug, name: P.name, color: v.color, size: v.size, price: Number(v.price) || 0, img: pic ? (pic.t || pic.url) : picUrl });
    if (msg) msg.textContent = 'Added to your cart.';
    qty = 1; if (qtyEl) qtyEl.textContent = '1';
    open();
  });
  refresh();
  if (D.token) api('/products/' + encodeURIComponent(P.slug)).then(function (p) {
    if (!p || !p.variants) return;
    P = slimLive(p);
    refresh();
  }).catch(function () { /* the built copy stands */ });
})();
