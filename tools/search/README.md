# Site search (Pagefind, static, no cost)

The header search icon opens an overlay that searches every public page, English and Hindi, in the browser.
No server, no API key, no third-party calls. Pagefind is open source (MIT); the search runs on a static index.

## How it works
| Piece | File |
|---|---|
| Header icon + tiny inline loader (also `/` and `Ctrl/Cmd+K`) | in the `<nav>` of every public page, next to `#mobile-menu-button` |
| Overlay UI (lazy, loaded only on click/hover/focus/shortcut) | `assets/search.js`, `assets/search.css` |
| Search index (committed, generated) | `assets/search/pagefind/` |
| Index builder + staleness check | `tools/search/build-index.py` |
| Adds the header icon to pages made from an older template | `tools/search/add-header-search.py` (idempotent) |

Nothing search-related loads on a normal page view. `search.js`/`search.css` load when the icon is hovered, focused,
touched or clicked, and the index is fetched when the overlay opens (only the index chunks a query needs are downloaded).

## Why the index is committed (not built on Vercel)
Vercel here deploys static files with no build step, and the build settings live in the Vercel dashboard (not in this repo).
Adding a `buildCommand` would make every deploy depend on an `npx` download succeeding, and cannot be tested from a PR.
A committed index deploys exactly what was tested locally. Cost: you must regenerate it when page text changes (below).

## What is indexed
Exactly the URLs in `sitemap.xml`, so the search can only show pages Google is allowed to show.
`le/` (Lalit Enterprises), `ATRICL PORTFOLIO.html`, `card.html` and anything not in the sitemap are never indexed
(the script also hard-refuses them). `<nav>`, `<footer>`, scripts, the language switch and share bars are stripped.
Results show the `<title>` without the "| ATRICL ..." suffix; the language comes from `<html lang>`, so `/hi/` pages
search Hindi content only and `/` pages search English only.

## When to rebuild (every time page text or the sitemap changes)
```
python3 tools/search/build-index.py          # needs Node 18+ (uses npx pagefind@1.6.0) and Python 3
git add assets/search && git commit
```
- Adding or removing a page: update `sitemap.xml` first, then rebuild.
- Editing text on any page: rebuild (otherwise search shows the old snippet; the link still works).
- `python3 tools/search/build-index.py --check` exits non-zero when the committed index is stale. The build is
  deterministic, so this is a reliable check. Run it before you push or merge.
- `tools/search/github-action.yml.example`: copy to `.github/workflows/search-index.yml` to run the check on every PR
  (it was not added automatically because the CLI token used for this PR has no `workflow` scope).

## New pages
A page copied from an old template has no search icon. Run `python3 tools/search/add-header-search.py` (adds it where missing),
then `python3 tools/search/build-index.py`.

## Changing the UI
Strings (English and Hindi), the popular-search chips and the quick links are at the top of `assets/search.js`.
Look is in `assets/search.css` (plain CSS, no Tailwind rebuild needed). The header icon uses an inline SVG, so no
Font Awesome subset change is needed.

## Notes
- No `/search` page and no `WebSite` `SearchAction` JSON-LD: Google retired the sitelinks search box in 2024, so it would add nothing.
- If the nav gets another link, re-check the header at 1280px and 1440px (the nav is ~1000px wide with tight gaps).
