# The Geometry Reading Room

A static geometry reading library organized around the 25 chapters of *A Geometer’s Theorem Arsenal*, with an eight-stage, geometry-first mirror symmetry roadmap, an eight-module physics-for-mathematicians companion, a 104-problem exercise workbook, and a private daily learning journal. Each broad topic has separate sections for expository readings (especially established textbooks and authoritative surveys) and research papers (especially landmark original work).

## Open locally

Open `index.html` directly in a browser. No server, package installation or build step is needed to use the site. Alternatively run `python3 -m http.server 8000` from this directory.

## GitHub Pages

1. Create a new GitHub repository, such as `geometry-reading-room`.
2. Upload the files **inside** this directory to the repository's root (including `.nojekyll`), and commit them to the `main` branch.
3. In the repository's **Settings → Pages**, choose **Deploy from a branch**, the `main` branch, and `/ (root)`. Save.
4. Once deployment is ready, GitHub will show the website URL in Pages settings.

A personal GitHub Pages site ordinarily serves content publicly, even when its source repository is private. The noindex directive discourages indexing but is **not** access control. The code contains no email address, raw conversation transcripts, or login secret. Bookmarks, reading status, completed stages, appearance preferences, and manually written daily journal entries remain in local browser storage; export/import lets you move them between browsers. Journal dates are automatically determined from the browser’s local calendar day. Importing older backups preserves journal entries; for matching dates, the most recently edited entry is kept. Journal entries are not uploaded to GitHub or sent to a server.

## Change the paper list or study plan

- `papers.json`: add or edit individual items. Each item has a unique `id`, title, authors, year if known, topic, type, suggested level, external URL, and one-sentence note.
- `topic-meta.json`: chapter topics and associated theorem keywords.
- `mirror-plan.json`: edit the roadmap, reading assignments, featured exercises, workbook page links, and checkpoints.
- `physics-track.json`: the eight physics modules, reading assignments, exercises, rigor notes, and connections to the mathematics roadmap.
- `mirror-exercises.json`: the complete exercise bank, 13 problems per stage.
- `mirror-symmetry-exercises.tex` and `mirror-symmetry-exercises.pdf`: typeset source and compiled workbook (XeLaTeX). After editing the workbook, verify stage page numbers in the PDF against `mirror-plan.json`.
- After changes, run `python3 build-data.py` to regenerate `data.js` (only Python's standard library required).
- `index.html`, `styles.css`, and `app.js`: site layout, theme, and interactivity.

Every entry includes authors. Years refer to the original publication or linked preprint/edition as applicable. Suggested reading levels are editorial judgments; recent research preprints are not necessarily peer-reviewed. The roadmap is paced at approximately 26–32 weeks at 6–8 hours per week, flexible according to background. All reading links are external, and the site stores no papers themselves.

## Writing journal entries

The editor preserves source text and shows a live, formatted preview. Use single dollars or \(…\) for inline TeX, and double dollars or \[…\] for display TeX. Start a line with a dash followed by a space to create a bullet; Enter continues a list and Enter on an empty bullet ends it. Both the preview and saved history render math and lists. KaTeX 0.19.6 is bundled in `journal-katex.min.js` and `journal-katex.css` (embedded fonts); see `KATEX-LICENSE.txt`. Math rendering runs entirely in the browser with untrusted commands disabled. No note text leaves the browser.
