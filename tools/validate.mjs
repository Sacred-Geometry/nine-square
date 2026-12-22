#!/usr/bin/env node
// Checks data/figure.json with the page's own code (js/geometry.js, js/exact.js), to 1e-12 unless it says otherwise:
//  - the construction builds, and every point it draws has the exact coordinates in `points`,
//  - every piece and length: its grid-square and coordinate forms, its labels and the distance between its points agree,
//    and a piece is its ruler step (times √2 on the diagonal),
//  - the golden ruler's steps add up to its marks,
//  - every golden cut's point lies on its segment and long ÷ short = Φ; each chain in `work` ("1 ÷ φ = Φ") holds,
//  - every aspect's measures and ratios hold, and its spiral arcs join end to end, each φ times the last,
//  - decimals kept in the data match the exact text (to the digits written),
//  - what the text says a search found: the golden cuts and powers of Φ on the sheet, and its triangles.
// tools/check-exact.py checks the lengths, cuts and measures again in exact arithmetic (SymPy).
//
//   node tools/validate.mjs
import { readFile } from 'node:fs/promises';
import { buildConstruction } from '../js/geometry.js';
import { evalExact, withExact } from '../js/exact.js';

const raw = JSON.parse(await readFile(new URL('../data/figure.json', import.meta.url), 'utf8'));
const data = withExact(structuredClone(raw));
const PHI = (1 + Math.sqrt(5)) / 2;
const problems = [];
const near = (a, b, tol = 1e-12) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const check = (ok, text) => { if (!ok) problems.push(text); };
const pts = new Map(data.points.map((p) => [p.id, p.at]));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const slug = (id) => id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Every form in "a = b = c" that the reader can read must have one value; returns it. Text such as "BC ÷ AB" is left out. */
function chain(text, where) {
  const vals = String(text).split(/;| = /).map((t) => t.trim()).filter((t) => t && !/[A-Z]{2}|[a-z]{2}|…/.test(t)).map((t) => {
    try { return evalExact(t, where); } catch (err) { problems.push(err.message); return NaN; }
  });
  check(vals.every((v) => near(v, vals[0])), `${where}: the forms in "${text}" are not equal.`);
  return vals[0];
}

// Points and the construction
const c = buildConstruction(data.construction);
for (const o of c.objects.values()) {
  if (o.kind !== 'point') continue;
  check(pts.has(o.id), `the construction draws ${o.id}, which "points" does not list.`);
  if (pts.has(o.id)) check(dist([o.x, o.y], pts.get(o.id)) < 1e-12, `point ${o.id}: the construction and its exact text differ.`);
}
for (const p of data.points) {
  check(/^[A-HJ-Z]$/.test(p.id), `point "${p.id}": use one capital letter, not I.`);
  if (/circle/.test(p.where) && p.id !== 'O') check(near(p.at[0] ** 2 + p.at[1] ** 2, 10), `point ${p.id} is not on x² + y² = 10.`);
}
raw.points.forEach((p, i) => check(dist(p.at, data.points[i].at) < 1e-9, `point ${p.id}: "at" does not match its exact text.`));

// Pieces and lengths
const stepOf = new Map(data.ruler.steps.map((s) => [s.step, s.squares]));
const segs = new Map([...data.pieces, ...data.lengths].map((q) => [q.id, q]));
for (const q of segs.values()) {
  const [A, B] = [...q.id].map((l) => pts.get(l));
  const coord = q.lengthCoordinates.decimal;
  check(near(dist(A, B), coord), `${q.id}: ${q.lengthCoordinates.exact} is not the distance between its points.`);
  check(near(2 * q.lengthSquares.decimal, coord), `${q.id}: the grid-square length is not half the coordinate length.`);
  check(near(evalExact(q.label), q.lengthSquares.decimal) && near(evalExact(q.labelCoordinates), coord), `${q.id}: a label differs from its length.`);
  if (q.step) check(near(q.lengthSquares.decimal, stepOf.get(q.step) * (near(A[0], B[0]) || near(A[1], B[1]) ? 1 : Math.SQRT2)), `${q.id} is not its ruler step.`);
}
// Decimals written in the data: right to the digits given
(function decimals(a, b, path) {
  if (a === null || typeof a !== 'object') return;
  for (const k of Object.keys(a)) {
    if (k === 'decimal') check(Math.abs(a[k] - b[k]) < 6e-7, `${path}: decimal ${a[k]} should be ${b[k].toFixed(6)}.`);
    else decimals(a[k], b[k], `${path}/${a[k]?.id ?? k}`);
  }
})(raw, data, '');

// The ruler
let at = -3;
data.ruler.steps.forEach((s) => { at += 2 * s.squares; check(data.ruler.levels.some((v) => near(v, at)), `the ruler's ${s.label} step ends at ${at}, not at a mark.`); });
check(near(at, 3), 'the ruler steps do not add up to 3 grid squares.');

