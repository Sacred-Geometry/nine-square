# Handoff · nine-square

Updated 7 Dec 2026, after S8. Live: https://sacred-geometry.github.io/nine-square/ (Pages, `main`, root).

## State
Sheet 1 is a live SVG on golden-angle's unchanged `js/figure.js` and `js/geometry.js`. The hero has a title, the lede and a drawn logo (circle, grid, chord, diagonal, golden ruler). Below it the figure sits on the left and a side panel on the right: layer switches, then two tabs, Recipe (7-step player) and Golden cuts (11 cuts, long ÷ short = Φ). The figure stays in view while the panel scrolls (sticky). After it, `#phi` shows Φ, φ and φ² with the calipers ported from golden-angle (`js/calipers.js`, unchanged).

## This session (S8)
- Owner notes done: hero logo (static inline SVG, `.logo-*`), side-by-side layout, calipers port. The Φ and φ section sits after the figure to keep the figure high on the page.
- I7: `DE` label nudged (`labelDx`). I8: `fig.fit` overridden in `app.js` with smaller padding; switches and info moved into the side panel and under the figure. I9: `mirrored` removed from the data and `CONTRIBUTING.md`. I11: the figure is sticky under 820 px, and a lit cut prints one line in `#info`.
- D2: plain HTML and Unicode (no maths library). D5: solid and dashed kept.
- Audits (milestone): NVIDIA `nemotron-3.5-lightning-30b-a3b` and OpenRouter free `nemotron-3.5-lightning`; 19 notes, none held up (list in the ledger-sync summary). Headless Chromium at 1280, 768, 375 and 320 px, light and dark: no console errors, no horizontal overflow.

## Known problems
- Only points take keyboard focus; pieces are hover or tap only.
- `CONTRIBUTING.md` covers only `cuts`; the other formats are still in `AGENTS.md`.
- Golden-angle's header has no link back to this page.
- Sheet 1 shades the 1 × φ and 1 × φ² rectangles; the page draws them only for the area cut.
- The `φ²` label on iH touches the circle near H at 320 px and on desktop.
- Between 561 and 820 px the figure is small next to its panel (height from `42vh`).

## Next
S9 Formulas, segment lengths and why √5 (Sonnet · medium).
