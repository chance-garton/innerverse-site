"""Shared pieces for every page the generator writes: escaping, image
sizing, the head, the nav and the footer.

The nav and footer markup is the same markup the old iv-site-nav script drew
into every page of the old site (v2 nav), now written into the HTML itself so a
crawler sees every link without running anything. assets/site.js wires the
burger, the scroll shrink and the member state on top of it.
"""

import html
import json
import os
import re
import sys

LIVE_ORIGIN = "https://www.innerversepodcast.com"

# Where the built site is served from. "" for the real domain; "/innerverse-site"
# for the GitHub Pages test address. Every internal link and asset goes through
# url() so the same build works at either.
BASE = os.environ.get("IV_BASE", "").rstrip("/")
# A test build tells search engines to stay away, so the copy at the test
# address can never compete with the live pages it duplicates.
NOINDEX = os.environ.get("IV_NOINDEX", "") == "1"
# Bumped by the build so a changed stylesheet or script is never served stale.
ASSET_VERSION = os.environ.get("IV_ASSET_VERSION", "dev")
EXTRA_PATH = ""  # set by build.py to the site's own copy of the search text, empty when there is none


def esc(s):
    """Same escaping as the old render script's esc()."""
    if s is None:
        return ""
    return html.escape(str(s), quote=True).replace("&#x27;", "&#39;")


def esc_em(s):
    """*asterisked* spans become <em>, as escEm() did."""
    return re.sub(r"\*([^*]+)\*", r"<em>\1</em>", esc(s))


def url(path):
    """An internal path on this site, with the base prefix for a test build."""
    if not path.startswith("/"):
        return path
    return BASE + path


# Every image lives in Cloudflare R2. IMAGE_BASE is the one setting for where
# it is served from: the bucket's own address, images.innerversepodcast.com
# (live 2026-11-04).
# Override with IV_IMAGE_BASE if it ever moves.
IMAGE_BASE = os.environ.get("IV_IMAGE_BASE", "https://images.innerversepodcast.com").rstrip("/")
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

IMG_EXT = {"png": "p", "jpg": "j", "gif": "g", "webp": "w", "svg": "s"}
IMG_WIDTHS = [300, 500, 750, 1000, 1500]


def _load_image_map():
    path = os.path.join(ROOT_DIR, "data", "images", "map.json")
    if not os.path.exists(path):
        return {}
    out = {}
    for entry in json.load(open(path, encoding="utf-8")).values():
        out[entry["key"]] = (entry["ext"], sorted(entry.get("widths") or []))
    return out


IMAGES = _load_image_map()  # bucket key -> (original type, WebP widths that exist)


def img_key(u):
    """The bucket key of an address on the image host, if the map knows it:
    the path between the base and the last slash."""
    u = str(u or "").strip()
    if not u.startswith(IMAGE_BASE + "/"):
        return None
    r = re.split(r"[?#]", u[len(IMAGE_BASE) + 1:])[0]
    k = r[:r.rfind("/")] if "/" in r else ""
    return k if k in IMAGES else None


def img_file(k, width=None, original=False):
    """The R2 address for one copied image: the smallest WebP at least
    `width` wide, else the largest WebP; the original file when asked for, or
    when no WebP sizes exist (tiny images, GIF, SVG)."""
    ext, widths = IMAGES[k]
    if original or not widths:
        return IMAGE_BASE + "/" + k + "/orig." + ext
    pick = widths[-1]
    for w in widths:
        if w >= (width or widths[-1]):
            pick = w
            break
    return IMAGE_BASE + "/" + k + "/w" + str(pick) + ".webp"


def _asked_width(u):
    m = re.search(r"[?&](?:amp;)?format=(\d+)w", u) or re.search(r"/w(\d+)\.webp", u)
    return int(m.group(1)) if m else None


def iv_img(u, width=500):
    """Python twin of window.ivImg: an image-host address comes back as its
    file at the nearest width that exists; anything else unchanged."""
    if not u:
        return ""
    u = str(u)
    k = img_key(u)
    if k:
        return img_file(k, width or _asked_width(u) or 500)
    return u


