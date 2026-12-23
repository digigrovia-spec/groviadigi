# Groviadigi website

Static site (HTML, CSS, JS) in `public/`. No build step.

- GitHub Pages serves `public/` (GitHub Actions, .github/workflows/deploy-brochure.yml) at https://www.groviadigi.in
- `.github/workflows/deploy-brochure.yml` also publishes `public/` to GitHub Pages on every push to `main`.

## Card clips

The six "What we build" clips on the homepage are drawn from `tools/clips/clips.html` (one theme and layout per clip).
Edit that file, then run `tools/clips/render.js` to rebuild the mp4 and webp files; its header lists what it needs.
