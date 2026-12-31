/* music.js
   InnerVerse Music (/music), 2026-11-25. The page arrives with every song already in it
   (build/music.py); this script makes it play. One audio element, a bar along the bottom once a
   song is chosen, Play all and Shuffle as in the app, lock screen controls, and a link per song
   (/music?song=<id>). It asks for the app's live song list once, so a song added since the last
   site build still shows. A Plus+ member gets a heart on each song and on the bar, kept in the same
   library the app uses (key "s:<id>", through library-client.js), so a song saved here is saved
   there, and a Saved view of the list with its own Play saved.

   The same script plays the saved songs on /library (the data block says mode "library"): there the
   list holds only the member's saved songs, newest save first, and the address is left alone.

   Featured song and lyrics (2026-11-29): the song marked featured in songs.json has its own block at the
   top of /music (build/music.py), Electric Oceans first. A song with lyrics shows them while it plays,
   the line being sung lit and kept in view: in that block and in a lyrics panel opened from the bar's
   Lyrics button (on /library too). Tapping a line plays from there. */
(function () {
  'use strict';
  var root = document.getElementById('iv-music') || document.getElementById('iv-library'), blob = document.getElementById('ivm-data');
  if (!root || !blob) return;
  var data; try { data = JSON.parse(blob.textContent || '{}'); } catch (e) { return; }
  var songs = data.songs || [], dates = data.dates || {}, AUDIO = data.audio || '';
  var listEl = document.getElementById('ivm-list');
  var LIBMODE = data.mode === 'library', lib = window.ivLib || null;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  var I_PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14z"></path></svg>';
  var I_PLAY_L = I_PLAY.replace('width="18" height="18"', 'class="ivm-i-play" width="22" height="22"');
  var I_PAUSE = '<svg class="ivm-i-pause" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.2"></rect><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"></rect></svg>';
  var I_PREV = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M6 5h2v14H6zM20 6.2v11.6a1 1 0 0 1-1.55.83L9.6 12.83a1 1 0 0 1 0-1.66l8.85-5.8A1 1 0 0 1 20 6.2z"></path></svg>';
  var I_NEXT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M16 5h2v14h-2zM4 6.2v11.6a1 1 0 0 0 1.55.83l8.85-5.8a1 1 0 0 0 0-1.66l-8.85-5.8A1 1 0 0 0 4 6.2z"></path></svg>';
  var I_SHUFFLE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5"></path><path d="M4 20 21 3"></path><path d="M21 16v5h-5"></path><path d="m15 15 6 6"></path><path d="m4 4 5 5"></path></svg>';
  var I_LINK = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5"></path><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5"></path></svg>';
  var I_POP = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"></path><path d="M20 4 11 13"></path><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"></path></svg>';
  var I_LYRICS = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h11"></path><path d="M4 11h11"></path><path d="M4 16h7"></path><path d="M19 5v10"></path><circle cx="17" cy="16" r="2.4"></circle></svg>';
  var I_HEART = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1z"></path></svg>';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function img(u, w) { return u ? (window.ivImg ? window.ivImg(u, w) : u) : ''; }
  function clock(sec) { sec = Math.max(0, Math.floor(sec || 0)); var s = sec % 60; return Math.floor(sec / 60) + ':' + (s < 10 ? '0' : '') + s; }
  function monthYear(d) { var p = String(d || '').split('-'); return p.length >= 2 && MONTHS[+p[1] - 1] ? MONTHS[+p[1] - 1] + ' ' + p[0] : ''; }
  function byId(id) { for (var i = 0; i < songs.length; i++) if (songs[i].id === id) return songs[i]; return null; }
  /* a song's address carries its title alone (slug, 2026-11-29); links shared before that carry the id */
  function bySlug(x) { if (!x) return null; for (var i = 0; i < songs.length; i++) if (songs[i].slug === x) return songs[i]; for (var j = 0; j < songs.length; j++) if ((songs[j].oldSlugs || []).indexOf(x) > -1) return songs[j]; return byId(x); } /* oldSlugs: addresses used before a title change */
  function slugOf(s) { return s.slug || s.id; }
  function rowOf(id) { return listEl.querySelector('.ivm-row[data-id="' + String(id).replace(/"/g, '') + '"]'); }
  function member() { return !!(lib && lib.member()); }

  /* ---------------- a small notice ---------------- */
  var toastEl = document.createElement('div'); toastEl.className = 'ivm-toast'; toastEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(toastEl);
  var statusEl = document.getElementById('ivm-status'), toastT = null;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('is-on');
    if (statusEl) statusEl.textContent = msg;
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2200);
  }

  /* ---------------- the bar ---------------- */
  var bar = document.createElement('div');
  bar.className = 'ivm-bar'; bar.id = 'ivm-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Music player');
  bar.innerHTML =
    '<div class="ivm-bar-in">' +
      '<div class="ivm-bar-now"><img alt="" width="52" height="52"><div class="ivm-bar-txt"><span class="ivm-bar-t"></span><a class="ivm-bar-e" href="#"></a></div></div>' +
      '<div class="ivm-bar-ctl"><button type="button" class="ivm-bar-skip ivm-prev" aria-label="Previous song">' + I_PREV + '</button>' +
        '<button type="button" class="ivm-bar-pp" aria-label="Play">' + I_PLAY_L + I_PAUSE + '</button>' +
        '<button type="button" class="ivm-bar-skip ivm-next" aria-label="Next song">' + I_NEXT + '</button></div>' +
      '<div class="ivm-bar-seek"><span class="ivm-bar-time ivm-t-now">0:00</span>' +
        '<input type="range" class="ivm-range" min="0" max="100" step="1" value="0" aria-label="Position in the song">' +
        '<span class="ivm-bar-time ivm-t-all">0:00</span></div>' +
      '<div class="ivm-bar-end"><button type="button" class="ivm-bar-lyr" hidden aria-pressed="false" aria-label="Lyrics" title="Lyrics">' + I_LYRICS + '</button>' +
        '<button type="button" class="ivm-bar-heart" aria-pressed="false" aria-label="Save this song to My library">' + I_HEART.replace('width="17" height="17"', 'width="19" height="19"') + '</button>' +
        '<button type="button" class="ivm-bar-shuf" aria-pressed="false" aria-label="Shuffle">' + I_SHUFFLE + '</button>' +
        '<button type="button" class="ivm-bar-pop" aria-label="Pop out: keep playing in a small window" title="Pop out: keep playing in a small window">' + I_POP + '</button></div>' +
    '</div>';
  document.body.appendChild(bar);
  var bImg = bar.querySelector('.ivm-bar-now img'), bTitle = bar.querySelector('.ivm-bar-t'), bEp = bar.querySelector('.ivm-bar-e');
  var bPP = bar.querySelector('.ivm-bar-pp'), bRange = bar.querySelector('.ivm-range');
  var bNow = bar.querySelector('.ivm-t-now'), bAll = bar.querySelector('.ivm-t-all'), bShuf = bar.querySelector('.ivm-bar-shuf'), bHeart = bar.querySelector('.ivm-bar-heart');
  var heroImg = document.getElementById('ivm-hero-img'), heroK = document.getElementById('ivm-hero-k'), heroT = document.getElementById('ivm-hero-t');
  var shuffleBtn = document.getElementById('ivm-shuffle'), playAllBtn = document.getElementById('ivm-playall');
  var bLyr = bar.querySelector('.ivm-bar-lyr'), featEl = document.getElementById('ivm-feat');

  /* ---------------- playing ---------------- */
  var audio = new Audio(); audio.preload = 'none';
  var cur = null, shuffleOn = false, order = null, dragging = false;

  /* what plays next is whatever the list is showing: every song, or the saved ones */
  function showing() {
    var ids = [];
    listEl.querySelectorAll('.ivm-row').forEach(function (r) { if (!r.hidden) ids.push(r.getAttribute('data-id')); });
    return ids;
  }
  function makeOrder(firstId) {
    var ids = showing();
    for (var i = ids.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
    if (firstId && ids.indexOf(firstId) > -1) { ids.splice(ids.indexOf(firstId), 1); ids.unshift(firstId); }
    order = ids;
  }
  function queue() {
    var ids = showing();
    if (!shuffleOn) return ids;
    var stale = !order || order.length !== ids.length || order.some(function (id) { return ids.indexOf(id) < 0; });
    if (stale) makeOrder(cur && cur.id);
    return order;
  }
  function setShuffle(on, quiet) {
    shuffleOn = !!on;
    if (shuffleOn) makeOrder(cur && cur.id); else order = null;
    bShuf.setAttribute('aria-pressed', shuffleOn ? 'true' : 'false');
    if (!quiet) toast(shuffleOn ? 'Shuffle is on.' : 'Shuffle is off.');
  }
  function paintRows() {
    var playing = !audio.paused && !audio.ended;
    listEl.querySelectorAll('.ivm-row').forEach(function (r) {
      var on = !!cur && r.getAttribute('data-id') === cur.id;
      r.classList.toggle('is-current', on);
      r.classList.toggle('is-playing', on && playing);
      var b = r.querySelector('.ivm-play'), s = byId(r.getAttribute('data-id'));
      if (b && s) b.setAttribute('aria-label', (on && playing ? 'Pause ' : 'Play ') + s.title);
    });
    bar.classList.toggle('is-playing', playing);
    bPP.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    if (heroK && cur) heroK.textContent = playing ? 'Now playing' : 'Up next';
    if (featEl) {
      var fs = byId(featEl.getAttribute('data-id')), fon = !!(cur && fs && cur.id === fs.id);
      featEl.classList.toggle('is-current', fon);
      featEl.classList.toggle('is-playing', fon && playing);
      if (fon && (playing || audio.currentTime > 0)) featEl.classList.add('is-open'); else if (!fon) featEl.classList.remove('is-open');
      var fl = featEl.querySelector('.ivm-feat-go span'); if (fl) fl.textContent = fon && playing ? 'Pause' : (fon && audio.currentTime > 1 ? 'Resume' : 'Play');
      featEl.querySelectorAll('.ivm-feat-art,.ivm-feat-go').forEach(function (b) { if (fs) b.setAttribute('aria-label', (fon && playing ? 'Pause ' : 'Play ') + fs.title); });
    }
  }
  function select(song, play, quiet) {
    if (!song) return;
    var same = cur && cur.id === song.id;
    cur = song;
    if (!same) {
      audio.src = AUDIO + encodeURIComponent(song.file || (song.id + '.mp3'));
      bRange.value = 0; bRange.max = song.seconds || 100; bRange.style.setProperty('--p', '0%');
      bNow.textContent = '0:00'; bAll.textContent = clock(song.seconds);
      bTitle.textContent = song.title || '';
      bEp.textContent = song.episodeTitle || ''; bEp.href = (song.href || '/episodes/' + encodeURIComponent(song.episode || ''));
      bImg.src = img(song.art, 300);
      if (heroImg && song.art) heroImg.src = img(song.art, 750);
      if (heroT) heroT.textContent = song.title || '';
      if (!quiet) address();
      session(song);
      lyricsFor(song);
    }
    paintHearts();
    bar.classList.add('is-on');
    document.documentElement.classList.add('ivm-has-bar');
    if (play) { var p = audio.play(); if (p && p['catch']) p['catch'](function () {}); }
    paintRows();
  }
  function step(dir, auto) {
    var q = queue(); if (!q.length) return;
    var i = cur ? q.indexOf(cur.id) : -1, n = i + dir;
    if (n >= q.length) { if (auto) { paintRows(); return; } n = 0; }   /* the list ends quietly; Next wraps round */
    if (n < 0) n = q.length - 1;
    select(byId(q[n]), true);
  }
  function toggle() {
    if (!cur) { select(byId(queue()[0]), true); return; }
    if (audio.paused) { var p = audio.play(); if (p && p['catch']) p['catch'](function () {}); } else audio.pause();
  }
  function session(song) {
    if (!('mediaSession' in navigator) || !window.MediaMetadata) return;
    try {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: song.title || '', artist: 'InnerVerse', album: 'InnerVerse Music',
        artwork: song.art ? [{ src: img(song.art, 750), sizes: '750x750' }] : []
      });
    } catch (e) {}
  }
  if ('mediaSession' in navigator) {
    [['play', function () { toggle(); }], ['pause', function () { audio.pause(); }],
     ['previoustrack', function () { prev(); }], ['nexttrack', function () { step(1); }],
     ['seekto', function (d) { if (d && d.seekTime != null) audio.currentTime = d.seekTime; }]].forEach(function (h) {
      try { navigator.mediaSession.setActionHandler(h[0], h[1]); } catch (e) {}
    });
  }
  function prev() { if (audio.currentTime > 3) { audio.currentTime = 0; return; } step(-1); }

  audio.addEventListener('play', paintRows);
  /* Continue listening (listen.js, 2026-11-26): the song is remembered on this device (it starts again
     when picked up, as in the app), and the other players stop while this one plays. */
  var L = window.ivListen || null;
  audio.addEventListener('play', function () {
    if (!L || !cur) return;
    L.claim('music');
    L.song({ id: cur.id, title: cur.title, art: cur.art, episodeTitle: cur.episodeTitle, src: AUDIO + encodeURIComponent(cur.file || (cur.id + '.mp3')) });
  });
  if (L) L.on(function (type, who) { if (type === 'claim' && who !== 'music' && !audio.paused) audio.pause(); });
  audio.addEventListener('pause', paintRows);
  audio.addEventListener('ended', function () { step(1, true); });
  audio.addEventListener('error', function () { if (cur) { toast('That song could not load. Check your connection.'); paintRows(); } });
  audio.addEventListener('loadedmetadata', function () {
    if (isFinite(audio.duration) && audio.duration > 0) { bRange.max = Math.floor(audio.duration); bAll.textContent = clock(audio.duration); }
  });
  audio.addEventListener('timeupdate', function () {
    if (dragging) return;
    var t = audio.currentTime || 0, d = +bRange.max || 1;
    bRange.value = t; bRange.style.setProperty('--p', Math.min(100, t / d * 100) + '%');
    bNow.textContent = clock(t);
    lightLyrics();
  });
  audio.addEventListener('seeked', function () { lightLyrics(true); });
  bRange.addEventListener('input', function () {
    dragging = true;
    bRange.style.setProperty('--p', Math.min(100, bRange.value / (+bRange.max || 1) * 100) + '%');
    bNow.textContent = clock(bRange.value);
  });
  bRange.addEventListener('change', function () { dragging = false; try { audio.currentTime = +bRange.value; } catch (e) {} });

  bPP.addEventListener('click', toggle);
  bar.querySelector('.ivm-next').addEventListener('click', function () { step(1); });
  bar.querySelector('.ivm-prev').addEventListener('click', prev);
  bShuf.addEventListener('click', function () { setShuffle(!shuffleOn); });
  function playAll() {
    setShuffle(false, true);
    var q = queue();
    if (q.length) select(byId(q[0]), true); else if (view === 'saved') toast('No saved songs yet.');
  }
  if (playAllBtn) playAllBtn.addEventListener('click', playAll);
  if (shuffleBtn) shuffleBtn.addEventListener('click', function () {
    shuffleOn = true; makeOrder(null); bShuf.setAttribute('aria-pressed', 'true');
    if (!order.length) { if (view === 'saved') toast('No saved songs yet.'); return; }
    select(byId(order[0]), true); toast('Shuffle is on.');
  });
  bHeart.addEventListener('click', function () { if (cur) heart(cur, bHeart); });

  /* ---------------- the pop-out window (desktop; listen.js and player.js, 2026-11-26) ---------------- */
  /* Hands the song, its place and the list it is playing through to the small window, then stops here
     so nothing plays twice. If the browser blocks the window, the song carries on in the page. */
  function srcOf(s) { return AUDIO + encodeURIComponent(s.file || (s.id + '.mp3')); }
  bar.querySelector('.ivm-bar-pop').addEventListener('click', function () {
    var P = window.ivListen;
    if (!cur || !P || !P.pop) return;
    var was = !audio.paused && !audio.ended;
    var q = showing().map(byId).filter(Boolean).map(function (s) {
      return { id: s.id, title: s.title, art: s.art, episodeTitle: s.episodeTitle, seconds: s.seconds, src: srcOf(s) };
    });
    if (!q.some(function (s) { return s.id === cur.id; })) q.unshift({ id: cur.id, title: cur.title, art: cur.art, episodeTitle: cur.episodeTitle, seconds: cur.seconds, src: srcOf(cur) });
    var ok = P.pop({ key: 's:' + cur.id, t: audio.currentTime || 0, play: true, q: q, shuffle: shuffleOn });
    if (!ok) { toast('Your browser blocked the player window.' + (was ? ' Still playing here.' : '')); return; }
    audio.pause();
    toast('Playing in the small window.');
  });


  /* ---------------- lyrics, lit as they are sung ---------------- */
  /* Every lyrics box on the page (the featured block's, the panel's) is a .ivm-lyr with one <p> per line,
     each carrying the second it starts (data-t) and, before a long instrumental, the second the
     singing stops (data-e). A box only lights up while its own song is the one playing. It follows
     the singing unless the listener has just scrolled it themselves. */
  var LEAD = 0.2, pendingSeek = null;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function lyricsHtml(song) {
    return (song.lyrics || []).map(function (l) {
      return '<p class="ivm-ly' + (l.p ? ' ivm-ly-p' : '') + '" data-t="' + (+l.t || 0) + '"' + (l.e != null ? ' data-e="' + (+l.e) + '"' : '') + '>' + esc(l.l) + '</p>';
    }).join('');
  }
  function boxes() { return Array.prototype.slice.call(document.querySelectorAll('.ivm-lyr')); }
  function wireBox(box) {
    if (box._wired) return; box._wired = true;
    var hold = function () { box._held = Date.now(); };
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (ev) { box.addEventListener(ev, hold, { passive: true }); });
    box.addEventListener('click', function (e) {
      var p = e.target.closest('.ivm-ly'); if (!p) return;
      var song = byId(box.getAttribute('data-id')); if (!song) return;
      var t = Math.max(0, (+p.getAttribute('data-t') || 0) - 0.15);
      box._held = 0;
      if (cur && cur.id === song.id && audio.readyState > 0) { try { audio.currentTime = t; } catch (x) {} if (audio.paused) toggle(); }
      else { pendingSeek = t; select(song, true); }
    });
  }
  function lineAt(lines, now) {
    var a = -1;
    for (var i = 0; i < lines.length; i++) { if (+lines[i].getAttribute('data-t') - LEAD <= now) a = i; else break; }
    if (a > -1) { var e = lines[a].getAttribute('data-e'); if (e != null && now > +e) a = -1; }
    return a;
  }
  function lightLyrics(jump) {
    var now = audio.currentTime || 0;
    boxes().forEach(function (box) {
      wireBox(box);
      var mine = !!cur && box.getAttribute('data-id') === cur.id;
      box.classList.toggle('is-live', mine && (audio.currentTime > 0 || !audio.paused));
      var lines = box.querySelectorAll('.ivm-ly'), a = mine ? lineAt(lines, now) : -1;
      if (!box.clientHeight) { box._a = undefined; return; }   /* closed: light it when it opens */
    if (box._a === a && !jump) return;
      box._a = a;
      for (var i = 0; i < lines.length; i++) { lines[i].classList.toggle('is-on', i === a); lines[i].classList.toggle('is-past', a > -1 && i < a); }
      if (a < 0 || (box._held && Date.now() - box._held < 4000)) return;
      var ln = lines[a], top = ln.offsetTop - box.clientHeight * 0.36 + ln.offsetHeight / 2;
      try { box.scrollTo({ top: Math.max(0, top), behavior: reduce || jump ? 'auto' : 'smooth' }); } catch (x) { box.scrollTop = top; }
    });
  }
  audio.addEventListener('loadedmetadata', function () {
    if (pendingSeek == null) return;
    try { audio.currentTime = pendingSeek; } catch (x) {}
    pendingSeek = null;
  });

  /* the lyrics panel: opened from the bar, over the page, with the bar still under it */
  var sheet = null;
  function sheetOpen() { return !!(sheet && !sheet.hidden); }
  function closeSheet() {
    if (!sheetOpen()) return;
    sheet.hidden = true; document.documentElement.classList.remove('ivm-lyr-open');
    bLyr.setAttribute('aria-pressed', 'false');
    try { bLyr.focus(); } catch (x) {}
  }
  function fillSheet(song) {
    if (!sheet) return;
    sheet.querySelector('.ivm-ls-img').src = img(song.art, 300);
    sheet.querySelector('.ivm-ls-t').textContent = song.title || '';
    var ep = sheet.querySelector('.ivm-ls-e'); ep.textContent = song.episodeTitle || ''; ep.href = (song.href || '/episodes/' + encodeURIComponent(song.episode || ''));
    var box = sheet.querySelector('.ivm-lyr'); box.setAttribute('data-id', song.id); box.setAttribute('aria-label', 'Lyrics: ' + (song.title || ''));
    box.innerHTML = lyricsHtml(song); box._a = undefined; box.scrollTop = 0;
  }
  function openSheet() {
    if (!cur || !cur.lyrics || !cur.lyrics.length) return;
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'ivm-lsheet'; sheet.hidden = true;
      sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'false'); sheet.setAttribute('aria-labelledby', 'ivm-ls-t');
      sheet.innerHTML = '<div class="ivm-ls-card"><div class="ivm-ls-head"><img class="ivm-ls-img" alt="" width="52" height="52">' +
        '<div class="ivm-ls-txt"><span class="ivm-ls-k">' + I_LYRICS.replace('width="19" height="19"', 'width="13" height="13"') + 'Lyrics</span><span class="ivm-ls-t" id="ivm-ls-t"></span><a class="ivm-ls-e" href="#"></a></div>' +
        '<button type="button" class="ivm-ls-x" aria-label="Close the lyrics"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg></button></div>' +
        '<div class="ivm-lyr ivm-lyr-big" tabindex="0"></div></div>';
      document.body.appendChild(sheet);
      sheet.addEventListener('click', function (e) { if (e.target === sheet || e.target.closest('.ivm-ls-x')) closeSheet(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheetOpen()) closeSheet(); });
    }
    fillSheet(cur);
    sheet.style.bottom = bar.offsetHeight + 'px';
    sheet.hidden = false; document.documentElement.classList.add('ivm-lyr-open');
    bLyr.setAttribute('aria-pressed', 'true');
    lightLyrics(true);
    try { sheet.querySelector('.ivm-ls-x').focus(); } catch (x) {}
  }
  function lyricsFor(song) {
    var has = !!(song && song.lyrics && song.lyrics.length);
    bLyr.hidden = !has;
    bar.classList.toggle('has-lyr', has);
    if (sheetOpen()) { if (has) fillSheet(song); else closeSheet(); }
    lightLyrics(true);
  }
  bLyr.addEventListener('click', function () { if (sheetOpen()) closeSheet(); else openSheet(); });
  window.addEventListener('resize', function () { if (sheetOpen()) sheet.style.bottom = bar.offsetHeight + 'px'; });

  /* ---------------- the featured song ---------------- */
  if (featEl) {
    featEl.addEventListener('click', function (e) {
      var song = byId(featEl.getAttribute('data-id')); if (!song) return;
      if (e.target.closest('a') || e.target.closest('.ivm-lyr')) return;
      if (e.target.closest('.ivm-share')) { share(song); return; }
      if (e.target.closest('.ivm-heart')) { heart(song, e.target.closest('.ivm-heart')); return; }
      if (e.target.closest('.ivm-feat-art,.ivm-feat-go')) { if (cur && cur.id === song.id) toggle(); else select(song, true); }
    });
  }
  boxes().forEach(wireBox);

  /* ---------------- a link to one song ---------------- */
  function linkFor(song) { return window.location.origin + '/music?song=' + encodeURIComponent(slugOf(song)); }
  function share(song) {
    var u = linkFor(song);
    if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
      navigator.share({ title: song.title + ' | InnerVerse Music', url: u })['catch'](function () {});
      return;
    }
    var done = function () { toast('Link copied.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, function () { fallbackCopy(u, done); });
    else fallbackCopy(u, done);
  }
  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-999px;top:0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('Could not copy the link.'); }
    document.body.removeChild(ta);
  }

  /* ---------------- hearts (the app's own library) ---------------- */
  /* Every row carries its heart from the start, so nothing shifts when the library answers. For a
     Plus+ member it saves the song; for anyone else it opens the Plus+ pitch (Chance, 2026-11-25). */
  function isSaved(id) { var x = lib && lib.get('s:' + id); return !!(x && x.saved); }
  function savedIds() { return songs.filter(function (s) { return isSaved(s.id); }).map(function (s) { return s.id; }); }
  function paintHeart(h, s) {
    var on = isSaved(s.id);
    h.classList.toggle('is-on', on);
    h.setAttribute('aria-pressed', on ? 'true' : 'false');
    h.setAttribute('aria-label', (on ? 'Remove ' : 'Save ') + s.title + (on ? ' from My library' : ' to My library'));
  }
  function paintHearts() {
    listEl.querySelectorAll('.ivm-row').forEach(function (r) {
      var s = byId(r.getAttribute('data-id')), h = r.querySelector('.ivm-heart');
      if (s && h) paintHeart(h, s);
    });
    if (cur) paintHeart(bHeart, cur);
    if (featEl) { var fsg = byId(featEl.getAttribute('data-id')), fh = featEl.querySelector('.ivm-heart'); if (fsg && fh) paintHeart(fh, fsg); }
    var n = savedIds().length, c = document.getElementById('ivm-saved-n');
    if (c) { c.textContent = n ? String(n) : ''; c.hidden = !n; }
  }
  function heart(song, from) {
    if (!member()) { pitch(from); return; }
    var on = !isSaved(song.id);
    if (on && shown) shown[song.id] = true;
    lib.put('s:' + song.id, { saved: on }).then(function () { toast(on ? 'Saved to My library.' : 'Removed from My library.'); },
      function () { toast('Not saved. Check your connection.'); });
  }
  if (lib) lib.on(function (key) { if (/^s:/.test(key)) { paintHearts(); announce(); } });

  /* ---------------- not a member: what the heart is for, and the way in ---------------- */
  /* Opens over the page, so a song that is playing keeps playing. Someone signed in whose plan has
     lapsed is sent to /library, which carries the reactivate buttons. */
  var TRIAL = 'https://innerverse-members.chance-5da.workers.dev/join?plan=monthly&trial=1';
  var pitchEl = null, pitchBack = null;
  function closePitch() {
    if (!pitchEl || pitchEl.hidden) return;
    pitchEl.hidden = true;
    if (pitchBack && pitchBack.focus) { try { pitchBack.focus(); } catch (e) {} }
    pitchBack = null;
  }
  function pitch(from) {
    var m = window.ivMembership, signedIn = !!(m && m.getToken && m.getToken()), base = window.IV_BASE || '';
    if (!pitchEl) {
      pitchEl = document.createElement('div');
      pitchEl.className = 'ivm-pitch'; pitchEl.hidden = true;
      pitchEl.setAttribute('role', 'dialog'); pitchEl.setAttribute('aria-modal', 'true'); pitchEl.setAttribute('aria-labelledby', 'ivm-pitch-h');
      document.body.appendChild(pitchEl);
      pitchEl.addEventListener('click', function (e) {
        if (e.target === pitchEl || e.target.closest('.ivm-pitch-x')) { closePitch(); return; }
        if (e.target.closest('.ivm-pitch-login') && m && m.loginUrl) window.location.href = m.loginUrl();
      });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePitch(); });
    }
    var X = '<button type="button" class="ivm-pitch-x" aria-label="Close"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg></button>';
    var K = '<div class="ivm-pitch-k">' + I_HEART.replace('width="17" height="17"', 'width="13" height="13"') + '<span>InnerVerse Plus+</span></div>';
    pitchEl.innerHTML = '<div class="ivm-pitch-card">' + X + K + (signedIn
      ? '<h2 id="ivm-pitch-h">Pick your library back up</h2>' +
        '<p>Saving songs is part of Plus+. Reactivate and everything you saved is here again, on the website and in the app.</p>' +
        '<a class="ivm-pitch-btn ivm-pitch-primary" href="' + base + '/library">Reactivate Plus+</a>'
      : '<h2 id="ivm-pitch-h">Keep the songs you love</h2>' +
        '<p>Saving is part of Plus+. Members keep their favorite songs and episodes in one library, on the website and in the app, along with every full, extended episode.</p>' +
        '<a class="ivm-pitch-btn ivm-pitch-primary" href="' + TRIAL + '">Start your 7-day free trial<span>then $9 a month</span></a>' +
        '<a class="ivm-pitch-btn" href="' + base + '/library">See what a library holds</a>' +
        '<button type="button" class="ivm-pitch-login">Already a member? Log in</button>') + '</div>';
    pitchBack = from || null;
    pitchEl.hidden = false;
    var first = pitchEl.querySelector('.ivm-pitch-primary'); if (first) { try { first.focus(); } catch (e) {} }
  }

  /* ---------------- All songs and Saved ---------------- */
  /* In the Saved view a song whose heart is taken off stays in place until the view is opened
     again, so a slip of the finger is one tap to undo. */
  var view = 'all', shown = null, query = '';
  var tabs = document.getElementById('ivm-tabs'), emptyEl = document.getElementById('ivm-empty'), playAllLabel = playAllBtn && playAllBtn.querySelector('span');
  function matches(s) {
    if (!query) return true;
    var hay = ((s.title || '') + ' ' + (s.episodeTitle || '')).toLowerCase();
    return query.split(/\s+/).every(function (t) { return !t || hay.indexOf(t) > -1; });
  }
  function address() {
    if (LIBMODE) return;
    var q = [];
    if (view === 'saved') q.push('view=saved');
    if (cur) q.push('song=' + encodeURIComponent(slugOf(cur)));
    try { window.history.replaceState(null, '', '/music' + (q.length ? '?' + q.join('&') : '')); } catch (e) {}
  }
  function announce() {
    try { document.dispatchEvent(new CustomEvent('ivm:view', { detail: { showing: showing().length, saved: savedIds().length } })); } catch (e) {}
  }
  function paintView() {
    if (LIBMODE) {
      /* only the saved songs are in the list, newest save first */
      var at = function (s) { var x = lib && lib.get('s:' + s.id); return (x && x.savedAt) || 0; };
      var mine = songs.filter(function (s) { return shown && shown[s.id]; }).sort(function (a, b) { return at(b) - at(a); });
      listEl.innerHTML = mine.map(function (s, i) { return rowHtml(s, i + 1); }).join('');
    }
    var n = 0;
    listEl.querySelectorAll('.ivm-row').forEach(function (r) {
      var s = byId(r.getAttribute('data-id'));
      var on = !!s && (view === 'all' || !!(shown && shown[s.id])) && matches(s);
      r.hidden = !on;
      if (on) { n += 1; var num = r.querySelector('.ivm-num'); if (num) num.textContent = String(n); }
    });
    if (tabs) tabs.querySelectorAll('.ivm-tab').forEach(function (t) {
      var on = t.getAttribute('data-view') === view;
      t.classList.toggle('is-on', on); t.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (playAllLabel) playAllLabel.textContent = view === 'saved' ? 'Play saved' : 'Play all';
    if (emptyEl) emptyEl.hidden = !(view === 'saved' && n === 0);
    root.classList.toggle('ivm-view-saved', view === 'saved');
    order = null;
    paintHearts(); paintRows(); announce();
  }
  function setView(next) {
    if (next === 'saved') {
      if (!member()) return;
      lib.load().then(function () {
        view = 'saved'; shown = {};
        savedIds().forEach(function (id) { shown[id] = true; });
        paintView(); address();
      }, function () { toast('Your library could not load. Check your connection.'); });
      return;
    }
    view = 'all'; shown = null;
    paintView(); address();
  }
  if (tabs) tabs.addEventListener('click', function (e) {
    var t = e.target.closest('.ivm-tab'); if (!t) return;
    setView(t.getAttribute('data-view'));
  });
  if (emptyEl) emptyEl.addEventListener('click', function (e) { if (e.target.closest('[data-view]')) setView('all'); });

  var started = false;
  function startLibrary() {
    if (started || !member() || !window.fetch) return;
    started = true;
    lib.load().then(function () {
      if (LIBMODE || wantSaved) { wantSaved = false; setView('saved'); } else paintHearts();
    }, function () { started = false; });
  }
  var wantSaved = false;
  try { wantSaved = !LIBMODE && new URLSearchParams(window.location.search).get('view') === 'saved'; } catch (e) {}
  startLibrary();
  if (window.MutationObserver) new MutationObserver(startLibrary).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  window.ivMusic = {
    setQuery: function (q) { query = String(q || '').toLowerCase().trim(); paintView(); },
    playAll: playAll, toast: toast
  };

  /* ---------------- the list ---------------- */
  listEl.addEventListener('click', function (e) {
    var row = e.target.closest('.ivm-row'); if (!row) return;
    var song = byId(row.getAttribute('data-id')); if (!song) return;
    if (e.target.closest('a')) return;                                   /* the episode link goes to the episode */
    if (e.target.closest('.ivm-share')) { share(song); return; }
    if (e.target.closest('.ivm-heart')) { heart(song, e.target.closest('.ivm-heart')); return; }
    if (cur && cur.id === song.id) toggle(); else select(song, true);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== ' ' || !cur || e.defaultPrevented) return;
    var t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(t.tagName || ''))) return;
    e.preventDefault(); toggle();
  });

  function rowHtml(s, n) {
    var art = img(s.art, 300);
    return '<li class="ivm-row" data-id="' + esc(s.id) + '">' +
      '<button type="button" class="ivm-play" aria-label="Play ' + esc(s.title) + '"><span class="ivm-num">' + n + '</span><span class="ivm-ico">' + I_PLAY + '</span><span class="ivm-eq" aria-hidden="true"><i></i><i></i><i></i></span></button>' +
      (art ? '<img class="ivm-cover" src="' + esc(art) + '" alt="" width="56" height="56" loading="lazy" decoding="async">' : '<span class="ivm-cover ivm-cover-none"></span>') +
      '<div class="ivm-main"><span class="ivm-title">' + esc(s.title) + '</span><a class="ivm-ep" href="' + esc(s.href || '/episodes/' + encodeURIComponent(s.episode || '')) + '">' + esc(s.episodeTitle) + '</a></div>' +
      '<span class="ivm-date">' + esc(monthYear(s.date || dates[s.episode] || s.added)) + '</span>' +
      '<span class="ivm-acts"><button type="button" class="ivm-act ivm-share" aria-label="Copy a link to ' + esc(s.title) + '">' + I_LINK + '</button>' +
        '<button type="button" class="ivm-act ivm-heart" aria-pressed="false" aria-label="Save ' + esc(s.title) + ' to My library">' + I_HEART + '</button></span>' +
      '<span class="ivm-len">' + clock(s.seconds) + '</span></li>';
  }
  function sig(list) { return list.map(function (s) { return [s.id, s.title, s.seconds, s.art, s.episodeTitle].join('|'); }).join('\n'); }
  function totals() {
    var sec = songs.reduce(function (a, s) { return a + (parseInt(s.seconds, 10) || 0); }, 0), h = Math.floor(sec / 3600), m = Math.round(sec % 3600 / 60);
    if (m === 60) { h += 1; m = 0; }
    var c = document.getElementById('ivm-count'), r = document.getElementById('ivm-run');
    if (c) c.textContent = songs.length + (songs.length === 1 ? ' song' : ' songs');
    if (r) r.textContent = (h ? h + ' hr ' : '') + m + ' min';
  }

  /* ---------------- a song named in the address ---------------- */
  function fromAddress() {
    if (LIBMODE) return;
    var id = ''; try { id = new URLSearchParams(window.location.search).get('song') || ''; } catch (e) {}
    var s = id && bySlug(id);
    if (!s) {
      /* Continue listening: the song last played on this device waits in the bar, one tap away */
      var c = window.ivListen && window.ivListen.cur(), rid = c && /^s:/.test(c.key) ? c.key.slice(2) : '';
      var rs = rid && byId(rid);
      if (rs && !cur) select(rs, false, true);
      return;
    }
    select(s, false);
    var r = rowOf(s.id);
    if (r) { r.classList.add('is-linked'); try { r.scrollIntoView({ block: 'center' }); } catch (e) { r.scrollIntoView(); } }
  }
  fromAddress();

  /* ---------------- the live list (a song added since the last build) ---------------- */
  if (data.live && window.fetch) {
    fetch(data.live).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var live = d && d.songs;
      if (!live || !live.length || sig(live) === sig(songs)) return;
      var hadSong = !!cur;
      songs = live; order = null;
      if (!LIBMODE) listEl.innerHTML = songs.map(function (s, i) { return rowHtml(s, i + 1); }).join('');
      totals(); paintView();
      if (!hadSong) fromAddress();
    })['catch'](function () {});
  }
})();
