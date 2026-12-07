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
        if (Array.isArray(o.at)) o.at = o.at.map((v) => v * k);
        if (typeof o.radius === 'number') o.radius *= k;
        if ('line' in o) { if (typeof o.x === 'number') o.x *= k; if (typeof o.y === 'number') o.y *= k; }
        return o;
      }),
    })),
  };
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
    if (Array.isArray(ref) && ref.length === 2 && ref.every(Number.isFinite)) return { x: ref[0], y: ref[1] };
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
        if (typeof spec.radius === 'number') r = spec.radius;
        else if (spec.through !== undefined) r = dist(c, pointRef(spec.through, ctx));
        else if (Array.isArray(spec.compass) && spec.compass.length === 2) {
          r = dist(pointRef(spec.compass[0], ctx), pointRef(spec.compass[1], ctx));
        } else throw new ConstructionError(`${ctx}: circle "${id}" needs "radius", "through" or "compass".`);
        if (!(r > 0)) throw new ConstructionError(`${ctx}: circle "${id}" has zero radius.`);
        return { ...base, cx: c.x, cy: c.y, r, arc: spec.arc || null };
      }
      case 'line': {
        if (typeof spec.x === 'number') return { ...base, x: spec.x, y: 0, dx: 0, dy: 1 };
        if (typeof spec.y === 'number') return { ...base, x: 0, y: spec.y, dx: 1, dy: 0 };
        if (Array.isArray(spec.through) && spec.through.length === 2 && typeof spec.through[0] !== 'number') {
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

  // Arcs may be centred on a point defined later in the same step, so resolve them last.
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
    // Aim along the drawn ray instead of the true one: how far until you are 1 mm off?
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
