// Exact text → numbers. The data keeps every value as exact text (√, Φ, φ, powers); the page, the print sheets and
// the text export use the numbers worked out here, at full precision. Pure: shared with tools/validate.mjs.
// evalExact is the reader Golden Section uses (js/figure-data.js there), on the shared engine's exactValue.
import { exactValue } from './geometry.js';

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** "√2 φ²", "(1 + √5) ÷ 2", "√(Φ + 2)" → its value. */
export function evalExact(text, ctx = 'Value') {
  if (typeof text === 'number') return text;
  const t = String(text)
    .replace(/Φ/g, '((1 + √5)/2)')
    .replace(/φ/g, '((√5 − 1)/2)')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (run) => `^${[...run].map((c) => SUP.indexOf(c)).join('')}`);
  return exactValue(t, ctx);
}

/** The first form of "1 + φ = Φ": all forms are equal, which the validator checks. */
const first = (text, ctx) => evalExact(String(text).split(' = ')[0], ctx);

/** Fills in every decimal of data/figure.json from the exact text beside it, and returns the data. */
export function withExact(data) {
  const fill = (q, ctx) => { if (q) q.decimal = first(q.exact, ctx); };
  for (const p of data.points) p.at = p.exact.map((t, i) => evalExact(t, `Point ${p.id}, ${i ? 'y' : 'x'}`));
  for (const q of [...data.pieces, ...data.lengths]) {
    fill(q.lengthSquares, `${q.id} in grid squares`);
    fill(q.lengthCoordinates, `${q.id} in coordinates`);
  }
  data.ruler.levels = data.ruler.exact.map((t) => evalExact(t, 'Ruler level'));
  for (const s of data.ruler.steps) s.squares = evalExact(s.label, 'Ruler step');
  for (const ct of data.cuts) { fill(ct.longValue, ct.id); fill(ct.shortValue, ct.id); }
  for (const r of data.sheet2.constants.rows) r.decimal = first(r.rhs, `Constant ${r.lhs}`);
  for (const sh of data.sheet3.shapes) for (const [name, m] of Object.entries(sh.measures || {})) fill(m, `${sh.id}, ${name}`);
  return data;
}
