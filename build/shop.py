"""The InnerVerse Shop on the site: /shop and /shop/<product> (rebuilt 2026-12-16).

The products live in Fourthwall (shop.innerversepodcast.com). The site builds its own pages for them
from Fourthwall's Storefront API, so a visitor browses and fills a cart here; only checkout happens on
Fourthwall, at shop.innerversepodcast.com/checkout (payment, shipping and tax are theirs). Fourthwall
help, 2026-12: the Storefront API reads published products and makes carts, and checkout works even
while the Fourthwall site itself is in Coming soon mode.

History: the first version went live on 2026-12-16 and was taken down minutes later. Cloudflare had
kept the old stylesheet under the new one's address (see common.asset), so visitors saw the shop with
no styling, and the ninth header link crowded a visitor's bar at wide screens. This is a fresh build:
Shop is a bag button beside search rather than a ninth link, and the pictures are our own sized copies
(build/shop_pictures.py).

PUBLIC is False until Chance says go. Until then the pages are on the site but unlinked: no header
link, not in the footer, the sitemap or llms.txt, and kept out of search by tag and by header.

Where the products come from, in order:
  1. the Storefront API at build time (needs the Actions variable IV_SHOP_TOKEN);
  2. /shop-data.json on the live site (what the last build used), when the API cannot be reached;
  3. IV_SHOP_SNAPSHOT, a saved copy, for local builds.
src/js/shop.js asks the API again in the browser, so a price or a sold-out size changed since the
build still shows right; the cart is made through the API too.

Product names and copy are Chance's, written in Fourthwall. The site changes one thing: long dashes
read as a colon or comma (the site's no-dash rule).
"""
import hashlib
import html as _html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import LIVE_ORIGIN, esc, footer, head, json_ld, nav, page, plain, url  # noqa: E402
import shop_pictures as pics  # noqa: E402

PUBLIC = False  # Chance's go turns this on: header link, footer, sitemap, search engines.

API = "https://storefront-api.fourthwall.com/v1"
# Fourthwall's Storefront key, from the repo's Actions variable IV_SHOP_TOKEN. It is public and read-only
# by design (it reads published products and makes carts) and ends up in the page, but GitHub's secret
# scanner mistakes its pattern for a secret, so it stays out of the code.
TOKEN = os.environ.get("IV_SHOP_TOKEN", "")
SHOP_DOMAIN = "shop.innerversepodcast.com"
CURRENCY = "USD"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SNAPSHOT = os.environ.get("IV_SHOP_SNAPSHOT") or os.path.join(ROOT, "data", "shop", "products.json")

# The filter pills: a product's group comes from its name.
GROUPS = [
    ("apparel", "Apparel", r"\b(tee|t-shirt|shirt|hoodie|sweatshirt|crewneck|polo|tank|jacket)\b"),
    ("hats", "Hats", r"\b(hat|cap|snapback|beanie)\b"),
    ("mugs", "Mugs", r"\b(mug|tumbler|bottle|cup)\b"),
    ("home", "Home and desk", r"\b(desk mat|mat|canvas|print|poster|sticker|blanket|pillow|journal|notebook)\b"),
]

I_BAG = ('<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" '
         'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 8h13l-1.1 11.3a1.6 1.6 0 0 1-1.6 1.4H8.2a1.6 1.6 0 0 1-1.6-1.4z"></path>'
         '<path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"></path></svg>')
I_BACK = ('<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" '
          'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>')
I_NEXT = I_BACK.replace('d="M15 6l-6 6 6 6"', 'd="M9 6l6 6-6 6"')
I_CHEV = ('<svg class="ivs-chev" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" '
          'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>')
I_CLOSE = ('<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" '
           'stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>')
I_MINUS = ('<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" '
           'stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"></path></svg>')
I_PLUS = I_MINUS.replace('d="M5 12h14"', 'd="M5 12h14M12 5v14"')
I_PRINT = ('<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
           'stroke-linejoin="round" aria-hidden="true"><path d="M7 9V3h10v6"></path><rect x="3" y="9" width="18" height="8" rx="2"></rect><path d="M7 14h10v7H7z"></path></svg>')
I_SHIELD = ('<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
            'stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z"></path><path d="m8.8 12 2.2 2.2 4.3-4.4"></path></svg>')
I_HEART = ('<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
           'stroke-linejoin="round" aria-hidden="true"><path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1z"></path></svg>')


# ---------- data ----------

_n = [0]


