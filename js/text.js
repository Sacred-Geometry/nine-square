// Plain-text export (I26): every point, length, golden cut and shape ratio as Markdown, for checking offline.
// Pure: built from data/figure.json alone, so it always matches the page. Decimals are given to 6 places and the
// ratios are computed here from those decimals, the same way the page computes them.

const minus = (s) => s.replace(/-/g, '−');
const d6 = (v) => minus(String(Number(v.toFixed(6))));
const val = (exact, decimal) => (exact === d6(decimal) ? exact : `${exact} ≈ ${d6(decimal)}`); // no "1 ≈ 1"
const cell = (t) => String(t ?? '').replace(/\|/g, '\\|');
const row = (cells) => `| ${cells.map(cell).join(' | ')} |`;
const table = (head, rows) => [row(head), row(head.map(() => '---')), ...rows.map(row)].join('\n');

const PHI = (1 + Math.sqrt(5)) / 2;
const KNOWN = { 'Φ': PHI, 'φ': 1 / PHI, 'φ²': PHI ** -2, 'φ³': PHI ** -3, 'φ⁴': PHI ** -4, 'Φ²': PHI ** 2, 'Φ³': PHI ** 3, 'Φ⁴': PHI ** 4 };

/** The whole sheet as Markdown. `steps` are the recipe captions, `url` the page address. */
export function sheetText(data, { url = '', steps = [] } = {}) {
  const out = [];
  const seg = new Map([...data.pieces, ...data.lengths].map((q) => [q.id, q]));
  const stepLabel = new Map(data.ruler.steps.map((s) => [s.step, s.label]));

  out.push('# A Golden Ruler: nine squares, one circle', '');
  out.push(`Nine Square by Giacomo Aureo${url ? ` · ${url}` : ''}`, '');
  out.push(`Capital Φ = (1 + √5) / 2 ≈ ${d6(PHI)} is the golden ratio; small φ = 1 / Φ ≈ ${d6(1 / PHI)}. Decimals are rounded to 6 places; ratios are computed from them.`, '');

  out.push('## Units', '', data.unit.coordinates, '', data.unit.lengths, '');

  out.push('## Constants', '');
  for (const r of data.sheet2.constants.rows) out.push(`- ${r.lhs} = ${val(r.rhs, r.decimal)}`);
  out.push(`- ${data.sheet2.constants.identities.join('; ')}`, '');

  out.push('## Points (coordinates, grid side 2)', '');
  out.push(table(['letter', 'exact', 'decimal', 'where', 'earlier letter'],
    data.points.map((p) => [p.id, `(${p.exact.join(', ')})`, `(${p.at.map(d6).join(', ')})`, p.where || '', p.was || '–'])), '');
  if (data.legend?.earlier) out.push(data.legend.earlier, '');

  out.push('## Segment lengths', '');
  const order = [...data.sheet2.table, ...[...seg.keys()].filter((id) => !data.sheet2.table.includes(id))];
  out.push(table(['segment', 'sheet label (grid squares)', 'decimal (grid squares)', 'length (coordinates)', 'decimal (coordinates)', 'ruler step'],
    order.map((id) => {
      const q = seg.get(id);
      return [id, q.label, d6(q.lengthSquares.decimal), q.lengthCoordinates.exact, d6(q.lengthCoordinates.decimal), q.step ? stepLabel.get(q.step) : ''];
    })), '');
  if (data.sheet2.tableNote) out.push(data.sheet2.tableNote, '');

  out.push('## Where the golden ratio cuts', '', `Each ratio is long ÷ short, computed from the decimals; Φ ≈ ${d6(PHI)}.`, '');
  for (const ct of data.cuts) {
    const part = (which) => { const q = seg.get(ct[which]); return q ? q.lengthSquares : ct[`${which}Value`]; };
    const L = part('long'); const S = part('short');
    out.push(`### ${ct.id}`, '');
    out.push(`- ${ct.statement} (${ct.ratio})`);
    out.push(`- long: ${ct.long} = ${val(L.exact, L.decimal)} ${ct.unit}`);
    out.push(`- short: ${ct.short} = ${val(S.exact, S.decimal)} ${ct.unit}`);
    out.push(`- long ÷ short ≈ ${d6(L.decimal / S.decimal)}`);
    out.push(`- exactly: ${ct.work}`, '');
  }

  const s3 = data.sheet3;
  out.push('## Shapes (sheet 3)', '');
  for (const sh of s3.shapes) {
    out.push(`### ${sh.name}`, '', `${sh.statement}`, '');
    for (const [k, v] of sh.facts || []) out.push(`- ${k}: ${v}`);
    for (const [n, m] of Object.entries(sh.measures || {})) out.push(`- ${n} = ${val(m.exact, m.decimal)} ${m.unit}`);
    for (const r of sh.ratios || []) {
      const sum = (names) => names.reduce((a, n) => a + sh.measures[n].decimal, 0);
      const v = sum(r.num) / sum(r.den) * (r.times ? KNOWN[r.times] : 1);
      if (r.angle) out.push(`- ${r.label} = arctan ${d6(v)} ≈ ${minus((Math.atan(v) * 180 / Math.PI).toFixed(4))}°`);
      else out.push(`- ${r.label} ≈ ${d6(v)}${r.equals ? ` (${r.equals} ≈ ${d6(KNOWN[r.equals])})` : ''}`);
    }
    out.push('');
  }
  if (s3.alsoTrue?.length) out.push('### Also true', '', ...s3.alsoTrue.flatMap((t) => [t, '']));
  if (s3.notGolden?.length) out.push('### Checked, not golden', '', ...s3.notGolden.flatMap((t) => [t, '']));
  if (data.sheet2.notGolden?.length) out.push('## Not golden (sheet 2)', '', ...data.sheet2.notGolden.flatMap((t) => [t, '']));

  if (steps.length) {
    out.push('## Rebuild recipe', '');
    steps.forEach((t, i) => out.push(`${i + 1}. ${t}`));
    out.push('');
  }
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}
