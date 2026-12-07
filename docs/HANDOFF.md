# Handoff · nine-square

Updated 7 Dec 2026, after S5. Live: https://sacred-geometry.github.io/nine-square/ (Pages, `main`, root).

## State
Sheet 1 is a live SVG on golden-angle's unchanged `js/figure.js` and `js/geometry.js`: the 3×3 grid (bounded lines), circle x² + y² = 10, diagonal, chord, points A–L, i, i′, and the 11 pieces coloured by ruler step (φ² teal, φ gold, 1 blue) with their length in grid squares. The golden ruler runs along the left and bottom edges. Switches: point labels, lengths, golden ruler. Hover, tap or Tab to a point (or hover, tap a piece) fills the info line below the figure with exact and decimal values and the unit (I2). Light and dark, 375 px and 1440 px checked in headless Chromium: no console errors, no horizontal overflow.

## This session (S5)
- `js/app.js` wraps `Figure.render` and redraws the ruler, length labels and selection layers after every pan and zoom; it also overrides `fig.bounds` for the ruler. Details are in `AGENTS.md` (Page layers).
- `css/nine-square.css`: page layer styles; hides the engine's generic grid and axes.
- `data/figure.json`: `pieces[].labelAt`; grid and diagonal are now bounded segments.
- PR #2 merged. No outside audit (no milestone).

## Known problems
- Only points take keyboard focus; pieces are hover or tap only.
- The label for EF touches the top grid line on a phone.
- `CONTRIBUTING.md` (data formats) does not exist yet.
- Golden-angle's header still has no link back to this page.
- Sheet 1 shades the 1 × φ and 1 × φ² rectangles; the page does not.

## Next
S6 Rebuild recipe as a step player (Sonnet · medium): the construction already has six steps; `fig.show(n)` drives them.
