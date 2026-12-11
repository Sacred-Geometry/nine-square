# AGENTS.md · nine-square

Canonical notes for any coding agent. Claude Code reads them through CLAUDE.md. Keep this file short; `/end-session` updates it only when something durable changes. The day-to-day state lives in `docs/HANDOFF.md`.

## Project

**Nine Square**: The Golden Ruler: one circle x² + y² = 10 over a 3×3 grid of squares, abundant with golden-section cuts.
Live: https://sacred-geometry.github.io/nine-square/ (GitHub Pages, `main`, root).

Part of the Sacred Geometry pages with [Golden Angle](https://github.com/Sacred-Geometry/golden-angle). The pages share one page shell, figure engine and step player: a shared feature is built once in the lead page, then ported with the same element ids, CSS classes and function names.

The session that builds the page adds its own notes below: files, the data format, the main function names.

### Page notes (S3)

- **Files.** `index.html` (header, `#explorer` figure section, footer) · `css/style.css` (copied from golden-angle, unchanged) · `css/palette.css` (this page's palette only: navy, teal, gold, blue; light and dark) · `js/geometry.js`, `js/figure.js`, `js/calipers.js` (copied from golden-angle, unchanged: `buildConstruction`, `class Figure`, `initCalipers`) · `css/nine-square.css` (this page's layer: ruler, piece labels, selection, switches; hides the engine's generic grid and axes) · `js/app.js` (loads the data, draws, zoom buttons, page layers) · `data/figure.json`.
- **Data.** `data/figure.json`: `{version, unit, source, constants, ruler, colors, construction, points, pieces, lengths, cuts}`. `construction` is one entry in golden-angle's draw-item format (`docs/adding-a-construction.md` there), run through `buildConstruction`; items may carry an extra `exact` key (ignored by the engine). `points` (O and the letters A–H, J–N, P–T; rule and table in `CONTRIBUTING.md`) have `exact` strings and `at` decimals in coordinates; `pieces` have `from`, `to`, the sheet `label`, `labelAt` (side of the piece for the label: n, ne, e, se, s, sw, w, nw), ruler `step` (phi2 teal, phi gold, one blue) and length in squares and in coordinates; `lengths` are the sheet-2 segments with no drawn piece; `cuts` list each golden cut (point, segment, long, short).
- **Units (I2).** Coordinates use grid side 2 (the grid spans −3 to 3). Sheet lengths are in grid squares = coordinate length ÷ 2 (AE = √2 Φ² squares = 7.405 coordinate units). Say the unit next to every number.
- **Palette (D4).** Navy, teal, gold and blue as on the PDF; only variables in `css/palette.css` differ from golden-angle.
- **Page layers (S5).** `js/app.js` wraps `Figure.render` and redraws three SVG layers after every pan and zoom, so `js/figure.js` and `js/geometry.js` stay unchanged: `layer-ruler` (golden ruler bars at x = y = −3.85, steps from `ruler.steps`, tick text from `ruler.exact`), `layer-lengths` (piece labels), `layer-marks` (selection ring). It also overrides `fig.bounds` to leave room for the ruler. Hover, tap or Tab to a point, or hover or tap a piece, fills `#info` (exact and decimal, with the unit). Switches `#show-labels`, `#show-lengths`, `#show-ruler`. The grid and diagonal are bounded segments in `construction`, as on the sheet.
- **Recipe player (S6).** `construction.steps` has 7 steps (grid, circle, diagonal, chord, points on x = −1, coloured and labelled pieces, golden ruler); a step may carry `layers` (`"lengths"`, `"ruler"`) to switch on a page layer from that step, and `construction.completed` is the Completed caption. `js/app.js` holds the player (`goStep`, `showOverview`, `startPlay`, same ids and classes as golden-angle) in `#recipe`, a tab in the side panel beside the figure. Hash: `#recipe-1`…`#recipe-7` a step, `#recipe-done` Completed, `#recipe` the finished sheet. `fig.drawAngle` is a no-op (no wedge). Pieces may carry `labelDx`/`labelDy` (px nudges).
- **Golden cuts (S7).** `data/figure.json` `cuts` (format in `CONTRIBUTING.md`) drives `#cuts`, the second tab of the side panel: `renderCuts`, `selectCut`, `cutDetail`, `drawCut` in `js/app.js`. A row lights the whole segment (gold halo), the long part solid, the short part dashed, and a ring on the cut point in `layer-marks`; the card shows exact working and decimals (long ÷ short, Φ computed). Picking a row shows the finished sheet; a recipe step or Esc clears it. `lengths` gained `DF`.
- **Layout and Φ / φ (S8).** `.explorer-layout` puts the figure (`.stage`: figure and `#info`) on the left and `aside.side` on the right: switches, hint, then tabs `#tab-recipe` / `#tab-cuts` over the panels `#recipe` and `#cuts` (`showTab` in `js/app.js`; hash `#cuts` opens the cuts tab). Under 820 px the stage is sticky, so the figure stays in view while the recipe or the cuts list scrolls; a lit cut also prints one line in `#info`. `fig.fit` is overridden in `app.js` with padding that matches the ruler (the engine pads 46 px). The hero holds a static inline SVG logo (`.hero-logo`, classes `.logo-*` in `css/nine-square.css`; it draws in unless reduced motion is set; the violet ring carries a thin dark belt drawn last, and `#logo-replay` under it restarts the drawing as golden-angle's seeds Replay does). `#phi` (now above the figure, S9) is ported from golden-angle: `js/calipers.js` (copied unchanged; `initCalipers`), the `.phi-*`, `.cal-*`, `.key-a`, `.key-b` rules already in `css/style.css`, only the golden circle left out. `cuts` no longer carries `mirrored`.
- **Formulas and Φ box (S9).** `data/figure.json` `sheet2` (format in `CONTRIBUTING.md`) drives `#formulas`, the fourth tab of the side panel: `renderFormulas`, `syncFormulas`, `selectSeg` in `js/app.js`. Sections: constants, why √5, the golden ruler (bar from `ruler`), the segment-length table (a row lights its segment in `layer-marks`, state `segNow`), why each cut is golden (chips call `selectCut(k, {stay: true})`) and Not golden. Hash `#formulas` opens the tab. The Φ and φ section (`#phi`) now sits above the figure in a collapsible box (`#phi-toggle`, "Click to expand" / "Click to hide"; a link to `#phi` opens it). Piece labels in `layer-lengths` take keyboard focus (I3).
- **Shapes and sheet 1 rectangles (S10).** `data/figure.json` `sheet3` (format in `CONTRIBUTING.md`) drives `#shapes`, the third tab of the side panel: `renderShapes`, `selectShape`, `drawShape`, `shapeDetail` in `js/app.js` (state `shapeNow`). Nine rows: the tall and wide rectangles, their overlap, the right triangle B, P, H, the self-similar copy C, H, Q, the mirror twin L, Q, B, the golden spiral (from the middle-right square, squared off by the diagonals HT and PR, Dec 10), the same spiral turning the other way one turn bigger (`spiral-big`, Dec 11) and AE = Φ⁴ × DE. A shape is drawn in `layer-marks` over the finished sheet; its card computes ratios from the decimals. "Also true" and "Checked, not golden" sit under the list. Top-level `rects` (sheet 1's 1 × φ golden rectangle and 1 × φ² sliver, I6) are drawn in `layer-rects` under the pieces, switch `#show-rects`, turned on from recipe step 6. Hash `#shapes` opens the tab. On the page the tab and its rows are called **Aspects** (Dec 10), since not every row is a shape; code ids and data keys keep `shape`, and `tabHash` writes `#aspects` / `#aspect-<slug>` (the `#shape…` forms still work). `.shape-lit` on the svg hides the rectangle labels while a shape is shown.
- **Point letters (before S11).** One capital letter per point; `O` is the origin (the engine's built-in point, so the sheet's duplicate `C` is gone). Letters follow the recipe's drawing order, `I` is skipped, segments are two letters in alphabetical order. `P`–`T` and `N` carry `shapeOnly: true`: drawn with a shape or cut, not hit-tested on the sheet. The rectangles are named "tall" and "wide" so they do not clash with point `H`. Table of old and new letters in `CONTRIBUTING.md`.  The original PDF in `docs/` still has the old ones.
- **Print sheets and SVG copy (S11).** `js/print.js` builds the print sheet (`printSheetHtml`: three landscape pages from the data, sheet 1 the figure, sheet 2 formulas, recipe, segment table and cuts, sheet 3 the shapes), `printableSvg` (class-styled clone, the print CSS forces the light palette) and `standaloneSvg` (computed styles that differ from the parent inlined, background added, for Copy SVG). `js/app.js` `asFinishedSheet` redraws the figure at 1000 × 640 as the finished sheet, copies it, then restores the view; `#export-print` and `beforeprint` fill `#print-sheet`; `#export-svg` copies. Print rules are at the end of `css/nine-square.css` (`@page` A4 landscape). The one PDF link is `docs/Golden-Ruler-Sheets-current.pdf` (the page's own print sheets, current letters, AD 4.576; rebuilt by printing the page with headless Chromium). `docs/Golden-Ruler-Sheets.pdf` (the owner's original sheets, earlier letters, AD printed 4.577) stays in the repo but is no longer linked from the page (S2). I17: rectangle and optional shape labels stay on narrow screens, smaller (`.figure.narrow`).
- **Issue sweep and S12 (Dec 7).** Units: `[data-units]` buttons set `units` (`inCoords()` in `js/app.js`); data `labelCoordinates` (pieces, lengths) and `subCoordinates` (rects); the figure labels, info bar, cut card and Formulas table follow it, exports stay in grid squares. Label presets `[data-preset]` (`PRESETS`, `setShow`, `syncPresets`). Fit calls `clearLit()`. Deep links `#cut-<slug>` and `#shape-<slug>` (`slug`, `setHash`; the first `fromHash(true)` runs at the end of `main`). `#points` section below the explorer, built from `points[].where`, `points[].was` and `legend`. `placeRectLabels()` runs after every render (I19). `js/text.js` `sheetText(data)` backs **Download text**. `#figure` is `role="group"`; the ruler group is one `role="img"`. S12: `README.md`, `og-image.png` (1200 × 630, a screenshot of the finished figure beside the title), Open Graph, Twitter and JSON-LD tags in the head.
- **Local preview** needs a server (`python3 -m http.server`); the page fetches JSON and uses ES modules.

## House style (owner's conventions)

- Author: **Giacomo Aureo**. Use this name in credits, READMEs and page text.
- Capital **Φ = 1.618…** (golden ratio), small **φ = 0.618…** (= 1/Φ). In code, `PHI` is Φ.
- Links that leave the page open in a new tab (`target="_blank" rel="noopener"`); in-page anchors don't.
- No absolute claims ("no gaps", "never"). Outside sources are reported as the source's claim, not settled fact.
- **↻ Replay.** Any page with a landing hero animation or quick opening display gets a `↻ Replay` button beside it, like Golden Angle's seed pattern (`#seeds-replay` in golden-angle: cancel and play each of the element's `getAnimations({subtree: true})`; hide the button where `getAnimations` is missing or reduced motion is set). Future pages include it from their first build.
- **Fonts.** System font stacks only (`--serif`, `--sans` in `css/style.css`). No Google Fonts or other third-party font, script or tracking requests.

## Ground rules

- No build step. Static HTML, CSS and JavaScript that GitHub Pages serves from the root of `main`. A library only from a CDN, pinned to an exact version.
- Content lives in data files, not in page code, so adding an item never needs a code change. Document every data format in `CONTRIBUTING.md`.
- Keep exact values (surds, fractions) in the data and compute decimals from them. Say which unit every number uses.
- Fast and readable on a 375 px phone and in dark mode; every control works from the keyboard.
- Search large files and read only the ranges you need. Never read a large file whole.

## Session loop

The owner plans work in a private ledger. Its link is at the top of every brief. One step is one session and one pull request.

- **Start:** the owner pastes `Ledger: <link>`, `/start-session S<n>` and a brief (`.claude/commands/start-session.md`).
- **End:** `/end-session` rewrites `docs/HANDOFF.md` and prints a `ledger-sync` JSON block. The owner pastes it into the ledger (`.claude/commands/end-session.md`).
- **Private steps:** the brief only points to the ledger. Read the item there with the claude-artifacts tools: `read_artifact` for the page, then `db_get` on `ns-items/S<n>`. If you can't reach it, stop and ask. Nothing from a private step goes into this repo, a commit message, a branch name or a PR.
- Step list: `docs/BUILD-PLAN.md` (public steps only). Current state: `docs/HANDOFF.md`.

## Outside audits

Outside audits and readings from NVIDIA and the OpenRouter free tier are set up for this environment. Run them at milestones (the brief says so on the last step of a phase) and before a Pages release, not every session. Use discretion: not every note is correct or relevant. Check each note against the code, fix what holds up, report real problems as new issues in `ledger-sync`, and list dismissed notes with a one-line reason. Send no private ledger content to them.

## Model and effort

The owner sets these before pasting the brief. Opus 5.5 · high: a figure engine or geometry built for the first time, page architecture. Sonnet 5.5 · high: validators, many items at once. Sonnet 5.5 · medium: most features and ports. Haiku 5.5 · low: docs and small text changes.

## Uploads

Changes to two or more files from chat arrive as a zip. `.github/workflows/unpack-zip.yml` unpacks any `*.zip` pushed to the root of `main` into the repo, then deletes it.