def image_table():
    """The lookup the browser needs, small: one entry per copied image, a
    32 bit hash of its bucket key, its original type and which widths exist."""
    out, seen = [], {}
    for k, (ext, widths) in sorted(IMAGES.items()):
        h = fnv(k)
        if h in seen:
            raise SystemExit("image map: hash clash between %s and %s" % (seen[h], k))
        seen[h] = k
        bits = sum(1 << i for i, w in enumerate(IMG_WIDTHS) if w in widths)
        out.append(_b36(h).rjust(7, "0") + IMG_EXT[ext] + _b36(bits))
    return "".join(out)


def fnv(s):
    h = 0x811C9DC5
    for ch in s.encode("utf-8"):
        h = ((h ^ ch) * 0x01000193) & 0xFFFFFFFF
    return h


def _b36(n):
    d = "0123456789abcdefghijklmnopqrstuvwxyz"
    s = ""
    while True:
        n, r = divmod(n, 36)
        s = d[r] + s
        if not n:
            return s


def json_ld(obj):
    """A JSON-LD script body that cannot close its own script tag early."""
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def plain(s, limit=None):
    """Collapse whitespace; optionally cut at a word boundary for meta text."""
    s = re.sub(r"\s+", " ", str(s or "")).strip()
    if limit and len(s) > limit:
        cut = s[: limit - 1]
        cut = cut[: cut.rfind(" ")] if " " in cut else cut
        s = cut.rstrip(",;:.") + "…"
    return s


LOGO_URL = "https://images.innerversepodcast.com/sq/9a710a85-f780-4b67-a4c7-2b45690b6006/2025-electric-logo-2026/w300.webp"
IW_MARK = "https://images.innerversepodcast.com/sq/a39095cd-b9d2-444d-b4e2-14a2484d766d/inner-whirled-logo/w300.webp"
VR_LOGO = "https://images.innerversepodcast.com/sq/b8217739-ae93-4527-bd8a-37d690f4296b/vibrant-logo/orig.png"

# The header's links (2026-11-25, Chance: the header was full). One list serves both views; the page's
# member class (set before first paint) picks which a visitor or a Plus+ member sees, so nothing jumps.
#   key, label, link, member's label (None = the same), who sees it:
#   "all", "visitor" (never for a member), "bar-visitor" (off a member's bar, still in the phone menu), "member".
# A member reads: Plus+ Episodes, Music, Chat, Biofield Anatomy, App, Tuning.
# A visitor: Episodes, Plus+, Music, Inner Circle, App, About, Tuning.
NAV_LINKS = [
    ("podcast", "Episodes", "/episodes", None, "visitor"),
    ("plus", "Plus+", "/plus", "Plus+ Episodes", "all"),
    ("music", "Music", "/music", None, "all"),
    ("circle", "Inner Circle", "https://circle.innerversepodcast.com/", "Chat", "all"),
    ("anatomy", "Biofield Anatomy", "/biofield-anatomy", None, "member"),
    ("app", "App", "https://circle.innerversepodcast.com/app/", None, "all"),
    ("about", "About", "/about", None, "bar-visitor"),
    ("tuning", "Tuning", "/biofield-tuning", None, "all"),
]
NAV_WHO = {"visitor": " iv-nav-v", "bar-visitor": " iv-nav-bar-v", "member": " iv-nav-m"}
ICON_SEARCH = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>'
ICON_PERSON = '<svg class="iv-nav-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"></circle><path d="M4 20c0-4 4-6 8-6s8 2 8 6"></path></svg>'
ICON_BOLT = '<svg class="iv-nav-bolt" viewBox="0 0 16 18" width="15" height="17" fill="currentColor" aria-hidden="true"><path d="M9.6 0 1 10.2h5.6L5.4 18 15 6.9H9.2z"></path></svg>'


ICON_CLOSE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>'


def _link(key, label, href, member_label, who, active):
    tuned = key == "tuning"
    cls = "iv-nav-link" + NAV_WHO.get(who, "") + (" iv-nav-tuned" if tuned else "") + (" iv-nav-active" if key == active else "")
    # A member has no Episodes link, so on a free episode page their Plus+ Episodes link carries the bar.
    if key == "plus" and active == "podcast":
        cls += " iv-nav-active-m"
    # The served words are the visitor's; a member's wording rides in data-m and CSS shows it in their place.
    text = ('<span class="iv-nav-lbl" data-m="' + esc(member_label) + '"><span class="iv-nav-lbl-v">' + label + "</span></span>") if member_label else label
    return '<a href="' + esc(url(href)) + '" class="' + cls + '" data-key="' + key + '">' + (ICON_BOLT if tuned else "") + text + "</a>"


