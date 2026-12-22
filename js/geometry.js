// Geometry engine for the Golden Angle page.
//
// It turns one construction from data/constructions.json into exact
// coordinates for every point, circle and line, step by step, and measures
// the finished angle. Nothing here touches the page, so tools/validate.mjs
// runs the same code under Node.
//
// Convention (used everywhere on the site): the vertex is the origin O, the
// reference ray points straight up (+y), and the angle is measured CLOCKWISE
// from that ray to the result ray OQ, on a unit grid.

/** Capital Φ, the golden ratio (1 + √5)/2 ≈ 1.618. Small φ = Φ − 1 = 1/Φ ≈ 0.618 on this site. */
export const PHI = (1 + Math.sqrt(5)) / 2;
/** The golden angle, 360° / Φ² = 360° × φ², in degrees. */
export const GOLDEN_ANGLE = 360 / (PHI * PHI); // 137.50776405003785…

const KINDS = ['point', 'circle', 'line', 'segment', 'ray'];
const EPS = 1e-9;

export class ConstructionError extends Error {}

// ---------- exact numbers in the data ----------

/**
 * A number from the data: a plain number, or text that keeps it exact, such as "5√3/2",
 * "sqrt(172)", "20 − √172" or "(1 + √5)/2". Allowed: numbers, + − × ÷ * / · ^, brackets,
 * √x or sqrt(x). A factor written before √ or a bracket multiplies it ("5√3", "2(1 + √5)").
 * Returns the decimal value; throws ConstructionError, naming `ctx`, if the text can't be read.
 */
export function exactValue(v, ctx = 'Value') {
  if (typeof v === 'number') {
    if (Number.isFinite(v)) return v;
    throw new ConstructionError(`${ctx}: ${v} is not a finite number.`);
  }
  if (typeof v !== 'string' || !v.trim()) throw new ConstructionError(`${ctx}: ${JSON.stringify(v)} is not a number.`);
  const toks = v.match(/\d+(?:\.\d+)?|\.\d+|sqrt|[-+−*×·/÷^()√]|\S/g);
  let i = 0;
  const bad = (why) => { throw new ConstructionError(`${ctx}: can't read "${v}" (${why}).`); };
  const peek = () => toks[i];
  const atom = () => {
    const t = toks[i++];
    if (t === undefined) return bad('it ends too soon');
    if (/^[\d.]/.test(t)) return Number(t);
    if (t === '(') { const x = sum(); if (toks[i++] !== ')') bad('a bracket is not closed'); return x; }
    if (t === '√' || t === 'sqrt') {
      if (t === 'sqrt' && peek() !== '(') bad('write sqrt(…) with brackets');
      const x = atom();
      if (x < 0) bad('square root of a negative number');
      return Math.sqrt(x);
    }
    return bad(`unexpected "${t}"`);
  };
  const power = () => { const b = atom(); if (peek() === '^') { i++; return b ** unary(); } return b; };
  const unary = () => {
    const t = peek();
    if (t === '-' || t === '−') { i++; return -unary(); }
    if (t === '+') { i++; return unary(); }
    return power();
  };
  const product = () => {
    let x = unary();
    for (;;) {
      const t = peek();
      if (t === '*' || t === '×' || t === '·') { i++; x *= unary(); }
      else if (t === '/' || t === '÷') { i++; x /= unary(); }
      else if (t === '√' || t === 'sqrt' || t === '(') x *= power(); // 5√3, 2(1 + √5)
      else return x;
    }
  };
  const sum = () => {
    let x = product();
    for (;;) {
      const t = peek();
      if (t === '+') { i++; x += product(); }
      else if (t === '-' || t === '−') { i++; x -= product(); }
      else return x;
    }
  };
  const x = sum();
  if (i < toks.length) bad(`unexpected "${toks[i]}"`);
  if (!Number.isFinite(x)) bad('it is not a finite number');
  return x;
}

// ---------- small vector helpers ----------

const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Clockwise angle (degrees, 0–360) of direction d, measured from straight up. */
export function bearing(d) {
  const a = (Math.atan2(d.x, d.y) * 180) / Math.PI;
  return a < 0 ? a + 360 : a;
}

/** Clockwise angle from ray V→A to ray V→B, in degrees (0–360). */
export function clockwiseAngle(A, V, B) {
  let a = bearing(sub(B, V)) - bearing(sub(A, V));
  if (a < 0) a += 360;
  return a;
}

// ---------- intersections ----------

