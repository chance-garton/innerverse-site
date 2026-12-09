"""Make the site's files for one episode's split notes (after split_notes.py).

Usage: python3 publish_notes.py work_dir slug site_root private_out_dir

- The free version's pictures go to site_root/data/images/incoming/<slug>/notes/
  as note-NN-<alt>.jpg (at most 1600 px wide) and the fragment to
  site_root/data/episode-notes/<slug>.html, pointing at the address the
  "Copy images to R2" batch will give each picture (tools/images/migrate.py key_for).
  Prints the batch entry to add to data/images/batches.json.
- The members' version goes to private_out_dir/<slug>.html, for the members'
  bucket only (notes/<slug>.html, served by the innerverse-plus Worker after its
  membership check). Pictures the free version also shows use the same public
  address; members-only pictures are embedded, so none of them is ever on a
  public host or in a public repo.
"""
import base64, io, json, os, re, sys
from PIL import Image

work, slug, site, priv = sys.argv[1:5]
RAW = "https://raw.githubusercontent.com/chance-garton/innerverse-site/main/data/images/incoming/%s/notes/" % slug
HOST = "https://images.innerversepodcast.com/sq/chance-garton-innerverse-site-main-data-images-incoming-%s-notes/" % slug


def clean(s):
    s = re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
    return s[:50].strip("-")


def load(src):
    im = Image.open(os.path.join(work, src))
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        return bg
    return im.convert("RGB")


free = open(os.path.join(work, "free.html")).read()
plus = open(os.path.join(work, "plus.html")).read()
inc = os.path.join(site, "data", "images", "incoming", slug, "notes")
os.makedirs(inc, exist_ok=True)

public = {}  # media path -> public address
dims = {}  # media path -> (width, height) of the uploaded picture
batch = []
n = 0
for m in re.finditer(r'<img\b[^>]*>', free):
    src = re.search(r'src="(media/[^"]+)"', m.group(0)).group(1)
    a = re.search(r'alt="([^"]*)"', m.group(0))
    alt = a.group(1) if a else ""
    if src in public:
        continue
    n += 1
    name = "note-%02d" % n + ("-" + clean(alt) if clean(alt) else "") + ".jpg"
    im = load(src)
    if im.width > 1456:
        im = im.resize((1456, round(im.height * 1456 / im.width)), Image.LANCZOS)
    im.save(os.path.join(inc, name), "JPEG", quality=80, optimize=True, progressive=True)
    public[src] = HOST + name.rsplit(".", 1)[0] + "/orig.jpg"
    dims[src] = (im.width, im.height)
    batch.append(RAW + name)

free_out = re.sub(r'src="(media/[^"]+)"', lambda m: 'src="%s" width="%d" height="%d"' % ((public[m.group(1)],) + dims[m.group(1)]), free)
os.makedirs(os.path.join(site, "data", "episode-notes"), exist_ok=True)
open(os.path.join(site, "data", "episode-notes", slug + ".html"), "w").write(free_out)

embedded = {}


def plus_src(m):
    src = m.group(1)
    if src in public:
        return 'src="%s"' % public[src]
    if src not in embedded:
        im = load(src)
        if im.width > 1200:
            im = im.resize((1200, round(im.height * 1200 / im.width)), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=74, optimize=True, progressive=True)
        embedded[src] = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
    return 'src="%s"' % embedded[src]


plus_out = re.sub(r'src="(media/[^"]+)"', plus_src, plus)
os.makedirs(priv, exist_ok=True)
open(os.path.join(priv, slug + ".html"), "w").write(plus_out)
assert "media/" not in free_out and 'src="media/' not in plus_out
print(json.dumps({"slug": slug, "public": len(public), "embedded": len(embedded),
                  "plusBytes": len(plus_out), "batch": "ep-%s-notes" % slug}))
json.dump(batch, open(os.path.join(work, "batch.json"), "w"), indent=1)
