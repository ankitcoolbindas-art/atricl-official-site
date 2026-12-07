#!/usr/bin/env python3
"""Build the ATRICL site-search index (Pagefind) into assets/search/pagefind/.

What gets indexed = exactly the URLs listed in sitemap.xml (the public, indexable pages).
le/ (Lalit Enterprises), 'ATRICL PORTFOLIO.html', card.html and anything not in the sitemap
are therefore never indexed. Header/nav/footer/scripts are stripped from the index.

Usage (from repo root):   python3 tools/search/build-index.py
Check only (CI/pre-push): python3 tools/search/build-index.py --check
"""
import argparse, hashlib, html, os, re, shutil, subprocess, sys, tempfile
from urllib.parse import urlparse, unquote

PAGEFIND = "pagefind@1.6.0"          # pinned so the committed index stays reproducible
OUT = "assets/search/pagefind"
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
EXCLUDE = "nav, footer, script, style, noscript, #canvas-container, .lang-switch, [data-atricl-share], .atricl-share, .skip-link, #site-search-root"
UNUSED = ("pagefind-ui.js", "pagefind-ui.css", "pagefind-modular-ui.js", "pagefind-modular-ui.css",
          "pagefind-component-ui.js", "pagefind-component-ui.css", "pagefind-highlight.js")
NEVER = ("le/", "ATRICL PORTFOLIO", "card.html")   # belt and braces: refuse even if someone adds them to the sitemap


def sitemap_files():
    xml = open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8").read()
    files = []
    for loc in re.findall(r"<loc>\s*([^<]+?)\s*</loc>", xml):
        path = unquote(urlparse(loc).path)
        if path.endswith("/"):
            path += "index.html"
        elif not path.endswith(".html"):
            path += ".html"          # clean routes: /faq -> faq.html
        rel = path.lstrip("/")
        if any(rel.startswith(n) or rel == n for n in NEVER):
            print("skip (never indexed):", rel); continue
        if not os.path.isfile(os.path.join(ROOT, rel)):
            sys.exit("sitemap URL has no file: " + rel)
        files.append((rel, loc))
    return files


def esc(s):
    return html.escape(s, quote=True)


def stage(files, dest):
    for rel, loc in files:
        src = os.path.join(ROOT, rel)
        text = open(src, encoding="utf-8").read()
        if re.search(r'<meta[^>]+name=["\']robots["\'][^>]+noindex', text, re.I):
            print("skip (noindex):", rel); continue
        m = re.search(r"<title[^>]*>(.*?)</title>", text, re.S | re.I)
        title = html.unescape(m.group(1)).strip() if m else rel
        parts = [x.strip() for x in title.split("|")]
        keep = [x for x in parts if "ATRICL" not in x]          # drop the "| ATRICL Ranchi ..." brand suffix
        title = " | ".join(keep) if keep else re.sub(r"^ATRICL\w*\W*", "", parts[-1]) or title
        path = urlparse(loc).path or "/"
        meta = ('<meta data-pagefind-meta="title[content]" content="%s">'
                '<meta data-pagefind-meta="path[content]" content="%s">') % (esc(title), esc(path))
        text = re.sub(r"(<body[^>]*>)", lambda mm: mm.group(1) + meta, text, count=1, flags=re.I)
        out = os.path.join(dest, rel)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        open(out, "w", encoding="utf-8").write(text)


def tree_hash(d):
    h = hashlib.sha256()
    for base, _, names in sorted(os.walk(d)):
        for n in sorted(names):
            p = os.path.join(base, n)
            h.update(os.path.relpath(p, d).encode()); h.update(open(p, "rb").read())
    return h.hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="rebuild to a temp dir and fail if the committed index differs")
    a = ap.parse_args()
    files = sitemap_files()
    with tempfile.TemporaryDirectory() as tmp:
        site = os.path.join(tmp, "site"); out = os.path.join(tmp, "out")
        stage(files, site)
        subprocess.run(["npx", "--yes", PAGEFIND, "--site", site, "--output-path", out,
                        "--exclude-selectors", EXCLUDE, "--quiet"], check=True, cwd=ROOT)
        dest = os.path.join(ROOT, OUT)
        for unused in UNUSED:
            if os.path.exists(os.path.join(out, unused)): os.remove(os.path.join(out, unused))
        if a.check:
            if not os.path.isdir(dest) or tree_hash(dest) != tree_hash(out):
                sys.exit("STALE: assets/search/pagefind is out of date. Run: python3 tools/search/build-index.py  and commit assets/search/")
            print("search index is up to date (%d pages)" % len(files)); return
        shutil.rmtree(dest, ignore_errors=True)
        shutil.copytree(out, dest)
        for unused in UNUSED:                       # we ship our own UI; drop Pagefind's bundled ones
            os.remove(os.path.join(dest, unused)) if os.path.exists(os.path.join(dest, unused)) else None
        print("wrote", OUT, "from", len(files), "sitemap pages")

if __name__ == "__main__":
    main()