def _login():
    return (
        '<div class="iv-nav-account-wrap">'
        '<button type="button" class="iv-nav-link iv-nav-login" data-key="login" aria-label="Log in">'
        '<span class="iv-nav-login-label">Log in</span>'
        '<span class="iv-nav-face">' + ICON_PERSON + "</span>"
        "</button>"
        '<div class="iv-nav-account-menu">'
        '<div class="iv-nav-account-who"><span class="iv-nav-account-name"></span><span class="iv-nav-account-tag">Plus+ member</span></div>'
        # My library (2026-11-25): a Plus+ member's saved episodes, notes and songs; the stylesheet hides it from anyone else.
        '<a class="iv-nav-account-item" data-act="library" href="' + esc(url("/library")) + '">My library</a>'
        '<a class="iv-nav-account-item" data-act="settings" href="https://innerverseplus.memberful.com/account">Membership settings</a>'
        '<button type="button" class="iv-nav-account-item" data-act="logout">Log out</button>'
        "</div></div>"
    )


def _search():
    # A plain link to the archive until site.js turns it into the drop-down search.
    return '<a href="' + esc(url("/episodes")) + '" class="iv-nav-search" role="button" aria-label="Search episodes" aria-expanded="false" aria-controls="iv-nav-sp">' + ICON_SEARCH + "</a>"


def _search_panel():
    return (
        '<div class="iv-nav-sp" id="iv-nav-sp" hidden><div class="iv-nav-sp-box" role="search">'
        '<div class="iv-nav-sp-eyebrow"><span class="iv-nav-sp-v">Search every episode</span><span class="iv-nav-sp-m">Search Plus+ Episodes</span></div>'
        '<div class="iv-nav-sp-field">' + ICON_SEARCH +
        '<input type="search" id="iv-nav-q" class="iv-nav-sp-input" placeholder="a topic, a guest, a feeling" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search" role="combobox" aria-autocomplete="list" aria-controls="iv-nav-sp-list" aria-expanded="false" aria-label="Search episodes">'
        '<button type="button" class="iv-nav-sp-close" aria-label="Close search">' + ICON_CLOSE + "</button></div>"
        '<div class="iv-nav-sp-list" id="iv-nav-sp-list" role="listbox" aria-label="Results"></div>'
        "</div></div>"
    )


# The nav mark is shown at 48 px, so the site carries its own 128 px copy (11 KB) instead of the 300 px one (33 KB).
NAV_LOGO = url("/assets/logo-nav-128.webp")


def nav(active="", inner_whirled=False, vibe_rant=False):
    if vibe_rant:
        # 2026-11-05 (Chance): Vibe Rant pages keep the InnerVerse colours and
        # mark, with the Vibe Rant wordmark in place of the word INNERVERSE.
        brand = (
            '<img class="iv-nav-logo" src="' + esc(NAV_LOGO) + '" alt="InnerVerse Podcast" width="48" height="48">'
            '<span class="iv-nav-word iv-nav-vr"><img class="iv-nav-vrmark" src="' + esc(iv_img(VR_LOGO, 500)) + '" alt="Vibe Rant" width="992" height="558"></span>'
        )
    elif inner_whirled:
        brand = (
            '<img class="iv-nav-logo" src="' + esc(IW_MARK) + '" alt="Inner Whirled" width="48" height="48">'
            '<span class="iv-nav-word"><span class="iw-inner">Inner</span><span class="iw-whirled">Whirled</span></span>'
        )
    else:
        brand = (
            '<img class="iv-nav-logo" src="' + esc(NAV_LOGO) + '" alt="InnerVerse Podcast" width="48" height="48">'
            '<span class="iv-nav-word">InnerVerse</span>'
        )
    links = "".join(_link(k, l, h, m, w, active) for k, l, h, m, w in NAV_LINKS)
    join = '<a href="' + esc(url("/plus")) + '" class="iv-nav-join">Join Plus+</a>'
    return (
        '<div id="iv-nav" class="iv-nav-v2"><div class="iv-nav-inner">'
        '<a href="' + esc(url("/")) + '" class="iv-nav-brand" aria-label="InnerVerse Podcast home">' + brand + "</a>"
        '<nav class="iv-nav-side iv-nav-center" aria-label="Main">' + links + "</nav>"
        '<div class="iv-nav-actions">'
        + _search() + _login() + join +
        '<button class="iv-nav-burger" aria-label="Open menu" aria-expanded="false"><span></span><span></span><span></span></button>'
        "</div></div>"
        + _search_panel() +
        '<div class="iv-nav-mobile-panel">' + links + _login() + join + "</div>"
        "</div>"
    )


