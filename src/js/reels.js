/* reels.js: the Reels page (/reels), 2026-12-06. See build/reels.py.
   The grid is in the HTML. A tap opens a full-screen player: one YouTube player that moves from reel to
   reel (so sound stays on once allowed), a swipe, the mouse wheel or the arrow keys bring the next one,
   and every reel has a button to its full episode (the Plus+ one for a signed-in member).
   The live shorts.json is asked for again, so a Short added after the last build still shows. */
(function () {
  'use strict';
  var root = document.getElementById('iv-reels');
  var dataEl = document.getElementById('ivr-data');
  if (!root || !dataEl) return;
  var D = {};
  try { D = JSON.parse(dataEl.textContent); } catch (e) { return; }
  var LIST = D.shorts || [], EPS = D.eps || {};
  var grid = document.getElementById('ivr-grid');

  var I_PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14z"></path></svg>';
  var I_BIG = I_PLAY.replace('width="18" height="18"', 'width="34" height="34"');
  var I_X = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>';
  var I_UP = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"></path></svg>';
  var I_DOWN = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>';
  var I_SOUND = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"></path><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"></path></svg>';
  var I_MUTE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"></path><path d="m16 9.5 5 5M21 9.5l-5 5"></path></svg>';
  var I_SHUF = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5"></path><path d="M4 20 21 3"></path><path d="M21 16v5h-5"></path><path d="m15 15 6 6"></path><path d="M4 4l5 5"></path></svg>';
  var I_SHARE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"></path><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"></path></svg>';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s*[\u2013\u2014]\s*/g, ', '); }
  function base() { return (window.IV_BASE || ''); }
  function member() { return document.documentElement.classList.contains('iv-plus-member'); }
  function thumb(id) { return 'https://i.ytimg.com/vi/' + id + '/oardefault.jpg'; }
  function idx(id) { for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return i; return -1; }

  /* a brand-new Short has no tall picture yet (YouTube answers a 120 px stand-in): use the wide one */
  function fixImg(im) {
    if (!im || im.getAttribute('data-fixed')) return;
    if (im.complete && im.naturalWidth && im.naturalWidth > 120) return;
    if (im.complete && im.naturalWidth && im.naturalWidth <= 120) { im.setAttribute('data-fixed', '1'); im.src = 'https://i.ytimg.com/vi/' + im.getAttribute('data-rid') + '/hqdefault.jpg'; }
  }
  document.addEventListener('load', function (e) { var t = e.target; if (t && t.tagName === 'IMG' && t.getAttribute('data-rid')) fixImg(t); }, true);
  document.addEventListener('error', function (e) { var t = e.target; if (t && t.tagName === 'IMG' && t.getAttribute('data-rid') && !t.getAttribute('data-fixed')) { t.setAttribute('data-fixed', '1'); t.src = 'https://i.ytimg.com/vi/' + t.getAttribute('data-rid') + '/hqdefault.jpg'; } }, true);
  Array.prototype.forEach.call(root.querySelectorAll('img[data-rid]'), fixImg);

  function len(s) { s = Math.round(+s || 0); return s > 0 ? Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2) : ''; }
  function tileHtml(r) {
    var d = len(r.seconds);
    return '<a class="ivr-tile" href="' + base() + '/reels?v=' + esc(r.id) + '" data-id="' + esc(r.id) + '">' +
      '<span class="ivr-tile-pic"><img src="' + esc(thumb(r.id)) + '" data-rid="' + esc(r.id) + '" alt="" width="270" height="480" loading="lazy" decoding="async">' +
      (d ? '<span class="ivr-tile-d">' + d + '</span>' : '') + '</span>' +
      '<span class="ivr-tile-t">' + esc(clean(r.title)) + '</span></a>';
  }

  /* the full episode for a reel: the Plus+ version for a signed-in member when there is one */
  function epFor(r) {
    var e = r && r.episode && EPS[r.episode];
    if (!e) return null;
    if ((member() || e.o) && e.p) return { href: base() + '/plus/' + e.p, title: e.t, plus: true }; // e.o: members-only episode, no free page
    return { href: base() + '/episodes/' + r.episode, title: e.t, plus: false };
  }

  // ---------------------------------------------------------------- the player
  var V = null; // { i, player, ready, muted, el, track }
  var ytWait = null;
  function ytApi() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    if (!ytWait) ytWait = new Promise(function (res) {
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () { if (prev) try { prev(); } catch (e) {} res(); };
      var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s);
    });
    return ytWait;
  }
  function slide(r, i) {
    var ep = epFor(r);
    var go = ep
      ? '<a class="ivr-go' + (ep.plus ? ' ivr-go-plus' : '') + '" href="' + esc(ep.href) + '">' + I_PLAY + '<span>' + (ep.plus ? 'Watch the full Plus+ episode' : 'Watch the full episode') + '</span></a>'
      : r.sessions ? '<a class="ivr-go" href="' + base() + '/biofield-tuning"><span>Book a Biofield Tuning session</span></a>'
      : '<a class="ivr-go ivr-go-line" href="' + base() + '/episodes"><span>Explore full episodes</span></a>';
    return '<section class="ivr-slide" data-i="' + i + '">' +
      '<img class="ivr-bg" src="' + esc(thumb(r.id)) + '" data-rid="' + esc(r.id) + '" alt="" loading="lazy" decoding="async">' +
      '<div class="ivr-hit" data-tap></div>' +
      '<div class="ivr-side"><button type="button" data-sound aria-label="Sound">' + I_SOUND + '</button><button type="button" data-share aria-label="Share">' + I_SHARE + '</button></div>' +
      '<div class="ivr-info"><div class="ivr-ti">' + esc(clean(r.title)) + '</div>' + (ep ? '<div class="ivr-from' + (ep.plus ? ' ivr-from-plus' : '') + '"><span class="ivr-from-k">From the episode</span><span class="ivr-from-t">' + esc(clean(ep.title)) + '</span></div>' : '') + go + '</div></section>';
  }
  /* Shuffle (2026-12-07, Chance): a fresh random order of every reel, for this viewing only */
  function shuffled() { var xs = LIST.slice(); for (var k = xs.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var t = xs[k]; xs[k] = xs[j]; xs[j] = t; } return xs; }
  function vidx(id) { if (!V) return -1; for (var i = 0; i < V.L.length; i++) if (V.L[i].id === id) return i; return -1; }
  function shuffle() {
    if (!LIST.length) return;
    var xs = shuffled();
    if (!V) { open(xs[0].id, true, xs); return; }
    V.L = xs; V.i = 0; // same player, so sound stays on
    V.track.innerHTML = xs.map(slide).join(''); V.track.scrollTop = 0;
    play(0); flash('Shuffled');
  }
  function open(id, push, order) {
    if (!LIST.length) return;
    if (V) { var k = vidx(id); go(k < 0 ? 0 : k); return; }
    var L = order || LIST;
    var i = 0; for (var n = 0; n < L.length; n++) if (L[n].id === id) { i = n; break; }
    var el = view();
    el.className = 'ivr-view';
    el.querySelector('.ivr-body').innerHTML =
      '<div class="ivr-track">' + L.map(slide).join('') + '</div>' +
      '<div class="ivr-top"><span class="ivr-lbl">Reels</span><span class="ivr-tbtns"><button type="button" class="ivr-x" data-shuffle aria-label="Shuffle">' + I_SHUF + '</button><button type="button" class="ivr-x" data-close aria-label="Close">' + I_X + '</button></span></div>' +
      '<div class="ivr-nav"><button type="button" data-prev aria-label="Previous reel">' + I_UP + '</button><button type="button" data-next aria-label="Next reel">' + I_DOWN + '</button></div>' +
      '<button type="button" class="ivr-snd" data-sound>' + I_MUTE + '<span>Tap for sound</span></button>' +
      '<div class="ivr-paused">' + I_BIG + '</div>' +
      '<div class="ivr-prog" aria-hidden="true"><i></i></div>';
    document.documentElement.classList.add('ivr-on');
    Array.prototype.forEach.call(document.querySelectorAll('audio,video'), function (m) { try { m.pause(); } catch (e) {} });
    var track = el.querySelector('.ivr-track');
    // with sound from the start (Chance, 2026-12-07: never start muted); only if a phone refuses does it fall back to
    // muted with Tap for sound (watchStart)
    V = { i: i, L: L, player: P.ready ? P.player : null, ready: P.ready, muted: false, el: el, track: track };
    // the thin line along the bottom of the picture: how far through the reel
    var bar = el.querySelector('.ivr-prog i');
    V.pt = setInterval(function () {
      if (!V || !V.ready || !bar) return;
      var d = 0, c = 0; try { d = V.player.getDuration() || 0; c = V.player.getCurrentTime() || 0; } catch (e) {}
      bar.style.width = (d > 0 ? Math.max(0, Math.min(100, c / d * 100)) : 0) + '%';
    }, 200);
    ui();
    var s0 = track.querySelector('.ivr-slide[data-i="' + i + '"]'); if (s0) track.scrollTop = s0.offsetTop;
    var t = null;
    track.addEventListener('scroll', function () {
      el.classList.remove('ready');
      // the reel leaving the screen goes quiet at once, not when the next one starts (Chance, 2026-12-07)
      if (V && !V.hush && Math.abs(track.scrollTop - V.i * track.clientHeight) > track.clientHeight * 0.15) { V.hush = true; try { if (V.ready) V.player.pauseVideo(); } catch (e) {} }
      clearTimeout(t);
      t = setTimeout(function () { if (!V) return; var k = Math.round(track.scrollTop / Math.max(1, track.clientHeight)); if (k !== V.i) { V.i = k; play(k); } else { el.classList.add('ready'); if (V.hush) { V.hush = false; try { V.player.playVideo(); } catch (e) {} } } }, 140);
    }, { passive: true });
    setUrl(L[i].id, push);
    if (V.ready) startReel(i); // still inside the tap, so it may play with sound
    else player(); // first time: it plays as soon as the player is ready
  }
  /* One player, made ahead of time and kept (2026-12-07, Chance: a tapped reel must play at once with sound).
     A phone only allows sound when play is asked for inside the tap itself, so the player has to be ready by then. */
  var P = { player: null, ready: false }, VIEW = null;
  function view() {
    if (VIEW) return VIEW;
    VIEW = document.createElement('div');
    VIEW.className = 'ivr-view ivr-off';
    VIEW.setAttribute('role', 'dialog'); VIEW.setAttribute('aria-label', 'Reels');
    VIEW.innerHTML = '<div class="ivr-play"><div id="ivr-yt"></div></div><div class="ivr-body"></div>';
    document.body.appendChild(VIEW);
    VIEW.addEventListener('click', onClick);
    return VIEW;
  }
  function player() {
    if (P.player || !LIST.length) return;
    view();
    ytApi().then(function () {
      if (P.player || !window.YT || !YT.Player) return;
      P.player = new YT.Player('ivr-yt', {
        videoId: LIST[0].id,
        playerVars: { autoplay: 0, playsinline: 1, controls: 0, rel: 0, modestbranding: 1, fs: 0, iv_load_policy: 3, disablekb: 1 },
        events: {
          onReady: function () { P.ready = true; if (V && !V.ready) { V.player = P.player; V.ready = true; startReel(V.i); } },
          onStateChange: function (ev) { if (V) state(ev.data); }
        }
      });
    });
  }
  function startReel(i) { // reel i on the kept player, with sound unless muted
    var r = V && V.L[i]; if (!r || !V.ready) return;
    V.hush = false;
    try { V.player.loadVideoById(r.id); if (V.muted) V.player.mute(); else { V.player.unMute(); V.player.setVolume(100); } V.player.playVideo(); } catch (e) {}
    ui(); watchStart();
  }
  function watchStart() {
    clearTimeout(V.st);
    V.st = setTimeout(function () {
      if (!V || !V.player || !V.ready) return;
      var s = -1; try { s = V.player.getPlayerState(); } catch (e) {}
      if (s !== 1 && s !== 3) {
        try { V.player.mute(); V.player.playVideo(); } catch (e) {} V.muted = true; ui();
        // still nothing: let the tap reach YouTube's own play button until it plays
        clearTimeout(V.nt); V.nt = setTimeout(function () { if (!V) return; var s2 = -1; try { s2 = V.player.getPlayerState(); } catch (e) {} if (s2 !== 1 && s2 !== 3) V.el.classList.add('needtap'); }, 1600);
      }
    }, 1500);
  }
  function state(s) {
    if (!V) return;
    if (s === 1) {
      V.el.classList.add('ready'); V.el.classList.remove('paused', 'needtap'); clearTimeout(V.nt);
      Array.prototype.forEach.call(V.el.querySelectorAll('.ivr-slide'), function (x) { x.classList.toggle('live', +x.getAttribute('data-i') === V.i); });
    }
    if (s === 0) { try { V.player.seekTo(0, true); V.player.playVideo(); } catch (e) {} }
    if (s === 2 && !V.hush) V.el.classList.add('paused');
  }
  function ui() {
    if (!V) return;
    V.el.classList.toggle('muted', !!V.muted);
    Array.prototype.forEach.call(V.el.querySelectorAll('.ivr-side [data-sound]'), function (b) { b.innerHTML = V.muted ? I_MUTE : I_SOUND; b.setAttribute('aria-label', V.muted ? 'Turn sound on' : 'Mute'); });
  }
  function play(i) {
    if (!V) return; var r = V.L[i]; if (!r) return;
    Array.prototype.forEach.call(V.el.querySelectorAll('.ivr-slide'), function (x) { x.classList.remove('live'); });
    V.el.classList.remove('paused');
    setUrl(r.id, false);
    if (!V.player || !V.ready) return;
    startReel(i);
  }
  function go(i) {
    if (!V) return;
    i = Math.max(0, Math.min(V.L.length - 1, i));
    var s = V.track.querySelector('.ivr-slide[data-i="' + i + '"]');
    if (s) V.track.scrollTo({ top: s.offsetTop, behavior: 'smooth' });
  }
  function close(fromPop) {
    if (!V) return;
    clearTimeout(V.st); clearTimeout(V.nt); clearInterval(V.pt);
    try { P.ready && P.player.stopVideo(); } catch (e) {} // the player stays, ready for the next tap
    V.el.className = 'ivr-view ivr-off'; V.el.querySelector('.ivr-body').innerHTML = ''; V = null;
    document.documentElement.classList.remove('ivr-on');
    if (!fromPop) { if (history.state && history.state.ivr) history.back(); else history.replaceState(null, '', base() + '/reels'); }
  }
  function setUrl(id, push) {
    var u = base() + '/reels?v=' + id;
    if (push) history.pushState({ ivr: 1 }, '', u); else history.replaceState(history.state && history.state.ivr ? { ivr: 1 } : null, '', u);
  }
  function onClick(e) {
    if (!V) return;
    var t = e.target;
    if (t.closest('[data-close]')) { close(false); return; }
    if (t.closest('[data-shuffle]')) { shuffle(); return; }
    if (t.closest('[data-prev]')) { go(V.i - 1); return; }
    if (t.closest('[data-next]')) { go(V.i + 1); return; }
    if (t.closest('[data-sound]')) {
      if (!V.player) return;
      try { if (V.muted) { V.player.unMute(); V.player.setVolume(100); V.player.playVideo(); } else V.player.mute(); } catch (err) {}
      V.muted = !V.muted; ui(); return;
    }
    if (t.closest('[data-share]')) {
      var r = V.L[V.i]; if (!r) return;
      var u = location.origin + base() + '/reels?v=' + r.id;
      if (navigator.share) navigator.share({ title: r.title, url: u }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { flash('Link copied'); });
      return;
    }
    if (t.closest('[data-tap]')) {
      if (!V.player || !V.ready) return;
      if (V.muted) { try { V.player.unMute(); V.player.setVolume(100); V.player.playVideo(); } catch (err) {} V.muted = false; ui(); return; }
      var s = -1; try { s = V.player.getPlayerState(); } catch (err) {}
      try { if (s === 1) V.player.pauseVideo(); else V.player.playVideo(); } catch (err) {}
    }
  }
  function flash(msg) {
    if (!V) return;
    var n = document.createElement('div'); n.className = 'ivr-flash'; n.textContent = msg; V.el.appendChild(n);
    setTimeout(function () { n.remove(); }, 1800);
  }
  document.addEventListener('keydown', function (e) {
    if (!V) return;
    if (e.key === 'Escape') { close(false); }
    else if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'j') { e.preventDefault(); go(V.i + 1); }
    else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'k') { e.preventDefault(); go(V.i - 1); }
    else if (e.key === ' ' || e.key === 'm') { e.preventDefault(); var b = V.el.querySelector(e.key === 'm' ? '.ivr-side [data-sound]' : '[data-tap]'); if (b) b.click(); }
  });
  window.addEventListener('popstate', function () {
    var v = new URLSearchParams(location.search).get('v');
    if (V && !v) close(true); else if (v && (V ? vidx(v) >= 0 : idx(v) >= 0)) open(v, false);
  });

  root.addEventListener('click', function (e) {
    if (e.target.closest('#ivr-shuffle')) { e.preventDefault(); shuffle(); return; }
    var a = e.target.closest('.ivr-tile, #ivr-start');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    var id = a.getAttribute('data-id') || (LIST[0] && LIST[0].id);
    open(id, true);
  });

  // a new Short since the last build: add it to the front
  if (D.live && window.fetch) {
    fetch(D.live, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.shorts || !j.shorts.length || V) return;
      var have = {}; LIST.forEach(function (r) { have[r.id] = 1; });
      var fresh = j.shorts.filter(function (r) { return r && r.id && !have[r.id]; });
      if (!fresh.length) return;
      fresh.forEach(function (r) { if (r.episode && !EPS[r.episode] && r.episodeTitle) EPS[r.episode] = r.plusOnly ? { t: r.episodeTitle, p: r.episode, o: 1 } : { t: r.episodeTitle, p: '' }; });
      LIST = fresh.concat(LIST);
      if (grid) grid.insertAdjacentHTML('afterbegin', fresh.map(tileHtml).join(''));
      var st = document.getElementById('ivr-start'); if (st) st.href = base() + '/reels?v=' + LIST[0].id;
    }).catch(function () {});
  }

  setTimeout(player, 1500); // the player waits ready, so a tapped reel starts at once with sound

  var start = new URLSearchParams(location.search).get('v');
  if (start && idx(start) >= 0) open(start, false);
})();
