# Handoff · nine-square

Updated 7 Dec 2026, after S11. Live: https://sacred-geometry.github.io/nine-square/ (Pages, `main`, root).

## State
Sheet 1 is a live SVG on golden-angle's unchanged `js/figure.js` and `js/geometry.js`. Under the hero sits a collapsed "Φ and φ" box with the calipers. Below it the figure is on the left and a side panel on the right: four layer switches (point labels, lengths, golden ruler, golden rectangles), then four tabs: Recipe (7-step player), Golden cuts (11 cuts), Formulas (sheet 2) and Shapes (sheet 3). The figure stays in view while the panel scrolls (sticky under 820 px).

## Clean-up session (I18, I19, I20)
- I18: `docs/Golden-Ruler-Sheets-current.pdf` is the page's own print sheets (3 A4 landscape pages, current letters, AD = 4.576), made with headless Chromium from the live page. The footer URL was set to the Pages address. The link row now has **Sheets PDF ↗** (new) and **Original PDF ↗** (the owner's source sheets, unchanged, earlier letters and AD 4.577). To rebuild: serve the repo, open the page, fire `beforeprint`, `page.pdf({preferCSSPageSize: true, printBackground: true})`.
- I19: the sliver label is 9 px under 560 px and hidden under 340 px (φ² on the piece beside it says the same). The 1 × φ label still touches L (old J) at 320 px.
- I20: Copy SVG writes only styles that differ from the parent (75 KB to 25 KB, pixel-identical in light and dark).
- I4 was stale: `CONTRIBUTING.md` exists and covers `labelAt`. I16 left open on purpose (re-run the outside audit before the Pages release).

## Previous session (S11)
- Print sheets: **Print sheets** (and Ctrl+P) lays the page out as three A4 landscape sheets: the figure, formulas with the rebuild recipe and segment table, and the shapes. The light palette is forced, so a dark screen still prints dark ink on white. Built from the data in `js/print.js`; the figure is redrawn at a fixed size as the finished sheet, then the view is restored.
- **Copy SVG** copies the finished figure as a standalone SVG (styles inlined, page background). **Original PDF ↗** links `docs/Golden-Ruler-Sheets.pdf`.
- I15: the printed sheet 2 shows AD = 4.576 (computed from 2√2 Φ). I17: rectangle labels (short line only) and optional shape labels now stay on narrow screens, smaller.
- The PDF in `docs/` still has the earlier letters and AD = 4.577, so it no longer matches the page; the page's own printed sheets carry the new ones. Regenerating the PDF is left to the owner (new issue in ledger-sync).
- Headless Chromium at 1280, 375 (light, dark) and 320 px: no console errors, no horizontal overflow; the print PDF is 3 pages in dark mode.

## Known problems
- Point letters were redrawn before S11 (`CONTRIBUTING.md` has the old and new letters). The original `docs/Golden-Ruler-Sheets.pdf` still uses the old ones; `docs/Golden-Ruler-Sheets-current.pdf` and the page's printed sheets use the new ones.
- Golden-angle's header has no link back to this page.

## Next
S12 (see the ledger).