# The footer (rebuilt 2026-11-29, Chance: "it desperately needs a rebuild"). One footer on every page, drawn
# three ways by classes the head script sets before first paint, so nothing jumps:
#   a visitor, someone signed in without Plus+ (html.iv-signed-in), a Plus+ member (html.iv-plus-member).
# Each column and each link carries a `who`:
#   "all"; "visitor" (hidden from a Plus+ member); "member" (Plus+ members only);
#   "out" (signed out only); "in" (signed in, with or without Plus+); "in-visitor" (signed in, no Plus+).
# A member is never sent to the free archive, a join page or a log in link (Chance, 2026-11-29), and never
# to another platform to listen, where their membership does not follow them.
# Styles: src/css/69-footer-2026.css. Wiring (log in, settings, log out, back to top): wireFooter in src/js/site.js.
# A link is (label, href, who) with an optional fourth value: "ext" (opens a new tab) or the name of an action.
FOOTER_COLS = [
    ("Your Plus+", "member", [
        ("Plus+ Episodes", "/plus", "all"),
        ("My library", "/library", "all"),
        ("Chat", "https://circle.innerversepodcast.com/", "all"),
        ("Biofield Anatomy", "/biofield-anatomy", "all"),
        ("The app", "https://circle.innerversepodcast.com/app/", "all"),
    ]),
    ("Explore", "all", [
        ("Episodes", "/episodes", "visitor"),
        ("Music", "/music", "all"),
        ("About", "/about", "all"),
        ("Support the show", "/support", "all"),
        ("Contact", "/contact", "all"),
    ]),
    ("Plus+", "visitor", [
        ("Join Plus+", "/plus", "all"),
        ("Inner Circle", "https://circle.innerversepodcast.com/", "all"),
        ("The app", "https://circle.innerversepodcast.com/app/", "all"),
        ("Members log in", None, "out", "login"),
        ("Membership settings", "https://innerverseplus.memberful.com/account", "in", "settings"),
        ("Log out", None, "in", "logout"),
        # The other memberships stay in the footer for people already on those platforms (Chance, 2026-11-25).
        ("Join on Patreon", "https://www.patreon.com/innerverse", "all", "ext"),
        ("Join on Substack", "https://innerversepodcast.substack.com", "all", "ext"),
        ("Join on YouTube", "https://www.youtube.com/@InnerVersePodcast/join", "all", "ext"),
    ]),
    ("Sessions", "all", [
        ("Biofield Tuning", "/biofield-tuning", "all"),
        ("What a session is like", "/biofield-tuning#whatitslike", "all"),
        ("Book a session", "/biofield-tuning#book", "all"),
    ]),
    ("Listen", "visitor", [
        ("YouTube", "https://www.youtube.com/@InnerVersePodcast", "all", "ext"),
        ("Spotify", "https://open.spotify.com/show/3PtsUrYFJiradha3biNf9Y", "all", "ext"),
        ("Apple Podcasts", "https://podcasts.apple.com/us/podcast/innerverse/id1066918535", "all", "ext"),
        ("Rumble", "https://rumble.com/c/InnerVerse", "all", "ext"),
    ]),
    ("Follow", "all", [
        ("Instagram", "https://www.instagram.com/innerversepodcast/", "all", "ext"),
        ("TikTok", "https://www.tiktok.com/@innerversepodcast", "all", "ext"),
        ("Telegram", "https://t.me/innerversepodcast", "all", "ext"),
        ("Telegram group", "https://t.me/+iZBaVmVvxZ05NjQx", "all", "ext"),
    ]),
    ("Account", "member", [
        ("Membership settings", "https://innerverseplus.memberful.com/account", "all", "settings"),
        ("Log out", None, "all", "logout"),
    ]),
]
FOOT_WHO = {"visitor": " iv-foot-v", "member": " iv-foot-m", "out": " iv-foot-out", "in": " iv-foot-in"}
ICON_EXT = '<svg class="iv-footer-ext" viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2.5h5.5V8M9.5 2.5 2.5 9.5"></path></svg>'
ICON_UP = '<svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10V2M2.5 5.5 6 2l3.5 3.5"></path></svg>'
# The astrolabe ring from the home page direction (a hairline circle, a ring of fine ticks, twelve longer ones,
# a pointer), still and very faint, cut off by the footer's edge. Decoration only.
FOOT_RING = (
    '<svg class="iv-footer-ring" viewBox="0 0 640 640" fill="none" stroke="currentColor" aria-hidden="true" focusable="false">'
    '<circle cx="320" cy="320" r="312" stroke-width="1"></circle>'
    '<circle cx="320" cy="320" r="290" stroke-width="10" stroke-dasharray="1 9.1229"></circle>'
    '<circle cx="320" cy="320" r="296" stroke-width="22" stroke-dasharray="1.6 153.3848"></circle>'
    '<circle cx="320" cy="320" r="268" stroke-width="1"></circle>'
    '<circle cx="320" cy="320" r="196" stroke-width="1"></circle>'
    '<path d="M320 30l-7-14h14z" fill="currentColor" stroke="none"></path>'
    "</svg>"
)


