/* links.js
   The living field behind the logo on /links (2026-12-09, Chance: subtle crackling electricity, energy
   flowing in the background, a gentle pulsing glow; drawn in code, no film).
   One small canvas behind the logo, which is the transparent cutout with nothing around it. Three quiet things happen on it:
     currents  thin arcs of light that drift around the logo at different speeds,
     motes     a few specks that rise off the logo's edge and fade,
     crackle   now and then a fine branching spark jumps from the edge, flickers and is gone.
   The glow's slow pulse is CSS (49-links.css). Kind to a phone: about 30 frames a second, the canvas
   is small, and it stops while the tab is hidden or the logo is scrolled away. A visitor who asks
   for reduced motion gets the still logo and nothing moves. */
(function () {
  var c = document.querySelector('.ivlk-field');
  if (!c || !c.getContext) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var g = c.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var S = 0, R = 0;                       // canvas size in CSS px, logo disc radius
  var TAU = Math.PI * 2;
  function size() {
    var disc = document.querySelector('.ivlk-logo-disc');
    S = c.clientWidth; R = (disc ? disc.offsetWidth / 2 : S * 0.3) * 0.9;   // just inside the flame tips of the cutout
    c.width = c.height = Math.round(S * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size();
  window.addEventListener('resize', size);

  function rnd(a, b) { return a + Math.random() * (b - a); }

  // currents: arcs at set distances from the disc, each with its own speed, length and breath
  var currents = [];
  for (var i = 0; i < 7; i++) {
    currents.push({ k: 1.1 + i * 0.085 + rnd(-0.02, 0.02), a: rnd(0, TAU), len: rnd(0.5, 1.5),
      v: (i % 2 ? -1 : 1) * rnd(0.10, 0.28), ph: rnd(0, TAU), w: rnd(1.0, 1.8) });
  }
  var motes = [], bolts = [], nextBolt = 0.8;

  function bolt() {
    // a jagged path leaving the disc edge, leaning along the edge so it hugs the logo
    var a = rnd(0, TAU), r = R * 1.02, pts = [[Math.cos(a) * r, Math.sin(a) * r]];
    var lean = rnd(-0.9, 0.9), steps = 5 + (Math.random() * 5 | 0), reach = rnd(0.25, 0.62) * R / steps;
    for (var i = 0; i < steps; i++) {
      a += lean * 0.07 + rnd(-0.11, 0.11);
      r += reach * rnd(0.4, 1.5);
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    var b = { pts: pts, t: 0, life: rnd(0.16, 0.34), fork: null };
    if (Math.random() < 0.55) {            // one short side branch
      var j = 1 + (Math.random() * (pts.length - 2) | 0), p = pts[j], fa = Math.atan2(p[1], p[0]) + rnd(-0.9, 0.9), f = [p];
      var x = p[0], y = p[1];
      for (var k = 0; k < 3; k++) { fa += rnd(-0.5, 0.5); x += Math.cos(fa) * reach * 0.9; y += Math.sin(fa) * reach * 0.9; f.push([x, y]); }
      b.fork = f;
    }
    return b;
  }
  function path(pts) {
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke();
  }

  var last = 0, acc = 0, t = 0, running = false, raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min((now - last) / 1000, 0.1); last = now; acc += dt;
    if (acc < 1 / 31) return;              // about 30 frames a second is plenty
    var d = acc; acc = 0; t += d;
    g.clearRect(0, 0, S, S);
    g.save(); g.translate(S / 2, S / 2);
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round'; g.lineJoin = 'round';

    // currents
    for (var i = 0; i < currents.length; i++) {
      var q = currents[i]; q.a += q.v * d;
      var breath = 0.5 + 0.5 * Math.sin(t * 0.7 + q.ph), rr = R * q.k + Math.sin(t * 0.5 + q.ph) * 2;
      var fade = 1 - (q.k - 1.1) / 0.7;    // further from the logo, fainter
      var segs = 14;
      for (var s = 0; s < segs; s++) {     // the arc tapers to nothing at both ends
        var u = s / segs, al = Math.sin(u * Math.PI);
        g.strokeStyle = 'rgba(143,181,240,' + (0.08 + 0.44 * breath) * al * fade + ')';
        g.lineWidth = q.w;
        g.beginPath(); g.arc(0, 0, rr, q.a + q.len * u, q.a + q.len * (u + 1 / segs) + 0.01); g.stroke();
      }
    }

    // motes
    if (motes.length < 16 && Math.random() < d * 5) {
      var ma = rnd(0, TAU);
      motes.push({ a: ma, r: R * rnd(1.0, 1.08), v: rnd(5, 13), w: rnd(-0.25, 0.25), t: 0, life: rnd(1.8, 3.6), s: rnd(0.6, 1.4) });
    }
    for (var m = motes.length - 1; m >= 0; m--) {
      var o = motes[m]; o.t += d; if (o.t > o.life) { motes.splice(m, 1); continue; }
      o.r += o.v * d; o.a += o.w * d;
      var ma2 = Math.sin(o.t / o.life * Math.PI) * 0.7;
      g.fillStyle = 'rgba(170,205,255,' + ma2 + ')';
      g.beginPath(); g.arc(Math.cos(o.a) * o.r, Math.sin(o.a) * o.r, o.s, 0, TAU); g.fill();
    }

    // crackle
    nextBolt -= d;
    if (nextBolt <= 0) {
      bolts.push(bolt());
      if (Math.random() < 0.3) bolts.push(bolt());
      nextBolt = rnd(0.5, 2.1);
    }
    for (var b = bolts.length - 1; b >= 0; b--) {
      var z = bolts[b]; z.t += d; if (z.t > z.life) { bolts.splice(b, 1); continue; }
      var p = z.t / z.life, flick = (Math.random() < 0.25 ? 0.35 : 1) * (1 - p * p);
      g.shadowColor = 'rgba(90,160,255,0.9)'; g.shadowBlur = 10;
      g.strokeStyle = 'rgba(120,175,255,' + 0.55 * flick + ')'; g.lineWidth = 2.2; path(z.pts);
      g.shadowBlur = 0;
      g.strokeStyle = 'rgba(235,245,255,' + 0.9 * flick + ')'; g.lineWidth = 0.9; path(z.pts);
      if (z.fork) { g.strokeStyle = 'rgba(190,220,255,' + 0.6 * flick + ')'; g.lineWidth = 0.8; path(z.fork); }
    }
    g.restore();
  }
  function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  var onScreen = true;
  function sync() { (onScreen && !document.hidden) ? start() : stop(); }
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; sync(); }).observe(c);
  }
  sync();
})();