/** A line-like object as point + unit direction. */
function asLine(obj) {
  if (obj.kind === 'line') return obj;
  if (obj.kind === 'segment' || obj.kind === 'ray') {
    const d = sub(obj.b, obj.a);
    const len = Math.hypot(d.x, d.y);
    return { x: obj.a.x, y: obj.a.y, dx: d.x / len, dy: d.y / len };
  }
  return null;
}

function intersectLines(l1, l2) {
  const cross = l1.dx * l2.dy - l1.dy * l2.dx;
  if (Math.abs(cross) < EPS) return [];
  const t = ((l2.x - l1.x) * l2.dy - (l2.y - l1.y) * l2.dx) / cross;
  return [{ x: l1.x + t * l1.dx, y: l1.y + t * l1.dy }];
}

function intersectCircleLine(c, l) {
  const px = l.x - c.cx;
  const py = l.y - c.cy;
  const b = px * l.dx + py * l.dy;
  const cc = px * px + py * py - c.r * c.r;
  const disc = b * b - cc;
  if (disc < -EPS * Math.max(1, c.r * c.r)) return [];
  const s = Math.sqrt(Math.max(disc, 0));
  return [-b - s, -b + s].map((t) => ({ x: l.x + t * l.dx, y: l.y + t * l.dy }));
}

function intersectCircles(c1, c2) {
  const dx = c2.cx - c1.cx;
  const dy = c2.cy - c1.cy;
  const d = Math.hypot(dx, dy);
  if (d < EPS) return [];
  const a = (c1.r * c1.r - c2.r * c2.r + d * d) / (2 * d);
  const h2 = c1.r * c1.r - a * a;
  if (h2 < -EPS * Math.max(1, c1.r * c1.r)) return [];
  const h = Math.sqrt(Math.max(h2, 0));
  const mx = c1.cx + (a * dx) / d;
  const my = c1.cy + (a * dy) / d;
  return [
    { x: mx + (h * dy) / d, y: my - (h * dx) / d },
    { x: mx - (h * dy) / d, y: my + (h * dx) / d },
  ];
}

function intersect(o1, o2) {
  if (o1.kind === 'circle' && o2.kind === 'circle') return intersectCircles(o1, o2);
  if (o1.kind === 'circle') return intersectCircleLine(o1, asLine(o2));
  if (o2.kind === 'circle') return intersectCircleLine(o2, asLine(o1));
  return intersectLines(asLine(o1), asLine(o2));
}

// ---------- construction builder ----------

/**
 * The same construction drawn `factor` times larger, from the entry's optional "scaled" block:
 * {"factor": 10, "label": "×10 drawing", "grid": 60, "steps": ["caption", …]}.
 * Every coordinate and radius is multiplied; "steps" gives the captions with the scaled numbers.
 * The angle is unchanged. Returns null when the entry has no "scaled" block.
 */
export function scaleEntry(entry) {
  const sc = entry && entry.scaled;
  if (!sc) return null;
  const k = sc.factor;
  if (!(k > 0)) throw new ConstructionError(`Construction "${entry.id}": "scaled.factor" must be a positive number.`);
  if (sc.steps && sc.steps.length !== entry.steps.length) {
    throw new ConstructionError(`Construction "${entry.id}": "scaled.steps" needs ${entry.steps.length} captions (has ${sc.steps.length}).`);
  }
  const { scaled, ...rest } = entry;
  return {
    ...rest,
    grid: sc.grid ?? (typeof entry.grid === 'number' ? entry.grid * k : entry.grid),
    notes: sc.notes ?? entry.notes,
    steps: entry.steps.map((st, i) => ({
      text: sc.steps ? sc.steps[i] : st.text,
      draw: (st.draw || []).map((d) => {
        const o = { ...d };
        // Plain numbers are multiplied; exact text such as "5√3/2" becomes "10 * (5√3/2)".
        const times = (v) => (typeof v === 'number' ? v * k : `${k} * (${v})`);
        if (Array.isArray(o.at)) o.at = o.at.map(times);
        if (o.radius !== undefined) o.radius = times(o.radius);
        if ('line' in o) { if (o.x !== undefined) o.x = times(o.x); if (o.y !== undefined) o.y = times(o.y); }
        return o;
      }),
    })),
  };
}


/**
 * Other ways to draw the same construction, from the entry's optional "alternatives" list.
 * The entry's own "method" names its main drawing; each alternative has its own "method" name, "steps" and
 * "result" (its points have their own names) and may replace any other field (formula, summary, grid, tools,
 * credit, notes, expected, scaled). What it leaves out is the entry's. Every method must draw the same angle;
 * a way of drawing a different angle is a different construction. Returns one complete entry per alternative
 * ([] when the entry has none), each ready for buildConstruction().
 */