def _foot_link(link):
    label, href, who = link[:3]
    kind = link[3] if len(link) > 3 else ""
    cls = "iv-footer-link" + FOOT_WHO.get(who, "")
    if kind in ("login", "logout"):
        return '<li class="' + FOOT_WHO.get(who, "").strip() + '"><button type="button" class="iv-footer-link" data-act="' + kind + '">' + label + "</button></li>"
    attrs = ' data-act="settings"' if kind == "settings" else ""
    if kind == "ext":
        attrs += ' target="_blank" rel="noopener"'
        label += ICON_EXT
    return '<li class="' + FOOT_WHO.get(who, "").strip() + '"><a href="' + esc(url(href)) + '" class="iv-footer-link"' + attrs + ">" + label + "</a></li>"


def footer():
    cols = ""
    for head, who, links in FOOTER_COLS:
        cols += (
            '<div class="iv-footer-col' + FOOT_WHO.get(who, "") + (" iv-footer-col-wide" if head == "Follow" else "") + '">'
            '<p class="iv-footer-col-head">' + head + "</p>"
            '<ul class="iv-footer-list">' + "".join(_foot_link(l) for l in links) + "</ul></div>"
        )
    # The one invitation: a visitor is asked to join (through the /plus page, never straight to a checkout);
    # a member is shown the two doors they use most.
    cta = (
        '<div class="iv-footer-cta iv-foot-v">'
        '<p class="iv-footer-cta-h">Hear every episode in full</p>'
        '<p class="iv-footer-cta-p">Plus+ members get the full, extended episodes, the Inner Circle chat and the app. 7 days free, then $9 a month.</p>'
        '<div class="iv-footer-btns">'
        '<a class="iv-footer-btn iv-footer-btn-gold" href="' + esc(url("/plus")) + '">Start your 7-day free trial</a>'
        '<button type="button" class="iv-footer-btn iv-foot-out" data-act="login">Members log in</button>'
        "</div></div>"
        '<div class="iv-footer-cta iv-foot-m">'
        '<p class="iv-footer-cta-h">Your Plus+ membership</p>'
        '<p class="iv-footer-cta-p">The full, extended episodes, everything you have saved, and the chat.</p>'
        '<div class="iv-footer-btns">'
        '<a class="iv-footer-btn iv-footer-btn-gold" href="' + esc(url("/plus")) + '">Plus+ Episodes</a>'
        '<a class="iv-footer-btn" href="' + esc(url("/library")) + '">My library</a>'
        "</div></div>"
    )
    return (
        '<footer id="iv-footer" class="iv-footer-2026">' + FOOT_RING +
        '<div class="iv-footer-inner">'
        '<div class="iv-footer-top"><div class="iv-footer-brand">'
        '<a class="iv-footer-lockup" href="' + esc(url("/")) + '" aria-label="InnerVerse Podcast home">'
        '<img class="iv-footer-logo" src="' + esc(NAV_LOGO) + '" alt="" width="48" height="48" loading="lazy" decoding="async">'
        '<span class="iv-footer-word">InnerVerse</span></a>'
        '<p class="iv-footer-tagline">A podcast dedicated to prying open your third ear so you can stay in perpetual synchronicity.</p>'
        '<p class="iv-footer-cred">With Chance Garton. Independently produced since 2015.</p>'
        "</div>" + cta + "</div>"
        '<nav class="iv-footer-cols" aria-label="Footer">' + cols + "</nav>"
        '<div class="iv-footer-bottom"><span class="iv-footer-copy">&copy; Chance Garton 2015 to 2026</span>'
        '<a class="iv-footer-top-link" href="#" data-act="top">Back to top' + ICON_UP + "</a></div>"
        "</div></footer>"
    )