/* The newest episodes slider (2026-12-10, Chance: let the newest video be swiped to the next newest,
   several of them, with an auto slider).
   The row is a native sideways scroller that snaps to each card, so swiping needs none of this. This adds:
     the dots and arrows, which follow the scroll and jump to a card when pressed,
     a slow auto-advance (every 6 seconds, back to the first after the last),
   and it holds still while a finger or pointer is on it, while a keyboard user is on it, while the tab
   is hidden or the row is scrolled off screen, and for 10 seconds after any swipe or press, so it never
   moves under a thumb. A visitor who asks for reduced motion gets no auto-advance and no glide. */
(function () {
  var root = document.querySelector('.ivlk-slider');
  if (!root) return;
  var track = root.querySelector('.ivlk-slides');
  var slides = [].slice.call(root.querySelectorAll('.ivlk-slide'));
  var dots = [].slice.call(root.querySelectorAll('.ivlk-dot'));
  if (!track || slides.length < 2) return;
  var still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var EVERY = 6000, REST = 10000;

  function current() {
    var best = 0, gap = Infinity, x = track.scrollLeft;
    for (var i = 0; i < slides.length; i++) {
      var d = Math.abs(slides[i].offsetLeft - track.offsetLeft - x);
      if (d < gap) { gap = d; best = i; }
    }
    return best;
  }
  function mark() {
    var c = current();
    for (var i = 0; i < dots.length; i++) {
      var on = i === c;
      dots[i].classList.toggle('is-on', on);
      if (on) dots[i].setAttribute('aria-current', 'true'); else dots[i].removeAttribute('aria-current');
    }
  }
  function go(i, quick) {
    i = (i + slides.length) % slides.length;
    var left = slides[i].offsetLeft - track.offsetLeft;
    try { track.scrollTo({ left: left, behavior: (still || quick) ? 'auto' : 'smooth' }); }
    catch (e) { track.scrollLeft = left; }
  }

  var ticking = false;
  track.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; mark(); });
  }, { passive: true });

  // auto-advance, and everything that holds it
  var held = false, onScreen = true, restUntil = 0, timer = 0;
  function rest() { restUntil = Date.now() + REST; }
  // keyboard focus only: a tapped or clicked dot keeps plain focus, and that must not freeze the row for good
  function keyed() { try { return !!root.querySelector(':focus-visible'); } catch (e) { return false; } }
  function tick() {
    if (still || held || keyed() || !onScreen || document.hidden || Date.now() < restUntil) return;
    go(current() + 1);
  }
  if (!still) timer = setInterval(tick, EVERY);

  function hold() { held = true; }
  function release() { held = false; rest(); }
  track.addEventListener('touchstart', hold, { passive: true });
  track.addEventListener('touchend', release, { passive: true });
  track.addEventListener('touchcancel', release, { passive: true });
  root.addEventListener('mouseenter', hold);
  root.addEventListener('mouseleave', function () { held = false; });
  track.addEventListener('wheel', rest, { passive: true });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; }, { threshold: 0.4 }).observe(root);
  }

  dots.forEach(function (d, i) { d.addEventListener('click', function () { rest(); go(i); }); });
  var prev = root.querySelector('.ivlk-sl-prev'), next = root.querySelector('.ivlk-sl-next');
  if (prev) prev.addEventListener('click', function () { rest(); go(current() - 1); });
  if (next) next.addEventListener('click', function () { rest(); go(current() + 1); });
  track.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowRight') { ev.preventDefault(); rest(); go(current() + 1); }
    else if (ev.key === 'ArrowLeft') { ev.preventDefault(); rest(); go(current() - 1); }
  });
  window.addEventListener('resize', function () { go(current(), true); });
  mark();
})();