export function alternativeEntries(entry) {
  const alts = entry && entry.alternatives;
  if (alts === undefined) return [];
  const id = entry.id;
  if (!Array.isArray(alts) || alts.length === 0) throw new ConstructionError(`Construction "${id}": "alternatives" must be a list with at least one item.`);
  if (typeof entry.method !== 'string' || !entry.method.trim()) throw new ConstructionError(`Construction "${id}": "method" (the name of its main drawing) is needed when there are "alternatives".`);
  const { alternatives, scaled, method, ...base } = entry; // the ×10 drawing belongs to the main drawing only
  const names = new Set([method]);
  return alts.map((a, i) => {
    const ctx = `Construction "${id}", alternative ${i + 1}`;
    if (!a || typeof a !== 'object') throw new ConstructionError(`${ctx}: is not an object.`);
    if (typeof a.method !== 'string' || !a.method.trim()) throw new ConstructionError(`${ctx}: needs a "method" name.`);
    if (names.has(a.method)) throw new ConstructionError(`${ctx}: the method name "${a.method}" is already used.`);
    names.add(a.method);
    if (!Array.isArray(a.steps) || a.steps.length === 0) throw new ConstructionError(`${ctx} ("${a.method}") has no "steps".`);
    if (!a.result) throw new ConstructionError(`${ctx} ("${a.method}") needs its own "result".`);
    if (a.alternatives !== undefined) throw new ConstructionError(`${ctx} ("${a.method}") cannot have "alternatives" of its own.`);
    return { ...base, ...a };
  });
}


/**
 * Build one construction from its JSON entry.
 * Returns { ...entry, steps: [{ text, caption, elements }], objects, result }.
 * Throws ConstructionError with a readable message if the data is wrong.
 */
