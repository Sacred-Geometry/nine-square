# Handoff · nine-square

Updated 7 Dec 2026, after S7. Live: https://sacred-geometry.github.io/nine-square/ (Pages, `main`, root).

## State
Sheet 1 is a live SVG on golden-angle's unchanged `js/figure.js` and `js/geometry.js`: grid, circle x² + y² = 10, diagonal, chord, points A–L, i, i′, the 11 pieces coloured by ruler step, the golden ruler, and a 7-step recipe player (`#recipe`). Below it, `#cuts` lists the 11 golden cuts of sheet 1. Clicking a row lights the segment (gold halo, long part solid, short part dashed) and the cut point on the figure and shows long ÷ short = Φ exactly and in decimals.

## This session (S7)
- `data/figure.json`: `cuts` extended (`work`, `unit`, optional `longValue`, `shortValue`, `shapes`, `whole`, `at`, `atLabel`); `lengths` gained `DF` (√2). Ratios checked against point coordinates.
- `js/app.js`: `renderCuts`, `selectCut`, `cutDetail`, `drawCut`. A row shows the finished sheet; a recipe step or Esc clears it.
- `CONTRIBUTING.md` created (documents `cuts`); `AGENTS.md` has the S7 page note.
- PR #6 merged. Checked in headless Chromium at 1280, 375 (dark) and 320 px: no console errors, no overflow. No audit (no milestone in the brief).

## Known problems
- Only points take keyboard focus; pieces are hover or tap only.
- `CONTRIBUTING.md` covers only `cuts`; the other formats are still in `AGENTS.md`.
- Golden-angle's header has no link back to this page.
- Sheet 1 shades the 1 × φ and 1 × φ² rectangles; the page draws them only for the area cut.
- At 320 px the circle crosses the `√2 φ` label on DE.
- `mirrored` in `cuts` is not used; its meaning on the sheet is unclear.
- On a phone the figure scrolls out of view below the cuts list (the page scrolls it back on click).

## Next
S8 Review (owner): review figure, recipe and cuts, send notes. Then S9 Formulas, segment lengths and why √5 (Sonnet · medium).
