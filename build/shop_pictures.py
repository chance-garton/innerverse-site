"""Our own copies of the shop's product pictures, in the sizes the pages show them (2026-12-16).

Fourthwall hands out each picture as one 1536 x 2048 file (about 120 KB) at a signed address that
cannot ask for a smaller size, so a shop grid of 11 cards loaded 2.5 MB of pictures and showed blank
tiles for seconds. The build fetches each picture once, makes WIDTHS copies as WebP (keeping the
see-through background most product shots have) and publishes them under /assets/shop/. A picture's
file name comes from its Fourthwall address, so a picture that has not changed keeps its name and
Cloudflare uploads it only once.

Fetched pictures are kept in CACHE between builds (the workflows keep that folder with actions/cache),
so a build fetches only pictures it has not seen. A picture that cannot be fetched or read keeps its
Fourthwall address, so a hiccup there never leaves a hole in a page.
"""
import concurrent.futures
import hashlib
import io
import os
import shutil
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.environ.get("IV_SHOP_PIC_CACHE") or os.path.join(ROOT, ".cache", "shop-pictures")
WIDTHS = (240, 480, 800, 1200)
DIR = "assets/shop"  # inside dist, served at /assets/shop/

try:
    from PIL import Image
except ImportError:  # the build still works, with Fourthwall's own addresses
    Image = None


def key(src):
    return hashlib.sha1(src.encode("utf-8")).hexdigest()[:16]


def _cached(k):
    return all(os.path.exists(os.path.join(CACHE, "%s-%d.webp" % (k, w))) for w in WIDTHS)


def _make(src):
    """Fetch one picture and write its sizes into CACHE. Returns the key, or None when it failed."""
    k = key(src)
    if _cached(k):
        return k
    data = None
    for _ in range(3):
        try:
            req = urllib.request.Request(src, headers={"User-Agent": "innerverse-site-build",
                                                       "Accept": "image/webp,image/png,image/jpeg;q=0.8"})
            with urllib.request.urlopen(req, timeout=40) as r:
                data = r.read()
            break
        except Exception:  # noqa: BLE001  (tried again, then the page keeps the Fourthwall address)
            data = None
    if not data:
        return None
    try:
        im = Image.open(io.BytesIO(data))
        im.load()
        im = im.convert("RGBA" if ("A" in im.getbands() or im.info.get("transparency") is not None) else "RGB")
        os.makedirs(CACHE, exist_ok=True)
        for w in WIDTHS:
            out = im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            tmp = os.path.join(CACHE, "%s-%d.webp.tmp" % (k, w))
            out.save(tmp, "WEBP", quality=82, method=4, alpha_quality=90)
            os.replace(tmp, os.path.join(CACHE, "%s-%d.webp" % (k, w)))
        return k
    except Exception as e:  # noqa: BLE001
        print("shop pictures: could not read %s (%s)" % (src[:80], e))
        return None


def prepare(sources, out_dir, base_url):
    """Make sure every picture in sources has its copies, put them in out_dir/DIR, and return
    {source address: {"k": key} or None}. base_url turns a path into the site's address (common.url)."""
    sources = sorted(set(s for s in sources if s))
    if Image is None:
        print("shop pictures: Pillow is not installed, so the pages use Fourthwall's own pictures")
        return {s: None for s in sources}
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        keys = dict(zip(sources, pool.map(_make, sources)))
    dest = os.path.join(out_dir, DIR)
    os.makedirs(dest, exist_ok=True)
    for k in set(v for v in keys.values() if v):
        for w in WIDTHS:
            name = "%s-%d.webp" % (k, w)
            shutil.copyfile(os.path.join(CACHE, name), os.path.join(dest, name))
    failed = [s for s, k in keys.items() if not k]
    print("shop pictures: %d ready, %d kept at Fourthwall" % (len(sources) - len(failed), len(failed)))
    return {s: ({"k": k} if k else None) for s, k in keys.items()}


def src(pic, w, base_url, original):
    """The address of one size of a picture (or the Fourthwall address when there is no copy)."""
    if not pic:
        return original
    w = min((x for x in WIDTHS if x >= w), default=WIDTHS[-1])
    return base_url("/" + DIR + "/%s-%d.webp" % (pic["k"], w))


def srcset(pic, base_url, original, upto=None):
    if not pic:
        return ""
    return ", ".join(base_url("/" + DIR + "/%s-%d.webp" % (pic["k"], w)) + " %dw" % w
                     for w in WIDTHS if upto is None or w <= upto)