FONTS = (
    '<link rel="preconnect" href="' + IMAGE_BASE + '">'
    # The two faces used above the fold on every page; the rest load when a page needs them (src/css/00-fonts.css).
    '<link rel="preload" as="font" type="font/woff2" crossorigin href="' + url("/assets/fonts/fjalla-one-normal-latin.woff2") + '">'
    '<link rel="preload" as="font" type="font/woff2" crossorigin href="' + url("/assets/fonts/manrope-normal-latin.woff2") + '">'
)
FONT_IW = ""  # IM Fell Great Primer is declared in src/css/00-fonts.css and loads only where the Inner Whirled skin uses it.

# Runs before first paint: the page classes, the cached Plus member answer (so
# a member's gold nav and member cards paint from the first frame, as
# iv-nav-plus-precheck did), and ivImg for every script after it.
HEAD_SCRIPT = r"""<script>
(function(){var r=document.documentElement;
try{if(localStorage.getItem('iv_session_token')){r.classList.add('iv-signed-in');if(localStorage.getItem('iv_plus_entitled')==='yes')r.classList.add('iv-plus-member');}}catch(e){}
var IB=%s,IE={p:'png',j:'jpg',g:'gif',w:'webp',s:'svg'},IW=[300,500,750,1000,1500],IT=null;
function itab(){if(IT)return IT;var s=window.IV_IMG_T;if(!s)return null;IT={};for(var i=0;i+9<=s.length;i+=9)IT[s.substr(i,7)]=s.substr(i+7,2);return IT;}
function ikey(u){if(u.indexOf(IB+'/')!==0)return'';var r=u.slice(IB.length+1).split(/[?#]/)[0];return r.slice(0,r.lastIndexOf('/'));}
function ihash(k){var h=0x811c9dc5;for(var i=0;i<k.length;i++){h^=k.charCodeAt(i)&255;h=Math.imul(h,0x01000193)>>>0;}return('0000000'+h.toString(36)).slice(-7);}
window.ivImgR2=function(u,w){var t=itab();if(!t)return'';var k=ikey(u);if(!k)return'';var e=t[ihash(k)];if(!e)return'';
if(!w){var f=/[?&]format=(\d+)w/.exec(u)||/\/w(\d+)\.webp/.exec(u);w=f?+f[1]:500;}var b=parseInt(e.charAt(1),36),ws=[];for(var i=0;i<IW.length;i++)if(b&(1<<i))ws.push(IW[i]);
if(!ws.length)return IB+'/'+k+'/orig.'+IE[e.charAt(0)];var x=ws[ws.length-1];for(i=0;i<ws.length;i++){if(ws[i]>=w){x=ws[i];break;}}return IB+'/'+k+'/w'+x+'.webp';};
window.ivImg=function(u,w){if(!u)return'';u=String(u);return window.ivImgR2(u,w)||u;};
window.IV_BASE=%s;window.IV_EXTRA=%s;window.IV_PREMIERES=%s;window.ivPremiere=function(s){var p=(window.IV_PREMIERES||{})[s];return p&&Date.now()<Date.parse(p.at)?p:null;};window.ivPath=function(){var b=window.IV_BASE,p=location.pathname;if(b&&p.indexOf(b)===0)p=p.slice(b.length);p=p.replace(/\/index\.html$/,'/').replace(/\.html$/,'');return p||'/';};if(window.IV_BASE)document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="/"]');if(!a)return;var h=a.getAttribute('href');if(h.indexOf('//')===0||h.indexOf(window.IV_BASE+'/')===0||h===window.IV_BASE)return;a.setAttribute('href',window.IV_BASE+h);},true);})();
</script>"""


