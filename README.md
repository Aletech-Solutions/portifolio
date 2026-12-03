# Portfolio

Static site: plain HTML, CSS and JS. No build step, no dependencies (one optional Google Font pair).

## View

    python3 -m http.server 8801
    # open http://localhost:8801

## Edit

- Projects: `projects.js` (name, one-line description, tags).
- Ideals (carousel): `ideals.js` (a word and a short first-person statement).
- About me Q&A: `about.js`. Each item has `q` (chip text), `keys` (keywords that trigger it) and `a` (the answer). Set `chip: false` to answer it only when typed. Anything not matched gets `fallback`.
- Contact email and copyright: footer of `index.html`.

## Swap the photo

Replace `assets/me.jpg` with your photo (a black and white profile on a dark background, facing left, works best). CSS applies `grayscale(1) contrast(1.25)`, so a colour photo turns black and white with strong shadows. Adjust the filter in `.circle img` in `style.css`.
