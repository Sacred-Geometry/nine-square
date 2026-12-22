# Contributing · nine-square

Content lives in `data/figure.json`. Adding an item to any list below needs no code change. Exact values (surds, fractions) are strings; decimals are numbers kept beside them for reading. The page does not use the stored ones where there is exact text: `withExact(data)` in `js/exact.js` computes each decimal from it, and the checks fail when the two differ. Run `node tools/validate.mjs` and `python3 tools/check-exact.py` (needs `pip install sympy`); both run on every pull request. Lengths are in grid squares (coordinate length ÷ 2) unless a key says coordinates (grid side 2). Say the unit next to every number you add.

Top level: `{version, unit, source, legend, constants, ruler, colors, construction, points, pieces, lengths, cuts, sheet2, rects, sheet3}`.

The page can show lengths in grid squares (the default, as on the sheets) or in coordinates; keys ending in `Coordinates` give the coordinate form. Points are always in coordinates.

## `constants`, `unit`, `source`

`constants` maps a symbol (`Φ`, `φ`, `φ²`) to `{exact, decimal}`. `unit` holds the two sentences about coordinates and grid squares; `source` names the sheet.

## `points` and the letters

One entry per named point: the origin `O` and the letters `A`–`H`, `J`–`N`, `P`–`T`. Every id is one capital letter: no lowercase, no primes, and no second name for the same point.

The rule: `O` is the origin (the center of the circle and the grid, as on every Sacred Geometry page). The other letters follow the order the recipe draws the points: the diagonal first, then the chord, then x = −1, each left to right or bottom to top, then the points that only sheets 2 and 3 use. `I` is skipped so it is not read as 1, and `O` is kept for the origin. A segment is named by its two letters in alphabetical order (`AB`, `GH`).

| letter | coordinates (side 2) | where | sheet 1 letter |
| --- | --- | --- | --- |
| `O` | (0, 0) | origin | `O`, `C` |
| `A` | (−√5, −√5) | diagonal meets the circle | `A` |
| `B` | (−1, −1) | diagonal, center square | `B` |
| `C` | (1, 1) | diagonal, center square | `D` |
| `D` | (√5, √5) | diagonal meets the circle | `E` |
| `E` | (3, 3) | grid corner | `F` |
| `F` | (−√5, √5) | chord meets the circle | `G` |
| `G` | (−1, √5) | chord meets x = −1 | `i` |
| `H` | (1, √5) | chord meets x = 1 | `i′` |
| `J` | (−1, −3) | x = −1 meets the circle (low) | `L` |
| `K` | (−1, 0) | x = −1 meets the x-axis | `K` |
| `L` | (−1, 1) | x = −1 meets y = 1 | `J` |
| `M` | (−1, 3) | x = −1 meets the circle (high) | `H` |
| `N` | (−√5, 0) | the ruler's cut on the x-axis | none |
| `P` | (1, −1) | corner of the right triangle B, P, H | none |
| `Q` | (√5 − 2, 1) | the self-similar copy's cut | `P` |
| `R`, `S` | (√5, 1), (√5, 3) | corners of the wide rectangle | none |
| `T` | (3, 1) | x = 3 meets the circle; center of the golden spiral's first turn | none |