def pending_premieres():
    """data/premieres.json entries whose time is still ahead at build:
    {slug: {at, text, date}}. The page scripts (home, archive) label such an
    episode as coming, and show its premiere day as its date (2026-11-22, Chance)."""
    import datetime as _dt
    path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "premieres.json")
    out = {}
    try:
        raw = json.load(open(path, encoding="utf-8"))
    except Exception:
        return out
    for slug, p in raw.items():
        try:
            at = _dt.datetime.fromisoformat(p["at"])
        except Exception:
            continue
        if at > _dt.datetime.now(_dt.timezone.utc):
            out[slug] = {"at": p["at"], "text": p.get("text") or "Premieres soon", "date": at.date().isoformat()}
    return out


# Visitor counter (2026-11-03): Cloudflare Web Analytics for www.innerversepodcast.com, no cookies.
# Left out of test-address builds (IV_NOINDEX=1) so the counts hold real visits only. The token is public by design.
ANALYTICS = ('<script defer src="https://static.cloudflareinsights.com/beacon.min.js" '
             'data-cf-beacon=\'{"token": "cebe8e3f9775468fb1df77995875a1a2"}\'></script>')


def head(title, description, canonical, image="", og_type="website", html_class="", inner_whirled=False, extra=""):
    robots = '<meta name="robots" content="noindex, nofollow">' if NOINDEX else '<meta name="robots" content="index, follow, max-image-preview:large">'
    k = img_key(image) if image else None
    img = img_file(k, original=True) if k else (iv_img(image, 1500) if image else "")
    parts = [
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        "<title>" + esc(title) + "</title>",
        '<meta name="description" content="' + esc(description) + '">',
        '<link rel="canonical" href="' + esc(canonical) + '">',
        robots,
        '<meta property="og:site_name" content="InnerVerse">',
        '<meta property="og:type" content="' + og_type + '">',
        '<meta property="og:title" content="' + esc(title) + '">',
        '<meta property="og:description" content="' + esc(description) + '">',
        '<meta property="og:url" content="' + esc(canonical) + '">',
    ]
    if img:
        parts += [
            '<meta property="og:image" content="' + esc(img) + '">',
            '<meta name="twitter:image" content="' + esc(img) + '">',
        ]
    parts += [
        '<meta name="twitter:card" content="summary_large_image">',
        '<meta name="twitter:title" content="' + esc(title) + '">',
        '<meta name="twitter:description" content="' + esc(description) + '">',
        '<meta name="theme-color" content="#0A0F1C">',
        '<link rel="icon" href="' + esc(iv_img(LOGO_URL, 100)) + '">',
        FONTS,
        FONT_IW if inner_whirled else "",
        '<link rel="stylesheet" href="' + url("/assets/site.css") + "?v=" + ASSET_VERSION + '">',
        HEAD_SCRIPT % (json.dumps(IMAGE_BASE), json.dumps(BASE), json.dumps(EXTRA_PATH), json.dumps(pending_premieres())),
        ANALYTICS if not NOINDEX else "",
        extra,
    ]
    return "<head>" + "".join(p for p in parts if p) + "</head>"


def page(head_html, body_html, html_class="", scripts=()):
    if scripts:
        scripts = ("/assets/img-map.js",) + tuple(scripts)
        # Continue listening (2026-11-26) rides on every page, straight after site.js, so the
        # players that follow can tell it what is playing.
        if "/assets/site.js" in scripts and "/assets/listen.js" not in scripts:
            i = scripts.index("/assets/site.js") + 1
            scripts = scripts[:i] + ("/assets/listen.js",) + scripts[i:]
    tags = "".join('<script src="' + url(s) + "?v=" + ASSET_VERSION + '" defer></script>' for s in scripts)
    return (
        "<!doctype html>\n"
        '<html lang="en"' + (' class="' + html_class + '"' if html_class else "") + ">"
        + head_html + "<body>" + body_html + tags + "</body></html>\n"
    )