def _get(path, params=""):
    # A fresh address on every request. Fourthwall's API does not answer alike every time: on
    # 2026-12-16 some answers left out the Lightning Polo for 15+ minutes after it was made public
    # (builds got 15 products, browsers 16), so one answer is never trusted alone (see fetch_live).
    _n[0] += 1
    params += "&_=%d%03d" % (int(time.time()), _n[0])
    req = urllib.request.Request(API + path + "?storefront_token=" + TOKEN + "&currency=" + CURRENCY + params,
                                 headers={"Accept": "application/json", "User-Agent": "innerverse-site-build"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def _list_once(size):
    found, pg = [], 0
    while True:
        d = _get("/collections/all/products", "&size=%d&page=%d" % (size, pg))
        found += d.get("results") or []
        if not (d.get("paging") or {}).get("hasNextPage"):
            break
        pg += 1
    return found


READS = 4


def _when(p):
    return (p or {}).get("updatedAt") or ""


def fetch_live():
    """Every product in Fourthwall's built-in "all" collection, each in its newest copy.

    Fourthwall's API can hand our build an out-of-date answer for half an hour or more, both for the
    list and for one product (2026-12-16: the Lightning Polo missing from the list; then the Inner
    Whirled Polo's new photos missing from its own page while browsers saw them). An extra parameter
    does not help, but a page size it has not been asked for lately does. So the list is read four
    times with page sizes that change every 10 minutes, every product any answer names is kept, and
    of all the copies of a product (each list answer and its own page) the one Fourthwall changed
    last (updatedAt) is used. Order: the fullest answer's, with products it lacks put first."""
    if not TOKEN:
        return None
    w = int(time.time() // 600)
    sizes = [40 + (w * 7 + k * 13) % 60 for k in range(READS)]
    answers = [_list_once(n) for n in sizes]
    # Notes go to stderr: build.yml reads "shop.py --hash" from stdout and wants the fingerprint alone.
    print("shop: the product list read %d times (page sizes %s): %s products"
          % (len(answers), ", ".join(map(str, sizes)), ", ".join(str(len(a)) for a in answers)), file=sys.stderr)
    base = max(answers, key=len)
    order = [p["slug"] for p in base]
    extra = []
    newest = {}
    for a in answers:
        for p in a:
            s = p["slug"]
            if s not in newest:
                newest[s] = p
                if s not in order:
                    extra.append(s)
            elif _when(p) > _when(newest[s]):
                newest[s] = p
    full = []
    for s in extra + order:
        best = newest[s]
        try:
            d = _get("/products/" + s)
            if _when(d) >= _when(best):
                best = d
            else:
                print("shop: %s: its own page was out of date (%s), used the list's newer copy (%s)" % (s, _when(d), _when(best)),
                      file=sys.stderr)
            if not best.get("sizeGuide") and d.get("sizeGuide"):
                best = dict(best, sizeGuide=d["sizeGuide"])  # list copies carry no size guide
        except Exception:  # noqa: BLE001  (a product whose page cannot be read keeps its list copy)
            pass
        full.append(best)
    return add_charts([normalize(p) for p in full if usable(p)])


def fetch_last_live():
    req = urllib.request.Request(LIVE_ORIGIN + "/shop-data.json", headers={"User-Agent": "innerverse-site-build"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r).get("products") or []


# ---------- size charts ----------
# The Storefront API gives a product's size guide as text and a picture only. The numbers (each
# size's chest, length and sleeve, in inches and cm) are on the product's page in Fourthwall's own
# shop, in <script data-size-guide="json">, so the build reads them from there.

def _chart_rows(slug):
    req = urllib.request.Request("https://" + SHOP_DOMAIN + "/products/" + urllib.parse.quote(slug),
                                 headers={"Accept": "text/html", "User-Agent": "Mozilla/5.0 (compatible; innerverse-site-build)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        page = r.read().decode("utf-8", "replace")
    m = re.search(r'<script data-size-guide="json">(.*?)</script>', page, re.S)
    return json.loads(m.group(1)) if m else None


def _measure(text):
    t = re.sub(r"[^a-z]", " ", (text or "").lower())
    if "sleeve" in t:
        return "sleeve"
    if "chest" in t or "width" in t or "bust" in t:
        return "chest"
    if "length" in t:
        return "length"
    if "waist" in t:
        return "waist"
    if "hip" in t:
        return "hips"
    return ""


def _letters(desc):
    """{"A": "chest", ...} from the guide's text ("A - 1/2 chest width", "<h6>B Width</h6>")."""
    out = {}
    text = re.sub(r"<[^>]+>", "", re.sub(r"</?(p|h\d|li|ul|ol|div)\b[^>]*>|<br\s*/?>", "\n", desc or ""))
    for line in text.split("\n"):
        line = _html.unescape(line).replace("\xa0", " ").strip()
        m = re.match(r"^([A-F])\s*[-:.)]?\s+(.{2,30})$", line)
        if m and _measure(m.group(2)) and m.group(1) not in out:
            out[m.group(1)] = _measure(m.group(2))
    return out


ORDER = ["chest", "length", "sleeve", "waist", "hips"]


def chart(rows, desc):
    """Fourthwall's rows ([{"label": "S", "A": {"in": "18.9", "cm": "48.0"}, ...}]) in the site's
    shape: {"cols": [{"k": "chest", "l": "A"}, ...], "rows": [["S", [in...], [cm...]], ...]}."""
    if not rows or not isinstance(rows, list):
        return None
    keys = [k for k in rows[0] if k != "label"]
    letters = _letters(desc)
    cols = []
    for k in keys:
        kind = letters.get(k) or _measure(k)
        if not kind or any(c["k"] == kind for c in cols):
            return None  # a column we cannot name: show Fourthwall's own guide instead
        letter = k if len(k) == 1 else next((L for L, v in letters.items() if v == kind), "")
        cols.append({"k": kind, "l": letter, "src": k})
    cols.sort(key=lambda c: ORDER.index(c["k"]))
    out = []
    for r in rows:
        try:
            ins = [round(float(r[c["src"]]["in"]), 2) for c in cols]
            cms = [round(float(r[c["src"]]["cm"]), 1) for c in cols]
        except (KeyError, TypeError, ValueError):
            return None
        out.append([str(r.get("label") or ""), ins, cms])
    return {"cols": [{"k": c["k"], "l": c["l"]} for c in cols], "rows": out}


def add_charts(products):
    """Each product with more than one size gets its measurement table. If Fourthwall's page cannot be
    read, the table from the live site's last build is kept."""
    last = None
    for p in products:
        if len(sizes(p)) < 2:
            continue
        found = None
        try:
            found = chart(_chart_rows(p["slug"]), (p.get("sizeGuide") or {}).get("html"))
        except Exception as e:  # noqa: BLE001
            print("shop: %s: no size chart from Fourthwall's page (%s)" % (p["slug"], e), file=sys.stderr)
        if found is None:
            if last is None:
                try:
                    last = {q["slug"]: q for q in fetch_last_live()}
                except Exception:  # noqa: BLE001
                    last = {}
            found = ((last.get(p["slug"]) or {}).get("sizeGuide") or {}).get("chart")
        if found:
            p["sizeGuide"] = dict(p.get("sizeGuide") or {"picture": "", "html": ""}, chart=found)
    print("shop: size charts for %d of %d products with sizes" % (
        sum(1 for p in products if (p.get("sizeGuide") or {}).get("chart")), sum(1 for p in products if len(sizes(p)) > 1)),
        file=sys.stderr)
    return products


def load_products():
    """(products, where they came from)."""
    try:
        live = fetch_live()
        if live is not None:
            return live, "api"
    except Exception as e:  # noqa: BLE001
        print("shop: Storefront API not reachable (%s)" % e, file=sys.stderr)
    try:
        return fetch_last_live(), "last-build"
    except Exception as e:  # noqa: BLE001
        print("shop: no product list on the live site either (%s)" % e, file=sys.stderr)
    try:
        with open(SNAPSHOT, encoding="utf-8") as f:
            return json.load(f).get("products") or [], "snapshot"
    except (OSError, ValueError):
        return [], "none"


def fingerprint(products):
    """Changes when anything the pages show changes, so the hourly build knows to run (build.yml)."""
    return hashlib.sha1(json.dumps(products, sort_keys=True).encode("utf-8")).hexdigest()[:12]


def _kind(v):
    """The API gives state, access and stock as {"type": ...}."""
    return (v or {}).get("type") if isinstance(v, dict) else v


def usable(p):
    return bool(p.get("slug") and p.get("name") and _kind(p.get("access")) in (None, "PUBLIC")
                and (p.get("type") or "PRODUCT") == "PRODUCT")


def normalize(p):
    """One product in the site's small shape (also /shop-data.json): each picture once, in the
    product's order; each variant points at its own pictures by number."""
    images, at = [], {}

    def ix(i):
        u = (i or {}).get("url")
        if not u:
            return None
        if u not in at:
            at[u] = len(images)
            images.append(u)
        return at[u]
    for i in p.get("images") or []:
        ix(i)
    variants = []
    for v in p.get("variants") or []:
        a = v.get("attributes") or {}
        st = v.get("stock") or {}
        variants.append({
            "id": v.get("id"),
            "price": (v.get("unitPrice") or {}).get("value"),
            "was": (v.get("compareAtPrice") or {}).get("value"),
            "color": (a.get("color") or {}).get("name") or "",
            "swatch": (a.get("color") or {}).get("swatch") or "",
            "size": (a.get("size") or {}).get("name") or "",
            "stock": _kind(st) != "LIMITED" or (st.get("inStock") or 0) > 0,
            "imgs": [n for n in (ix(i) for i in v.get("images") or []) if n is not None],
        })
    sg = p.get("sizeGuide") or {}
    return {
        "id": p.get("id"), "slug": p.get("slug"), "name": name(p.get("name")),
        "state": _kind(p.get("state")) or "AVAILABLE",
        "description": safe_html(p.get("description")),
        "info": [{"title": name(x.get("title")), "html": safe_html(x.get("bodyHtml"))}
                 for x in p.get("additionalInformation") or [] if x.get("bodyHtml")],
        "sizeGuide": {"picture": sg.get("previewUrl") or "", "html": safe_html(sg.get("description"))}
        if (sg.get("previewUrl") or sg.get("description")) else None,
        "images": images, "variants": variants,
    }


# ---------- text ----------

ALLOWED = {"p", "ul", "ol", "li", "strong", "b", "em", "i", "br", "h3", "h4", "table", "thead", "tbody", "tr", "th", "td"}


def undash(s):
    """The site's no-dash rule: a spaced long dash reads as a comma, a range of numbers as "to"."""
    s = re.sub(r"(\d)\s*[–—]\s*(\d)", r"\1 to \2", s)
    s = re.sub(r"\s*[–—]\s*", ", ", s)
    return s


def name(s):
    s = _html.unescape(str(s or ""))
    return undash(re.sub(r"\s+[–—]\s+", ": ", s)).strip()


def safe_html(s):
    """Fourthwall's HTML kept to plain text tags: no links, styles or scripts."""
    s = str(s or "")
    if "<" not in s:
        s = "".join("<p>" + esc(_html.unescape(x)) + "</p>" for x in re.split(r"\n{2,}", s.strip()) if x.strip())
    else:
        s = re.sub(r"(?is)<(script|style|iframe)[^>]*>.*?</\1>", "", s)

        def tag(m):
            closing, t = m.group(1), m.group(2).lower()
            return ("<" + closing + t + ">") if t in ALLOWED else ""
        s = re.sub(r"<\s*(/?)\s*([a-zA-Z0-9]+)[^>]*>", tag, s)
        s = re.sub(r"<p>\s*</p>", "", s)
    return undash(s).strip()


def text_of(s):
    return plain(_html.unescape(re.sub(r"<[^>]+>", " ", str(s or ""))))


def money(v):
    try:
        v = float(v)
    except (TypeError, ValueError):
        return ""
    return "$%d" % v if abs(v - round(v)) < 0.005 else "$%.2f" % v


def price_range(p):
    vals = [float(v["price"]) for v in p["variants"] if v.get("price")]
    return (min(vals), max(vals)) if vals else (0, 0)


def price_label(p):
    lo, hi = price_range(p)
    if not lo:
        return ""
    return money(lo) if hi - lo < 0.005 else "From " + money(lo)


def available(p):
    return p["state"] == "AVAILABLE" and any(v["stock"] for v in p["variants"])


def colors(p):
    seen, out = set(), []
    for v in p["variants"]:
        if v["color"] and v["color"] not in seen:
            seen.add(v["color"])
            out.append({"name": v["color"], "swatch": v["swatch"], "imgs": v["imgs"]})
    return out


def sizes(p):
    seen, out = set(), []
    for v in p["variants"]:
        if v["size"] and v["size"] not in seen:
            seen.add(v["size"])
            out.append(v["size"])
    return out


def color_pictures(p, color=None):
    """The picture numbers shown for a color: that color's own, else every picture of the product."""
    for c in colors(p):
        if color is None or c["name"] == color:
            if c["imgs"]:
                return c["imgs"]
            break
    return list(range(len(p["images"])))


def group(p):
    n = p["name"].lower()
    for key, _label, rx in GROUPS:
        if re.search(rx, n):
            return key
    return "more"


# The brand tabs above the pills: a product whose name (or address) says "Inner Whirled" is Inner Whirled
# merch, and everything else is InnerVerse. Fourthwall has no brand field, so the name decides.
BRANDS = [
    ("innerverse", "InnerVerse"),
    ("inner-whirled", "Inner Whirled"),
]


def brand(p):
    words = (p["name"] + " " + p["slug"]).lower().replace("-", " ")
    return "inner-whirled" if re.search(r"\binner ?whirled\b", words) else "innerverse"


def brand_name(p):
    return dict(BRANDS)[brand(p)]


# ---------- pictures ----------

PICS = {}  # Fourthwall address -> our copy (filled by build())


def img(p_or_src, n=None, w=480, cls="", alt="", sizes_attr="", eager=False, upto=None):
    src = p_or_src if n is None else p_or_src["images"][n]
    pic = PICS.get(src)
    ss = pics.srcset(pic, url, src, upto)
    return ('<img' + (' class="' + cls + '"' if cls else "") + ' src="' + esc(pics.src(pic, w, url, src)) + '"'
            + (' srcset="' + esc(ss) + '" sizes="' + esc(sizes_attr) + '"' if ss and sizes_attr else "")
            + ' alt="' + esc(alt) + '" width="1536" height="2048"'
            + (' fetchpriority="high"' if eager else ' loading="lazy"') + ' decoding="async">')


def pic_key(src):
    pic = PICS.get(src)
    return pic["k"] if pic else ""


# ---------- pieces ----------

def dots(p, limit=5):
    cs = [c for c in colors(p) if c["swatch"]]
    if len(cs) < 2:
        return ""
    out = "".join('<span class="ivs-dot" style="--sw:' + esc(c["swatch"]) + '" title="' + esc(c["name"]) + '"></span>' for c in cs[:limit])
    more = len(cs) - limit
    return ('<span class="ivs-dots" aria-label="' + str(len(cs)) + ' colors">' + out
            + ('<span class="ivs-dots-more">+' + str(more) + "</span>" if more > 0 else "") + "</span>")


def card(p, i=0, heading="h2"):
    nums = color_pictures(p)
    first = nums[0] if nums else None
    second = nums[1] if len(nums) > 1 else None
    sz = "(max-width: 700px) 46vw, (max-width: 1100px) 31vw, 290px"
    pic = (img(p, first, 480, "ivs-pic-main", p["name"], sz, eager=i < 4, upto=800) if first is not None else "")
    alt = (img(p, second, 480, "ivs-pic-alt", "", sz, upto=800) if second is not None else "")
    sold = "" if available(p) else '<span class="ivs-flag">Sold out</span>'
    return (
        '<li class="ivs-card" data-group="' + group(p) + '" data-brand="' + brand(p) + '" data-slug="' + esc(p["slug"]) + '">'
        '<a class="ivs-card-link" href="' + esc(url("/shop/" + p["slug"])) + '">'
        '<span class="ivs-pic' + (" ivs-pic-has-alt" if alt else "") + '">' + pic + alt + sold + "</span>"
        '<span class="ivs-card-body">'
        "<" + heading + ' class="ivs-card-name">' + esc(_html.unescape(p["name"])) + "</" + heading + ">"
        '<span class="ivs-card-meta"><span class="ivs-card-price" data-price>' + esc(price_label(p)) + "</span>" + dots(p) + "</span>"
        "</span></a></li>"
    )


def assurance():
    items = [
        (I_PRINT, "Printed when you order", "Each piece is made for you, so nothing sits in a warehouse."),
        (I_SHIELD, "Quality guaranteed", "A print error or a flaw is replaced or refunded."),
        (I_HEART, "Supports the show", "Every order helps keep InnerVerse independent."),
    ]
    return ('<ul class="ivs-assure">' + "".join(
        '<li><span class="ivs-assure-icon">' + ic + '</span><span><strong>' + t + "</strong><span>" + d + "</span></span></li>"
        for ic, t, d in items) + "</ul>")


def drawer():
    """The cart, opened from the bag button in the header (shop.js fills it)."""
    return (
        '<div class="ivs-drawer" id="ivs-drawer" hidden>'
        '<div class="ivs-scrim" data-close></div>'
        '<aside class="ivs-panel" role="dialog" aria-modal="true" aria-labelledby="ivs-drawer-h" tabindex="-1">'
        '<header class="ivs-panel-head"><h2 id="ivs-drawer-h">Your cart</h2>'
        '<button type="button" class="ivs-icon-btn" data-close aria-label="Close cart">' + I_CLOSE + "</button></header>"
        '<p class="ivs-added" id="ivs-added" role="status" aria-live="polite"></p>'
        '<ul class="ivs-lines" id="ivs-lines"></ul>'
        '<div class="ivs-empty" id="ivs-empty"><span class="ivs-empty-icon">' + I_BAG + "</span>"
        "<p>Your cart is empty</p>"
        '<a class="ivs-btn ivs-btn-secondary" href="' + esc(url("/shop")) + '">Browse the shop</a></div>'
        '<footer class="ivs-panel-foot" id="ivs-foot">'
        '<div class="ivs-subtotal"><span>Subtotal</span><strong id="ivs-subtotal"></strong></div>'
        '<p class="ivs-fine">Shipping and any taxes are added at checkout.</p>'
        '<button type="button" class="ivs-btn ivs-btn-primary ivs-btn-wide" id="ivs-checkout">Check out</button>'
        '<p class="ivs-error" id="ivs-error" role="alert"></p>'
        '<a class="ivs-btn ivs-btn-secondary ivs-btn-wide ivs-keep" href="' + esc(url("/shop")) + '" data-keep>Keep shopping</a>'
        "</footer></aside></div>"
    )


ALSO = []  # filled by build(): what the cart can suggest next (shop.js picks three)


def also_item(p):
    nums = color_pictures(p)
    src = p["images"][nums[0]] if nums else ""
    return {"s": p["slug"], "n": _html.unescape(p["name"]), "b": brand(p), "g": group(p), "p": price_label(p),
            "k": pic_key(src) if src else "", "o": src}


def also_data():
    return ('<script type="application/json" id="ivs-also-data">' + json_ld(ALSO) + "</script>") if ALSO else ""


def config():
    return ('<script type="application/json" id="ivs-config">' + json_ld({
        "api": API, "token": TOKEN, "domain": SHOP_DOMAIN, "currency": CURRENCY,
        "pics": url("/" + pics.DIR + "/"), "widths": list(pics.WIDTHS), "shop": url("/shop"),
    }) + "</script>")


def client_product(p):
    """What shop.js needs on a product page."""
    return {"slug": p["slug"], "name": p["name"], "state": p["state"],
            "images": p["images"], "keys": [pic_key(s) for s in p["images"]], "variants": p["variants"]}


def shell(title, desc, canonical, image, body, ld=None):
    cls = "ivs-page"
    extra = '<script type="application/ld+json">' + json_ld(ld) + "</script>" if ld else ""
    h = head(title, desc, canonical, "", "website" if ld is None else "product", cls, extra=extra)
    if image:  # our own copy of the product picture for link previews
        h = h.replace('<meta name="twitter:card"', '<meta property="og:image" content="' + esc(image) + '">'
                      '<meta name="twitter:image" content="' + esc(image) + '"><meta name="twitter:card"', 1)
    if not PUBLIC:
        h = re.sub(r'<meta name="robots" content="[^"]*">', '<meta name="robots" content="noindex, nofollow">', h)
    return page(h, nav("shop", bag=True) + body + drawer() + also_data() + config() + footer(), cls,
                scripts=("/assets/site.js", "/assets/shop.js"))


def abs_pic(p, n, w=1200):
    if n is None:
        return ""
    src = p["images"][n]
    pic = PICS.get(src)
    return (LIVE_ORIGIN + pics.src(pic, w, lambda x: x, src)) if pic else src


# ---------- pages ----------

def list_page(products):
    shown = [p for p in products if p["variants"]]
    groups = [(k, label) for k, label, _ in GROUPS if any(group(p) == k for p in shown)]
    pills = ""
    if len(groups) > 1:
        pills = ('<div class="ivs-pills" role="group" aria-label="Show">'
                 '<button type="button" class="ivs-pill is-on" data-group="all" aria-pressed="true">All</button>'
                 + "".join('<button type="button" class="ivs-pill" data-group="' + k + '" aria-pressed="false">' + label + "</button>"
                           for k, label in groups) + "</div>")
    brands = [(k, label) for k, label in BRANDS if any(brand(p) == k for p in shown)]
    if len(brands) > 1:
        pills = ('<div class="ivs-tabs" role="group" aria-label="Brand">'
                 '<button type="button" class="ivs-tab is-on" data-brand="all" aria-pressed="true">All merch</button>'
                 + "".join('<button type="button" class="ivs-tab" data-brand="' + k + '" aria-pressed="false">' + label + "</button>"
                           for k, label in brands) + "</div>") + pills
    body = (
        '<main class="ivs ivs-list-page" id="main">'
        '<header class="ivs-hero">'
        '<p class="ivs-kicker">' + I_BAG.replace('width="20" height="20"', 'width="14" height="14"') + "<span>Official merch</span></p>"
        "<h1>The InnerVerse Shop</h1>"
        '<p class="ivs-lede">Shirts, hoodies, mugs and more from the show. Every piece is printed when you order it, '
        "and every order helps keep InnerVerse independent.</p>"
        "</header>"
        + pills +
        '<ul class="ivs-grid" id="ivs-grid">' + "".join(card(p, i) for i, p in enumerate(shown)) + "</ul>"
        '<p class="ivs-none" id="ivs-none" hidden>Nothing here right now. <button type="button" class="ivs-link" data-group="all">Show everything</button></p>'
        + assurance() +
        "</main>"
    )
    first = next((p for p in shown), None)
    image = abs_pic(first, (color_pictures(first) or [None])[0]) if first else ""
    return shell("InnerVerse Shop | Official Merch",
                 "Official InnerVerse Podcast merch: shirts, hoodies, mugs and more, printed when you order. Every order supports the show.",
                 LIVE_ORIGIN + "/shop", image, body)


def gallery(p):
    nums = color_pictures(p)
    sz_main = "(max-width: 900px) 100vw, 560px"
    slides = "".join(
        '<li class="ivs-slide" data-n="' + str(n) + '">'
        + img(p, n, 800, "", p["name"] if k == 0 else "", sz_main, eager=k == 0) + "</li>"
        for k, n in enumerate(nums))
    thumbs = "".join(
        '<li><button type="button" class="ivs-thumb' + (" is-on" if k == 0 else "") + '" data-k="' + str(k) + '" aria-label="Picture ' + str(k + 1) + '"'
        + (' aria-current="true"' if k == 0 else "") + ">" + img(p, n, 240, "", "", "", upto=240) + "</button></li>"
        for k, n in enumerate(nums)) if len(nums) > 1 else ""
    many = len(nums) > 1
    return (
        '<div class="ivs-gallery" id="ivs-gallery">'
        '<div class="ivs-stage">'
        '<ul class="ivs-track" id="ivs-track" tabindex="0" aria-label="Pictures of ' + esc(p["name"]) + '">' + slides + "</ul>"
        + ('<button type="button" class="ivs-arrow ivs-arrow-prev" id="ivs-prev" aria-label="Previous picture">' + I_BACK + "</button>"
           '<button type="button" class="ivs-arrow ivs-arrow-next" id="ivs-next" aria-label="Next picture">' + I_NEXT + "</button>"
           '<span class="ivs-count" id="ivs-count">1 / ' + str(len(nums)) + "</span>" if many else "")
        + "</div>"
        + ('<ul class="ivs-thumbs" id="ivs-thumbs">' + thumbs + "</ul>" if thumbs else "")
        + "</div>"
    )


def options_html(p):
    cs = colors(p)
    ss = sizes(p)
    out = ""
    if len(cs) > 1:
        out += ('<div class="ivs-opt" id="ivs-colors"><p class="ivs-opt-label"><span class="ivs-opt-k">Color</span> <span class="ivs-opt-v" id="ivs-color-name">'
                + esc(cs[0]["name"]) + '</span></p><div class="ivs-swatches" role="group" aria-label="Color">'
                + "".join('<button type="button" class="ivs-swatch' + (" is-on" if k == 0 else "") + '" data-color="' + esc(c["name"]) + '"'
                          ' aria-pressed="' + ("true" if k == 0 else "false") + '" aria-label="' + esc(c["name"]) + '" title="' + esc(c["name"]) + '"'
                          ' style="--sw:' + esc(c["swatch"] or "#888") + '"><span></span></button>' for k, c in enumerate(cs))
                + "</div></div>")
    elif cs and cs[0]["name"] and cs[0]["name"].lower() not in ("all-over print", "default"):
        out += '<p class="ivs-opt-one"><span class="ivs-opt-k">Color</span> ' + esc(cs[0]["name"]) + "</p>"
    if len(ss) > 1:
        guide = ('<button type="button" class="ivs-link ivs-guide-link" data-open="ivs-acc-guide">Size guide</button>' if p.get("sizeGuide") else "")
        out += ('<div class="ivs-opt" id="ivs-sizes"><p class="ivs-opt-label"><span class="ivs-opt-k">Size</span> <span class="ivs-opt-v" id="ivs-size-name"></span>'
                + guide + '</p><div class="ivs-sizes" role="group" aria-label="Size">'
                + "".join('<button type="button" class="ivs-size" data-size="' + esc(s) + '" aria-pressed="false">' + esc(s) + "</button>" for s in ss)
                + "</div>" + ('<p class="ivs-size-fit" id="ivs-size-fit" aria-live="polite" hidden></p>'
                              if (p.get("sizeGuide") or {}).get("chart") else "") + "</div>")
    elif ss:
        out += '<p class="ivs-opt-one"><span class="ivs-opt-k">Size</span> ' + esc(ss[0]) + "</p>"
    return out


# ---------- the size guide ----------

LABELS = {"chest": ("Chest", "laid flat"), "length": ("Length", ""), "sleeve": ("Sleeve", ""),
          "waist": ("Waist", "laid flat"), "hips": ("Hips", "laid flat")}
HOW = {
    "chest": "Lay it flat and measure straight across, just below the arms.",
    "length": "From the top of the shoulder, beside the collar, down to the hem.",
    "sleeve": "From the shoulder seam down to the end of the sleeve.",
    "waist": "Lay it flat and measure straight across the waistband.",
    "hips": "Lay it flat and measure across the widest part.",
}
QUARTERS = {0: "", 1: "\u00bc", 2: "\u00bd", 3: "\u00be"}


def inches(v):
    q = int(round(v * 4))
    return (str(q // 4) if q // 4 or not q % 4 else "") + QUARTERS[q % 4]


def fit_note(p):
    words = re.sub(r"<[^>]+>", " ", " ".join(x["html"] for x in p.get("info") or [])).lower()
    m = re.search(r"\b(relaxed|slim|regular|classic|oversized|athletic|standard)\s+fit\b", words)
    bits = []
    if m:
        bits.append("<strong>" + m.group(1).capitalize() + " fit</strong>")
    if re.search(r"\bunisex\b", words):
        bits.append("unisex sizing" if bits else "<strong>Unisex sizing</strong>")
    note = ", ".join(bits) + "." if bits else ""
    if m and m.group(1) == "slim":
        note += " Between sizes? Take the bigger one."
    return note


def guide_html(p):
    sg = p["sizeGuide"]
    ch = sg["chart"]
    cols = ch["cols"]
    pic = sg.get("picture")
    lettered = bool(pic) and all(c["l"] for c in cols)

    def badge(c):
        return '<span class="ivs-chart-l" aria-hidden="true">' + esc(c["l"]) + "</span>" if lettered else ""

    head = ('<tr><th scope="col">Size</th>' + "".join(
        '<th scope="col" data-k="' + c["k"] + '"><span class="ivs-chart-k">' + badge(c) + LABELS[c["k"]][0] + "</span>"
        + ('<span class="ivs-chart-sub">' + LABELS[c["k"]][1] + "</span>" if LABELS[c["k"]][1] else "") + "</th>"
        for c in cols) + "</tr>")
    rows = "".join(
        '<tr data-size="' + esc(size) + '"><th scope="row">' + esc(size) + "</th>" + "".join(
            '<td data-k="' + c["k"] + '"><span class="ivs-in">' + inches(i) + '</span><span class="ivs-cm">' + str(int(round(m))) + "</span></td>"
            for c, i, m in zip(cols, ins, cms)) + "</tr>"
        for size, ins, cms in ch["rows"])
    vary = re.search(r"up to (\d)\s*(?:\"|\u2033|inch|in\b)", re.sub(r"<[^>]+>", " ", _html.unescape(sg.get("html") or "")))
    n = int(vary.group(1)) if vary else 2
    fit = fit_note(p)
    return (
        '<div class="ivs-guide">'
        '<div class="ivs-guide-top">' + ('<p class="ivs-guide-fit">' + fit + "</p>" if fit else "<span></span>")
        + '<div class="ivs-units" role="group" aria-label="Units">'
        '<button type="button" class="ivs-unit is-on" data-unit="in" aria-pressed="true">in</button>'
        '<button type="button" class="ivs-unit" data-unit="cm" aria-pressed="false">cm</button></div></div>'
        '<div class="ivs-chart-wrap"><table class="ivs-chart" data-unit="in">'
        '<caption class="ivs-vh">Measurements of the ' + esc(_html.unescape(p["name"])) + " by size</caption>"
        "<thead>" + head + "</thead><tbody>" + rows + "</tbody></table></div>"
        '<div class="ivs-guide-how' + (" has-pic" if lettered else "") + '">'
        + (img(pic, None, 480, "ivs-guide-pic", "Where each measurement is taken", "160px", upto=480) if lettered else "")
        + '<div><p class="ivs-guide-h">How to measure</p><ul>' + "".join(
            "<li><strong>" + badge(c) + LABELS[c["k"]][0] + "</strong> " + HOW[c["k"]] + "</li>" for c in cols)
        + "</ul></div></div>"
        '<p class="ivs-guide-tip">The easy way to choose: measure a top that fits you well the same way, then pick the size with the '
        "closest numbers. Each piece can differ by up to " + str(n) + " in (" + str(int(round(n * 2.54))) + " cm), and because it is "
        "made to order, it can't be returned for a different size.</p>"
        "</div>"
    )


def accordions(p):
    items = []
    sg = p.get("sizeGuide")
    if sg and sg.get("chart"):
        items.append(("ivs-acc-guide", "Size guide", guide_html(p)))
    elif sg:
        pic = sg.get("picture")
        body = ((img(pic, None, 800, "ivs-guide-pic", "Size chart for " + p["name"], "(max-width: 700px) 92vw, 520px", upto=1200) if pic else "")
                + (sg.get("html") or ""))
        items.append(("ivs-acc-guide", "Size guide", body))
    for k, x in enumerate(p.get("info") or []):
        items.append(("ivs-acc-" + str(k), x["title"], x["html"]))
    return "".join(
        '<details class="ivs-acc" id="' + i + '"><summary><span>' + esc(_html.unescape(t)) + "</span>" + I_CHEV + '</summary><div class="ivs-acc-body">' + b + "</div></details>"
        for i, t, b in items)


def product_page(p, products):
    nums = color_pictures(p)
    lo, hi = price_range(p)
    others = [o for o in products if o["slug"] != p["slug"] and o["variants"] and available(o)]
    same = [o for o in others if group(o) == group(p)]
    more = (same + [o for o in others if o not in same])[:4]
    single = len(p["variants"]) == 1
    buy = (
        '<div class="ivs-buy" id="ivs-buy">'
        '<a class="ivs-back" href="' + esc(url("/shop")) + '">' + I_BACK + "<span>InnerVerse Shop</span></a>"
        '<h1 class="ivs-title">' + esc(_html.unescape(p["name"])) + "</h1>"
        '<p class="ivs-price" id="ivs-price">' + esc(price_label(p)) + "</p>"
        + options_html(p) +
        '<div class="ivs-add-row">'
        '<div class="ivs-qty" role="group" aria-label="Quantity">'
        '<button type="button" class="ivs-qty-btn" id="ivs-minus" aria-label="One fewer">' + I_MINUS + "</button>"
        '<input type="number" id="ivs-q" class="ivs-qty-n" value="1" min="1" max="20" inputmode="numeric" aria-label="Quantity">'
        '<button type="button" class="ivs-qty-btn" id="ivs-plus" aria-label="One more">' + I_PLUS + "</button></div>"
        '<button type="button" class="ivs-btn ivs-btn-primary ivs-add" id="ivs-add"' + ("" if available(p) else " disabled") + ">"
        + ("Add to cart" if single or len(sizes(p)) < 2 else "Choose a size") + "</button>"
        "</div>"
        '<p class="ivs-hint" id="ivs-hint" role="status" aria-live="polite"></p>'
        '<p class="ivs-fine">Printed when you order. Shipping and any taxes are added at checkout.</p>'
        '<div class="ivs-desc">' + (p.get("description") or "") + "</div>"
        '<div class="ivs-accs">' + accordions(p) + "</div>"
        "</div>"
    )
    body = (
        '<main class="ivs ivs-product-page" id="main">'
        '<div class="ivs-pdp">' + gallery(p) + buy + "</div>"
        + ('<section class="ivs-more" aria-labelledby="ivs-more-h"><div class="ivs-more-head"><h2 id="ivs-more-h">More from the shop</h2>'
           '<a class="ivs-link-arrow" href="' + esc(url("/shop")) + '">See everything' + I_NEXT + "</a></div>"
           '<ul class="ivs-grid ivs-grid-more">' + "".join(card(o, 9, "h3") for o in more) + "</ul></section>" if more else "")
        + assurance() +
        "</main>"
        '<script type="application/json" id="ivs-product">' + json_ld(client_product(p)) + "</script>"
    )
    first = nums[0] if nums else None
    desc = text_of(p.get("description")) or (p["name"] + " from the InnerVerse Shop.")
    ld = {"@context": "https://schema.org", "@type": "Product", "name": p["name"], "description": desc[:500],
          "image": [abs_pic(p, n) for n in nums[:4]], "brand": {"@type": "Brand", "name": brand_name(p)},
          "url": LIVE_ORIGIN + "/shop/" + p["slug"],
          "offers": {"@type": "AggregateOffer", "priceCurrency": CURRENCY, "lowPrice": "%.2f" % lo, "highPrice": "%.2f" % hi,
                     "offerCount": len(p["variants"]),
                     "availability": "https://schema.org/" + ("InStock" if available(p) else "OutOfStock")}}
    return shell(p["name"] + " | InnerVerse Shop", plain(desc, 155), LIVE_ORIGIN + "/shop/" + p["slug"], abs_pic(p, first), body, ld)


# ---------- the build ----------

def build(out_dir):
    """Write the shop into out_dir. Returns (pages written as {path: html}, report)."""
    products, source = load_products()
    products = [p for p in products if p.get("slug") and p.get("variants") is not None]
    if not products:
        print("shop: no products (%s), so no shop pages" % source)
        return {}, {"products": 0, "source": source}
    srcs = [s for p in products for s in p["images"]] + [(p.get("sizeGuide") or {}).get("picture") for p in products]
    PICS.clear()
    PICS.update({k: v for k, v in pics.prepare(srcs, out_dir, url).items() if v})
    ALSO[:] = [also_item(p) for p in products if p["variants"] and available(p)]
    out = {}
    lst = list_page(products)
    out["shop.html"] = lst
    out["shop/index.html"] = lst
    for p in products:
        out["shop/" + p["slug"] + ".html"] = product_page(p, products)
    out["shop-data.json"] = json.dumps({"products": products}, ensure_ascii=False, separators=(",", ":"))
    return out, {"products": len(products), "source": source, "pictures": len(PICS), "shopHash": fingerprint(products)}


def headers():
    if PUBLIC:
        return ""
    return "".join(p + "\n  X-Robots-Tag: noindex, nofollow\n\n" for p in ("/shop", "/shop/*", "/shop-data.json"))


def sitemap_entries():
    return [(LIVE_ORIGIN + "/shop", "")] if PUBLIC else []


if __name__ == "__main__":
    # build.yml asks for the fingerprint alone, to tell whether the shop changed since the live build.
    if "--hash" in sys.argv:
        items, _src = load_products()
        print(fingerprint(items) if _src == "api" else "")
