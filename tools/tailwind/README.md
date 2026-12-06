# Tailwind build (static, committed output)

The site no longer loads the Tailwind Play CDN at runtime. The CSS is pre-built and committed:

- `assets/tailwind.css`: English pages (root, `blog/`, `le/`)
- `assets/tailwind-hi.css`: Hindi pages (`hi/`, `hi/blog/`), with the Devanagari font stacks

Vercel does not run any build step. After adding or changing Tailwind classes in any HTML, rebuild from the repo root and commit both files:

```
npx tailwindcss@3.4.17 -c tools/tailwind/en.config.js -i tools/tailwind/input-en.css -o assets/tailwind.css --minify
npx tailwindcss@3.4.17 -c tools/tailwind/hi.config.js -i tools/tailwind/input-hi.css -o assets/tailwind-hi.css --minify
```

If you skip the rebuild, any new class you add will have no styles.

## Fonts and icons are self-hosted (no Google Fonts / cdnjs at runtime)

`input-en.css` / `input-hi.css` `@import` the font CSS, so the built `assets/tailwind*.css` already contains the `@font-face` rules and the Font Awesome subset:

- `fonts-en.css`: Orbitron + Space Grotesk (latin, latin-ext, vietnamese), files in `assets/fonts/`
- `fonts-hi-noto.css`: Noto Sans Devanagari (hi build only)
- `fonts-fa-subset.css`: Font Awesome Free 6.4.0 reduced to the icons the site uses (`assets/fonts/fa-*-subset.woff2`)

**If you add a new Font Awesome icon**, it will render as an empty box until it is added to the subset. See `tools/perf/README.md`.