/* The premiere card (2026-12-21, Chance: promo clips say "link in bio", so the bio link shows the next
   premiere). The page is built with the start in Central time; this puts it in the visitor's own time zone,
   counts down on the picture ("Starts in 2 days, 3 hours"), turns the card to Live now at the start, and
   takes it away at its data-gone time: 20 minutes after the premiere ends, or 3 hours after the start when
   its length is not known (build/links.py works it out). Each card keeps its own times, so two premieres on
   one day each come down on their own. This runs in the visitor's browser, so it does not wait for a build. */
(function () {
  var cards = [].slice.call(document.querySelectorAll('.ivlk-prem[data-at]'));
  if (!cards.length) return;
  var HOURS = 3;   // only for a card with no data-gone
  var BELL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>';
  var YT = document.querySelector('.ivlk-chip svg');   // the YouTube mark already on the page
  function n(x, one) { return x + ' ' + one + (x === 1 ? '' : 's'); }
  function left(ms) {
    var m = Math.max(1, Math.ceil(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mi = m % 60;
    if (d) return 'Starts in ' + n(d, 'day') + (h && d < 7 ? ', ' + n(h, 'hour') : '');
    if (h) return 'Starts in ' + n(h, 'hour') + (mi ? ', ' + mi + ' min' : '');
    return 'Starts in ' + n(mi, 'minute');
  }
  function when(t) {
    try {
      var d = new Date(t);
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + ' \u00b7 '
        + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
    } catch (e) { return ''; }
  }
  function set(el, text) { if (el && el.textContent !== text) el.textContent = text; }
  function draw() {
    var now = Date.now();
    cards.forEach(function (c) {
      var at = Date.parse(c.getAttribute('data-at'));
      if (isNaN(at)) return;
      var gone = Date.parse(c.getAttribute('data-gone') || '');
      if (isNaN(gone)) gone = at + HOURS * 3600000;
      var box = c.parentNode;
      if (now >= gone) {
        c.remove();
        if (box && !box.querySelector('.ivlk-prem')) box.remove();
        return;
      }
      // after the premiere ends (when its length is known) the card stays a little while as "Just aired"
      var end = Date.parse(c.getAttribute('data-end') || ''), aired = !isNaN(end) && now >= end;
      var started = now >= at, live = started && !aired;
      var chip = c.querySelector('.ivlk-prem-left'), cta = c.querySelector('.ivlk-prem-cta');
      c.classList.toggle('is-live', live);
      c.classList.toggle('is-aired', aired);
      set(c.querySelector('.ivlk-prem-badge-t'), aired ? 'Just aired' : live ? 'Live now' : 'Premiere');
      set(c.querySelector('.ivlk-prem-when'), aired ? 'Watch it now on YouTube' : live ? 'Premiering now on YouTube'
        : (when(at) || c.querySelector('.ivlk-prem-when').textContent));
      if (chip) { chip.hidden = started; if (!started) set(chip, left(at - now)); }
      var label = aired ? 'Watch it now' : live ? 'Watch the premiere now' : 'Get a reminder on YouTube';
      if (cta && cta.getAttribute('data-label') !== label) {
        cta.setAttribute('data-label', label);
        cta.innerHTML = (started && YT ? YT.outerHTML : BELL) + '<span class="ivlk-prem-cta-t"></span>';
        cta.lastChild.textContent = label;
      }
    });
    cards = cards.filter(function (c) { return c.isConnected; });
  }
  draw();
  var t = setInterval(function () { if (!document.hidden) draw(); if (!cards.length) clearInterval(t); }, 20000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) draw(); });
})();
