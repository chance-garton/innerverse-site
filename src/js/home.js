/* Carried over from the old site's Code Injection block iv-home (live 2026-10-28). Path read through ivPath(). */

(function () {
  'use strict';
  /* ============================================================
     IV HOME (release one, 2026-09-22; phone layout 2026-09-23b; desktop search 2026-09-23c). Draws the homepage around
     the H1, hook and identity paragraph that the old site's code
     block serves as real HTML inside #iv-home-root. Runs only on a
     page carrying that root, on the paths in HOME_PATHS. Reads the
     innerverse-data static files only; never Airtable.
     Member state: html.iv-plus-member (precheck + nav live check).
     Doc: claude/iv-home.md
     ============================================================ */
  if (window.__ivHomeStarted) return;
  var HOME_PATHS = ['/', '/home-2026'];
  var path = (ivPath().replace(/\/+$/, '') || '/').toLowerCase();
  if (HOME_PATHS.indexOf(path) === -1) return;
  var root = document.getElementById('iv-home-root');
  if (!root) return;
  window.__ivHomeStarted = true;

  var DATA = 'https://raw.githubusercontent.com/chance-garton/innerverse-data/main/';
  /* Copied images load from R2 (image move, stage 3); anything else as before. */
  var ivR2 = function (u) { return (window.ivImgR2 && window.ivImgR2(u)) || u; }
  var PORTRAIT_DESKTOP = ivR2('https://images.innerversepodcast.com/sq/9c1dfacf-dd4d-4987-95d7-3a2a1a57d65d/chance-garton-hero-circular-feather-portrait/w750.webp');
  var PORTRAIT_PHONE = ivR2('https://images.innerversepodcast.com/sq/0d1c6b4a-baa8-46a6-8e7a-7b5ad8f90fd5/chance-garton-hero-portrait/w500.webp');
  var HOST_IMG = (window.ivImg ? window.ivImg('https://images.innerversepodcast.com/sq/chance-garton-innerverse-site-main-data-images-incoming-site-photos-2026-11-22/chance-garton-tuning-fork/orig.jpg', 750) : '') || 'https://images.innerversepodcast.com/sq/chance-garton-innerverse-site-main-data-images-incoming-site-photos-2026-11-22/chance-garton-tuning-fork/orig.jpg';
  var PLUS_LOGO = ivR2('https://images.innerversepodcast.com/sq/c3607ade-e087-4b27-af0f-e0913f4dc3d0/plus-asset/w300.webp');
  var CHECKOUT_TRIAL = 'https://innerverseplus.memberful.com/checkout?plan=149343';
  var ABOUT_URL = '/about';
  var GUEST_SHOW = 'Chance Guest Spots';
  var SHOW_LABEL = { 'Chance Guest Spots': 'Chance on Other Podcasts' };
  var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  var PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"></path></svg>';
  var PLAY_LG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"></path></svg>';
  var ARROW = '<svg class="ivh-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>';
  var CHEV_L = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"></path></svg>';
  var CHEV_R = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6"></path></svg>';
  var SEARCH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>';
  var LOCK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>';

  var I_CHAT = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"></path></svg>';
  var I_LIB = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z"></path></svg>';
  var I_MUSIC = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l10-2v12"></path><circle cx="6.5" cy="18" r="2.5"></circle><circle cx="16.5" cy="16" r="2.5"></circle></svg>';
  var I_FIELD = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="12" rx="5" ry="9"></ellipse><ellipse cx="12" cy="12" rx="9" ry="9"></ellipse><circle cx="12" cy="12" r="1.4"></circle></svg>';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* No em or en dashes ever reach the page, whatever the data says. */
  function clean(s) { return String(s == null ? '' : s).replace(/\s*[\u2013\u2014]\s*/g, ', '); }
  function $(sel, ctx) { return (ctx || root).querySelector(sel); }
  function relUrl(u) {
    try { var x = new URL(u, location.origin); return x.pathname + x.search; } catch (e) { return u || '/episodes'; }
  }
  function epHref(e) { return e.url ? relUrl(e.url) : '/episodes/' + encodeURIComponent(e.slug); }
  /* Sizing lives in the iv-img HEADER block now, so every page asks the CDN
     the same way. The fallback keeps this block working on its own. */
  function sized(u, w) {
    if (window.ivImg) return window.ivImg(u, w);
    return u || '';
  }
  /* 2026-11-05 (Chance): a Vibe Rant card names its episode number, as the episode page's breadcrumb does; Vibe Rant wins the label over Inner Whirled. */
  function showOf(e) {
    var shows = e.shows || [];
    if (shows.indexOf('Vibe Rant') >= 0 && shows.indexOf('Astro-Herbalism') < 0) return (SHOW_LABEL['Vibe Rant'] || 'Vibe Rant') + (e.num != null && e.num !== '' ? ' \u00b7 Episode ' + e.num : '');
    var s = shows[0] || 'InnerVerse'; if (/^innerverse$/i.test(s)) s = 'InnerVerse'; return SHOW_LABEL[s] || s;
  }
  function monthYear(d) {
    var p = String(d || '').split('-');
    return p.length >= 2 && MONTHS[+p[1] - 1] ? MONTHS[+p[1] - 1] + ' ' + p[0] : '';
  }
  function plusTitle(t) { return clean(String(t || '').replace(/\s*\(PLUS\)\s*$/i, '')); }
  function byDateDesc(list) {
    return list.map(function (e, i) { return [e, i]; }).sort(function (a, b) {
      var x = a[0].date || '', y = b[0].date || '';
      return x < y ? 1 : x > y ? -1 : a[1] - b[1];
    }).map(function (p) { return p[0]; });
  }
  function getJSON(file) {
    return fetch(DATA + file).then(function (r) { if (!r.ok) throw new Error(file + ' ' + r.status); return r.json(); });
  }
  function thumbHtml(src, cls, playCls, eager) {
    return '<div class="ivh-thumb' + (src ? '' : ' ivh-thumb-empty') + (cls ? ' ' + cls : '') + '">' +
      (src ? '<img src="' + esc(src) + '" alt="" ' + (eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"') + ' decoding="async">' : '') +
      (playCls === 'none' ? '' : '<div class="ivh-play' + (playCls ? ' ' + playCls : '') + '">' + (playCls === 'ivh-play-hero' ? PLAY_LG : PLAY) + '</div>') + '</div>';
  }

  /* ---------------- build (synchronously, before first paint) ---------------- */
  var hero = $('.ivh-hero');
  var heroText = $('.ivh-hero-text');
  var identity = $('.ivh-identity');
  if (!hero || !heroText) return;
  var nameLink = $('.ivh-namelink');
  if (nameLink) nameLink.setAttribute('href', ABOUT_URL);

  /* A Plus+ member's hero (2026-11-29): a welcome in place of the paragraph that introduces the show to a stranger. */
  var heroMember = document.createElement('div');
  heroMember.className = 'ivh-hero-member';
  heroMember.innerHTML = '<div class="ivh-label">InnerVerse Plus+ &middot; Member</div><p class="ivh-hero-welcome" id="ivh-welcome">Welcome back.</p>';
  heroText.appendChild(heroMember);

  var heroExtra = document.createElement('div');
  heroExtra.className = 'ivh-hero-extra';
  heroExtra.style.display = 'contents';
  heroExtra.innerHTML =
    '<div class="ivh-btns">' +
      '<a class="ivh-btn ivh-btn-primary" id="ivh-watch-latest" href="/episodes">Watch the latest</a>' +
      '<a class="ivh-btn ivh-btn-secondary" id="ivh-explore-archive" href="/episodes">Explore the archive</a>' +
    '</div>' +
    '<div class="ivh-cred">Independently produced since 2015</div>';
  heroText.appendChild(heroExtra);

  var art = document.createElement('div');
  art.className = 'ivh-art';
  art.innerHTML =
    '<div class="ivh-art-stage">' +
      '<div class="ivh-art-glow"></div><div class="ivh-art-ring"></div>' +
      '<picture class="ivh-portrait">' +
        '<source media="(max-width: 1024px)" srcset="' + PORTRAIT_PHONE + '">' +
        '<img src="' + PORTRAIT_DESKTOP + '" alt="Chance Garton, host of InnerVerse" loading="eager" fetchpriority="high" decoding="async">' +
      '</picture>' +
    '</div>' +
    '<div class="ivh-latest-wrap">' +
      '<div class="ivh-label ivh-latest-eyebrow">' + (document.documentElement.classList.contains('iv-plus-member') ? '&nbsp;' : 'New episode') + '</div>' +
      '<a class="ivh-latest" id="ivh-latest" href="/episodes">' +
        thumbHtml('', '', 'none', true) +
        '<div class="ivh-latest-body"><div class="ivh-label-sm">Latest</div>' +
        '<div class="ivh-latest-title"><span class="ivh-skel" style="width:90%"></span></div></div>' +
      '</a>' +
    '</div>';
  hero.appendChild(art);

  var skelCards = '';
  for (var i = 0; i < 6; i++) {
    skelCards += '<a class="ivh-card" href="/episodes">' + thumbHtml('', '', 'none') +
      '<div class="ivh-card-body"><div class="ivh-label-sm">&nbsp;</div><div class="ivh-card-title"><span class="ivh-skel" style="width:85%"></span></div></div></a>';
  }

  var rest = document.createElement('div');
  rest.className = 'ivh-rest';
  rest.innerHTML =
    /* Explore */
    '<section class="ivh-explore" aria-labelledby="ivh-explore-h"><div class="ivh-wrap">' +
      '<div class="ivh-head-text" style="gap:8px"><div class="ivh-label">Explore InnerVerse</div>' +
      '<h2 class="ivh-h2" id="ivh-explore-h">What are you curious about?</h2></div>' +
      '<div class="ivh-search" id="ivh-search">' +
        '<label class="ivh-field">' + SEARCH +
          '<input class="ivh-input" id="iv-home-q" type="search" autocomplete="off" spellcheck="false" placeholder="a topic, a guest, a feeling" aria-label="Search episodes" role="combobox" aria-expanded="false" aria-controls="ivh-drop" aria-autocomplete="list">' +
          '<button type="button" class="ivh-find" id="ivh-find">Find</button>' +
        '</label>' +
        '<div class="ivh-drop" id="ivh-drop" role="listbox"></div>' +
      '</div>' +
    '</div></section>' +

    /* Continue listening (listen.js, 2026-11-26; its own section above the newest episodes since 2026-11-29). Members only. */
    '<section class="ivh-sec ivh-cont" id="ivh-cont-sec" hidden><div class="ivh-wrap"><div class="ivcl-rowwrap" id="ivh-continue" hidden></div></div></section>' +

    /* New this month */
    '<section class="ivh-sec ivh-new" aria-labelledby="ivh-new-h"><div class="ivh-wrap">' +
      '<div class="ivh-head"><div class="ivh-head-text"><div class="ivh-label">Latest</div>' +
      '<h2 class="ivh-h2" id="ivh-new-h">New this month</h2></div>' +
      '<a class="ivh-btn ivh-btn-secondary ivh-btn-sm ivh-new-all" href="/episodes"><span>View all episodes</span>' + ARROW + '</a></div>' +
      '<div class="ivh-grid" id="ivh-grid">' + skelCards + '</div>' +
      '<div class="ivh-new-foot"><a class="ivh-btn ivh-btn-secondary ivh-btn-sm ivh-new-all" href="/episodes"><span>View all episodes</span>' + ARROW + '</a></div>' +
    '</div></section>' +

    /* Reels (2026-12-06): the newest YouTube Shorts, filled in below from shorts.json; hidden until they load. */
    '<section class="ivh-sec ivh-reels" id="ivh-reels" aria-labelledby="ivh-reels-h" hidden><div class="ivh-wrap">' +
      '<div class="ivh-head"><div class="ivh-head-text"><div class="ivh-label">Short clips</div>' +
      '<h2 class="ivh-h2" id="ivh-reels-h">Reels</h2></div>' +
      '<div class="ivh-reels-ctl">' +
        '<button type="button" class="ivh-reels-nav" data-dir="-1" aria-label="Earlier reels" disabled>' + CHEV_L + '</button>' +
        '<button type="button" class="ivh-reels-nav" data-dir="1" aria-label="More reels">' + CHEV_R + '</button>' +
        '<a class="ivh-btn ivh-btn-secondary ivh-btn-sm" href="/reels"><span>See all reels</span>' + ARROW + '</a></div></div>' +
      '<div class="ivh-reelrow" id="ivh-reelrow"></div>' +
      '<div class="ivh-reels-foot"><a class="ivh-btn ivh-btn-secondary ivh-btn-sm" href="/reels"><span>See all reels</span>' + ARROW + '</a></div>' +
    '</div></section>' +

    /* Plus+ */
    '<section class="ivh-plus" id="ivh-plus" aria-labelledby="ivh-plus-h"><div class="ivh-wrap">' +
      '<div class="ivh-plus-visitor">' +
        '<div class="ivh-plus-text">' +
          '<div class="ivh-plus-brand"><img class="ivh-plus-logo" src="' + sized(PLUS_LOGO, 300) + '" alt="" loading="lazy" width="52" height="52"><div class="ivh-label">InnerVerse Plus+</div></div>' +
          '<h2 class="ivh-h2 ivh-h2-lg" id="ivh-plus-h">Go deeper.</h2>' +
          '<p class="ivh-plus-line">The free show begins the journey.<br><em>Plus+ is your initiation.</em></p>' +
          '<ul class="ivh-perks">' +
            '<li>The full, extended version of every episode</li>' +
            '<li>The complete Plus+ archive</li>' +
            '<li>A private podcast feed for your app</li>' +
            '<li>The Inner Circle, our members\' chat with Chance</li>' +
          '</ul>' +
          '<div class="ivh-plus-cta"><div class="ivh-btns">' +
            '<a class="ivh-btn ivh-btn-gold" href="' + CHECKOUT_TRIAL + '">Start your 7-day free trial</a>' +
            '<a class="ivh-btn ivh-btn-secondary ivh-btn-md" id="ivh-plus-login" href="/plus">Already a member? Log in</a>' +
          '</div><div class="ivh-small">Then $9 a month. Cancel any time. Every full episode, unlocked.</div></div>' +
        '</div>' +
        '<div class="ivh-plus-art"><a id="ivh-plus-art" href="/plus">' +
          '<div class="ivh-plus-frame"><div class="ivh-play ivh-play-gold">' + PLAY_LG + '</div></div>' +
          '<div class="ivh-plus-meta"><div class="ivh-label-sm" id="ivh-plus-art-label">Full episode</div>' +
          '<span class="ivh-badge">' + LOCK + 'Plus+</span></div>' +
        '</a></div>' +
      '</div>' +
      '<div class="ivh-plus-member">' +
        '<div class="ivh-member-head"><img class="ivh-plus-logo" src="' + sized(PLUS_LOGO, 300) + '" alt="" loading="lazy" width="52" height="52">' +
          '<div class="ivh-member-head-text"><div class="ivh-label">InnerVerse Plus+ &middot; Member</div>' +
          '<h2 class="ivh-h2">Your membership</h2></div></div>' +
        '<div class="ivh-shorts">' +
          '<a class="ivh-short" href="https://circle.innerversepodcast.com/"><span class="ivh-short-i">' + I_CHAT + '</span>' +
            '<span class="ivh-short-text"><span class="ivh-short-t">Inner Circle chat</span><span class="ivh-short-d">Talk with Chance and the other members</span></span></a>' +
          '<a class="ivh-short" href="/library"><span class="ivh-short-i">' + I_LIB + '</span>' +
            '<span class="ivh-short-text"><span class="ivh-short-t">My library</span><span class="ivh-short-d">Your saved episodes, songs and notes</span></span></a>' +
          '<a class="ivh-short" href="/music"><span class="ivh-short-i">' + I_MUSIC + '</span>' +
            '<span class="ivh-short-text"><span class="ivh-short-t">InnerVerse Music</span><span class="ivh-short-d">Every song from the show</span></span></a>' +
          '<a class="ivh-short" href="/biofield-anatomy"><span class="ivh-short-i">' + I_FIELD + '</span>' +
            '<span class="ivh-short-text"><span class="ivh-short-t">Biofield Anatomy</span><span class="ivh-short-d">The interactive 3D map</span></span></a>' +
        '</div>' +
      '</div>' +
    '</div></section>' +

    /* Host */
    '<section class="ivh-sec ivh-host" aria-labelledby="ivh-host-h"><div class="ivh-wrap">' +
      '<img class="ivh-host-img" src="' + HOST_IMG + '" alt="Chance Garton holding a tuning fork" width="1254" height="1254" loading="lazy" decoding="async">' +
      '<div class="ivh-host-text">' +
        '<div class="ivh-label">The host</div>' +
        '<h2 class="ivh-h2" id="ivh-host-h">Chance Garton</h2>' +
        '<p class="ivh-host-p">Creator, host, editor and producer of InnerVerse since 2015.</p>' +
        '<p class="ivh-host-p ivh-host-p2">A mythologist, philologist, and energy medicine specialist, with hundreds of remote sessions behind him. The show began as one question: how do you build a life around work that means something?</p>' +
        '<div class="ivh-btns">' +
          '<a class="ivh-btn ivh-btn-secondary" href="' + ABOUT_URL + '">About InnerVerse</a>' +
          '<a class="ivh-btn ivh-btn-secondary" href="/episodes?show=' + encodeURIComponent(GUEST_SHOW) + '">Chance on other shows</a>' +
        '</div>' +
      '</div>' +
    '</div></section>' +

    /* Get Tuned */
    '<section class="ivh-sec ivh-tuned" aria-labelledby="ivh-tuned-h"><div class="ivh-wrap">' +
      '<div class="ivh-head"><div class="ivh-head-text"><div class="ivh-label">Get Tuned</div>' +
      '<h2 class="ivh-h2" id="ivh-tuned-h">Work with Chance</h2></div></div>' +
      '<div class="ivh-offers">' +
        '<div class="ivh-offer"><div class="ivh-label">Transformative energy work</div>' +
          '<h3 class="ivh-offer-title">Biofield Tuning</h3>' +
          '<p class="ivh-offer-p">A sound-based practice that works with the field around your body. Tuning forks find where energy is stuck and bring it back into flow. Sessions over Zoom, recorded for you to keep.</p>' +
          '<div><a class="ivh-btn ivh-btn-primary ivh-btn-md" href="/biofield-tuning">Learn more</a></div></div>' +
        '<div class="ivh-offer"><div class="ivh-label">Natal Charts, Tarot Cards, &amp; I Ching Readings</div>' +
          '<h3 class="ivh-offer-title">30 Minute Consultations</h3>' +
          '<p class="ivh-offer-p">Have something you want to look at with me, or looking for guidance? We can consult oracular tools, read your chart, or just have a conversation about whatever you choose.</p>' +
          '<div><a class="ivh-btn ivh-btn-primary ivh-btn-md" href="/biofield-tuning">Learn more</a></div></div>' +
      '</div>' +
    '</div></section>';
  root.appendChild(rest);

  /* Reels row: each tile opens that reel on /reels, where a swipe brings the next one. The row shows whole reels
     only and has no scrollbar: the two arrows page it on a computer, a swipe moves it on a phone (2026-12-07). */
  fetch(DATA + 'shorts.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    var xs = (j && j.shorts) || [];
    var row = document.getElementById('ivh-reelrow'), sec = document.getElementById('ivh-reels');
    if (!xs.length || !row || !sec) return;
    function len(s) { s = Math.round(+s || 0); return s > 0 ? Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2) : ''; }
    row.innerHTML = xs.slice(0, 12).map(function (x) {
      var d = len(x.seconds);
      return '<a class="ivr-tile" href="/reels?v=' + encodeURIComponent(x.id) + '">' +
        '<span class="ivr-tile-pic"><img src="https://i.ytimg.com/vi/' + esc(x.id) + '/oardefault.jpg" alt="" width="270" height="480" loading="lazy" decoding="async" ' +
        'onload="if(this.naturalWidth<=120&&!this.dataset.f){this.dataset.f=1;this.src=\'https://i.ytimg.com/vi/' + esc(x.id) + '/hqdefault.jpg\'}">' +
        (d ? '<span class="ivr-tile-d">' + d + '</span>' : '') + '</span>' +
        '<span class="ivr-tile-t">' + esc(clean(x.title)) + '</span></a>';
    }).join('');
    sec.hidden = false;
    var navs = sec.querySelectorAll('.ivh-reels-nav');
    function sync() {
      var max = row.scrollWidth - row.clientWidth;
      Array.prototype.forEach.call(navs, function (b) {
        b.hidden = max <= 4;
        b.disabled = +b.getAttribute('data-dir') < 0 ? row.scrollLeft <= 4 : row.scrollLeft >= max - 4;
      });
    }
    Array.prototype.forEach.call(navs, function (b) {
      b.addEventListener('click', function () {
        var gap = parseFloat(getComputedStyle(row).columnGap) || 16;
        row.scrollBy({ left: +b.getAttribute('data-dir') * (row.clientWidth + gap), behavior: 'smooth' });
      });
    });
    row.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  }).catch(function () {});

  /* ---------------- phone: the latest episode and the search on screen 1 ----------------
     Phones (up to 700px) get a separate layout (claude/iv-home.md, "Phone layout").
     The CSS reorders the served pieces; this adds the phone-only latest block
     and the spacer, fits the teaser to the fold, and rotates try terms in the search placeholder. */
  var PHONE_MQ = window.matchMedia ? window.matchMedia('(max-width: 700px)') : { matches: false };
  var TRY_TERMS = ['astrotheology', 'biofield tuning', 'tartaria', 'gematria', 'etymology', 'sound healing',
    'gnosticism', 'atlantis', 'sacred geometry', 'terrain theory', 'chakras', 'synchronicity', 'plant medicine',
    'oera linda', 'mud flood', 'simulation theory', 'Dylan Saccoccio', 'Mario Garza', 'Marty Leeds',
    'Eileen McKusick', 'Kyle Denton', 'Jason Quitt', 'Steven Young', 'Topher Gardner',
    'grief', 'fear', 'dreams', 'trauma', 'initiation', 'purpose', 'death', 'healing', 'sleep'];
  var mlatest = document.createElement('a');
  mlatest.className = 'ivh-mlatest';
  mlatest.setAttribute('href', '/episodes');
  mlatest.innerHTML = '<div class="ivh-mlatest-thumb"></div><div class="ivh-mlatest-meta">Latest</div>' +
    '<div class="ivh-mlatest-guest"></div><div class="ivh-mlatest-title"><span class="ivh-skel" style="width:80%"></span></div><p class="ivh-mlatest-desc"></p>';
  root.insertBefore(mlatest, root.firstChild);
  var mspacer = document.createElement('div');
  mspacer.className = 'ivh-mspacer';
  mspacer.setAttribute('aria-hidden', 'true');
  root.appendChild(mspacer);

  function norm(s) { return String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function nameMatches(tail, name) {
    var t = ' ' + norm(tail) + ' ';
    var parts = String(name || '').split(/[()]/).map(norm).filter(Boolean);
    return parts.some(function (p) { return p.length >= 3 && t.indexOf(' ' + p + ' ') !== -1; });
  }
  /* Drop a trailing " | X", " with X", " ft. X" when X names a guest or the show. */
  function trimTitle(title, e) {
    var t = clean(title);
    if ((e.shows || []).indexOf(GUEST_SHOW) !== -1) return t;
    var m = t.match(/^(.*\S)\s+(\||with|ft\.|feat\.|featuring)\s+([^|]+)$/i);
    if (!m || m[1].length < 20) return t;
    var tail = m[3], names = (e.guests || []).concat(e.shows || []);
    return names.some(function (n) { return nameMatches(tail, n); }) ? m[1] : t;
  }
  function guestLine(e) {
    if ((e.shows || []).indexOf(GUEST_SHOW) !== -1) return '';
    var g = (e.guests || []).map(clean).filter(function (n) { return n && n !== 'Chance Garton'; });
    if (!g.length) return '';
    if (g.length <= 3) return g.length === 1 ? g[0] : g.slice(0, -1).join(', ') + ' and ' + g[g.length - 1];
    return g[0] + ', ' + g[1] + ' and others';
  }
  function sentences(p) {
    var out = [], re = /[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g, m;
    p = clean(p).replace(/\s+/g, ' ').trim();
    while ((m = re.exec(p)) !== null) { if (m[0].trim()) out.push(m[0].trim()); if (!m[0].length) break; }
    return out;
  }
  var teaser = [], explore = $('.ivh-explore'), descEl = $('.ivh-mlatest-desc'), fitTimer = null;
  function fold() { return window.innerHeight; }
  function exploreBottom() { return explore.getBoundingClientRect().bottom + window.pageYOffset; }
  function fitScreenOne() {
    if (!PHONE_MQ.matches || !explore) return;
    var limit = fold() - 40, n = 0;
    descEl.style.removeProperty('--ivh-desc-lines');
    descEl.textContent = teaser.length ? teaser[0] : '';
    n = teaser.length ? 1 : 0;
    while (n < teaser.length && exploreBottom() <= limit) {
      descEl.textContent = teaser.slice(0, n + 1).join(' ');
      if (exploreBottom() > limit) { descEl.textContent = teaser.slice(0, n).join(' '); break; }
      n++;
    }
    if (n === 1 && exploreBottom() > limit) {
      var lh = parseFloat(getComputedStyle(descEl).lineHeight) || 24;
      var over = exploreBottom() - limit, lines = Math.round(descEl.getBoundingClientRect().height / lh);
      descEl.style.setProperty('--ivh-desc-lines', String(Math.max(1, lines - Math.ceil(over / lh))));
    }
    var gap = Math.max(40, Math.round(fold() - exploreBottom()));
    mspacer.style.setProperty('--ivh-gap1', gap + 'px');
  }
  function scheduleFit() { clearTimeout(fitTimer); fitTimer = setTimeout(fitScreenOne, 60); }
  window.addEventListener('resize', scheduleFit);
  window.addEventListener('orientationchange', scheduleFit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleFit);
  setTimeout(scheduleFit, 1500);

  function fillPhoneLatest(top, asMember) {
    var prem = top.__premiere, full = !!(asMember && top.__full);
    mlatest.setAttribute('href', top.__href || epHref(top));
    mlatest.setAttribute('aria-label', (prem ? prem.text + ': ' : full ? 'Watch the latest full episode: ' : 'Watch the latest episode: ') + clean(top.title));
    $('.ivh-mlatest-thumb', mlatest).innerHTML = top.thumb ? '<img src="' + esc(sized(top.thumb, 500)) + '" alt="" loading="eager" fetchpriority="high" decoding="async">' : '';
    $('.ivh-mlatest-meta', mlatest).innerHTML = prem ? '<span class="ivh-prem">' + esc(prem.text) + '</span>'
      : full ? '<span class="ivh-prem">' + (top.__early ? 'Early access' : 'New') + ' &middot; Full episode</span>' + (top.duration ? ' &middot; ' + esc(top.duration) : '')
      : 'Latest &middot; ' + esc(showOf(top)) + (top.duration ? ' &middot; ' + esc(top.duration) : '');
    $('.ivh-mlatest-guest', mlatest).textContent = guestLine(top);
    $('.ivh-mlatest-title', mlatest).textContent = trimTitle(top.title, top);
    scheduleFit();
    if (!PHONE_MQ.matches) return;
    var want = top.freeSlug || top.slug;
    teaserFor = want;
    getJSON('episodes/' + encodeURIComponent(want) + '.json').then(function (d) {
      if (teaserFor !== want) return;
      var f = (d && d.fields) || {};
      teaser = sentences(f['Intro Paragraph 1'] || f['Intro Paragraph'] || '');
      fitScreenOne();
    })['catch'](function () {});
  }
  var teaserFor = '';
  if (PHONE_MQ.matches) {
    var newLabel = $('.ivh-new .ivh-label');
    if (newLabel) newLabel.textContent = 'Episodes';
  }

  /* Try terms (every width since 2026-09-23c): the placeholder reads "a topic, a guest, a feeling" for
     5 s, then becomes try "term", a new term every 3.5 s, shuffled once. Paused
     while the field is focused or holds text. FIND on an empty field searches
     the term showing at that moment. */
  var PH_REST = 'a topic, a guest, a feeling';
  var order = TRY_TERMS.slice(), ti = -1, tryTimer = null, phTerm = '';
  for (var k = order.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var tmp = order[k]; order[k] = order[j]; order[j] = tmp; }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function setPh(text) {
    if (reduce) { input.setAttribute('placeholder', text); return; }
    input.classList.add('ivh-ph-fade');
    setTimeout(function () { input.setAttribute('placeholder', text); input.classList.remove('ivh-ph-fade'); }, 260);
  }
  function nextTerm() {
    if (document.hidden || document.activeElement === input || input.value.trim()) return;
    ti++;
    phTerm = order[ti % order.length];
    setPh('try \u201c' + phTerm + '\u201d');
  }
  /* The old site's own WebSite JSON-LD (name "INNERVERSE PODCAST") would sit
     beside the graph in the code block; keep one WebSite node in the
     rendered page. */
  try {
    Array.prototype.forEach.call(document.querySelectorAll('script[type="application/ld+json"]'), function (s) {
      if (root.contains(s)) return;
      var d = JSON.parse(s.textContent || 'null');
      if (d && d['@type'] === 'WebSite' && !d['@id']) s.parentNode.removeChild(s);
    });
  } catch (e) {}

  /* ---------------- member swap ----------------
     2026-11-29 (Chance): a signed-in Plus+ member's home page is about the membership. Every episode link
     goes to the page a member should land on (the full, extended episode where one exists), the newest
     full episode leads the page (marked "Early access" until the free version is out), and the search and
     the archive buttons use the Plus+ archive. A visitor's page is as it was. */
  var plusSec = document.getElementById('ivh-plus');
  var contSec = document.getElementById('ivh-cont-sec'), contRow = document.getElementById('ivh-continue');
  function isMember() { return document.documentElement.classList.contains('iv-plus-member'); }
  function firstName() {
    try { return String(localStorage.getItem('iv_plus_name') || '').trim().split(/\s+/)[0] || ''; } catch (e) { return ''; }
  }
  function setBtn(a, href, text) {
    if (!a) return;
    a.setAttribute('href', href);
    var sp = a.querySelector('span');
    if (sp) sp.textContent = text; else a.textContent = text;
  }
  function syncCont() { if (contSec) contSec.hidden = !isMember() || contRow.hidden; }
  function syncMember() {
    var member = isMember();
    plusSec.classList.toggle('ivh-member', member);
    var fn = member ? firstName() : '';
    var w = document.getElementById('ivh-welcome');
    if (w) w.textContent = fn ? 'Welcome back, ' + clean(fn) + '.' : 'Welcome back.';
    setBtn(document.getElementById('ivh-explore-archive'), member ? '/plus' : '/episodes', member ? 'Browse Plus+ episodes' : 'Explore the archive');
    Array.prototype.forEach.call(root.querySelectorAll('.ivh-new-all'), function (a) {
      setBtn(a, member ? '/plus' : '/episodes', member ? 'View all Plus+ episodes' : 'View all episodes');
    });
    var q = document.getElementById('iv-home-q');
    if (q) q.setAttribute('aria-label', member ? 'Search Plus+ episodes' : 'Search episodes');
    syncCont();
  }
  syncMember();
  if (window.ivListen) window.ivListen.row(contRow, { limit: 8 });
  syncCont();
  if (window.MutationObserver) {
    new MutationObserver(function () { syncMember(); paint(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(syncCont).observe(contRow, { attributes: true, attributeFilter: ['hidden'] });
  }
  var loginBtn = document.getElementById('ivh-plus-login');
  loginBtn.addEventListener('click', function (ev) {
    if (window.ivMembership && window.ivMembership.loginUrl) {
      ev.preventDefault();
      location.href = window.ivMembership.loginUrl();
    }
  });

  /* ---------------- data ---------------- */
  var episodes = [];
  var extra = null;
  var freeState = 0, plusState = 0;   /* 0 not asked, 1 asked, 2 in, 3 failed */
  var plusRaw = [], mList = null, mExtra = null, paintedAs = '';

  function cardHtml(e) {
    return '<a class="ivh-card" href="' + esc(epHref(e)) + '">' + thumbHtml(sized(e.thumb, 500), '', 'none') +
      '<div class="ivh-card-body"><div class="ivh-label-sm">' + esc(showOf(e)) + (e.duration ? ' &middot; ' + esc(e.duration) : '') + '</div>' +
      '<div class="ivh-card-title">' + esc(clean(e.title)) + '</div></div></a>';
  }
  function memberCardHtml(e) {
    return '<a class="ivh-card" href="' + esc(e.__href) + '">' + thumbHtml(sized(e.thumb, 500), '', 'none') +
      '<div class="ivh-card-body"><div class="ivh-card-k"><span class="ivh-label-sm">' + esc(showOf(e)) + (e.duration ? ' &middot; ' + esc(e.duration) : '') + '</span>' +
      (e.__full ? '<span class="ivh-fullmark">Full episode</span>' : '') + '</div>' +
      '<div class="ivh-card-title">' + esc(e.title) + '</div></div></a>';
  }

  /* The members' list: plus-index.json holds, for every episode a member can browse, the page a member
     should land on (/plus/<slug> for a full episode, the free page where there is no extended version).
     Runtime and guests of a free-only row come from its row in the free index. */
  function memberList() {
    if (mList) return mList;
    var free = {};
    episodes.forEach(function (e) { free[e.slug] = e; });
    mList = byDateDesc(plusRaw.map(function (e) {
      var o = {}, k; for (k in e) o[k] = e[k];
      var fs = o.freeSlug || o.slug, twin = free[fs];
      var p = window.ivPremiere && window.ivPremiere(fs);
      o.title = plusTitle(o.title);
      o.__full = /\/plus\//.test(o.url || '');
      o.__href = relUrl(o.url || ('/plus/' + encodeURIComponent(o.slug)));
      o.duration = o.__full ? (o.plusDuration || '') : ((twin && twin.duration) || '');
      if (!(o.guests && o.guests.length) && twin && twin.guests) o.guests = twin.guests;
      if (!o.__full && twin && twin.shows && twin.shows.length) o.shows = twin.shows;   /* a free-only row reads as it does for a visitor */
      if (!o.year && o.date) o.year = parseInt(String(o.date).slice(0, 4), 10) || undefined;
      if (o.__full) o.__early = !!p || (freeState === 2 && !twin);   /* the free version is not out yet */
      else if (p) { o.__premiere = p; if (p.date) o.date = p.date; }
      return o;
    }));
    return mList;
  }

  function paintVisitor() {
    /* 2026-11-22 (Chance): an episode whose page is up before its premiere is
       labelled as coming, dated to its premiere day, and "Watch the latest"
       goes to the newest episode that is already out. */
    if (!episodes.length) return;
    var top = episodes[0];
    var prem = top.__premiere;
    var out = episodes.filter(function (e) { return !e.__premiere; })[0] || top;
    var latest = document.getElementById('ivh-latest');
    latest.setAttribute('href', epHref(top));
    latest.innerHTML = thumbHtml(sized(top.thumb, 500), '', 'none', true) +
      '<div class="ivh-latest-body"><div class="ivh-label-sm' + (prem ? ' ivh-prem' : '') + '">' +
        (prem ? esc(prem.text) : 'Latest &middot; ' + esc(showOf(top)) + (top.duration ? ' &middot; ' + esc(top.duration) : '')) + '</div>' +
      '<div class="ivh-latest-title">' + esc(clean(top.title)) + '</div></div>';
    var eyebrow = document.querySelector('.ivh-latest-eyebrow');
    if (eyebrow) eyebrow.textContent = prem ? 'Coming up' : 'New episode';
    document.getElementById('ivh-watch-latest').setAttribute('href', epHref(out));
    fillPhoneLatest(top);
    document.getElementById('ivh-grid').innerHTML = episodes.slice(1, 7).map(cardHtml).join('');
    paintedAs = 'visitor';
    heroSlug = top.slug; heroFree = true; heroPrem = !!prem; heroSig = '';
    drawPrems();
  }
  function paintMember() {
    var list = memberList();
    if (!list.length) { paintVisitor(); return; }
    var top = list[0];
    var prem = top.__premiere;
    var out = list.filter(function (e) { return !e.__premiere; })[0] || top;
    var latest = document.getElementById('ivh-latest');
    latest.setAttribute('href', top.__href);
    latest.innerHTML = thumbHtml(sized(top.thumb, 500), '', 'none', true) +
      '<div class="ivh-latest-body"><div class="ivh-label-sm' + (prem ? ' ivh-prem' : top.__full ? ' ivh-full' : '') + '">' +
        (prem ? esc(prem.text) : (top.__full ? 'Full episode' : 'Latest &middot; ' + esc(showOf(top))) + (top.duration ? ' &middot; ' + esc(top.duration) : '')) + '</div>' +
      '<div class="ivh-latest-title">' + esc(top.title) + '</div></div>';
    var eyebrow = document.querySelector('.ivh-latest-eyebrow');
    if (eyebrow) eyebrow.textContent = top.__full ? (top.__early ? 'Early access' : 'New full episode') : (prem ? 'Coming up' : 'New episode');
    document.getElementById('ivh-watch-latest').setAttribute('href', out.__href);
    fillPhoneLatest(top, true);
    document.getElementById('ivh-grid').innerHTML = list.filter(function (e) { return e !== top; }).slice(0, 6).map(memberCardHtml).join('');
    paintedAs = 'member';
    heroSlug = top.freeSlug || top.slug; heroFree = !top.__full; heroPrem = !!prem; heroSig = '';
    drawPrems();
  }
  /* Draws whichever page the person should see, once what it needs is in. A member's page waits for the
     members' list (and the free list, or its failure) so no free link is ever shown to a member first. */
  function paint() {
    if (isMember()) {
      loadPlus();
      if (plusState === 2 && freeState >= 2) paintMember();
      else if (plusState === 3 && freeState === 2) paintVisitor();
    } else if (freeState === 2) {
      paintVisitor();
    }
    if (pendingQuery) runSearch();
  }
  function loadPlus() {
    if (plusState) return;
    plusState = 1;
    getJSON('plus-index.json').then(function (p) {
      plusRaw = (p && p.episodes) || [];
      mList = null;
      plusState = plusRaw.length ? 2 : 3;
      paint();
    })['catch'](function () { plusState = 3; paint(); });
  }

  /* ---------------- YouTube premieres in the hero ----------------
     2026-12-22 (Chance, double feature day): "so both premieres are there for a visitor". The big card keeps
     showing the newest episode, a held premiere page included. A premiere it does not already show gets a
     smaller card at the lower right of the photo (under the big card on a tablet, under the newest episode on
     a phone). The list is innerverse-data's youtube-premieres.json (scripts/build_premieres.py, the same list
     as the /links premiere cards), read live, so nothing waits for a site build. Timing as on /links: Live now
     from the start, Just aired from its end (start plus "minutes"), gone 20 minutes after the end, or 3 hours
     after the start when the length is unknown. While the big card's own premiere plays it says Live now too.
     A card goes to the episode's page on this site ("slug", or a title match), or to YouTube without one. */
  var PREM_AFTER = 20 * 60000, PREM_UNKNOWN = 3 * 3600000, CENTRAL = 'America/Chicago';
  var prems = [], heroSlug = '', heroFree = false, heroPrem = false, nextSig = '', heroSig = '';
  var DOT = '<span class="ivh-live-dot" aria-hidden="true"></span>';
  var next = document.createElement('div');
  next.className = 'ivh-next-wrap';
  next.hidden = true;
  art.appendChild(next);

  function premTimes(p) {
    var at = Date.parse(p.at), end = p.minutes ? at + p.minutes * 60000 : 0;
    return { at: at, end: end, gone: end ? end + PREM_AFTER : at + PREM_UNKNOWN };
  }
  function premState(p, now) {
    var t = premTimes(p);
    if (isNaN(t.at) || now >= t.gone) return 'gone';
    return now < t.at ? 'soon' : (t.end && now >= t.end) ? 'aired' : 'live';
  }
  function freeEp(slug) {
    for (var i = 0; i < episodes.length; i++) if (episodes[i].slug === slug) return episodes[i];
    return null;
  }
  /* The episode's page: the slug the data gives, else a free episode with the same title (YouTube titles
     often add " | <subtitle>"), else a held premiere page set to start at the same minute. */
  function premSlug(p) {
    if (p.slug) return p.slug;
    var full = norm(p.title), head = norm(String(p.title || '').split(' | ')[0]), i, k;
    for (i = 0; i < episodes.length; i++) {
      var t = norm(episodes[i].title);
      if (t && (t === full || t === head)) return episodes[i].slug;
    }
    var ip = window.IV_PREMIERES || {}, at = Date.parse(p.at);
    for (k in ip) if (Date.parse(ip[k].at) === at) return k;
    return '';
  }
  function centralDay(ms) {
    try { return new Date(ms).toLocaleDateString('en-CA', { timeZone: CENTRAL }); } catch (e) { return ''; }
  }
  /* "Today · 7:00 PM Central", "Tomorrow · ...", else "Sat, Dec 27 · ..." (the site gives premiere times in Central). */
  function premWhen(ms) {
    var d = new Date(ms), day = centralDay(ms), now = Date.now(), w, t;
    try {
      t = d.toLocaleTimeString('en-US', { timeZone: CENTRAL, hour: 'numeric', minute: '2-digit' });
      w = day === centralDay(now) ? 'Today' : day === centralDay(now + 864e5) ? 'Tomorrow'
        : d.toLocaleDateString('en-US', { timeZone: CENTRAL, weekday: 'short', month: 'short', day: 'numeric' });
    } catch (e) { return ''; }
    return w + ' \u00b7 ' + t + ' Central';
  }
  /* A held page stops being "coming" at its start (window.ivPremiere); the lists were made before, so redraw. */
  function dropStartedHolds() {
    var changed = false;
    episodes.forEach(function (e) {
      if (e.__premiere && !(window.ivPremiere && window.ivPremiere(e.slug))) { delete e.__premiere; changed = true; }
    });
    if (changed) mList = null;
    return changed;
  }
  function drawPrems() {
    if (!paintedAs) return;
    var now = Date.now(), mine = null, other = null;
    prems.forEach(function (p) {
      var s = premState(p, now);
      if (s === 'gone') return;
      var x = { p: p, s: s, slug: premSlug(p) };
      if (heroSlug && x.slug === heroSlug) { if (!mine) mine = x; }
      else if (!other) other = x;
    });

    /* The big card, while its own premiere plays or has just ended. */
    var eyebrow = document.querySelector('.ivh-latest-eyebrow'), wrap = document.querySelector('.ivh-latest-wrap');
    var label = document.querySelector('#ivh-latest .ivh-label-sm'), mmeta = $('.ivh-mlatest-meta', mlatest);
    var hs = heroFree && mine && mine.s !== 'soon' ? mine.s : '';
    if (hs + '|' + heroSlug !== heroSig) {
      /* Painted over before: draw the plain card again first (paint() comes back here with heroSig empty). */
      if (heroSig && heroSig.charAt(0) !== '|') { heroSig = ''; paint(); return; }
      heroSig = hs + '|' + heroSlug;
      if (wrap) { wrap.classList.toggle('is-live', hs === 'live'); wrap.classList.toggle('is-aired', hs === 'aired'); }
      if (hs === 'live') {
        if (eyebrow) eyebrow.innerHTML = DOT + 'Live now';
        if (label) { label.className = 'ivh-label-sm ivh-live-txt'; label.textContent = 'Premiering now on YouTube'; }
        if (mmeta) mmeta.innerHTML = '<span class="ivh-live-txt">' + DOT + 'Live now &middot; Premiering on YouTube</span>';
      } else if (hs === 'aired' && eyebrow) {
        eyebrow.textContent = 'Just aired';
      }
    }

    /* The other premiere's card. */
    if (!other) {
      if (!next.hidden) { next.hidden = true; next.innerHTML = ''; nextSig = ''; scheduleFit(); }
      return;
    }
    var e = freeEp(other.slug), p = other.p, s = other.s;
    var href = e ? epHref(e) : p.url;
    var title = e ? trimTitle(e.title, e) : clean(String(p.title || '').split(' | ')[0]);
    var guest = e ? guestLine(e) : '';
    var leftComing = heroFree && (heroPrem || (mine && mine.s === 'soon'));
    var top = s === 'live' ? DOT + 'Live now' : s === 'aired' ? 'Just aired' : (leftComing ? 'Also coming up' : 'Coming up');
    var line = s === 'live' ? 'Premiering now on YouTube' : s === 'aired' ? 'Watch it now' : 'Premieres ' + premWhen(Date.parse(p.at));
    var sig = [href, s, top, line, title].join('|');
    if (sig === nextSig) return;
    nextSig = sig;
    var thumb = e && e.thumb ? sized(e.thumb, 500) : (p.thumb || '');
    next.className = 'ivh-next-wrap' + (s === 'live' ? ' is-live' : s === 'aired' ? ' is-aired' : '');
    next.innerHTML =
      '<div class="ivh-label ivh-next-eyebrow">' + top + '</div>' +
      '<a class="ivh-next" href="' + esc(href) + '"' + (e ? '' : ' target="_blank" rel="noopener"') +
        ' aria-label="' + esc((s === 'live' ? 'Premiering now: ' : s === 'aired' ? 'Just aired: ' : 'Premieres ' + premWhen(Date.parse(p.at)) + ': ') + title + (guest ? ' with ' + guest : '')) + '">' +
        thumbHtml(thumb, 'ivh-next-thumb', 'none') +
        '<div class="ivh-next-body"><div class="ivh-label-sm ' + (s === 'live' ? 'ivh-live-txt' : 'ivh-prem') + '">' + esc(line) + '</div>' +
        '<div class="ivh-next-title">' + esc(title) + '</div>' +
        (guest ? '<div class="ivh-next-guest">' + esc(guest) + '</div>' : '') + '</div>' +
      '</a>';
    next.hidden = false;
    scheduleFit();
  }
  function premTick() {
    if (document.hidden) return;
    if (dropStartedHolds()) paint(); else drawPrems();
  }
  getJSON('youtube-premieres.json').then(function (d) {
    prems = ((d && d.premieres) || []).slice().sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); });
    if (!prems.length) return;
    drawPrems();
    setInterval(premTick, 20000);
    document.addEventListener('visibilitychange', premTick);
  })['catch'](function () {});

  freeState = 1;
  getJSON('episodes-index.json').then(function (d) {
    var all = (d && d.episodes) || [];
    all.forEach(function (e) {
      var p = window.ivPremiere && window.ivPremiere(e.slug);
      if (p) { e.__premiere = p; if (p.date) e.date = p.date; }
    });
    episodes = byDateDesc(all);
    mList = null;
    freeState = episodes.length ? 2 : 3;
    paint();
  })['catch'](function () { freeState = 3; paint(); });
  if (isMember()) loadPlus();

  /* The visitor's Plus+ section shows the newest full episode behind its lock. */
  getJSON('episodes/_manifest.json').then(function (m) {
    var np = m && m.newestPlus;
    if (!np || !np.slug) return;
    var href = '/plus/' + encodeURIComponent(np.slug);
    var a = document.getElementById('ivh-plus-art');
    a.setAttribute('href', href);
    a.setAttribute('aria-label', 'Plus+ full episode: ' + plusTitle(np.title));
    var frame = a.querySelector('.ivh-plus-frame');
    if (np.thumb) {
      var img = document.createElement('img');
      img.src = sized(np.thumb, 750); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      frame.insertBefore(img, frame.firstChild);
    }
    document.getElementById('ivh-plus-art-label').innerHTML = 'Full episode' + (np.duration ? ' &middot; ' + esc(np.duration) : '');
  })['catch'](function () {});

  /* ---------------- search ---------------- */
  var box = document.getElementById('ivh-search');
  var input = document.getElementById('iv-home-q');
  var drop = document.getElementById('ivh-drop');
  var hl = -1, rows = [], timer = null, pendingQuery = false;

  function loadExtra() {
    if (extra !== null) return;
    extra = {};
    (window.IV_EXTRA ? fetch(window.IV_EXTRA).then(function (r) { if (!r.ok) throw new Error('extra ' + r.status); return r.json(); }) : Promise.reject())['catch'](function () { return getJSON('episodes-extra.json'); }).then(function (d) {
      extra = (d && d.extra) || {};
      if (input.value.trim().length >= 2) runSearch();
    })['catch'](function () {});
  }
  /* Same matching and ordering as the /episodes search (shared function
     lives in iv-episodes-search). The local copy is only a fallback. */
  function memberSearch() { return isMember() && plusState === 2 && freeState >= 2; }
  function searchList() { return memberSearch() ? memberList() : episodes; }
  /* The mentions file is keyed by the free page's slug; the members' list also answers to its own slugs. */
  function searchExtra() {
    if (!memberSearch()) return extra || {};
    if (mExtra && mExtra.from === extra) return mExtra.map;
    var out = {}, k, src = extra || {};
    for (k in src) out[k] = src[k];
    memberList().forEach(function (e) { if (e.freeSlug && e.freeSlug !== e.slug && src[e.freeSlug] && !out[e.slug]) out[e.slug] = src[e.freeSlug]; });
    mExtra = { from: extra, map: out };
    return out;
  }
  function find(q) {
    var list = searchList();
    if (window.ivEpisodeSearch && window.ivEpisodeSearch.filter) {
      return window.ivEpisodeSearch.filter(list, searchExtra(), q, {}, '', true);
    }
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return list.filter(function (e) {
      var h = (e.title + ' ' + (e.guests || []).join(' ') + ' ' + (e.topics || []).join(' ') + ' ' +
        (e.shows || []).join(' ') + ' ' + (e.tags || []).join(' ') + ' ' + ((extra || {})[e.slug] || '')).toLowerCase();
      return terms.every(function (t) { return h.indexOf(t) !== -1; });
    });
  }
  function why(e, q) {
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    function all(s) { s = String(s || '').toLowerCase(); return terms.every(function (t) { return s.indexOf(t) !== -1; }); }
    function any(s) { s = String(s || '').toLowerCase(); return terms.some(function (t) { return s.indexOf(t) !== -1; }); }
    if (all(e.title)) return 'title match';
    var g = (e.guests || []).filter(any)[0]; if (g) return 'guest: ' + g;
    var t = (e.tags || []).filter(any)[0]; if (t) return 'tag: ' + t;
    var tp = (e.topics || []).filter(any)[0]; if (tp) return 'topic: ' + tp.replace(/,\s*&/g, ' &').replace(/,/g, '');
    if (any(e.title)) return 'title match';
    return 'episode notes';
  }
  function archivePath() { return memberSearch() ? '/plus' : '/episodes'; }
  function allHref(q) { return archivePath() + '?q=' + encodeURIComponent(q); }
  function close() {
    box.classList.remove('ivh-open');
    input.setAttribute('aria-expanded', 'false');
    hl = -1;
  }
  function setHl(i) {
    hl = i;
    rows.forEach(function (r, k) { r.classList.toggle('ivh-hl', k === i); r.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
  }
  function runSearch() {
    var q = input.value.trim();
    if (q.length < 2) { drop.innerHTML = ''; rows = []; close(); return; }
    if (isMember() ? (plusState < 2 || freeState < 2) : !episodes.length) { pendingQuery = true; return; }
    if (!searchList().length) { pendingQuery = true; return; }
    pendingQuery = false;
    var found = find(q);
    var html = found.slice(0, 4).map(function (e) {
      var img = e.thumb ? '<img src="' + esc(sized(e.thumb, 300)) + '" alt="" loading="lazy">' : '<span class="ivh-row-noimg"></span>';
      return '<a class="ivh-row" role="option" href="' + esc(e.__href || epHref(e)) + '">' + img +
        '<div class="ivh-row-text"><div class="ivh-row-title">' + esc(clean(e.title)) + '</div>' +
        '<div class="ivh-row-meta">' + esc([showOf(e), monthYear(e.date), why(e, q)].filter(Boolean).join(' · ')) + '</div></div></a>';
    }).join('');
    if (!found.length) html = '<div class="ivh-none">Nothing matched yet. Try a guest, a subject or a single word.</div>';
    html += '<a class="ivh-all" role="option" href="' + esc(allHref(q)) + '">' +
      (found.length ? 'See all ' + found.length + ' result' + (found.length === 1 ? '' : 's') + (memberSearch() ? ' in the Plus+ archive' : ' in the archive') : (memberSearch() ? 'Search the Plus+ archive' : 'Search the full archive')) + ARROW + '</a>';
    drop.innerHTML = html;
    rows = Array.prototype.slice.call(drop.querySelectorAll('a'));
    hl = -1;
    box.classList.add('ivh-open');
    input.setAttribute('aria-expanded', 'true');
  }
  input.addEventListener('focus', function () { loadExtra(); if (input.value.trim().length >= 2) runSearch(); });
  input.addEventListener('input', function () {
    loadExtra();
    clearTimeout(timer);
    timer = setTimeout(runSearch, 120);
  });
  input.addEventListener('keydown', function (ev) {
    var k = ev.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') {
      if (!rows.length) return;
      ev.preventDefault();
      if (!box.classList.contains('ivh-open')) { box.classList.add('ivh-open'); }
      var n = k === 'ArrowDown' ? (hl + 1) % rows.length : (hl <= 0 ? rows.length - 1 : hl - 1);
      setHl(n);
    } else if (k === 'Enter') {
      ev.preventDefault();
      var q = input.value.trim();
      if (hl >= 0 && rows[hl]) { location.href = rows[hl].getAttribute('href'); return; }
      location.href = q ? allHref(q) : archivePath();
    } else if (k === 'Escape') {
      close();
    }
  });
  document.addEventListener('click', function (ev) { if (!box.contains(ev.target)) close(); });
  var findBtn = document.getElementById('ivh-find');
  findBtn.addEventListener('click', function (ev) {
    ev.preventDefault(); ev.stopPropagation();
    var q = input.value.trim() || phTerm;
    location.href = q ? allHref(q) : archivePath();
  });
  input.setAttribute('placeholder', PH_REST);
  setTimeout(function () {
    nextTerm();
    if (!reduce) tryTimer = setInterval(nextTerm, 3500);
  }, 5000);
})();

