# Performance notes (Dec 2026 speed + technical SEO pass)

## Adding a Font Awesome icon
The site ships a ~4 KB subset of Font Awesome Free 6.4.0 instead of the 19 KB CSS + 250 KB fonts from cdnjs.
To use a new icon (`fa-solid fa-xyz`):
1. Look up its codepoint in the FA 6.4.0 css (`https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css`, search `.fa-xyz:before`).
2. Add `.fa-xyz:before{content:"\fXXX"}` to `tools/tailwind/fonts-fa-subset.css`.
3. Re-subset the font with the new codepoint (fonttools, `pip install fonttools brotli`):
   `python -m fontTools.subset fa-solid-900.woff2 --unicodes=<all used codepoints, comma separated, hex> --flavor=woff2 --layout-features= --no-hinting --output-file=assets/fonts/fa-solid-subset.woff2`
   (brands: `fa-brands-400.woff2` -> `fa-brands-subset.woff2`; regular uses the `.ttf` source -> `fa-regular-subset.woff2`).
   Current solid codepoints = every `content:"\f..."` in `fonts-fa-subset.css` except `.fa-whatsapp` (brands) .
4. Rebuild Tailwind (see `tools/tailwind/README.md`).

## Loading strategy
- Fonts: same-origin woff2, preloaded in `<head>`, `font-display: swap` (Font Awesome: `block`, tiny files).
- GA4 (gtag) loads after window load (+1.5 s) or on first scroll/click/key/touch, whichever is first.
- Home page (EN + HI): Three.js background loads after window load; scroll-reveal starts on DOMContentLoaded.
- Images: catalog photos are WebP (max 640 px); keep the original JPGs only for social/og use.

## Caching (vercel.json)
- `/assets/fonts/*`: 1 year, immutable (rename the file if you change a font).
- `/assets/*.css|js`: 1 hour + stale-while-revalidate 1 day (file names are not fingerprinted).
- images: 1 day + stale-while-revalidate 7 days.
