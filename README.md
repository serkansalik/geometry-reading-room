# The Geometry Reading Room

A static, dependency-free reading library with 208 linked readings across 15 mathematical fields and an eight-stage, geometry-first mirror symmetry roadmap. The main collection combines research papers, expositions, and lecture notes with roadmap resources (including a book). The curated list includes a deliberately small non-geometric PDE section, with nonlinear waves, dispersion, Tataru's work, Euler and Navier–Stokes.

## Open locally

Open `index.html` directly in a browser. No server, package installation or build step is needed to use the site. Alternatively run `python3 -m http.server 8000` from this directory.

## GitHub Pages

1. Create a new GitHub repository, such as `geometry-reading-room`.
2. Upload the files **inside** this directory to the repository's root (including `.nojekyll`), and commit them to the `main` branch.
3. In the repository's **Settings → Pages**, choose **Deploy from a branch**, the `main` branch, and `/ (root)`. Save.
4. Once deployment is ready, GitHub will show the website URL in Pages settings.

A personal GitHub Pages site ordinarily serves content publicly, even when its source repository is private. The noindex directive discourages indexing but is **not** access control. The code contains no email address, raw conversation transcripts, or login secret. Bookmarks, reading status, completed stages, and appearance preferences remain in local browser storage; export/import lets you move them between browsers.

## Change the paper list or study plan

- `papers.json`: add or edit individual items. Each item has a unique `id`, title, optional author/year, field, type, suggested level, external URL, and one-sentence note.
- `mirror-plan.json`: edit the roadmap, reading assignments, exercises, and checkpoints.
- After changes, run `python3 build-data.py` to regenerate `data.js` (only Python's standard library required).
- `index.html`, `styles.css`, and `app.js`: site layout, theme, and interactivity.

Authors/years are omitted where not confidently verified. Suggested reading levels are editorial judgments; recent research preprints are not necessarily peer-reviewed. The roadmap is paced at approximately 26–32 weeks at 6–8 hours per week, flexible according to background. All reading links are external, and the site stores no papers themselves.
