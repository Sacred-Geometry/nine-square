# Contributing · nine-square

Content lives in `data/figure.json`. Adding an item to any list below needs no code change. Exact values (surds, fractions) are strings; decimals are numbers kept beside them. Lengths are in grid squares (coordinate length ÷ 2) unless a key says coordinates (grid side 2). Say the unit next to every number you add.

Top level: `{version, unit, source, constants, ruler, colors, construction, points, pieces, lengths, cuts, sheet2, rects, sheet3}`.

## `constants`, `unit`, `source`

`constants` maps a symbol (`Φ`, `φ`, `φ²`) to `{exact, decimal}`. `unit` holds the two sentences about coordinates and grid squares; `source` names the sheet.

## `points`

One entry per labelled point, `A`–`L`, `i`, `i′` and `O` (the same point as `C`).

| key | meaning |
| --- | --- |
| `id` | The label. `i′` is one id. |
| `exact` | `[x, y]` as strings, in coordinates, e.g. `["−√5", "−√5"]`. |
| `at` | `[x, y]` as decimals, used for drawing and hit tests. |
| `note` | Optional sentence shown in the info bar. |

## `pieces` (the 11 coloured pieces, drawn and labelled)

| key | meaning |
| --- | --- |
| `id` | Two point ids joined, e.g. `AB`, `ii′`. |
| `from`, `to` | The end points (ids in `points`). |
| `label` | The sheet label in grid squares, shown on the figure. |
| `labelAt` | Side of the piece for the label: `n`, `ne`, `e`, `se`, `s`, `sw`, `w`, `nw`. |
| `labelDx`, `labelDy` | Optional nudges in pixels. |
| `step` | Ruler step the piece is coloured by: `phi2` (teal), `phi` (gold) or `one` (blue). |
| `lengthSquares`, `lengthCoordinates` | `{exact, decimal}` in grid squares and in coordinates. |

Every piece label takes keyboard focus on the figure and fills the info bar.

## `lengths` (sheet-2 segments with no drawn piece)

Same keys as a piece without `from`, `to`, `labelAt` and `step`. The segment is found from the point ids in `id` (`AD`, `Bi`, `Li`).

## `ruler` and `colors`

`ruler.levels` and `ruler.exact` are the tick positions (coordinates) and their text; `ruler.steps` is the list of steps from −3 to 3, each `{step, label, squares}`; `colors` maps a step to its palette name.

## `construction` and the recipe

`construction` is one entry in golden-angle's draw-item format (`docs/adding-a-construction.md` in that repository) and goes through `buildConstruction`; an item may carry an extra `exact` key that the engine ignores. `construction.steps` is the recipe (7 steps). A step may carry `layers`: `"lengths"`, `"ruler"` or `"rects"` switches that page layer on from that step. `construction.completed` is the caption of the Completed view. Hash: `#recipe-1`…`#recipe-7`, `#recipe-done`, `#recipe`.

## `cuts` (golden cuts explorer)

Each entry is one row of "Where the golden ratio cuts" on sheet 1. Adding a row needs no code change.

| key | meaning |
| --- | --- |
| `id` | Row title, e.g. `B on AD`. |
| `point`, `segment` | The cut point and the segment it cuts, written with point ids (`i′` is one id). |
| `long`, `short` | The two parts. For a point cut these are two-point names whose lengths are found in `pieces` or `lengths` (by `id`) and drawn from `points`. |
| `ratio`, `statement` | Text shown under the title, e.g. `BD ÷ AB = Φ`. |
| `work` | The exact working, shown as written. |
| `unit` | `grid squares` or `grid squares²`. |
| `longValue`, `shortValue` | Optional `{exact, decimal}`; use when the parts are not in `pieces`/`lengths` (the axis and area rows). |
| `shapes`, `whole`, `at`, `atLabel` | Optional drawing for rows that are not point cuts: `shapes` are `{role: long\|short, kind: segment\|rect, from, to}` in coordinates (grid side 2), `whole` the full segment, `at` the cut point. |

The page computes long ÷ short from the decimals and Φ from `(1 + √5) ÷ 2`. Lengths are in grid squares (coordinate length ÷ 2).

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
| `info` | The sentence shown in the info bar. |

## `sheet3` (the Shapes tab)

Sheet 3 as shapes laid over the finished sheet, plus its two notes. Adding a shape needs no code change.

| key | meaning |
| --- | --- |
| `title`, `intro` | Heading text and the one-line summary. |
| `shapes` | The list of rows (below). |
| `alsoTrue`, `notGolden` | Paragraphs for "Also true" and "Checked, not golden". Report outside claims as the source's claim. |

Each entry of `shapes`:

| key | meaning |
| --- | --- |
| `id`, `name`, `statement` | Row title and the equation shown beside it. |
| `info` | One short line for the info bar under the figure. |
| `facts` | `[label, text]` pairs shown in the card. |
| `measures` | Name → `{exact, decimal, unit}` (grid squares unless `unit` says otherwise). |
| `ratios` | `{label, num, den, equals?, times?, angle?}`. `num` and `den` are lists of measure names that are added; the page computes (sum ÷ sum) × `times` from the decimals and checks it against `equals`, one of `Φ φ φ² φ³ φ⁴ Φ² Φ³ Φ⁴` (computed from Φ). `angle: true` shows arctan of the ratio in degrees. |
| `draw` | Draw items, in coordinates (side 2). A point is `[x, y]` decimals or a point id from `points`. |

Draw items (`kind`): `rect` `{role, from, to}`; `poly` `{role, points}`; `line` `{role, from, to}`; `arc` `{role, center, r, a0, a1}` (degrees, counter-clockwise); `right` `{at, a, b}` (right-angle mark, `a` and `b` are directions along the two legs); `dot` `{at, big?}`; `label` `{text, at, side, cls?}` (`side` is `n`…`nw` or `c`; `cls` `big`, `v`, `h` or `opt`, and `opt` labels shrink under 520 px). Roles: `v`, `h`, `ov`, `sq`, `gold`, `tri`, `copy`, `twin` for areas; `cut`, `hyp`, `arc`, `off`, `whole`, `long`, `short` for lines. Add `"faint": true` to an area to draw it dashed and dim.
