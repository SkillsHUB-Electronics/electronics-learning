"""Static checks for the Electronics Learning site. No extra packages needed.

Run from the repo root:   python tools/check_site.py

Checks every .html file (templates/ excluded) for:
  - relative links, stylesheets and scripts that point to a missing file
  - #anchors that do not exist on the target page
  - web addresses written as plain text instead of a link (students must be able to click them)
  - leftover "TODO" text
  - lessons whose menu (nav .toc) does not match their section.part ids
Exit code 1 if anything is found.
"""
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {"templates", ".git", ".claude", "tools"}
URL_TEXT = re.compile(r"\b(?:https?://|www\.)?[a-z0-9-]+\.(?:com|cc|org|net|io|edu)(?:/[^\s<\"']*)?", re.I)


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids, self.refs, self.text_urls = set(), [], []
        self.toc, self.parts = [], []
        self.stack, self.in_toc, self.todo = [], 0, False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag not in ("br", "img", "input", "meta", "link", "rect", "circle", "path", "line", "use"):
            self.stack.append(tag)
        if "id" in a:
            self.ids.add(a["id"])
        for key in ("href", "src"):
            if a.get(key):
                self.refs.append(a[key])
        if tag == "ul" and "toc" in (a.get("class") or "").split():
            self.in_toc = len(self.stack)
        if self.in_toc and tag == "a" and a.get("href", "").startswith("#"):
            self.toc.append(a["href"][1:])
        if tag == "section" and "part" in (a.get("class") or "").split() and a.get("id"):
            self.parts.append(a["id"])

    def handle_endtag(self, tag):
        if self.stack and self.stack[-1] == tag:
            if self.in_toc and len(self.stack) == self.in_toc and tag == "ul":
                self.in_toc = 0
            self.stack.pop()

    def handle_data(self, data):
        if "TODO" in data:
            self.todo = True
        inside = set(self.stack)
        if inside & {"a", "script", "style", "svg", "text", "code", "pre", "title"}:
            return
        for m in URL_TEXT.finditer(data):
            self.text_urls.append(m.group(0))


def parse(path):
    p = Page()
    p.feed(path.read_text(encoding="utf-8"))
    return p


def main():
    pages = [f for f in ROOT.rglob("*.html") if not (set(f.relative_to(ROOT).parts) & SKIP_DIRS)]
    parsed = {f: parse(f) for f in pages}
    problems = []
    for f, p in parsed.items():
        rel = f.relative_to(ROOT).as_posix()
        for ref in p.refs:
            u = urlsplit(ref)
            if u.scheme or ref.startswith("//") or ref.startswith("mailto:") or ref.startswith("data:"):
                continue
            if ref.startswith("/"):  # site-absolute, used only by 404.html
                target = ROOT / unquote(u.path).replace("/electronics-learning/", "", 1).lstrip("/")
            else:
                target = (f.parent / unquote(u.path)) if u.path else f
            if target.is_dir():
                target = target / "index.html"
            if not target.exists():
                problems.append(f"{rel}: missing file -> {ref}")
                continue
            if u.fragment and target.suffix == ".html":
                tp = parsed.get(target.resolve()) or parsed.get(target) or parse(target)
                if u.fragment not in tp.ids:
                    problems.append(f"{rel}: missing anchor -> {ref}")
        for t in p.text_urls:
            problems.append(f"{rel}: web address as plain text (make it a link) -> {t}")
        if p.todo:
            problems.append(f"{rel}: contains TODO")
        if p.toc and set(p.toc) != set(p.parts):
            problems.append(f"{rel}: menu and parts differ: menu={p.toc} parts={p.parts}")
    for line in problems:
        print(line)
    print(f"checked {len(pages)} pages, {len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