export function buildConstruction(entry) {
  const where = (i, j) => `Construction "${entry.id}", step ${i + 1}${j === undefined ? '' : `, item ${j + 1}`}`;
  if (!entry || typeof entry !== 'object') throw new ConstructionError('A construction entry is not an object.');
  if (!entry.id) throw new ConstructionError('A construction is missing its "id".');
  if (!Array.isArray(entry.steps) || entry.steps.length === 0) {
    throw new ConstructionError(`Construction "${entry.id}" has no "steps".`);
  }

  const objects = new Map();
  objects.set('O', { kind: 'point', id: 'O', x: 0, y: 0, builtin: true, style: 'main' });
  let anon = 0;

  const pointRef = (ref, ctx) => {
    if (Array.isArray(ref) && ref.length === 2) return { x: exactValue(ref[0], ctx), y: exactValue(ref[1], ctx) };
    const obj = objects.get(ref);
    if (!obj) throw new ConstructionError(`${ctx}: unknown point "${ref}". Define it in an earlier item first.`);
    if (obj.kind !== 'point') throw new ConstructionError(`${ctx}: "${ref}" is a ${obj.kind}, not a point.`);
    return obj;
  };
  const curveRef = (ref, ctx) => {
    const obj = objects.get(ref);
    if (!obj) throw new ConstructionError(`${ctx}: unknown circle or line "${ref}".`);
    if (obj.kind === 'point') throw new ConstructionError(`${ctx}: "${ref}" is a point; "on" needs two circles or lines.`);
    return obj;
  };

  const choose = (pts, pick, ctx) => {
    const valid = pts.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
    if (valid.length === 0) throw new ConstructionError(`${ctx}: these two do not meet.`);
    const distinct = valid.filter((p, k) => valid.findIndex((q) => dist(p, q) < 1e-7) === k);
    if (!pick) {
      if (distinct.length === 1) return distinct[0];
      throw new ConstructionError(`${ctx}: they meet twice; add "pick" (right, left, upper, lower, {"near": …} or {"far": …}).`);
    }
    const by = (f) => distinct.reduce((best, p) => (f(p) > f(best) ? p : best));
    if (pick === 'right') return by((p) => p.x);
    if (pick === 'left') return by((p) => -p.x);
    if (pick === 'upper' || pick === 'top') return by((p) => p.y);
    if (pick === 'lower' || pick === 'bottom') return by((p) => -p.y);
    if (pick && pick.near !== undefined) { const t = pointRef(pick.near, ctx); return by((p) => -dist(p, t)); }
    if (pick && pick.far !== undefined) { const t = pointRef(pick.far, ctx); return by((p) => dist(p, t)); }
    throw new ConstructionError(`${ctx}: unknown "pick" value ${JSON.stringify(pick)}.`);
  };

  const make = (spec, ctx) => {
    const kinds = KINDS.filter((k) => k in spec);
    if (kinds.length !== 1) {
      throw new ConstructionError(`${ctx}: each item needs exactly one of ${KINDS.join(', ')} (got ${kinds.join(', ') || 'none'}).`);
    }
    const kind = kinds[0];
    let id = spec[kind];
    if (typeof id !== 'string' || id === '') id = `_${kind}${++anon}`;
    if (objects.has(id)) throw new ConstructionError(`${ctx}: the name "${id}" is already used.`);
    const base = { kind, id, style: spec.style || (kind === 'point' ? 'main' : 'main'), spec };

    switch (kind) {
      case 'point': {
        let p;
        if (spec.at) p = pointRef(spec.at, ctx);
        else if (spec.on) {
          if (!Array.isArray(spec.on) || spec.on.length !== 2) throw new ConstructionError(`${ctx}: "on" needs two names.`);
          const [a, b] = spec.on.map((r) => curveRef(r, ctx));
          p = choose(intersect(a, b), spec.pick, ctx);
        } else throw new ConstructionError(`${ctx}: point "${id}" needs "at" or "on".`);
        return { ...base, x: p.x, y: p.y, label: spec.label === undefined ? id : spec.label };
      }
      case 'circle': {
        const c = pointRef(spec.center ?? 'O', ctx);
        let r;
        if (spec.radius !== undefined) r = exactValue(spec.radius, `${ctx}, radius`);
        else if (spec.through !== undefined) r = dist(c, pointRef(spec.through, ctx));
        else if (Array.isArray(spec.compass) && spec.compass.length === 2) {
          r = dist(pointRef(spec.compass[0], ctx), pointRef(spec.compass[1], ctx));
        } else throw new ConstructionError(`${ctx}: circle "${id}" needs "radius", "through" or "compass".`);
        if (!(r > 0)) throw new ConstructionError(`${ctx}: circle "${id}" has zero radius.`);
        return { ...base, cx: c.x, cy: c.y, r, arc: spec.arc || null };
      }
      case 'line': {
        if (spec.x !== undefined) return { ...base, x: exactValue(spec.x, `${ctx}, x`), y: 0, dx: 0, dy: 1 };
        if (spec.y !== undefined) return { ...base, x: 0, y: exactValue(spec.y, `${ctx}, y`), dx: 1, dy: 0 };
        // Two points (names or [x, y]); a single point [x, y] goes with "dir" below.
        if (Array.isArray(spec.through) && spec.through.length === 2 && !spec.dir) {
          const a = pointRef(spec.through[0], ctx);
          const b = pointRef(spec.through[1], ctx);
          const len = dist(a, b);
          if (len < EPS) throw new ConstructionError(`${ctx}: line "${id}" goes through the same point twice.`);
          return { ...base, x: a.x, y: a.y, dx: (b.x - a.x) / len, dy: (b.y - a.y) / len };
        }
        if (spec.through !== undefined && spec.dir) {
          const a = pointRef(spec.through, ctx);
          if (spec.dir === 'horizontal') return { ...base, x: a.x, y: a.y, dx: 1, dy: 0 };
          if (spec.dir === 'vertical') return { ...base, x: a.x, y: a.y, dx: 0, dy: 1 };
          throw new ConstructionError(`${ctx}: "dir" must be "horizontal" or "vertical".`);
        }
        throw new ConstructionError(`${ctx}: line "${id}" needs "x", "y", "through" with "dir", or "through" two points.`);
      }
      case 'segment':
      case 'ray': {
        const a = pointRef(spec.from ?? 'O', ctx);
        const b = pointRef(kind === 'ray' ? spec.through : spec.to, ctx);
        if (dist(a, b) < EPS) throw new ConstructionError(`${ctx}: ${kind} "${id}" has zero length.`);
        return { ...base, a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y } };
      }
    }
    return null;
  };

  const steps = entry.steps.map((step, i) => {
    if (!step || typeof step.text !== 'string') throw new ConstructionError(`${where(i)}: needs a "text" caption.`);
    const elements = (step.draw || []).map((spec, j) => {
      const el = make(spec, where(i, j));
      el.step = i;
      objects.set(el.id, el);
      return el;
    });
    return { text: step.text, elements };
  });

  // Arcs may be centered on a point defined later in the same step, so resolve them last.
  for (const obj of objects.values()) {
    if (obj.kind === 'circle' && obj.arc) {
      const ctx = `Construction "${entry.id}", circle "${obj.id}"`;
      const around = pointRef(obj.arc.around, ctx);
      obj.arcMid = Math.atan2(around.y - obj.cy, around.x - obj.cx);
      obj.arcSweep = ((obj.arc.sweep ?? 60) * Math.PI) / 180;
    }
  }

  const result = measure(entry, objects, pointRef);
  for (const s of steps) s.caption = fillText(s.text, objects, result, pointRef);
  return { ...entry, steps, objects, result };
}

