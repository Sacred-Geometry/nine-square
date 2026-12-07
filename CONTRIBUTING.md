# Contributing · nine-square

Content lives in `data/figure.json`. This file documents the formats added so far; the rest (`construction`, `points`, `pieces`, `lengths`, `layers`, `completed`, `labelDx/labelDy`) is described in `AGENTS.md` until it moves here.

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
| `mirrored` | Kept from the sheet data; the page does not use it yet. |

The page computes long ÷ short from the decimals and Φ from `(1 + √5) ÷ 2`. Lengths are in grid squares (coordinate length ÷ 2).
