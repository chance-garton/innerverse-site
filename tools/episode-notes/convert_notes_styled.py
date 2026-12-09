"""Turn one of Chance's research-notes .docx files into the episode page's notes HTML,
for notes written with Word's own styles (custom heading, caption and quote styles,
or bold lines as headings) rather than the plain headings convert_notes.py expects.

Usage: python3 convert_notes_styled.py notes.docx work_dir
Writes work_dir/notes.html (images point at media/<name>), work_dir/media/ (the
document's images) and work_dir/sections.json (one entry per heading, in order:
id, level, title, word count, image count). split_notes.py then makes the free and
members' versions. Chance's own words, dashes included, stay as written.
"""
import json, os, re, subprocess, sys
from bs4 import BeautifulSoup, NavigableString, Tag

docx, work = sys.argv[1:3]
os.makedirs(work, exist_ok=True)
html = subprocess.run(["pandoc", docx, "-f", "docx+styles", "-t", "html", "--wrap=none",
                       "--extract-media=" + work], capture_output=True, text=True, check=True).stdout
s = BeautifulSoup(html, "html.parser")
# Word headings: the page is h1/h2 already, so notes start at h3
for h in s.find_all(["h1", "h2", "h3", "h4"]):
    h.name = "h" + str(min(int(h.name[1]) + 2, 6))

HEAD_STYLES = {"Chapter Title": "h3", "Section Heading": "h3"}
CAPTION_STYLES = {"caption", "Figure Caption", "Date Caption", "Gallery Title", "Gallery Detail", "IWCaption"}
QUOTE_STYLES = {"Quote", "Research Quote", "IWQuote"}

# custom paragraph styles arrive as <div data-custom-style>, character styles as <span>
for d in s.find_all(attrs={"data-custom-style": True}):
    st = d["data-custom-style"]
    if d.name == "span":
        d.unwrap()
        continue
    if st in HEAD_STYLES:
        for p in d.find_all("p"):
            p.name = HEAD_STYLES[st]
        d.unwrap()
    elif st in CAPTION_STYLES:
        for p in d.find_all("p"):
            p["class"] = "ivn-cap"
        d.unwrap()
    elif st in QUOTE_STYLES:
        d.name = "blockquote"
        d.attrs = {"class": "ivn-quote"}
    else:
        d.unwrap()

# neighbouring quote blocks join into one
for bq in s.find_all("blockquote"):
    bq["class"] = "ivn-quote"
for bq in list(s.find_all("blockquote")):
    if bq.parent is None:
        continue
    nxt = bq.find_next_sibling()
    while nxt is not None and nxt.name == "blockquote":
        for k in list(nxt.children):
            bq.append(k.extract())
        dead, nxt = nxt, nxt.find_next_sibling()
        dead.decompose()

# a short paragraph that is all bold is a heading
for p in list(s.find_all("p")):
    if p.find_parent(["blockquote", "li"]) or p.get("class"):
        continue
    t = p.get_text(" ", strip=True)
    if not t or len(t) > 110 or p.find("img"):
        continue
    bold = "".join(b.get_text(" ", strip=True) for b in p.find_all(["strong", "b"], recursive=True)
                   if not b.find_parent(["strong", "b"]))
    if bold.replace(" ", "") == t.replace(" ", ""):
        p.name = "h5" if t.endswith(":") else "h4"
        for b in p.find_all(["strong", "b"]):
            b.unwrap()

# the first heading is the document's title: it stays, as the opening h3
first = s.find(["h3", "h4", "h5"])
if first is not None:
    first.name = "h3"

# clean attributes
for t in s.find_all(True):
    keep = {}
    if t.name == "img":
        keep = {"src": t.get("src", ""), "alt": t.get("alt", "")}
    elif t.name == "a":
        keep = {"href": t.get("href", ""), "target": "_blank", "rel": "noopener"}
    elif t.get("class") and t.name in ("p", "blockquote"):
        keep = {"class": t["class"] if isinstance(t["class"], str) else " ".join(t["class"])}
    t.attrs = keep
for u in s.find_all("u"):
    u.unwrap()

# images: each in its own figure, a caption right after it rides inside
for img in list(s.find_all("img")):
    src = img["src"]
    rel = "media/" + os.path.basename(src)
    fig = s.new_tag("figure", attrs={"class": "ivn-fig"})
    new = s.new_tag("img", src=rel, alt=img.get("alt", "") if img.get("alt", "") not in ("", "image") else "")
    fig.append(new)
    holder = img.find_parent("p")
    if holder is not None and holder.get_text(strip=True) == "" and len(holder.find_all("img")) == 1:
        holder.replace_with(fig)
    else:
        img.replace_with(fig)
for fig in s.find_all("figure"):
    # figures pandoc left inside a paragraph with text: lift them out before the paragraph
    p = fig.find_parent("p")
    if p is not None:
        p.insert_before(fig.extract())
    nxt = fig.find_next_sibling()
    if nxt is not None and nxt.name == "p" and "ivn-cap" in (nxt.get("class") or ""):
        cap = s.new_tag("figcaption")
        for k in list(nxt.children):
            cap.append(k.extract())
        nxt.decompose()
        fig.append(cap)
        if not fig.img.get("alt"):
            fig.img["alt"] = cap.get_text(" ", strip=True)[:140]
for p in s.find_all("p"):
    if not p.get_text(strip=True) and not p.find("img"):
        p.decompose()

# heading ids and the section list
def slug(t):
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")[:60] or "s"
seen, sections = {}, []
for h in s.find_all(["h3", "h4", "h5", "h6"]):
    base = "n-" + slug(h.get_text(" ", strip=True))
    seen[base] = seen.get(base, 0) + 1
    h["id"] = base if seen[base] == 1 else base + "-" + str(seen[base])
out_html = re.sub(r"\n{2,}", "\n", str(s).strip())
s2 = BeautifulSoup(out_html, "html.parser")
cur = None
for el in s2.children:
    if not isinstance(el, Tag):
        continue
    if el.name in ("h3", "h4", "h5", "h6"):
        cur = {"id": el["id"], "level": int(el.name[1]), "title": el.get_text(" ", strip=True), "words": 0, "images": 0}
        sections.append(cur)
        continue
    if cur is None:
        cur = {"id": "_start", "level": 3, "title": "(opening)", "words": 0, "images": 0}
        sections.append(cur)
    cur["words"] += len(el.get_text(" ", strip=True).split())
    cur["images"] += len(el.find_all("img")) + (1 if el.name == "img" else 0)
open(os.path.join(work, "notes.html"), "w").write(out_html + "\n")
json.dump(sections, open(os.path.join(work, "sections.json"), "w"), indent=1, ensure_ascii=False)
print(os.path.basename(docx), "sections", len(sections), "figures", out_html.count("<img"),
      "quotes", out_html.count("<blockquote"), "words", len(s2.get_text().split()))