/**
 * The circles drawn after the last step, once the figure is complete, from the entry's optional "finale":
 *   left out    every arc of the drawing (not hidden) is drawn on, clockwise, round to a full circle, in drawing order;
 *   false       none;
 *   { "complete": ["κ", …], "closingCircle": true }
 *               "complete" names the arcs to finish, in order ([] for none; left out = every arc), and
 *               "closingCircle" adds, last, a circle centered on the angle's vertex through its end point,
 *               drawn clockwise from the first ray as the angle is measured, so it passes the end at G.
 * Takes a built construction. Returns [{ id, cx, cy, r, start, sweep, style, closing }] in drawing units:
 * `start` in radians (math convention), `sweep` signed (+ counterclockwise). Throws on bad data.
 */
export function finaleCircles(c) {
  const spec = c.finale;
  if (spec === false) return [];
  const ctx = `Construction "${c.id}", finale`;
  if (spec !== undefined && (spec === null || typeof spec !== 'object' || Array.isArray(spec))) {
    throw new ConstructionError(`${ctx}: must be false or an object such as {"complete": ["κ"], "closingCircle": true}.`);
  }
  const arcs = [...c.objects.values()].filter((o) => o.kind === 'circle' && o.arcMid !== undefined && o.style !== 'hidden');
  let ids = arcs.map((o) => o.id);
  if (spec && spec.complete !== undefined) {
    if (!Array.isArray(spec.complete)) throw new ConstructionError(`${ctx}: "complete" must be a list of arc names.`);
    for (const id of spec.complete) {
      const o = c.objects.get(id);
      if (!o || o.kind !== 'circle') throw new ConstructionError(`${ctx}: "${id}" is not a circle of this drawing.`);
      if (o.arcMid === undefined) throw new ConstructionError(`${ctx}: "${id}" is already a full circle; "complete" lists arcs.`);
      if (o.style === 'hidden') throw new ConstructionError(`${ctx}: "${id}" is hidden.`);
    }
    ids = spec.complete;
  }
  if (spec && spec.closingCircle !== undefined && typeof spec.closingCircle !== 'boolean') {
    throw new ConstructionError(`${ctx}: "closingCircle" must be true or false.`);
  }
  const out = ids.map((id) => {
    const o = c.objects.get(id);
    // Carry on from the arc's end, clockwise as it was drawn, round to its start.
    return { id, cx: o.cx, cy: o.cy, r: o.r, start: o.arcMid - o.arcSweep / 2, sweep: o.arcSweep - 2 * Math.PI, style: o.style, closing: false };
  }).filter((f) => f.sweep < -1e-9);
  if (spec && spec.closingCircle) {
    const { vertex: V, from: F, to: T } = c.result;
    out.push({ id: 'closing', cx: V.x, cy: V.y, r: dist(V, T), start: Math.atan2(F.y - V.y, F.x - V.x), sweep: -2 * Math.PI, style: 'closing', closing: true });
  }
  return out;
}

function measure(entry, objects, pointRef) {
  const r = entry.result || {};
  const ctx = `Construction "${entry.id}", result`;
  const V = pointRef(r.vertex ?? 'O', ctx);
  const T = pointRef(r.to ?? 'Q', ctx);
  const F = r.from !== undefined ? pointRef(r.from, ctx) : { x: V.x, y: V.y + dist(V, T) };
  const angle = clockwiseAngle(F, V, T);
  const error = angle - GOLDEN_ANGLE;
  const rad = (Math.abs(error) * Math.PI) / 180;
  return {
    vertex: { x: V.x, y: V.y },
    from: { x: F.x, y: F.y },
    to: { x: T.x, y: T.y },
    fromId: r.from,
    toId: r.to ?? 'Q',
    vertexId: r.vertex ?? 'O',
    angle,
    error,
    errorArcsec: error * 3600,
    // Aim along the drawn ray instead of the true one: the distance d along the true ray at which the
    // drawn ray's point is 1 mm (0.001 m) to the side of it, d·tan(error) = 0.001. Measured along the true
    // ray, not along the drawn one (that would use sin); the two differ by about error²/2.
    oneMillimetreAt: rad > 0 ? 0.001 / Math.tan(rad) : Infinity,
  };
}

