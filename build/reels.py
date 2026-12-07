"""The Reels page (/reels), added 2026-12-06 (Chance: reels on the app and the main site).

Every YouTube Short on the channel, newest first, from shorts.json in innerverse-data
(scripts/build_shorts.py, every 3 hours, so a new Short shows up on its own). Each
Short carries the free slug of its full episode. The page is a grid of every reel,
written into the HTML so search engines and a browser with scripts off see them all;
src/js/reels.js turns a tap into a full-screen player where a swipe (or the arrow
keys) brings the next reel, and asks for the live shorts.json again so a Short added
after the last build still shows.

"Watch the full episode" goes to /episodes/<slug>; for a signed-in Plus+ member it
goes to /plus/<plus slug> when the episode has a Plus+ version (Chance, 2026-12-06).
A reel's own link is /reels?v=<YouTube id>.
"""
import json
import re
import os

from common import LIVE_ORIGIN, esc, footer, head, json_ld, nav, page, url

DATA_URL = "https://raw.githubusercontent.com/chance-garton/innerverse-data/main/shorts.json"
I_REELS = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="3"></rect><path d="M10.5 9.5v5l4-2.5z" fill="currentColor"></path></svg>'
I_SHUF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5"></path><path d="M4 20 21 3"></path><path d="M21 16v5h-5"></path><path d="m15 15 6 6"></path><path d="M4 4l5 5"></path></svg>'
I_PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14z"></path></svg>'


def load_shorts(data_dir):
    try:
        with open(os.path.join(data_dir, "shorts.json"), encoding="utf-8") as f:
            return json.load(f).get("shorts") or []
    except (OSError, ValueError):
        return []


def thumb(vid):
    return "https://i.ytimg.com/vi/" + vid + "/oardefault.jpg"


def length(seconds):
    """A reel's length as m:ss for the corner of its picture; nothing when the data has none."""
    try:
        n = int(seconds or 0)
    except (TypeError, ValueError):
        return ""
    return "%d:%02d" % (n // 60, n % 60) if n > 0 else ""


def tile(r, eager=False):
    """One reel: the tall picture with its length in the corner, the title underneath (two lines at most)."""
    vid = r["id"]
    d = length(r.get("seconds"))
    return (
        '<a class="ivr-tile" href="' + esc(url("/reels")) + "?v=" + esc(vid) + '" data-id="' + esc(vid) + '">'
        '<span class="ivr-tile-pic"><img src="' + esc(thumb(vid)) + '" data-rid="' + esc(vid) + '" alt="" width="270" height="480"'
        + ("" if eager else ' loading="lazy"') + ' decoding="async">'
        + ('<span class="ivr-tile-d">' + d + "</span>" if d else "") + "</span>"
        '<span class="ivr-tile-t">' + esc(r.get("title") or "") + "</span></a>"
    )


def build(data_dir, episodes, plus_episodes):
    """episodes: the free index's list; plus_episodes: plus-index.json's list (slug, freeSlug, url)."""
    shorts = load_shorts(data_dir)
    titles = {e["slug"]: e.get("title") or "" for e in episodes}
    plus = {}
    for p in plus_episodes:
        if "/plus/" in (p.get("url") or "") and p.get("freeSlug"):
            plus[p["freeSlug"]] = p["slug"]
    # members-only episodes with no free page (Inner Circle, 2026-12-07): the link goes to /plus/<slug> for everyone
    plus_only = {p["slug"]: re.sub(r"\s*\(PLUS\)\s*$", "", p.get("title") or "") for p in plus_episodes
                 if p.get("slug") and p["slug"] not in titles and (p.get("freeSlug") or p["slug"]) not in titles}
    eps = {}
    for r in shorts:
        s = r.get("episode")
        if s and s in titles:
            eps[s] = {"t": titles[s], "p": plus.get(s, "")}
        elif s and s in plus_only:
            eps[s] = {"t": plus_only[s], "p": s, "o": 1}
    title = "Reels | Short Clips from the InnerVerse Podcast"
    desc = ("Short clips from the InnerVerse podcast with Chance Garton: mythology, symbolism, natural health, "
            "astrology and lost history in under a minute, each one a doorway into its full episode.")
    canonical = LIVE_ORIGIN + "/reels"
    items = []
    for n, r in enumerate(shorts[:60]):
        v = {"@type": "VideoObject", "name": r.get("title") or "", "thumbnailUrl": thumb(r["id"]),
             "uploadDate": r.get("date") or "", "embedUrl": "https://www.youtube.com/embed/" + r["id"],
             "url": canonical + "?v=" + r["id"],
             "description": (r.get("title") or "") + (" A clip from " + eps[r["episode"]]["t"] if r.get("episode") in eps else "")}
        if r.get("seconds"):
            v["duration"] = "PT%dS" % int(r["seconds"])
        items.append({"@type": "ListItem", "position": n + 1, "item": v})
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "ItemList", "@id": canonical + "#reels", "name": "InnerVerse Reels", "itemListElement": items},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": LIVE_ORIGIN + "/"},
            {"@type": "ListItem", "position": 2, "name": "Reels", "item": canonical}]},
    ]}
    data = {"shorts": [{k: r.get(k) for k in ("id", "title", "date", "episode", "sessions")} for r in shorts],
            "eps": eps, "live": DATA_URL}
    first = shorts[0]["id"] if shorts else ""
    body_html = (
        '<main id="iv-main"><div class="ivr" id="iv-reels">'
        '<header class="ivr-hero"><div class="ivr-hero-text"><div class="ivm-kicker">' + I_REELS + "<span>Short clips from the show</span></div>"
        "<h1>Reels</h1>"
        '<p class="ivr-lede">Tap any reel to watch, swipe or scroll for the next one, and jump into the full episode whenever one grabs you.</p></div>'
        + ('<div class="ivr-btns"><a class="ivm-btn ivm-btn-primary" id="ivr-start" href="' + esc(url("/reels")) + "?v=" + esc(first) + '">' + I_PLAY + "<span>Watch newest</span></a>"
           '<button type="button" class="ivm-btn ivm-btn-secondary" id="ivr-shuffle">' + I_SHUF + "<span>Shuffle</span></button></div>" if first else "")
        + "</header>"
        + ('<div class="ivr-grid" id="ivr-grid">' + "".join(tile(r, i < 12) for i, r in enumerate(shorts)) + "</div>"
           if shorts else '<p class="ivr-lede">The reels are on their way. Find them on <a href="https://www.youtube.com/@InnerVersePodcast/shorts">YouTube</a> for now.</p>')
        + "</div></main>"
        '<script type="application/json" id="ivr-data">' + json_ld(data) + "</script>"
    )
    cls = "iv-reels-page"
    img = "https://i.ytimg.com/vi/" + first + "/hqdefault.jpg" if first else ""
    h = head(title, desc, canonical, img, "website", cls, extra='<script type="application/ld+json">' + json_ld(ld) + "</script>")
    html = page(h, nav("reels") + body_html + footer(), cls, scripts=("/assets/site.js", "/assets/reels.js"))
    return html, {"shorts": len(shorts), "matched": len(eps)}
