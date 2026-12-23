<img src="favicon.svg" width="72" height="72" alt="">

# A Golden Ruler: nine squares, one circle

An interactive page about one figure: the circle **x² + y² = 10** drawn over a 3×3 grid of
squares. The diagonal y = x meets the circle at (√5, √5) and (−√5, −√5), and the chord y = √5
through the first of them cuts the grid lines so that every piece of the figure measures one of three steps, φ², φ
or 1 grid squares (times √2 on the diagonal). Laid end to end, the steps φ², φ, 1, φ, φ² make a
golden ruler along both edges of the grid, and each of the eleven cuts marked on the sheet has
long ÷ short = Φ.

By Giacomo Aureo. Live at https://sacred-geometry.github.io/nine-square/. Part of
[Sacred Geometry](https://sacred-geometry.github.io/golden-section/), with the sibling pages
[Golden Angle](https://sacred-geometry.github.io/golden-angle/) and
[Phi Checker](https://sacred-geometry.github.io/phi-checker/).

**Notation.** Capital **Φ** = (1 + √5)/2 = 1.618… is the golden ratio; small **φ** = (√5 − 1)/2
= 0.618… = 1/Φ is its reciprocal, and φ² + φ = 1. Used this way throughout the page and the code.

**Units.** Coordinates use grid side 2, so the grid spans −3 to 3. The sheets label lengths in
grid squares (coordinate length ÷ 2). The page can show lengths in either unit.

## Rebuild it in seven steps

1. Draw a 3×3 grid of squares of side 2 centered at O = (0, 0): lines x and y = ±1, ±3.
2. Draw the circle x² + y² = 10 (radius √10). It passes through (±1, ±3) and (±3, ±1).
3. Draw the diagonal y = x. It meets the circle at A = (−√5, −√5) and D = (√5, √5); B = (−1, −1)
   and C = (1, 1) are corners of the center square, E = (3, 3) is the grid corner.
4. Draw the chord y = √5 from F = (−√5, √5) to D. It crosses x = −1 at G and x = 1 at H.
5. On x = −1 mark J = (−1, −3), B, K = (−1, 0), L = (−1, 1), G = (−1, √5) and M = (−1, 3).
6. Color each piece by its ruler step (φ² teal, φ gold, 1 blue) and label it with its length in
   grid squares. Shade the 1 × φ golden rectangle L, C, H, G and the 1 × φ² sliver above the chord.
7. Add the golden ruler along the left and bottom edges: φ², φ, 1, φ, φ², ending at −3, −√5, −1,
   1, √5 and 3 on each axis.

## What's on the page

- **Φ and φ**: golden-ratio calipers you can open and close, with the definitions (collapsed until
  opened).
- **Sheet 1, the figure**: pan and zoom, hover, tap or Tab to any point, piece or rectangle for its
  exact and decimal values; switches for point labels, lengths, the golden ruler and the golden
  rectangles; lengths in grid squares or in coordinates; an "all" or "minimal" label preset.
- **Recipe**: the seven steps above, played on the figure (Back, Next, Play).
- **Golden cuts**: the eleven cuts of sheet 1; each lights its segment and works out long ÷ short = Φ.
  A cut or aspect can be linked directly, for example `#cut-b-on-ac` or `#aspect-tall`.
- **Aspects**: sheet 3, the golden rectangles and triangles, the self-similar point and the golden
  spiral, laid over the figure.
- **Formulas**: sheet 2, with the constants, why √5 starts it, the segment-length table and what is
  not golden.
- **Points**: every point with its exact coordinates and where it sits on the figure.
- **Export**: print the three sheets, copy the figure as SVG, download every length and ratio as a
  Markdown file, or open the sheets PDF.

Every decimal is computed from the exact values in `data/figure.json`. `node tools/validate.mjs` recomputes
the data to 1e-12 and `python3 tools/check-exact.py` (SymPy) checks lengths, cuts and ratios in exact
arithmetic; both run on every pull request.

## Adding or changing content

The content lives in [`data/figure.json`](data/figure.json); adding a cut, an aspect or a point needs
no code change. [CONTRIBUTING.md](CONTRIBUTING.md) documents every part of the format.

To preview locally, serve the folder (the page loads JSON and ES modules):

```sh
python3 -m http.server
```

then open http://localhost:8000/.

## Files

`index.html` · `css/` (shared `style.css`, this page's `palette.css` and `nine-square.css`) ·
`js/geometry.js`, `js/figure.js`, `js/calipers.js` (shared with Golden Angle) · `js/app.js` (the page)
· `js/exact.js` (decimals from exact text) · `js/print.js` (print sheets, SVG copy) · `js/text.js` (Markdown export) · `data/figure.json` ·
`tools/` (the checks, share card) · `docs/` (sheets PDF, build plan, handoff).
