"""The shop (/shop and /shop/<slug>), added 2026-12-16 (Chance: build the merch shop into the site).

The products live in Fourthwall (shop.innerversepodcast.com). This builds our own pages for them
from Fourthwall's Storefront API, so a visitor browses and fills a cart without leaving the site;
only checkout happens on Fourthwall, at shop.innerversepodcast.com/checkout (payment, shipping and
tax are theirs). Fourthwall help, 2026-12: the Storefront API reads published products and makes
carts, and checkout works even while the Fourthwall site itself is in Coming soon mode.

Where the products come from, in order:
  1. the live Storefront API at build time (every product in the built-in "all" collection);
  2. data/shop/products.json, the last copy a session saved, when the API cannot be reached.
src/js/shop.js asks the API again in the browser, so a price, a sold-out size or a product
added since the last build still shows right; the cart is made through the API too.

The Storefront token is a public, read-only key (Fourthwall builds it to sit in a browser page):
it can read published products and make carts, nothing else.

Product names and copy are written by Chance in Fourthwall; the site changes only one thing:
a spaced long dash in a name ("Tee — Black") reads "Tee: Black", per the site's no-dash rule.
"""
import hashlib
import html as _html
import json
import os
import re
import urllib.request

from common import LIVE_ORIGIN, esc, footer, head, json_ld, nav, page, plain, url

API = "https://storefront-api.fourthwall.com/v1"
# Fourthwall's Storefront key (Settings > For developers), from the repo's Actions variable IV_SHOP_TOKEN.
# It is public and read-only by design (it reads published products and makes carts) and ends up in the
# page anyway, but GitHub's secret scanner mistakes its pattern for a secret, so it is kept out of the code.
# Without it the build falls back to the last live copy and checkout uses the plain cart link.
TOKEN = os.environ.get("IV_SHOP_TOKEN", "")
SHOP_DOMAIN = "shop.innerversepodcast.com"
CURRENCY = "USD"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SNAPSHOT = os.environ.get("IV_SHOP_SNAPSHOT") or os.path.join(ROOT, "data", "shop", "products.json")

# The filter pills: a product's group comes from its name (Fourthwall collections can replace this later).
GROUPS = [
    ("apparel", "Apparel", r"\b(tee|t-shirt|shirt|hoodie|sweatshirt|hat|cap|beanie|crewneck)\b"),
    ("drinkware", "Mugs", r"\b(mug|tumbler|bottle|cup)\b"),
    ("home", "Home and desk", r"\b(desk mat|mat|canvas|print|poster|sticker|blanket|pillow)\b"),
]

I_BAG = ('<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" '
         'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z"></path>'
         '<path d="M9 8V6.5a3 3 0 0 1 6 0V8"></path></svg>')
I_SHOP = I_BAG.replace('width="20" height="20"', 'width="13" height="13"')
I_BACK = ('<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" '
          'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>')
I_CHEV = ('<svg class="ivs-chev" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" '
          'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>')


# ---------- data ----------

