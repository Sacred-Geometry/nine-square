# Handoff · nine-square

Updated 7 Dec 2026, after S9. Live: https://sacred-geometry.github.io/nine-square/ (Pages, `main`, root).

## State
Sheet 1 is a live SVG on golden-angle's unchanged `js/figure.js` and `js/geometry.js`. Under the hero sits a collapsed "Φ and φ" box (button "Click to expand" / "Click to hide") with the calipers. Below it the figure is on the left and a side panel on the right: layer switches, then three tabs: Recipe (7-step player), Golden cuts (11 cuts, long ÷ short = Φ) and Formulas (sheet 2: constants, why √5, the golden ruler, the segment-length table, why each cut is golden, Not golden). The figure stays in view while the panel scrolls (sticky under 820 px).

## This session (S9)
- `data/figure.json` `sheet2` holds the sheet-2 text (format in `CONTRIBUTING.md`); `renderFormulas` in `js/app.js` draws it. A table row lights its segment on the figure; a "why golden" chip lights its cut without leaving the tab. D2: plain Unicode, no library. D6: the Φ and φ box is above the figure, collapsed; `#phi` opens it.
- I3: piece labels take focus (Tab) and fill the info bar. I10: `CONTRIBUTING.md` now documents every data format. I12: the iH label moved to the right of the piece. I13: figure height between 561 and 820 px is `min(78vw, max(340px, 52vh))`.
- Headless Chromium at 1280, 700, 375 and 320 px, light and dark: no console errors, no horizontal overflow.

## Known problems
- At 320 px the `φ²` label on iH sits close to the `i` label.
- The sheet prints AD as 4.577; the exact value 2√2 Φ gives 4.576 (the page shows the computed value).
- Golden-angle's header has no link back to this page.
- Sheet 1 shades the 1 × φ and 1 × φ² rectangles; the page draws them only for the area cut.

## Next
S10 Golden rectangles, triangles and the spiral seed (Sonnet · high).
