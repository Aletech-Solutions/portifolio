# Portfolio

Static site: plain HTML, CSS and JS. No build step, no dependencies (one optional Google Font pair).

## View

    python3 -m http.server 8801
    # open http://localhost:8801

The blog reads `blog/posts.json` with `fetch()`, which does not work from `file://`, so use a static server like the one above. If the fetch fails the page shows a quiet message instead of posts.

## Edit

- Projects: `projects.js` (name, one-line description, tags).
- Ideals (carousel): `ideals.js` (a word and a short first-person statement).
- About me Q&A: `about.js`. Each item has `q` (chip text), `keys` (keywords that trigger it) and `a` (the answer). Set `chip: false` to answer it only when typed. Anything not matched gets `fallback`.
- Contact email and copyright: footer of `index.html`.

## Swap the photo

Replace `assets/me.webp` and `assets/me.png` (same picture, webp is served first) with a transparent cutout of your photo, black and white profile facing left. CSS applies `grayscale(1) contrast(1.25)`, so a colour photo turns black and white with strong shadows. Adjust the filter in `.circle img` in `style.css`.

Alternative cutouts are in `/home/oem/personal/portfolio-photo/` (`me-1-nobg.*`, `me-3-nobg.*`); copy any pair over `assets/me.webp` and `assets/me.png`. The bottom of the picture fades into the page with a CSS mask.

## Blog

Posts live in `blog/posts.json` as `{ "posts": [ ... ] }` (empty for now). To add one, copy the object from `blog/post-template.json` into the `posts` array and edit it. Fields: `slug` (used in `post.html?slug=...`), `title`, `date` (YYYY-MM-DD), `summary`, `tags`, optional `cover` (a relative image path, e.g. `blog/images/cover.jpg`), `draft` (true hides it) and `body`, an array of blocks: plain text is a paragraph, `## ` starts a subheading, `> ` a quote, and text wrapped in three backticks a code block. HTML is escaped. Posts are listed newest first; drafts are skipped.
