# Handoff · nine-square

Updated 7 Dec 2026, after S10 (end of phase 3). Live: https://sacred-geometry.github.io/nine-square/ (Pages, `main`, root).

## State
Sheet 1 is a live SVG on golden-angle's unchanged `js/figure.js` and `js/geometry.js`. Under the hero sits a collapsed "Φ and φ" box with the calipers. Below it the figure is on the left and a side panel on the right: four layer switches (point labels, lengths, golden ruler, golden rectangles), then four tabs: Recipe (7-step player), Golden cuts (11 cuts), Formulas (sheet 2) and Shapes (sheet 3). The figure stays in view while the panel scrolls (sticky under 820 px).

## This session (S10)
- Shapes tab (`#shapes`, `data/figure.json` `sheet3`, `renderShapes` in `js/app.js`): V, H, their overlap, the right triangle B, (1, −1), i′, the self-similar copy D, i′, P, the mirror twin J, P, B, the spiral seed's first two steps and AF = Φ⁴ × EF. A shape is laid over the finished sheet; its card computes every ratio and angle from the decimals. "Also true" and "Checked, not golden" sit under the list.
- I6: sheet 1's 1 × φ golden rectangle and 1 × φ² sliver are drawn (`rects`, recipe step 6 turns them on). I14: the iH label sits left of its piece.
- Owner note on AF: AF ÷ EF = Φ⁴; with EF = φ, AF = Φ³ = 2 + √5, not Φ⁴. The card shows both.
- Headless Chromium at 1280, 700, 375 and 320 px, light and dark: no console errors, no horizontal overflow. Outside audits: the models returned only truncated reasoning; nothing actionable.

## Known problems
- Under 560 px the rectangle labels are hidden, and under 520 px the optional shape labels are, so the small figure stays readable.
- The sheet prints its AD (now AC) as 4.577; the exact value 2√2 Φ gives 4.576 (the page shows the computed value).
- Point letters were redrawn before S11 (`CONTRIBUTING.md` has the old and new letters). `docs/Golden-Ruler-Sheets.pdf` and any printed sheet still use the old ones; S11 should print the new letters.
- Golden-angle's header has no link back to this page.

## Next
S11 Print sheets and SVG copy (Sonnet · medium).
