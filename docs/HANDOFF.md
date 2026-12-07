# Handoff · nine-square

Updated 7 Dec 2026, after S6. Live: https://sacred-geometry.github.io/nine-square/ (Pages, `main`, root).

## State
Sheet 1 is a live SVG on golden-angle's unchanged `js/figure.js` and `js/geometry.js`: grid, circle x² + y² = 10, diagonal, chord, points A–L, i, i′, the 11 pieces coloured by ruler step (φ² teal, φ gold, 1 blue) with lengths in grid squares, and the golden ruler. Switches for labels, lengths and ruler; hover, tap or Tab to a point fills the info line (exact, decimal, unit). Below the figure, `#recipe` is the step player: 7 steps, then Completed. Light and dark, 320, 375 and 1440 px checked in headless Chromium: no console errors, no horizontal overflow.

## This session (S6)
- `data/figure.json`: step 7 (golden ruler, empty `draw`); steps 6 and 7 carry `layers` so the lengths and ruler appear when the recipe reaches them; `construction.completed` caption; EF label now `e` with `labelDx: 8` (I5).
- `js/app.js`: player (`goStep`, `showOverview`, `startPlay`), ← → P Esc, Play every 3 s. Links `#recipe-1`…`#recipe-7`, `#recipe-done`, `#recipe`. `fig.drawAngle` is a no-op. Details in `AGENTS.md` (Recipe player).
- PR #4 merged. No outside audit (no milestone in the brief).

## Known problems
- Only points take keyboard focus; pieces are hover or tap only.
- `CONTRIBUTING.md` (data formats, now incl. `layers`, `completed`, `labelDx/Dy`) does not exist yet.
- Golden-angle's header still has no link back to this page.
- Sheet 1 shades the 1 × φ and 1 × φ² rectangles; the page does not.
- At 320 px the circle crosses the `√2 φ` label on DE.
- The figure leaves a lot of empty space on a phone.

## Next
S7 Golden cuts explorer (Sonnet · medium): the `cuts` list in `data/figure.json` has each golden cut (point, segment, long, short).
