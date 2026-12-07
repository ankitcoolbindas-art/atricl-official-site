#!/usr/bin/env python3
"""Add the header search icon (+ its small CSS block) to pages that do not have it yet. Idempotent.

Use it after creating a page from an older template, or after merging a branch that adds pages:
    python3 tools/search/add-header-search.py [page.html ...]   # default: every page listed in sitemap.xml
    python3 tools/search/build-index.py                          # then rebuild the search index
"""
import os, re, sys
from urllib.parse import urlparse, unquote

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
os.chdir(ROOT)

SVG = ('<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" '
       'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>')
JS = ("(function(){var b=document.getElementById('site-search-btn'),p;function L(){return p||(p=new Promise(function(r){var s=document.createElement('script');s.src='/assets/search.js';s.onload=r;document.head.appendChild(s)}))}"
      "function O(){L().then(function(){atriclSearch.open()})}b.addEventListener('click',O);"
      "['pointerenter','focus','touchstart'].forEach(function(e){b.addEventListener(e,L,{once:true,passive:true})});"
      "addEventListener('keydown',function(e){var t=e.target||{},k=(e.key||'').toLowerCase();if((k==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)&&!t.isContentEditable)||((e.ctrlKey||e.metaKey)&&k==='k')){e.preventDefault();O()}})})();")
CSS = (
"        /* Header search icon (button + lazy loader are in the nav; overlay CSS/JS load on first use) */\n"
"        #site-search-btn { margin-left: auto; flex: none; }\n"
"        @media (min-width: 768px) { #site-search-btn { margin-left: 0; } }\n"
"        /* The 10-item desktop nav is ~1245px wide and was clipped below ~1500px. Use the menu button below 1280px and tighten the gaps from 1280px. */\n"
"        @media (min-width: 768px) and (max-width: 1279px) { nav .hidden.md\\:block { display: none; } #mobile-menu-button { display: inline-flex; } #mobile-menu:not(.hidden), #mobile-menu-backdrop:not(.hidden) { display: block; } #site-search-btn { margin-left: auto; } }\n"
"        @media (min-width: 1280px) { nav .space-x-8 > :not([hidden]) ~ :not([hidden]) { margin-left: 0.5rem; } nav .hidden.md\\:block > .ml-10 { margin-left: 1rem; } }\n")


def sitemap_pages():
    xml = open("sitemap.xml", encoding="utf-8").read()
    for loc in re.findall(r"<loc>\s*([^<]+?)\s*</loc>", xml):
        p = unquote(urlparse(loc).path)
        p = p + "index.html" if p.endswith("/") else (p if p.endswith(".html") else p + ".html")
        yield p.lstrip("/")


def main(files):
    done = 0
    for f in files:
        s = open(f, encoding="utf-8", newline="").read()
        if "site-search-btn" in s or 'id="mobile-menu-button"' not in s:
            continue
        hi = f.startswith("hi/")
        lab = "साइट में खोजें" if hi else "Search the site"
        eol = "\r\n" if "\r\n" in s else "\n"
        btn = ('                <button type="button" id="site-search-btn" class="inline-flex items-center justify-center p-2 rounded-md text-neonBlue hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-neonBlue" '
               'aria-label="%s" title="%s" aria-haspopup="dialog" aria-expanded="false">%s</button>\n                <script>%s</script>\n') % (lab, lab, SVG, JS)
        s, c1 = re.subn(r'(?m)^( *<button type="button" id="mobile-menu-button")', lambda m: btn.replace("\n", eol) + m.group(1), s, count=1)
        s, c2 = re.subn(r'(?m)^( *</style>)', lambda m: CSS.replace("\n", eol) + m.group(1), s, count=1)
        if c1 != 1 or c2 != 1:
            sys.exit("could not patch " + f)
        open(f, "w", encoding="utf-8", newline="").write(s)
        print("added search icon:", f); done += 1
    print(done, "page(s) updated")

if __name__ == "__main__":
    main(sys.argv[1:] or list(sitemap_pages()))