// ---------- number formatting (shared with the page) ----------

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const minus = (s) => String(s).replace(/-/g, '−');

/** 4 decimals, or a whole number when it is one. */
export function fmtNum(v, digits = 4) {
  if (Math.abs(v - Math.round(v)) < 1e-9) return minus(String(Math.round(v)));
  return minus(v.toFixed(digits));
}
export const fmtPoint = (p) => `(${fmtNum(p.x)}, ${fmtNum(p.y)})`;

/** e.g. −2.6 × 10⁻⁷ */
export function fmtSci(v, sig = 2) {
  if (v === 0) return '0';
  // Round first, so 9.97e-4 becomes 1.0 × 10⁻³ rather than 10.0 × 10⁻⁴.
  const [m, e] = Math.abs(v).toExponential(sig - 1).split('e');
  const exp = Number(e);
  if (exp >= -2 && exp <= 2) return minus((v >= 0 ? '+' : '') + v.toPrecision(sig));
  const mant = (v < 0 ? '-' : '') + m;
  const sup = String(exp).split('').map((c) => SUP[c]).join('');
  return minus(`${v >= 0 ? '+' : ''}${mant} × 10${sup}`);
}

/** Signed arcseconds to two significant figures, never in e-notation (toPrecision(2) writes 210 as 2.1e+2): −0.00093″, +210″, +1,800″. */
export function fmtArcsec(v) {
  const [m, e] = Math.abs(v).toExponential(1).split('e'); // round first, then choose the decimals
  const text = (Number(m) * 10 ** Number(e)).toLocaleString('en-US', { minimumFractionDigits: Math.max(0, 1 - Number(e)), maximumFractionDigits: Math.max(0, 1 - Number(e)) });
  return `${v < 0 ? '−' : '+'}${text}″`;
}

/** An unsigned size in degrees to four significant figures (22.5, 0.7031, 4.191 × 10⁻⁸). */
export function fmtSize(v) {
  return v >= 0.01 ? String(Number(v.toPrecision(4))) : fmtSci(v, 4).replace('+', '');
}

/**
 * How close an angle is to G, as a percentage: 100 × (1 − |error| / G).
 * Shows two significant figures of the shortfall, e.g. 99.9868% or 99.9999998%.
 */
export function fmtAccuracy(errorDeg) {
  const shortfall = (Math.abs(errorDeg) / GOLDEN_ANGLE) * 100;
  if (shortfall === 0) return '100%';
  const decimals = Math.min(12, Math.max(2, Math.ceil(-Math.log10(shortfall)) + 1));
  return `${(100 - shortfall).toFixed(decimals)}%`;
}

export function fmtDistance(m) {
  if (!Number.isFinite(m)) return '∞';
  if (m >= 1000) return `${(m / 1000).toLocaleString('en-US', { maximumFractionDigits: m >= 1e5 ? 0 : 1 })} km`;
  if (m >= 1) return `${m.toLocaleString('en-US', { maximumFractionDigits: 1 })} m`;
  return `${(m * 100).toLocaleString('en-US', { maximumFractionDigits: 1 })} cm`;
}

/** Fill {P}, {len:A,B}, {angle:A,V,B}, {result}, {error} placeholders in a caption. */
function fillText(text, objects, result, pointRef) {
  return text.replace(/\{([^{}]+)\}/g, (whole, key) => {
    try {
      if (key === 'result') return `${minus(result.angle.toFixed(7))}°`;
      if (key === 'error') return `${fmtSci(result.error)}°`;
      if (key.startsWith('len:')) {
        const [a, b] = key.slice(4).split(',').map((s) => pointRef(s.trim(), 'caption'));
        return fmtNum(dist(a, b));
      }
      if (key.startsWith('angle:')) {
        const [a, v, b] = key.slice(6).split(',').map((s) => pointRef(s.trim(), 'caption'));
        return `${minus(clockwiseAngle(a, v, b).toFixed(4))}°`;
      }
      const obj = objects.get(key);
      if (obj && obj.kind === 'point') return fmtPoint(obj);
    } catch { /* leave unknown placeholders as written */ }
    return whole;
  });
}
