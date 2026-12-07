# Handoff · nine-square

Updated 7 Dec 2026, after S11 and the S2 audit triage (PR #14). Live: https://sacred-geometry.github.io/nine-square/ (Pages, `main`, root).

## State
Sheet 1 is a live SVG on golden-angle's unchanged `js/figure.js` and `js/geometry.js`. Under the hero sits a collapsed "Φ and φ" box with the calipers. Below it the figure is on the left and a side panel on the right: four layer switches (point labels, lengths, golden ruler, golden rectangles), then four tabs: Recipe (7-step player), Golden cuts (11 cuts), Formulas (sheet 2) and Shapes (sheet 3). The figure stays in view while the panel scrolls (sticky under 820 px).

## Latest (S2 audit triage, PR #14)
- Triaged the Grok audit against the code. The maths found no errors. Fixed two things: the **Original PDF ↗** link is gone from the export row (`docs/Golden-Ruler-Sheets.pdf` stays in the repo, unlinked), and a `<noscript>` line in `#explorer` points to the Sheets PDF.
- Dismissed: always-visible Φ primer (the lede defines Φ and φ), "Not golden" table (exists), SVG export title (exists), focus rings (exist), mobile cramping (I17, I19), PWA/offline (out of scope).
- Checked headless at 1280 and 375 px and with JavaScript off: no console errors, no overflow.
- Earlier clean-up (I18-I20): `docs/Golden-Ruler-Sheets-current.pdf` is the page's own print sheets, rebuilt by serving the repo, firing `beforeprint` and `page.pdf({preferCSSPageSize: true, printBackground: true})`; sliver label hidden under 340 px (the 1 × φ label still touches L at 320 px); Copy SVG writes only differing styles.

## Previous session (S11)
- Print sheets: **Print sheets** (and Ctrl+P) lays the page out as three A4 landscape sheets: the figure, formulas with the rebuild recipe and segment table, and the shapes. The light palette is forced, so a dark screen still prints dark ink on white. Built from the data in `js/print.js`; the figure is redrawn at a fixed size as the finished sheet, then the view is restored.
- **Copy SVG** copies the finished figure as a standalone SVG (styles inlined, page background).
- I15: the printed sheet 2 shows AD = 4.576 (computed from 2√2 Φ). I17: rectangle labels (short line only) and optional shape labels now stay on narrow screens, smaller.
- The PDF in `docs/` still has the earlier letters and AD = 4.577, so it no longer matches the page; the page's own printed sheets carry the new ones. Regenerating the PDF is left to the owner (new issue in ledger-sync).
- Headless Chromium at 1280, 375 (light, dark) and 320 px: no console errors, no horizontal overflow; the print PDF is 3 pages in dark mode.

## Known problems
- Point letters were redrawn before S11 (`CONTRIBUTING.md` has the old and new letters). The original `docs/Golden-Ruler-Sheets.pdf` still uses the old ones; the page's printed sheets and the Sheets PDF use the new ones.
- Golden-angle's header has no link back to this page.

## Next
S12 (README, social preview, SEO). Before the Pages release (S13) re-run the outside audit (I16).