def _get(path, params=""):
    req = urllib.request.Request(API + path + "?storefront_token=" + TOKEN + "&currency=" + CURRENCY + params,
                                 headers={"Accept": "application/json", "User-Agent": "innerverse-site-build"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def fetch_live():
    """Every product in the "all" collection, each one read in full (variants, pictures, details)."""
    if not TOKEN:
        return None
    out, pg = [], 0
    while True:
        d = _get("/collections/all/products", "&size=50&page=%d" % pg)
        out += d.get("results") or []
        if not (d.get("paging") or {}).get("hasNextPage"):
            break
        pg += 1
    full = []
    for p in out:
        try:
            full.append(_get("/products/" + p["slug"]))
        except Exception:  # noqa: BLE001  (a product that cannot be read in full keeps its list entry)
            full.append(p)
    return [normalize(p) for p in full if usable(p)]


def fetch_last_live():
    """The product list the live site was last built with (it publishes /shop-data.json)."""
    req = urllib.request.Request(LIVE_ORIGIN + "/shop-data.json", headers={"User-Agent": "innerverse-site-build"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r).get("products") or []


def load_products():
    """(products, where they came from): the API, else the live site's last list, else a saved file."""
    try:
        live = fetch_live()
        if live is not None:
            return live, "api"
    except Exception as e:  # noqa: BLE001
        print("shop: Storefront API not reachable (%s)" % e)
    try:
        return fetch_last_live(), "last-build"
    except Exception as e:  # noqa: BLE001
        print("shop: no product list on the live site either (%s)" % e)
    try:
        with open(SNAPSHOT, encoding="utf-8") as f:
            return json.load(f).get("products") or [], "snapshot"
    except (OSError, ValueError):
        return [], "none"


def fingerprint(products):
    """Changes when anything a page shows changes, so the hourly build knows to run (see build.yml)."""
    return hashlib.sha1(json.dumps(products, sort_keys=True).encode("utf-8")).hexdigest()[:12]


def _kind(v):
    """The API gives state and access as {"type": ...}; older answers as a plain word."""
    return (v or {}).get("type") if isinstance(v, dict) else v


def usable(p):
    return bool(p.get("slug") and p.get("name") and _kind(p.get("access")) in (None, "PUBLIC")
                and (p.get("type") or "PRODUCT") == "PRODUCT")


def normalize(p):
    """One product in the site's own small shape (also what /shop-data.json and shop.js use):
    pictures once each, in the product's order; each variant points at its own pictures by number."""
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
            "sku": v.get("sku") or "",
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
        "sizeGuide": {"file": sg.get("fileUrl") or "", "picture": sg.get("previewUrl") or "",
                      "html": safe_html(sg.get("description"))} if (sg.get("fileUrl") or sg.get("previewUrl")) else None,
        "images": images, "variants": variants,
    }


# ---------- small helpers ----------

def name(s):
    s = _html.unescape(str(s or ""))
    return re.sub(r"\s+[\u2013\u2014]\s+", ": ", s).replace("\u2014", ", ").replace("\u2013", "-").strip()


def money(v):
    try:
        v = float(v)
    except (TypeError, ValueError):
        return ""
    return "$%d" % v if abs(v - round(v)) < 0.005 else "$%.2f" % v


def prices(p):
    vals = [float(v.get("price") or 0) for v in p["variants"]]
    vals = [x for x in vals if x > 0]
    return (min(vals), max(vals)) if vals else (0, 0)


def price_label(p):
    lo, hi = prices(p)
    if not lo:
        return ""
    return money(lo) if hi - lo < 0.005 else "From " + money(lo)


def available(p):
    return p["state"] == "AVAILABLE" and any(v["stock"] for v in p["variants"])


def first_pictures(p):
    """The first colour's own pictures (what the product page opens on), else the product's."""
    v = p["variants"][0] if p["variants"] else None
    idx = (v or {}).get("imgs") or list(range(len(p["images"])))
    return [p["images"][i] for i in idx if i < len(p["images"])]


def group(p):
    n = p["name"].lower()
    for key, _label, rx in GROUPS:
        if re.search(rx, n):
            return key
    return "more"


ALLOWED = {"p", "br", "strong", "b", "em", "i", "ul", "ol", "li", "h3", "h4", "table", "thead", "tbody", "tr", "td", "th"}


def safe_html(s):
    """Fourthwall's HTML, kept to plain text tags (no links, styles or scripts), without long dashes."""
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
    s = re.sub(r"\s*[\u2013\u2014]\s*", ", ", s)
    return s.strip()


def text_of(s):
    return plain(_html.unescape(re.sub(r"<[^>]+>", " ", str(s or ""))))


def options(p, key):
    seen, out = set(), []
    for v in p["variants"]:
        n = v[key]
        if n and n not in seen:
            seen.add(n)
            out.append({"name": n, "swatch": v["swatch"]})
    return out


# ---------- markup ----------

def card(p, eager=False):
    pics = first_pictures(p)
    first = pics[0] if pics else ""
    second = pics[1] if len(pics) > 1 else ""
    colors = options(p, "color")
    dots = ""
    if len(colors) > 1:
        dots = ('<span class="ivs-card-dots" aria-label="' + str(len(colors)) + ' colors">'
                + "".join('<span style="background:' + esc(c["swatch"] or "#888") + '"></span>' for c in colors[:6])
                + ('<em>+' + str(len(colors) - 6) + "</em>" if len(colors) > 6 else "") + "</span>")
    sold = "" if available(p) else '<span class="ivs-card-flag">Sold out</span>'
    lazy = "" if eager else ' loading="lazy"'
    return (
        '<a class="ivs-card" href="' + esc(url("/shop/" + p["slug"])) + '" data-group="' + group(p) + '" data-slug="' + esc(p["slug"]) + '">'
        '<span class="ivs-card-pic">'
        + ('<img src="' + esc(first) + '" alt="' + esc(p["name"]) + '" width="600" height="800"' + lazy + ' decoding="async">' if first else "")
        + ('<img class="ivs-card-alt" src="' + esc(second) + '" alt="" width="600" height="800" loading="lazy" decoding="async">' if second else "")
        + sold + "</span>"
        '<span class="ivs-card-name">' + esc(p["name"]) + "</span>"
        '<span class="ivs-card-meta"><span class="ivs-card-price">' + esc(price_label(p)) + "</span>" + dots + "</span></a>"
    )


def cart_shell():
    """The cart button and the drawer. shop.js fills the drawer; the button is a plain link to /shop until then."""
    return (
        '<button type="button" class="ivs-cart-btn" id="ivs-cart-btn" aria-controls="ivs-drawer" aria-expanded="false">'
        + I_BAG + '<span>Cart</span><span class="ivs-cart-n" id="ivs-cart-n" hidden>0</span></button>'
    )


def drawer():
    return (
        '<div class="ivs-drawer" id="ivs-drawer" hidden><div class="ivs-drawer-shade" data-close></div>'
        '<aside class="ivs-drawer-panel" role="dialog" aria-modal="true" aria-labelledby="ivs-drawer-h">'
        '<header class="ivs-drawer-head"><h2 id="ivs-drawer-h">Your cart</h2>'
        '<button type="button" class="ivs-x" data-close aria-label="Close cart"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg></button></header>'
        '<div class="ivs-drawer-body" id="ivs-drawer-body"></div>'
        '<footer class="ivs-drawer-foot" id="ivs-drawer-foot" hidden>'
        '<div class="ivs-sub"><span>Subtotal</span><strong id="ivs-sub">$0</strong></div>'
        '<p class="ivs-note">Shipping and any tax are added at checkout.</p>'
        '<button type="button" class="ivm-btn ivm-btn-primary ivs-checkout" id="ivs-checkout">Check out</button>'
        '<p class="ivs-note ivs-note-small">Secure checkout by Fourthwall, our print partner, at shop.innerversepodcast.com.</p>'
        "</footer></aside></div>"
    )


def data_tag(obj):
    return '<script type="application/json" id="ivs-data">' + json_ld(obj) + "</script>"


def config():
    return {"api": API, "token": TOKEN, "domain": SHOP_DOMAIN, "currency": CURRENCY}


def shop_page(products):
    title = "InnerVerse Shop | Official Merch"
    desc = ("Official InnerVerse and Inner Whirled merch from Chance Garton: tees, hoodies, mugs and art "
            "made to order. Every purchase supports independent conversations that open your third ear.")
    canonical = LIVE_ORIGIN + "/shop"
    used = [g for g in GROUPS if any(group(p) == g[0] for p in products)]
    pills = ""
    if len(used) > 1:
        pills = ('<div class="ivs-pills" role="group" aria-label="Show">'
                 '<button type="button" class="ivs-pill" data-g="" aria-pressed="true">All</button>'
                 + "".join('<button type="button" class="ivs-pill" data-g="' + k + '" aria-pressed="false">' + esc(l) + "</button>" for k, l, _ in used)
                 + "</div>")
    grid = ('<div class="ivs-grid" id="ivs-grid">' + "".join(card(p, i < 4) for i, p in enumerate(products)) + "</div>"
            if products else '<p class="ivs-lede">New pieces are on their way. Check back soon.</p>')
    items = [{"@type": "ListItem", "position": i + 1, "url": LIVE_ORIGIN + "/shop/" + p["slug"], "name": name(p["name"])}
             for i, p in enumerate(products)]
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "@id": canonical, "name": "InnerVerse Shop", "url": canonical, "description": desc,
         "isPartOf": {"@id": LIVE_ORIGIN + "/#website"},
         "mainEntity": {"@type": "ItemList", "itemListElement": items}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": LIVE_ORIGIN + "/"},
            {"@type": "ListItem", "position": 2, "name": "Shop", "item": canonical}]},
    ]}
    body = (
        '<main id="iv-main"><div class="ivs" id="iv-shop" data-view="list">'
        '<header class="ivs-hero"><div class="ivs-hero-text"><div class="ivm-kicker">' + I_SHOP + "<span>Official merch</span></div>"
        "<h1>The InnerVerse Shop</h1>"
        '<p class="ivs-lede">Wear the show. Every piece is printed to order, and every order helps keep InnerVerse independent.</p></div>'
        + cart_shell() + "</header>"
        + pills + grid +
        '<p class="ivs-foot-note">Made to order and shipped by Fourthwall, our print partner. Questions about an order? '
        '<a href="' + esc(url("/contact")) + '">Contact Chance</a>.</p>'
        "</div></main>" + drawer()
        + data_tag(dict(config(), view="list"))
    )
    pics = first_pictures(products[0]) if products else []
    cls = "iv-shop-page"
    h = head(title, desc, canonical, pics[0] if pics else "", "website", cls,
             extra='<script type="application/ld+json">' + json_ld(ld) + "</script>")
    return page(h, nav("shop") + body + footer(), cls, scripts=("/assets/site.js", "/assets/shop.js"))


