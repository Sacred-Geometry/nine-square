# Handoff · nine-square

Updated 22 Dec 2026, after a full audit of the page. Live: https://sacred-geometry.github.io/nine-square/ (Pages, `main`, root).

## State
Sheet 1 is a live SVG on golden-angle's unchanged `js/figure.js` and `js/geometry.js`. Under the hero sits a collapsed "Φ and φ" box. Below it the figure is on the left and a side panel on the right: four layer switches, a "Lengths in grid squares / coordinates" switch and an "all / minimal" label preset, then four tabs: Recipe, Golden cuts, Aspects and Formulas. Under the explorer, "Points" lists every point with its exact coordinates and where it sits; the earlier-letter column and its note were retired from the page (the data keeps `was` and `legend.earlier`). Export: Print sheets, Copy SVG, Download text (Markdown), Sheets PDF.

## This session (22 Dec 2026)
- Corrected a false statement in Formulas: not every right triangle among the lettered points has legs in the ratio Φ (ten do). Added the seven cuts in higher powers of Φ to "Also true".
- Decimals come from the exact text (`js/exact.js`); new `tools/validate.mjs` and `tools/check-exact.py` run in CI.
- Phone: Back and Next stick to the bottom of the screen; the header scrolls sideways and keeps every link (golden-angle's engine, re-copied after its PR 57).
- Changing tab stops Play and updates the link; autoplay no longer moves the keyboard focus. Sheets PDF printed again.

## Earlier sessions
- Dec 10 (owner's notes): the hero circle is a darker violet (`--logo-ring`) and 5 wide, and a 2-wide dark-purple belt (`--logo-belt`, `.logo-belt`) draws over its middle after the circle, under the dots (2, 3, 5 are Fibonacci numbers). A "↻ Replay" button under the logo (`#logo-replay`, `.figure-tools.logo-tools`) restarts the drawing as on golden-angle; hidden with reduced motion. The Shapes tab's "Clear the shape" is now "Clear display". The Φ and φ box opens with "Phi (Φ, φ) is the 21st letter of the Greek alphabet." `og-image.png` still shows the earlier, lighter circle.
- Dec 11, bigger spiral (owner's pick): new aspect `spiral-big`, "Golden spiral, one turn bigger", after the spiral row. It turns the other way inside x ∈ [−√5, 3], y ∈ [−1, √5] (Φ² × Φ squares, the largest golden rectangle in the grid): Φ from F to P around H, 1 from P to T around C, then φ, φ², … squared off by the diagonals H to (3, −1) and (−√5, −1) through C to (3, √5); pole (2 − 1/√5, 3/√5). Both spiral cards now note the square-off marks as straight-line intersections. A phi vs Fibonacci comparison is in the ledger, not built.
- Dec 11, spiral diagonals (owner's question): HT, with the new point T = (3, 1) (the first turn's center, on the circle), crosses RD at (√5, 2√5 − 3), exactly where the φ² square squares off; PR extended to (3, √5) gives the next corner. The two diagonals (slopes −φ and Φ) cross at the pole, so every turn is now drawn solid and the card is "Golden spiral: squared off by two diagonals".
- Dec 10, spiral: "Spiral seed" became "Golden spiral: two exact turns" (owner's pick). The 1 × Φ rectangle now sits at x ∈ [1, 3], y ∈ [−1, √5] (the centered seed moved one square right): a radius-1 turn in the middle-right square, a radius-φ turn in C, R, D, H centered on R, then dashed turns toward the pole (2 + 1/√5, 3/√5). A search over every start square and both turning directions found no golden spiral with a third exact turn on the ruler's lines. Q's notes no longer call it the spiral's cut.
- Dec 10, later: the Shapes tab is now **Aspects** on the page (tab label, intro, placeholder, point notes, print sheet, Download text, README, CONTRIBUTING), since not every row is a shape. Ids and data keys stay `shapes`; links are now `#aspects` and `#aspect-<slug>`, and the older `#shapes` and `#shape-<slug>` still work.
- Share card redrawn at 2400 × 1260 (12 Dec, owner's ask: high resolution) by `tools/make-card.mjs` from the page's own finished sheet, no byline; `?v=3`, `og:image:width`/`height` 2400 × 1260.
- `og-image.png` (share card) re-made to match: purple circle, blue diagonal, and the subtitle now reads "Abundant golden-section cuts: φ², φ and 1" / "displayed along both edges." in two lines. Dec 11: the byline "By Giacomo Aureo." was taken off the card at the owner's request (credit stays in the page, README and JSON-LD); `og:image` and `twitter:image` carry `?v=2` so social sites fetch the new card. It was edited from the previous image rather than re-rendered, so the figure itself is unchanged.
- Hero: the circle is purple (`--violet`) and the diagonal stays blue (`--part-a`). Footer: "Sacred Geometry" links to https://sacred-geometry.github.io/golden-section/, and "Sibling page" replaces "Sister page". The earlier-letter column and its note are off the page, the Markdown text export and the README; `was` and `legend.earlier` stay in `data/figure.json`.
- Page copy: the lede and the meta, Open Graph, Twitter and JSON-LD descriptions now read "abundant with golden-section cuts" in place of "where every cut is golden". Tabs reordered to Recipe, Golden cuts, Shapes, Formulas (markup, `TABS` in `js/app.js` for arrow keys, and README and AGENTS.md to match).
- Settled I19 (rectangle labels move or tighten to stay clear of G, H, L and the 1 on GH; left out when nothing fits, as at 320 px), I21 (point legend and earlier letters), I22 (units switch), I23 (`#cut-b-on-ac`, `#shape-tall`), I24 (Fit clears what is lit), I25 (minimal preset), I26 (Download text) and I27 (figure is a group, the ruler one image, info texts read cleanly). I4, I18 and I20 were already done; I28 was dismissed to keep the page mathematical.
- S12: README with the construction and the rebuild recipe, `og-image.png`, Open Graph, Twitter and JSON-LD tags.
- Checked headless at 1280, 375 and 320 px, light and dark: no console errors, no horizontal overflow; deep links, Esc, Fit, presets, units and the print sheet behave.

## Known problems
- At 320 px both rectangle labels can be left out (the 1 × φ label returns at the lower right when there is room); tap the rectangle for its values.
- The original `docs/Golden-Ruler-Sheets.pdf` keeps the old letters; the page links only the current PDF.
- Not yet tried with a real screen reader (VoiceOver or NVDA).

## Next
S13 (release v1.0, owner). Re-run the outside audit (I16) first.