// Golden cuts
const listed = [];
for (const ct of data.cuts) {
  const long = segs.get(ct.long)?.lengthSquares ?? ct.longValue;
  const short = segs.get(ct.short)?.lengthSquares ?? ct.shortValue;
  check(near(long.decimal / short.decimal, PHI), `cut "${ct.id}": long ÷ short is not Φ.`);
  if (!ct.shapes) {
    const [a, b] = [...ct.segment].map((l) => pts.get(l)); const m = pts.get(ct.point);
    check(near(dist(a, m) + dist(m, b), dist(a, b)), `cut "${ct.id}": ${ct.point} is not on ${ct.segment}.`);
    check([...ct.long + ct.short].sort().join('') === [...ct.segment + ct.point + ct.point].sort().join(''), `cut "${ct.id}": ${ct.long} and ${ct.short} are not the parts of ${ct.segment} at ${ct.point}.`);
    listed.push(`${ct.point} on ${ct.segment}`);
  }
  check(near(chain(ct.work, `cut "${ct.id}"`), PHI), `cut "${ct.id}": the working does not come to Φ.`);
}
const explained = data.sheet2.whyGolden.groups.flatMap((g) => g.cuts);
check(explained.length === data.cuts.length && data.cuts.every((ct) => explained.includes(ct.id)), '"whyGolden" must name each cut once.');
for (const g of data.sheet2.whyGolden.groups) chain(g.work.replace(/^area: |, and .*$/g, ''), `whyGolden "${g.work}"`);
for (const r of data.sheet2.constants.rows) check(near(evalExact(r.lhs), chain(r.rhs, r.lhs)), `constant ${r.lhs}: wrong value.`);
for (const s of data.sheet2.why5.steps) if (!/[x⇒]/.test(s.text)) chain(s.text, 'why √5');
for (const list of [data.cuts, data.sheet3.shapes]) check(new Set(list.map((q) => slug(q.id))).size === list.length, 'two rows share a link.');

// Aspects
for (const sh of data.sheet3.shapes) {
  for (const [n, m] of Object.entries(sh.measures)) chain(m.exact, `${sh.id}, ${n}`);
  for (const r of sh.ratios) {
    const sum = (names) => names.reduce((a, n) => a + sh.measures[n].decimal, 0);
    if (r.equals) check(near((sum(r.num) / sum(r.den)) * (r.times ? evalExact(r.times) : 1), evalExact(r.equals)), `${sh.id}: ${r.label} is not ${r.equals}.`);
  }
  const arcs = sh.draw.filter((it) => it.kind === 'arc');
  const end = (a, deg) => [a.center[0] + a.r * Math.cos((deg * Math.PI) / 180), a.center[1] + a.r * Math.sin((deg * Math.PI) / 180)];
  arcs.slice(1).forEach((b, k) => { // the drawing keeps 10 decimals, so 1e-8 here
    const a = arcs[k];
    check([a.a0, a.a1].some((p) => [b.a0, b.a1].some((q) => dist(end(a, p), end(b, q)) < 1e-8)), `${sh.id}: arc ${k + 2} does not start where the last ends.`);
    check(Math.abs(a.r / b.r - PHI) < 1e-6, `${sh.id}: arc ${k + 2} is not φ times the last.`);
  });
}

// What a search of the finished sheet finds (Aspects, "Powers of Φ"; Formulas, "Not golden")
const sheet = data.points.filter((p) => !p.shapeOnly).map((p) => p.id);
const found = { 1: [], 2: [], 3: [], 4: [] };
let goldenTriangles = 0; let phiRight = 0;
for (let i = 0; i < sheet.length; i++) for (let j = i + 1; j < sheet.length; j++) for (let k = j + 1; k < sheet.length; k++) {
  const tri = [sheet[i], sheet[j], sheet[k]];
  const sides = tri.map((id, n) => ({ id, d: dist(pts.get(tri[(n + 1) % 3]), pts.get(tri[(n + 2) % 3])) })).sort((a, b) => a.d - b.d); // each side with the corner across from it
  const [s, m, l] = sides.map((q) => q.d);
  if (near(s + m, l, 1e-9)) { // in line: the corner across from the longest side is the cut point
    for (const n of [1, 2, 3, 4]) if (near(m / s, PHI ** n, 1e-9)) found[n].push(`${sides[2].id} on ${tri.filter((id) => id !== sides[2].id).sort().join('')}`);
  } else {
    if ((near(s, m, 1e-9) && near(l / m, PHI, 1e-9)) || (near(m, l, 1e-9) && near(m / s, PHI, 1e-9))) goldenTriangles++;
    if (near(s * s + m * m, l * l, 1e-9) && near(m / s, PHI, 1e-9)) phiRight++;
  }
}
const same = (a, b) => a.slice().sort().join() === b.slice().sort().join();
check(same(found[1], listed), `golden cuts on the sheet: found ${found[1].join(', ')}; listed ${listed.join(', ')}.`);
check(same(found[2], ['B on AD', 'C on AD', 'G on DF', 'H on DF']) && same(found[3], ['D on BE', 'G on BM']) && same(found[4], ['G on JM']), 'the powers of Φ named under "Also true" are not the ones found.');
check(goldenTriangles === 0 && phiRight === 10, `"Not golden" says no golden triangle and ten Φ-leg right triangles; found ${goldenTriangles} and ${phiRight}.`);

if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`${data.points.length} points, ${segs.size} lengths, ${data.cuts.length} golden cuts, ${data.sheet3.shapes.length} aspects.\nAll checks passed.`);