def product_page(p, products):
    n = p["name"]
    canonical = LIVE_ORIGIN + "/shop/" + p["slug"]
    desc_html = p["description"]
    desc = plain(text_of(p["description"]) or n, 155)
    pics = first_pictures(p)
    main_pic = pics[0] if pics else ""
    colors, sizes = options(p, "color"), options(p, "size")
    lo, hi = prices(p)

    gallery = (
        '<div class="ivs-gallery" id="ivs-gallery">'
        '<div class="ivs-stage">' + ('<img id="ivs-main-img" src="' + esc(main_pic) + '" alt="' + esc(n) + '" width="900" height="1200" decoding="async">' if main_pic else "") + "</div>"
        + ('<div class="ivs-thumbs" id="ivs-thumbs">' + "".join(
            '<button type="button" class="ivs-thumb" data-i="' + str(i) + '" aria-label="Picture ' + str(i + 1) + '"' + (' aria-current="true"' if i == 0 else "") + '>'
            '<img src="' + esc(x) + '" alt="" width="120" height="160" loading="lazy" decoding="async"></button>'
            for i, x in enumerate(pics[:12])) + "</div>" if len(pics) > 1 else "")
        + "</div>"
    )
    # Colour and size choosers are real buttons in the HTML; shop.js marks the chosen one and greys out what is sold out.
    show_colors = len(colors) > 1 or (colors and colors[0]["name"] not in ("All-Over Print",))
    color_html = ""
    if colors and show_colors:
        color_html = ('<fieldset class="ivs-opt" data-opt="color"><legend>Color <span class="ivs-opt-val" id="ivs-color-val">' + esc(colors[0].get("name")) + "</span></legend>"
                      '<div class="ivs-swatches">' + "".join(
                          '<button type="button" class="ivs-swatch" data-v="' + esc(c.get("name")) + '" aria-label="' + esc(c.get("name")) + '" title="' + esc(c.get("name")) + '"'
                          + (' aria-pressed="true"' if i == 0 else ' aria-pressed="false"') + '><span style="background:' + esc(c.get("swatch") or "#888") + '"></span></button>'
                          for i, c in enumerate(colors)) + "</div></fieldset>")
    size_html = ""
    if sizes and not (len(sizes) == 1 and len(colors) <= 1 and not show_colors):
        if len(sizes) == 1:
            size_html = '<p class="ivs-onesize">Size: ' + esc(sizes[0].get("name")) + "</p>"
        else:
            size_html = ('<fieldset class="ivs-opt" data-opt="size"><legend>Size <span class="ivs-opt-val" id="ivs-size-val"></span></legend>'
                         '<div class="ivs-sizes">' + "".join(
                             '<button type="button" class="ivs-size" data-v="' + esc(s.get("name")) + '" aria-pressed="false">' + esc(s.get("name")) + "</button>"
                             for s in sizes) + "</div></fieldset>")
    elif sizes:
        size_html = '<p class="ivs-onesize">' + esc(sizes[0].get("name")) + "</p>"
    guide = p.get("sizeGuide")
    guide_link = ""
    info = ""
    if guide:
        # The size chart: Fourthwall's own file when there is one, else the maker's measuring picture and notes.
        if guide["file"]:
            guide_link = '<a class="ivs-guide" href="' + esc(guide["file"]) + '" target="_blank" rel="noopener">Size chart</a>'
        if guide["picture"] or guide["html"]:
            info += ('<details class="ivs-acc"><summary>Size guide' + I_CHEV + "</summary><div class=\"ivs-acc-body\">"
                     + ('<img class="ivs-guide-pic" src="' + esc(guide["picture"]) + '" alt="How each measurement is taken" loading="lazy">' if guide["picture"] else "")
                     + guide["html"] + "</div></details>")
    for sec in p["info"]:
        info += ('<details class="ivs-acc"><summary>' + esc(sec["title"] or "Details") + I_CHEV + "</summary>"
                 '<div class="ivs-acc-body">' + sec["html"] + "</div></details>")
    more = [x for x in products if x["slug"] != p["slug"]]
    more = sorted(more, key=lambda x: (group(x) != group(p)))[:4]
    offers = {"@type": "AggregateOffer", "priceCurrency": CURRENCY, "lowPrice": "%.2f" % lo, "highPrice": "%.2f" % hi,
              "offerCount": len(p["variants"]),
              "availability": "https://schema.org/" + ("InStock" if available(p) else "OutOfStock"), "url": canonical}
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Product", "@id": canonical + "#product", "name": n, "description": desc, "url": canonical,
         "image": pics[:6], "sku": (p["variants"][0]["sku"] if p["variants"] else ""),
         "brand": {"@type": "Brand", "name": "InnerVerse"}, "offers": offers},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": LIVE_ORIGIN + "/"},
            {"@type": "ListItem", "position": 2, "name": "Shop", "item": LIVE_ORIGIN + "/shop"},
            {"@type": "ListItem", "position": 3, "name": n, "item": canonical}]},
    ]}
    sold = not available(p)
    body = (
        '<main id="iv-main"><div class="ivs" id="iv-shop" data-view="product">'
        '<div class="ivs-topbar"><a class="ivs-back" href="' + esc(url("/shop")) + '">' + I_BACK + "<span>All merch</span></a>" + cart_shell() + "</div>"
        '<article class="ivs-product">' + gallery +
        '<div class="ivs-buy">'
        '<div class="ivm-kicker">' + I_SHOP + "<span>InnerVerse Shop</span></div>"
        "<h1>" + esc(n) + "</h1>"
        '<p class="ivs-price" id="ivs-price">' + esc(price_label(p)) + "</p>"
        + color_html + size_html +
        '<div class="ivs-actions"><div class="ivs-qty" aria-label="Quantity"><button type="button" data-q="-1" aria-label="One fewer">&minus;</button>'
        '<span id="ivs-qty">1</span><button type="button" data-q="1" aria-label="One more">+</button></div>'
        '<button type="button" class="ivm-btn ivm-btn-primary ivs-add" id="ivs-add"' + (" disabled" if sold else "") + ">"
        + ("Sold out" if sold else "Add to cart") + "</button></div>"
        '<p class="ivs-msg" id="ivs-msg" role="status" aria-live="polite"></p>'
        + guide_link +
        '<div class="ivs-desc">' + desc_html + "</div>" + info +
        '<p class="ivs-note">Printed to order for you and shipped by Fourthwall, our print partner.</p>'
        "</div></article>"
        + ('<section class="ivs-more"><h2>More from the shop</h2><div class="ivs-grid ivs-grid-4">' + "".join(card(x) for x in more) + "</div></section>" if more else "")
        + "</div></main>" + drawer()
        + data_tag(dict(config(), view="product", product={k: p[k] for k in ("id", "slug", "name", "state", "images", "variants")}))
    )
    cls = "iv-shop-page"
    h = head(n + " | InnerVerse Shop", desc, canonical, main_pic, "product", cls,
             extra='<script type="application/ld+json">' + json_ld(ld) + "</script>")
    return page(h, nav("shop") + body + footer(), cls, scripts=("/assets/site.js", "/assets/shop.js"))


def build():
    """[(relative path, html)], the product addresses for the sitemap, and a report."""
    products, source = load_products()
    out = [("shop.html", shop_page(products)), ("shop/index.html", shop_page(products))]
    for p in products:
        h = product_page(p, products)
        out.append(("shop/" + p["slug"] + ".html", h))
        out.append(("shop/" + p["slug"] + "/index.html", h))
    # The list this build used, so a later build can fall back on it when the API is down (load_products).
    out.append(("shop-data.json", json.dumps({"products": products}, ensure_ascii=False, separators=(",", ":"))))
    report = {"products": len(products), "source": source, "hash": fingerprint(products)}
    return out, ["/shop"] + ["/shop/" + p["slug"] for p in products], report


if __name__ == "__main__":
    # `python build/shop.py --hash`: the live fingerprint, for the hourly build's "anything new?" check.
    import sys
    if "--hash" in sys.argv:
        try:
            live = fetch_live()
            print(fingerprint(live) if live is not None else "")
        except Exception:  # noqa: BLE001
            print("")
