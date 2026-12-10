"""Make the free and members' versions of an episode's notes (2026-12-08, Chance:
the free page's notes stop where the free show stops, so nothing members-only
reaches a free page).

Usage: python3 split_notes.py work_dir plan.json
Reads work_dir/notes.html (from convert_notes_styled.py) and writes
work_dir/free.html, work_dir/plus.html and work_dir/split.json.

plan.json: {"plus": [heading, ...], "free": [heading, ...], "cuts": [{"in": heading,
"from": text, "to": text or null}, ...]}
- A heading (matched by the start of its text) in "plus" is members-only, and so is
  every deeper heading under it, until a heading of the same or a higher level.
  A heading in "free" under a members-only one is free again.
- A cut makes part of a free section members-only: from the block whose text starts
  with "from" up to, not including, the block starting with "to" (or the section's end).
The members' version is the whole document; its members-only blocks carry
class "ivn-plus-only". Figures keep their media/ paths; publish_notes.py swaps them.
"""
import json, os, sys
from bs4 import BeautifulSoup, Tag

work, plan_path = sys.argv[1:3]
plan = json.load(open(plan_path))
s = BeautifulSoup(open(os.path.join(work, "notes.html")).read(), "html.parser")
HEADS = ("h3", "h4", "h5", "h6")


def norm(t):
    return " ".join(t.replace("’", "'").replace("“", '"').replace("”", '"').split()).lower()


def matches(title, keys):
    t = norm(title)
    return any(t.startswith(norm(k)) for k in keys)


blocks = [el for el in s.children if isinstance(el, Tag)]
used = {k: 0 for k in plan.get("plus", []) + plan.get("free", [])}
stack = []  # (level, is_plus)
state = []
cur_title = ""
for el in blocks:
    if el.name in HEADS:
        lvl = int(el.name[1])
        while stack and stack[-1][0] >= lvl:
            stack.pop()
        inherited = stack[-1][1] if stack else False
        title = el.get_text(" ", strip=True)
        cur_title = title
        if matches(title, plan.get("plus", [])):
            p = True
        elif matches(title, plan.get("free", [])):
            p = False
        else:
            p = inherited
        for k in used:
            if norm(title).startswith(norm(k)):
                used[k] += 1
        stack.append((lvl, p))
        state.append([el, p, cur_title])
    else:
        state.append([el, stack[-1][1] if stack else False, cur_title])

for cut in plan.get("cuts", []):
    on, hit = False, False
    for row in state:
        el, p, title = row
        if not norm(title).startswith(norm(cut["in"])) or el.name in HEADS:
            if on and el.name in HEADS:
                on = False
            continue
        t = norm(el.get_text(" ", strip=True)) or ("figure" if el.name == "figure" else "")
        if cut.get("to") and t.startswith(norm(cut["to"])):
            on = False
        if not hit and t.startswith(norm(cut["from"])):
            on, hit = True, True
            # a picture right above the first members-only paragraph goes with it
            i = state.index(row)
            if i and state[i - 1][0].name == "figure":
                state[i - 1][1] = True
        if on:
            row[1] = True
    assert hit, ("cut not found", cut)

missing = [k for k, n in used.items() if n == 0]
assert not missing, ("headings not found", missing)

free_parts, plus_parts, report = [], [], []
for el, p, title in state:
    html = str(el)
    if p:
        el2 = BeautifulSoup(html, "html.parser").find(True)
        cls = el2.get("class") or []
        if isinstance(cls, str):
            cls = cls.split()
        el2["class"] = " ".join(cls + ["ivn-plus-only"])
        plus_parts.append(str(el2))
    else:
        free_parts.append(html)
        plus_parts.append(html)
    if el.name in HEADS:
        report.append({"title": el.get_text(" ", strip=True), "level": int(el.name[1]), "plus": p})

free_html = "\n".join(free_parts) + "\n"
plus_html = "\n".join(plus_parts) + "\n"
open(os.path.join(work, "free.html"), "w").write(free_html)
open(os.path.join(work, "plus.html"), "w").write(plus_html)
fw = len(BeautifulSoup(free_html, "html.parser").get_text().split())
pw = len(BeautifulSoup(plus_html, "html.parser").get_text().split())
json.dump({"freeWords": fw, "plusWords": pw, "freeFigures": free_html.count("<img"),
           "plusFigures": plus_html.count("<img"), "sections": report},
          open(os.path.join(work, "split.json"), "w"), indent=1, ensure_ascii=False)
print(os.path.basename(work.rstrip("/")), "free words", fw, "of", pw, "| free figures", free_html.count("<img"), "of", plus_html.count("<img"))