`docs/Golden-Ruler-Sheets.pdf` (the owner's original sheets, no longer linked from the page) still uses the sheet 1 letters in the last column. The page shows this table under the figure ("Points", I21), built from `exact`, `at` and `where`. The `was` column and `legend.earlier` are no longer shown on the page or in the text export; they stay in the data for the docs.

| key | meaning |
| --- | --- |
| `id` | The letter. |
| `exact` | `[x, y]` as strings, in coordinates, e.g. `["−√5", "−√5"]`. |
| `at` | `[x, y]` as decimals, used for drawing and hit tests. |
| `where` | Short description for the point legend, e.g. `chord meets x = −1`. |
| `was` | The point's letter on the first sheet 1 (empty if it had none). |
| `note` | Optional sentence shown in the info bar. |
| `shapeOnly` | `true` for points that are not on the finished sheet (`N`, `P`, `Q`, `R`, `S`, `T`): they are drawn only with the cut or shape that uses them and cannot be hovered on the sheet. |

## `pieces` (the 11 colored pieces, drawn and labeled)

| key | meaning |
| --- | --- |
| `id` | Two point letters in alphabetical order, e.g. `AB`, `GH`. |
| `from`, `to` | The end points (ids in `points`). |
| `label` | The sheet label in grid squares, shown on the figure. |
| `labelCoordinates` | The same length in coordinates (twice the label, e.g. `2√2 φ`), shown when the page is set to coordinates. |
| `labelAt` | Side of the piece for the label: `n`, `ne`, `e`, `se`, `s`, `sw`, `w`, `nw`. |
| `labelDx`, `labelDy` | Optional nudges in pixels. |
| `step` | Ruler step the piece is colored by: `phi2` (teal), `phi` (gold) or `one` (blue). |
| `lengthSquares`, `lengthCoordinates` | `{exact, decimal}` in grid squares and in coordinates. |

Every piece label takes keyboard focus on the figure and fills the info bar.

## `lengths` (sheet-2 segments with no drawn piece)

Same keys as a piece (including `labelCoordinates`) without `from`, `to`, `labelAt` and `step`. The segment is found from the point ids in `id` (`AC`, `BG`, `GJ`).

## `legend` (Points)

`title` and `intro` (shown above the point table). `earlier` (the note on the first sheets' letters) is kept in the data but is not shown on the page or in the text export.

## `ruler` and `colors`

`ruler.levels` and `ruler.exact` are the tick positions (coordinates) and their text; `ruler.steps` is the list of steps from −3 to 3, each `{step, label, squares}`; `colors` maps a step to its palette name.

## `construction` and the recipe

`construction` is one entry in golden-angle's draw-item format (`docs/adding-a-construction.md` in that repository) and goes through `buildConstruction`; an item may carry an extra `exact` key that the engine ignores. `construction.steps` is the recipe (7 steps). A step may carry `layers`: `"lengths"`, `"ruler"` or `"rects"` switches that page layer on from that step. `construction.completed` is the caption of the Completed view. Hash: `#recipe-1`…`#recipe-7`, `#recipe-done`, `#recipe`.

## `cuts` (golden cuts explorer)

Each entry is one row of "Where the golden ratio cuts" on sheet 1. Adding a row needs no code change.

| key | meaning |
| --- | --- |
| `id` | Row title, e.g. `B on AC`. |
| `point`, `segment` | The cut point and the segment it cuts, written with point letters. |
| `long`, `short` | The two parts. For a point cut these are two-point names whose lengths are found in `pieces` or `lengths` (by `id`) and drawn from `points`. |
| `ratio`, `statement` | Text shown under the title, e.g. `BD ÷ AB = Φ`. |
| `work` | The exact working, shown as written. |
| `unit` | `grid squares` or `grid squares²`. |
| `longValue`, `shortValue` | Optional `{exact, decimal}`; use when the parts are not in `pieces`/`lengths` (the axis and area rows). |
| `shapes`, `whole`, `at`, `atLabel` | Optional drawing for rows that are not point cuts: `shapes` are `{role: long\|short, kind: segment\|rect, from, to}` in coordinates (grid side 2), `whole` the full segment, `at` the cut point. |

The page computes long ÷ short from the decimals and Φ from `(1 + √5) ÷ 2`. Lengths are in grid squares (coordinate length ÷ 2); set to coordinates, the page uses the parts' `lengthCoordinates`, or doubles `longValue`/`shortValue` (four times for an area).

Each cut has a link: `#cut-` and its `id` in lower case with every run of other characters turned into `-` (`B on AC` → `#cut-b-on-ac`, `N on the x-axis` → `#cut-n-on-the-x-axis`). Keep ids unique after that change.

## `sheet2` (the Formulas tab)

Sheet 2 as readable sections. All text is plain Unicode (√, Φ, φ, superscripts, ÷); there is no maths library.

| key | meaning |
| --- | --- |
| `title`, `intro` | Heading text and the one-line summary. |
| `constants` | `rows`: `{lhs, rhs, decimal}` lines; `identities`: strings shown on one line. |
| `why5` | `intro`, `steps` (`{text, note}`), `outro`: why the chord at √5 starts everything. |
| `ruler` | `stepsLine`, `sum`, `lengths` (exact, coordinates) and `note`; the bar itself is drawn from the top-level `ruler`. |
| `table` | Segment ids in the order of the sheet. Each id must be in `pieces` or `lengths`; a row shows its sheet label, exact length and decimal (coordinates), and lights its segment on the figure. |
| `tableNote` | The note under the table. |
| `whyGolden` | `intro` and `groups`: `{work, note?, cuts}`, where `cuts` lists ids from the top-level `cuts` (each becomes a button that lights that cut). |
| `notGolden` | Paragraphs for "Not golden" (section 8 of the sheet). Report outside claims as the source's claim. |

## `rects` (sheet 1's shaded rectangles)

The two shaded areas of sheet 1, drawn under the pieces and switched with "Golden rectangles" (step 6 of the recipe turns the layer on). Each is clickable and focusable and fills the info bar.

| key | meaning |
| --- | --- |
| `id` | `golden` or `sliver`. |
| `from`, `to` | Opposite corners as `[x, y]` decimals, in coordinates (side 2). |
| `tone` | `gold` or `teal` (the fill). |
| `label`, `sub` | The two label lines in the rectangle, e.g. `golden rectangle` and `1 × φ`. Under 560 px the label shows only the `sub` line, smaller (I17). |
| `subCoordinates` | The `sub` line in coordinates, e.g. `2 × 2φ`. |

On a small figure the page moves a rectangle label off the center, or writes it tighter (`1×φ²`), when the point letters or a length label would touch it, and leaves it out when nothing fits (I19); the info bar still gives it.
| `info` | The sentence shown in the info bar. |

## `sheet3` (the Aspects tab)

Sheet 3 as aspects (rectangles, triangles, a line, the golden spiral) laid over the finished sheet, plus its two notes. The page calls them aspects because not every row is a shape; the data key stays `shapes`. Adding one needs no code change.

| key | meaning |
| --- | --- |
| `title`, `intro` | Heading text and the one-line summary. |
| `shapes` | The list of rows (below). |
| `alsoTrue`, `notGolden` | Paragraphs for "Also true" and "Checked, not golden". Report outside claims as the source's claim. |

Each aspect has a link, `#aspect-` and its `id` made the same way (`#aspect-tall`; the older `#shape-tall` still works, as does `#shapes` for `#aspects`). Each entry of `shapes`:

| key | meaning |
| --- | --- |
| `id`, `name`, `statement` | Row title and the equation shown beside it. |
| `info` | One short line for the info bar under the figure. |
| `facts` | `[label, text]` pairs shown in the card. |
| `measures` | Name → `{exact, decimal, unit}` (grid squares unless `unit` says otherwise). |
| `ratios` | `{label, num, den, equals?, times?, angle?}`. `num` and `den` are lists of measure names that are added; the page computes (sum ÷ sum) × `times` from the decimals and checks it against `equals`, one of `Φ φ φ² φ³ φ⁴ Φ² Φ³ Φ⁴` (computed from Φ). `angle: true` shows arctan of the ratio in degrees. |
| `draw` | Draw items, in coordinates (side 2). A point is `[x, y]` decimals or a point id from `points`. |

Draw items (`kind`): `rect` `{role, from, to}`; `poly` `{role, points}`; `line` `{role, from, to}`; `arc` `{role, center, r, a0, a1}` (degrees, counter-clockwise); `right` `{at, a, b}` (right-angle mark, `a` and `b` are directions along the two legs); `dot` `{at, big?}`; `label` `{text, at, side, cls?}` (`side` is `n`…`nw` or `c`; `cls` `big`, `v`, `h` or `opt`, and `opt` labels shrink under 520 px). Roles: `v`, `h`, `ov`, `sq`, `gold`, `tri`, `copy`, `twin` for areas; `cut`, `hyp`, `arc`, `off`, `whole`, `long`, `short` for lines. Add `"faint": true` to an area to draw it dashed and dim.

## Exports

**Print sheets** and **Copy SVG** draw the finished sheet in grid squares, with the switches as set. **Download text** (`js/text.js`, `sheetText(data)`) writes every point, segment length, golden cut and aspect ratio as Markdown, with decimals to 6 places and ratios computed from them; it reads only `data/figure.json`, so a new item appears in it without a code change.
