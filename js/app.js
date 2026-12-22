// Nine Square: loads data/figure.json and draws it with the shared figure engine.
// Page layers (golden ruler, piece lengths, selection) sit on top of Figure without changing it:
// Figure.render is wrapped so they are redrawn on every pan and zoom.
import { buildConstruction, minus } from './geometry.js';
import { Figure } from './figure.js';
import { initCalipers } from './calipers.js';
import { printSheetHtml, printableSvg, standaloneSvg, copyText } from './print.js';
import { sheetText } from './text.js';
import { withExact } from './exact.js';

const NS = 'http://www.w3.org/2000/svg';
const errorBox = document.getElementById('data-errors');
function fail(msg) { errorBox.hidden = false; errorBox.textContent = msg; }

// Links that leave the page open in a new tab.
for (const a of document.querySelectorAll('a[href^="http"]')) { a.target = '_blank'; a.rel = 'noopener'; }

// Φ and φ box above the figure (D6): collapsed until opened; a link to #phi opens it.
const phiBody = document.getElementById('phi-body');
const phiBtn = document.getElementById('phi-toggle');
function setPhi(open) {
  phiBody.hidden = !open;
  phiBtn.setAttribute('aria-expanded', String(open));
  phiBtn.textContent = open ? 'Click to hide' : 'Click to expand';
}
phiBtn.addEventListener('click', () => setPhi(phiBody.hidden));
for (const a of document.querySelectorAll('a[href="#phi"]')) a.addEventListener('click', () => setPhi(true));
window.addEventListener('hashchange', () => { if (location.hash === '#phi') setPhi(true); });
if (location.hash === '#phi') setPhi(true);

function el(name, attrs, parent) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs || {})) if (v !== undefined && v !== null) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

const dec = (v) => minus(String(Number(v.toFixed(3))));
// "√2 φ ≈ 0.874 grid squares", or "1 grid square" when the exact value is already a plain number.
function amount(exact, decimal, unit) {
  const d = dec(decimal);
  const u = d === '1' ? unit.replace(/s(²?)$/, '$1') : unit;
  return exact === d ? `${d} ${u}` : `${exact} ≈ ${d} ${u}`;
}
const scrollMotion = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
const uniq = (xs) => xs.filter((x, i) => x && xs.indexOf(x) === i);
// #cut-b-on-ac, #aspect-tall: a cut's or aspect's id as it appears in a link.
const slug = (id) => id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const STEP_CLASS = { phi2: 'step-phi2', phi: 'step-phi', one: 'step-one' };
const SIDES = { n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0], nw: [-1, -1] };
const BAR = 16; // px, thickness of a ruler bar
const GAP = 3.85; // coordinate units from the axes to the ruler bars (just outside the grid)

async function main() {
  const res = await fetch('data/figure.json');
  if (!res.ok) throw new Error(`Could not load data/figure.json (${res.status}).`);
  const data = withExact(await res.json()); // every decimal is worked out from the exact text beside it
  const c = buildConstruction(data.construction);
  c.objects.get('O').spec = { labelAt: 'sw' }; // the engine's origin: its label sits off the diagonal and clear of K
  const svg = document.getElementById('figure');
  const fig = new Figure(svg, { readout: document.getElementById('readout') });
  const info = document.getElementById('info');

  const pts = new Map(data.points.map((p) => [p.id, p]));
  const hitPts = data.points.filter((p) => !p.shapeOnly); // shape-only points (N, P, Q, R, S, T) are drawn with a shape, not on the finished sheet
  const show = { labels: true, lengths: true, ruler: true, rects: true };
  let units = 'squares'; // I22: lengths in grid squares (the sheets' unit) or in coordinates (grid side 2); points are always coordinates
  const inCoords = () => units === 'coordinates';
  const recipe = data.construction.steps; // the draw items; a step may also name page layers: "layers": ["lengths"]
  const N = recipe.length;
  let step = null; // null: the finished sheet; 0…N-1: walking the recipe; N: completed
  // A page layer (lengths, ruler) is on when its switch is on and the recipe has reached it.
  const reached = (name) => step === null || step >= N || recipe.slice(0, step + 1).some((s) => (s.layers || []).includes(name));
  const layerOn = (name) => show[name] && reached(name);
  const pointShown = (id) => { const o = fig.c.objects.get(id); return !o || o.builtin || o.step < fig.shown; };
  let selected = null; // { kind: 'point' | 'piece', id }
  let hover = null;
  let cutNow = null; // index into data.cuts while a golden cut is lit on the figure
  let segNow = null; // id of a segment lit from the formulas table (one of data.pieces or data.lengths)
  let shapeNow = null; // index into data.sheet3.shapes while a sheet-3 shape is laid over the figure
  const segData = new Map([...data.pieces, ...data.lengths].map((q) => [q.id, q]));

  // Layers: ruler under the shapes, lengths and marks above them.
  const layer = (name) => el('g', { class: `layer-${name}` });
  const gRuler = layer('ruler');
  const gRects = layer('rects');
  const gLengths = layer('lengths');
  const gMarks = layer('marks');
  svg.insertBefore(gRuler, fig.layers.shapes);
  svg.insertBefore(gRects, fig.layers.shapes);
  svg.insertBefore(gLengths, fig.layers.points);
  svg.appendChild(gMarks);

  // The ruler sits outside the grid: make the fit leave room for it.
  const bounds0 = fig.bounds.bind(fig);
  fig.bounds = () => {
    const b = bounds0();
    if (show.ruler) { b.x0 = Math.min(b.x0, -GAP); b.y0 = Math.min(b.y0, -GAP); }
    return b;
  };

  // I8: the engine pads 46 px on every side, which wastes a quarter of a phone's width. The drawn extras
  // (ruler numbers on the left and bottom, its title on top, labels on the right) need less than that.
  fig.fit = (animate = false) => {
    const b = fig.bounds();
    const bw = Math.max(b.x1 - b.x0, 1);
    const bh = Math.max(b.y1 - b.y0, 1);
    const narrow = fig.size.w < 560;
    const [pl, pr, pt, pb] = show.ruler ? (narrow ? [44, 30, 30, 48] : [50, 40, 38, 52]) : [24, 30, 24, 24];
    const scale = Math.max(Math.min((fig.size.w - pl - pr) / bw, (fig.size.h - pt - pb) / bh), 0.05);
    fig.view = { cx: (b.x0 + b.x1) / 2 + (pr - pl) / (2 * scale), cy: (b.y0 + b.y1) / 2 + (pt - pb) / (2 * scale), scale };
    fig.userMoved = false;
    fig.render(animate);
  };

  const P = (id) => pts.get(id).at;

  // ----- the golden ruler (left and bottom edges) -----
  function segments() {
    const out = [];
    let a = -3;
    for (const s of data.ruler.steps) { const b = a + 2 * s.squares; out.push({ ...s, a, b }); a = b; }
    return out;
  }
  function drawRuler() {
    gRuler.replaceChildren();
    if (!layerOn('ruler')) return;
    const segs = segments();
    // I27: one description for the ruler instead of its 30 bits of text
    const g = el('g', { class: 'ruler', role: 'img', 'aria-label': `Golden ruler on the left and bottom edges: ${segs.map((s) => s.label).join(', ')} from −3 to 3, with marks at ${data.ruler.exact.join(', ')} (coordinates).` }, gRuler);
    for (const axis of ['y', 'x']) {
      const vertical = axis === 'y';
      for (const s of segs) {
        const [x0, y0] = vertical ? fig.px(-GAP, s.a) : fig.px(s.a, -GAP);
        const [x1, y1] = vertical ? fig.px(-GAP, s.b) : fig.px(s.b, -GAP);
        const r = el('rect', {
          class: `ruler-step ${STEP_CLASS[s.step]}`,
          x: vertical ? x0 - BAR / 2 : Math.min(x0, x1),
          y: vertical ? Math.min(y0, y1) : y0 - BAR / 2,
          width: vertical ? BAR : Math.abs(x1 - x0),
          height: vertical ? Math.abs(y1 - y0) : BAR,
        }, g);
        el('title', {}, r).textContent = `${s.label} step = ${dec(s.squares)} grid squares (${dec(2 * s.squares)} coordinate units)`;
        const m = [(x0 + x1) / 2, (y0 + y1) / 2];
        el('text', { class: 'ruler-label', x: m[0], y: m[1] + 4.5, 'text-anchor': 'middle' }, g).textContent = s.label;
      }
      data.ruler.levels.forEach((v, i) => {
        const [x, y] = vertical ? fig.px(-GAP, v) : fig.px(v, -GAP);
        const tick = vertical ? `M${x - BAR / 2 - 4} ${y}H${x - BAR / 2}` : `M${x} ${y + BAR / 2}V${y + BAR / 2 + 4}`;
        el('path', { class: 'ruler-tick', d: tick }, g);
        el('text', {
          class: 'ruler-num',
          x: vertical ? x - BAR / 2 - 8 : x,
          y: vertical ? y + 4 : y + BAR / 2 + 16,
          'text-anchor': vertical ? 'end' : 'middle',
        }, g).textContent = data.ruler.exact[i];
      });
    }
    const [lx, ly] = fig.px(-GAP, 3);
    const title = el('text', { class: 'ruler-title', x: lx, 'text-anchor': 'middle' }, g);
    for (const [k, word] of ['GOLDEN', 'RULER'].entries()) {
      el('tspan', { x: lx, y: ly - 24 + k * 12 }, title).textContent = word;
    }
    const [bx, by] = fig.px(0, -GAP);
    el('text', { class: 'ruler-title', x: bx, y: by + BAR / 2 + 32, 'text-anchor': 'middle' }, g).textContent = 'GOLDEN RULER';
  }

  // ----- sheet 1's shaded rectangles (I6): the 1 × φ golden rectangle and the 1 × φ² sliver -----
  const rectData = new Map(data.rects.map((q) => [q.id, q]));
  function drawRects() {
    gRects.replaceChildren();
    if (!layerOn('rects')) return;
    for (const q of data.rects) {
      const [x0, y0] = fig.px(...q.from); const [x1, y1] = fig.px(...q.to);
      const w = Math.abs(x1 - x0); const h = Math.abs(y1 - y0);
      const g = el('g', { class: `sheet-rect rect-${q.tone}` }, gRects);
      el('rect', { x: Math.min(x0, x1), y: Math.min(y0, y1), width: w, height: h }, g);
      const cx = (x0 + x1) / 2; const cy = (y0 + y1) / 2;
      const t = el('text', { class: 'rect-label', x: cx, 'text-anchor': 'middle', 'data-rect': q.id, tabindex: 0, role: 'img', 'aria-label': rectInfo(q).speak }, g);
      const sub = inCoords() && q.subCoordinates ? q.subCoordinates : q.sub; // I22: side lengths in the chosen unit
      const lines = (fig.size.w < 560 ? [sub] : [q.label, sub]).filter(Boolean); // I17: a narrow figure keeps the short line
      lines.forEach((ln, k) => { el('tspan', { x: cx, y: cy + 4 + (k - (lines.length - 1) / 2) * 15 }, t).textContent = ln; });
      t.dataset.box = [Math.min(x0, x1), Math.min(y0, y1), w, h].join(' ');
      t.addEventListener('focus', () => { selected = { kind: 'rect', id: q.id }; hover = null; drawMarks(); refreshInfo(); });
    }
  }
  // I19: on a small figure the point letters G, H and L and the length 1 on GH crowd the rectangle labels.
  // After everything is drawn, keep each label where it is clear of the other text: the center first, then a
  // tighter "1×φ²", then the lower and upper right of the rectangle; if nothing fits, the label is left out
  // (the info bar and the φ² beside the sliver still say it).
  function placeRectLabels() {
    const others = [...fig.layers.points.querySelectorAll('text'), ...gLengths.querySelectorAll('text')]
      .map((n) => n.getBBox()).filter((b) => b.width > 0);
    const clear = (b) => others.every((o) => b.x + b.width + 2 < o.x || o.x + o.width + 2 < b.x || b.y + b.height + 1 < o.y || o.y + o.height + 1 < b.y);
    for (const t of gRects.querySelectorAll('.rect-label')) {
      const [bx, by, bw, bh] = t.dataset.box.split(' ').map(Number);
      const spans = [...t.querySelectorAll('tspan')];
      const text = spans.map((s) => s.textContent);
      const y0 = spans.map((s) => Number(s.getAttribute('y')));
      const fits = (b) => b.x >= bx - 1 && b.x + b.width <= bx + bw + 1 && b.y >= by - 2 && b.y + b.height <= by + bh + 2;
      const tries = [[0, 0, false], [0, 0, true], [0.22, 0.24, true], [0.22, -0.24, true], [0.28, 0, true], [0.28, 0.24, true]];
      let ok = false;
      for (const [fx, fy, tight] of tries) {
        spans.forEach((s, k) => {
          s.textContent = tight ? text[k].replace(/\s*×\s*/g, '×') : text[k];
          s.setAttribute('x', bx + bw / 2 + fx * bw);
          s.setAttribute('y', y0[k] + fy * bh);
        });
        const b = t.getBBox();
        if (b.width === 0 || (clear(b) && fits(b))) { ok = true; break; }
      }
      if (!ok) spans.forEach((s, k) => { s.textContent = text[k]; s.setAttribute('x', bx + bw / 2); s.setAttribute('y', y0[k]); });
      t.style.display = ok ? '' : 'none';
    }
  }
  function rectInfo(q) {
    const sub = inCoords() && q.subCoordinates ? q.subCoordinates : q.sub; // the same unit as the label on the figure
    const t = q.label ? `${q.label} ${sub}` : sub;
    return { title: t, html: q.info, speak: `${t}: ${q.info}` };
  }

  // ----- sheet 3 shapes laid over the figure (drawn in the marks layer) -----
  const px = (q) => fig.px(...(typeof q === 'string' ? P(q) : q));
  function drawShape() {
    if (shapeNow === null) return;
    const sh = data.sheet3.shapes[shapeNow];
    const g = el('g', { class: 'shape-layer' }, gMarks);
    const unit = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
    for (const it of sh.draw) {
      const faint = it.faint ? ' faint' : '';
      if (it.kind === 'rect') {
        const [x0, y0] = px(it.from); const [x1, y1] = px(it.to);
        el('rect', { x: Math.min(x0, x1), y: Math.min(y0, y1), width: Math.abs(x1 - x0), height: Math.abs(y1 - y0), class: `sh sh-${it.role}${faint}` }, g);
      } else if (it.kind === 'poly') {
        el('path', { d: `M${it.points.map((q) => px(q).join(' ')).join('L')}Z`, class: `sh sh-${it.role}${faint}` }, g);
      } else if (it.kind === 'line') {
        const [x0, y0] = px(it.from); const [x1, y1] = px(it.to);
        el('path', { d: `M${x0} ${y0}L${x1} ${y1}`, class: `sh-line sh-${it.role}` }, g);
      } else if (it.kind === 'arc') { // counter-clockwise from a0 to a1 degrees, sampled in coordinates
        const pts = [];
        for (let k = 0; k <= 40; k++) {
          const a = (it.a0 + (it.a1 - it.a0) * k / 40) * Math.PI / 180;
          pts.push(px([it.center[0] + it.r * Math.cos(a), it.center[1] + it.r * Math.sin(a)]).join(' '));
        }
        el('path', { d: `M${pts.join('L')}`, class: `sh-line sh-${it.role}` }, g);
      } else if (it.kind === 'right') { // right-angle square at a vertex; a and b are directions along the two legs
        const o = px(it.at);
        const ua = unit(o, px([it.at[0] + it.a[0], it.at[1] + it.a[1]])); const ub = unit(o, px([it.at[0] + it.b[0], it.at[1] + it.b[1]]));
        const k = 9;
        el('path', { d: `M${o[0] + ua[0] * k} ${o[1] + ua[1] * k}l${ub[0] * k} ${ub[1] * k}l${-ua[0] * k} ${-ua[1] * k}`, class: 'sh-right' }, g);
      } else if (it.kind === 'dot') {
        const [x, y] = px(it.at);
        el('circle', { cx: x, cy: y, r: it.big ? 5 : 4, class: 'sh-dot' }, g);
      } else if (it.kind === 'label') {
        const [x, y] = px(it.at);
        const [ox, oy] = SIDES[it.side] || [0, 0];
        el('text', { x: x + ox * 11, y: y + oy * 11 + 5, 'text-anchor': ox > 0 ? 'start' : ox < 0 ? 'end' : 'middle', class: `sh-label ${it.cls || ''}` }, g).textContent = it.text;
      }
    }
  }

  // ----- piece lengths -----
  function drawLengths() {
    gLengths.replaceChildren();
    if (!layerOn('lengths')) return;
    for (const p of data.pieces) {
      const [x0, y0] = fig.px(...P(p.from));
      const [x1, y1] = fig.px(...P(p.to));
      const [ox, oy] = SIDES[p.labelAt] || SIDES.n;
      const t = el('text', {
        class: `piece-label ${STEP_CLASS[p.step]}`,
        x: (x0 + x1) / 2 + ox * 12 + (p.labelDx || 0),
        y: (y0 + y1) / 2 + oy * 12 + 5 + (p.labelDy || 0), // labelDx, labelDy: optional nudges in px (EF sits outside the grid edge, I5)
        'text-anchor': ox > 0 ? 'start' : ox < 0 ? 'end' : 'middle',
        'data-piece': p.id,
        tabindex: 0,
        role: 'img',
        'aria-label': infoText({ kind: 'piece', id: p.id }).speak,
      }, gLengths);
      t.textContent = inCoords() ? p.labelCoordinates : p.label;
      t.addEventListener('focus', () => { selected = { kind: 'piece', id: p.id }; hover = null; drawMarks(); refreshInfo(); });
    }
  }

  // ----- selection marks and the info card -----
  // A lit golden cut: the whole segment faint, the long part gold, the short part teal, a ring on the cut point.
  const TOK = /[A-Z]/g; // a segment is named by two point letters, e.g. AB
  function cutShapes(ct) {
    if (ct.shapes) return { shapes: ct.shapes, whole: ct.whole, at: ct.at };
    const seg = (name, role) => { const [a, b] = name.match(TOK); return { role, kind: 'segment', from: P(a), to: P(b) }; };
    const [a, b] = ct.segment.match(TOK);
    return { shapes: [seg(ct.long, 'long'), seg(ct.short, 'short')], whole: { from: P(a), to: P(b) }, at: P(ct.point) };
  }
  function drawCut() {
    if (cutNow === null) return;
    const ct = data.cuts[cutNow];
    const { shapes, whole, at } = cutShapes(ct);
    const g = el('g', { class: 'cut-layer' }, gMarks);
    const line = (f, t, cls) => { const [x0, y0] = fig.px(...f); const [x1, y1] = fig.px(...t); el('path', { d: `M${x0} ${y0}L${x1} ${y1}`, class: cls }, g); };
    if (whole) line(whole.from, whole.to, 'cut-whole');
    for (const sh of shapes) {
      if (sh.kind === 'rect') {
        const [x0, y0] = fig.px(...sh.from); const [x1, y1] = fig.px(...sh.to);
        el('rect', { x: Math.min(x0, x1), y: Math.min(y0, y1), width: Math.abs(x1 - x0), height: Math.abs(y1 - y0), class: `cut-rect cut-${sh.role}` }, g);
      } else line(sh.from, sh.to, `cut-part cut-${sh.role}`);
    }
    if (at) {
      const [x, y] = fig.px(...at);
      el('circle', { cx: x, cy: y, r: 9, class: 'cut-ring' }, g);
      if (ct.atLabel) el('text', { x, y: y - 16, class: 'cut-at', 'text-anchor': 'middle' }, g).textContent = ct.atLabel;
    }
  }

  // A segment picked in the formulas table: gold halo with the segment itself on top.
  function drawSeg() {
    if (segNow === null) return;
    const [a, b] = segNow.match(TOK);
    const [x0, y0] = fig.px(...P(a)); const [x1, y1] = fig.px(...P(b));
    const g = el('g', { class: 'cut-layer' }, gMarks);
    el('path', { d: `M${x0} ${y0}L${x1} ${y1}`, class: 'cut-whole' }, g);
    el('path', { d: `M${x0} ${y0}L${x1} ${y1}`, class: 'cut-part cut-long' }, g);
  }

  function drawMarks() {
    gMarks.replaceChildren();
    svg.classList.toggle('shape-lit', shapeNow !== null); // a laid-over shape hides sheet 1's rectangle labels
    drawCut();
    drawSeg();
    drawShape();
    const mark = (m, cls) => {
      if (!m) return;
      if (m.kind === 'point') {
        const [x, y] = fig.px(...P(m.id));
        el('circle', { cx: x, cy: y, r: 10, class: cls }, gMarks);
      } else if (m.kind === 'rect') {
        const q = rectData.get(m.id);
        const [x0, y0] = fig.px(...q.from); const [x1, y1] = fig.px(...q.to);
        el('rect', { x: Math.min(x0, x1), y: Math.min(y0, y1), width: Math.abs(x1 - x0), height: Math.abs(y1 - y0), class: `${cls} rect-mark` }, gMarks);
      } else {
        const p = data.pieces.find((q) => q.id === m.id);
        const [x0, y0] = fig.px(...P(p.from));
        const [x1, y1] = fig.px(...P(p.to));
        el('path', { d: `M${x0} ${y0}L${x1} ${y1}`, class: `${cls} piece-mark` }, gMarks);
      }
    };
    mark(selected, 'mark selected');
    for (const o of document.querySelectorAll('#points-body [data-point]')) o.setAttribute('aria-pressed', String(selected?.kind === 'point' && selected.id === o.dataset.point));
    if (hover && !(selected && hover.kind === selected.kind && hover.id === selected.id)) mark(hover, 'mark hover');
  }

  function infoText(m) {
    if (!m) return null;
    if (m.kind === 'point') {
      const p = pts.get(m.id);
      const note = p.note ? ` ${p.note}` : '';
      const ex = `(${p.exact.join(', ')})`;
      const de = `(${p.at.map(dec).join(', ')})`;
      return {
        title: p.id,
        html: `${ex === de ? ex : `${ex} ≈ ${de}`} in coordinates (grid side 2).${note}`,
        speak: `${p.id}: ${ex === de ? ex : `${ex}, about ${de}`} in coordinates.`,
      };
    }
    if (m.kind === 'rect') return rectInfo(rectData.get(m.id));
    return segInfo(segData.get(m.id));
  }
  // A piece or a sheet-2 segment, in the chosen unit first: the sheet label in grid squares, the length in coordinates.
  function segInfo(q) {
    const step = q.step ? ` Ruler step ${data.ruler.steps.find((s) => s.step === q.step).label}.` : '';
    const sq = amount(uniq([q.label, q.lengthSquares.exact]).join(' = '), q.lengthSquares.decimal, 'grid squares');
    const co = amount(uniq([q.labelCoordinates, q.lengthCoordinates.exact]).join(' = '), q.lengthCoordinates.decimal, 'coordinate units');
    const html = inCoords() ? `${co} (side 2); ${sq} on the sheet.${step}` : `${sq}; ${co} (side 2).${step}`;
    return { title: q.id, html, speak: `${q.id}: ${html}` };
  }

  function refreshInfo() {
    const m = hover || selected;
    const t = infoText(m) || (segNow !== null ? segInfo(segData.get(segNow)) : null) || (cutNow !== null ? cutInfo(data.cuts[cutNow]) : null) || (shapeNow !== null ? shapeInfo(data.sheet3.shapes[shapeNow]) : null);
    info.replaceChildren();
    if (!t) { info.textContent = 'Hover, tap or Tab to a point; hover or tap a piece or its length.'; info.classList.add('muted'); return; }
    info.classList.remove('muted');
    const b = document.createElement('strong'); b.textContent = t.title;
    info.append(b, ' ', t.html);
  }
  function setHover(m) {
    if (JSON.stringify(m) === JSON.stringify(hover)) return;
    hover = m;
    drawMarks();
    refreshInfo();
  }

  // ----- hit testing in pixels (points win over pieces) -----
  function distToSeg(px, py, x0, y0, x1, y1) {
    const dx = x1 - x0; const dy = y1 - y0;
    const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy));
  }
  function hit(e) {
    const r = svg.getBoundingClientRect();
    const mx = e.clientX - r.left; const my = e.clientY - r.top;
    const reach = e.pointerType === 'touch' ? 22 : 14;
    let best = null; let bd = reach;
    for (const p of hitPts) {
      if (!pointShown(p.id)) continue;
      const [x, y] = fig.px(...p.at);
      const d = Math.hypot(mx - x, my - y);
      if (d < bd) { bd = d; best = { kind: 'point', id: p.id }; }
    }
    if (best) return best;
    if (!reached('lengths')) return layerOn('rects') ? hitRect(mx, my) : null; // the pieces are not colored yet
    bd = reach / 1.6;
    for (const q of data.pieces) {
      const [x0, y0] = fig.px(...P(q.from));
      const [x1, y1] = fig.px(...P(q.to));
      const d = distToSeg(mx, my, x0, y0, x1, y1);
      if (d < bd) { bd = d; best = { kind: 'piece', id: q.id }; }
    }
    for (const t of gLengths.querySelectorAll('text')) {
      const b = t.getBBox();
      if (mx >= b.x - 4 && mx <= b.x + b.width + 4 && my >= b.y - 4 && my <= b.y + b.height + 4) best = { kind: 'piece', id: t.dataset.piece };
    }
    return best || (layerOn('rects') ? hitRect(mx, my) : null);
  }
  function hitRect(mx, my) { // the shaded rectangles of sheet 1; points and pieces win over them
    for (const q of data.rects) {
      const [x0, y0] = fig.px(...q.from); const [x1, y1] = fig.px(...q.to);
      if (mx >= Math.min(x0, x1) && mx <= Math.max(x0, x1) && my >= Math.min(y0, y1) && my <= Math.max(y0, y1)) return { kind: 'rect', id: q.id };
    }
    return null;
  }
  let down = null;
  svg.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  svg.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' && !svg.classList.contains('is-dragging')) setHover(hit(e)); });
  svg.addEventListener('pointerleave', () => setHover(null));
  svg.addEventListener('click', (e) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return; // it was a drag
    selected = hit(e);
    hover = null;
    drawMarks();
    refreshInfo();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (selected || hover)) { selected = null; hover = null; drawMarks(); refreshInfo(); }
  });

  // Keyboard: every drawn point can take focus.
  function tagPoints() {
    for (const g of fig.layers.points.querySelectorAll('g.point')) {
      const id = g.querySelector('title')?.textContent.split(' = ')[0];
      if (!id || !pts.has(id)) continue;
      const t = infoText({ kind: 'point', id });
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'img');
      g.setAttribute('aria-label', t.speak);
      g.dataset.id = id;
      g.addEventListener('focus', () => { selected = { kind: 'point', id }; hover = null; drawMarks(); refreshInfo(); });
    }
  }

  // ----- redraw the page layers after every Figure render -----
  const render0 = fig.render.bind(fig);
  fig.render = (animate) => {
    render0(animate);
    drawRuler();
    drawRects();
    drawLengths();
    drawMarks();
    tagPoints();
    svg.classList.toggle('hide-labels', !show.labels);
    svg.classList.toggle('narrow', fig.size.w < 560);
    placeRectLabels();
  };
  // ----- export (S11): print sheets and Copy SVG -----
  // The figure is redrawn at a fixed size as the finished sheet (every recipe step, nothing selected), copied, then put back.
  function asFinishedSheet(w, h, fn) {
    const keep = { step, selected, hover, cutNow, segNow, shapeNow, units, shown: fig.shown, completed: fig.completed, size: fig.size, view: fig.view, moved: fig.userMoved, vb: svg.getAttribute('viewBox') };
    step = null; selected = null; hover = null; cutNow = null; segNow = null; shapeNow = null; units = 'squares'; // the sheets are in grid squares
    fig.size = { w, h };
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    fig.show(N, false, false);
    fig.fit(false);
    try { return fn(); } finally {
      ({ step, selected, hover, cutNow, segNow, shapeNow, units } = keep);
      fig.size = keep.size; fig.view = keep.view; fig.userMoved = keep.moved;
      svg.setAttribute('viewBox', keep.vb);
      fig.show(keep.shown, keep.completed, false);
    }
  }
  const exportStatus = document.getElementById('export-status');
  let statusTimer;
  const say = (text) => { exportStatus.textContent = text; clearTimeout(statusTimer); statusTimer = setTimeout(() => { exportStatus.textContent = ''; }, 4000); };
  function buildPrintSheet() {
    const figureSvg = asFinishedSheet(1000, 640, () => printableSvg(svg));
    document.getElementById('print-sheet').innerHTML = printSheetHtml(data, {
      figureSvg, steps: c.steps.map((q) => q.caption), url: location.origin + location.pathname,
    });
  }
  window.addEventListener('beforeprint', buildPrintSheet); // Ctrl+P and the browser's menu use the same sheets
  document.getElementById('export-print').addEventListener('click', () => { buildPrintSheet(); window.print(); });
  document.getElementById('export-svg').addEventListener('click', async () => {
    const markup = asFinishedSheet(1000, 640, () => standaloneSvg(svg, {
      background: getComputedStyle(document.body).backgroundColor,
      title: 'The circle x² + y² = 10 over a 3×3 grid, with the golden ruler (Nine Square, Giacomo Aureo)',
    }));
    say(await copyText(markup) ? 'SVG copied.' : 'Could not copy. Your browser blocked the clipboard.');
  });
  // I26: every exact length and ratio as Markdown, for checking offline.
  document.getElementById('export-text').addEventListener('click', () => {
    const blob = new Blob([sheetText(data, { url: location.origin + location.pathname, steps: c.steps.map((q) => q.caption) })], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'nine-square.md';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    say('Text file downloaded (nine-square.md).');
  });

  fig.drawAngle = () => {}; // this sheet measures lengths, not an angle: Completed shows no wedge
  fig.set(c);

  // ----- tabs: the recipe, golden cuts, formulas and shapes share the panel beside the figure -----
  const TABS = ['recipe', 'cuts', 'shapes', 'formulas'];
  const tabEls = Object.fromEntries(TABS.map((n) => [n, document.getElementById(`tab-${n}`)]));
  let tab = 'recipe';
  // The Shapes panel keeps its ids (#shapes, data sheet3.shapes) but is shown as Aspects: its links read #aspects, #aspect-tall.
  const tabHash = (n) => `#${n === 'shapes' ? 'aspects' : n}`;
  function showTab(name, { focus = false } = {}) {
    tab = name;
    for (const n of TABS) {
      const on = n === name;
      tabEls[n].setAttribute('aria-selected', String(on));
      tabEls[n].tabIndex = on ? 0 : -1;
      document.getElementById(n).hidden = !on;
    }
    if (focus) tabEls[name].focus();
  }
  // Picking a tab: the player stops (its next step would switch back), and the link in the address bar follows.
  function pickTab(n, opts) {
    if (n !== 'recipe') stopPlay();
    showTab(n, opts);
    setHash(n === 'cuts' && cutNow !== null ? `#cut-${slug(data.cuts[cutNow].id)}`
      : n === 'shapes' && shapeNow !== null ? `#aspect-${slug(data.sheet3.shapes[shapeNow].id)}`
        : n === 'recipe' ? hashFor(step) : tabHash(n));
  }
  for (const n of TABS) {
    tabEls[n].addEventListener('click', () => pickTab(n));
    tabEls[n].addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault(); e.stopPropagation(); // the step player also listens for the arrow keys
      const i = e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : (TABS.indexOf(n) + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
      pickTab(TABS[i], { focus: true });
    });
  }

  // ----- the step player (same ids, classes and function names as golden-angle) -----
  const panel = document.getElementById('recipe');
  const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const PLAY_MS = 3000;
  const PLAY_LABEL = '<span aria-hidden="true">▶</span> Play';
  const PAUSE_LABEL = '<span aria-hidden="true">❚❚</span> Pause';
  const baseLabel = svg.getAttribute('aria-label');
  const playing = { on: false, timer: null };
  const hashFor = (i) => (i === null ? '#recipe' : i >= N ? '#recipe-done' : `#recipe-${i + 1}`);
  const setHash = (h) => history.replaceState(null, '', location.pathname + location.search + h);

  function stopPlay() {
    playing.on = false;
    clearTimeout(playing.timer);
    const b = document.getElementById('play');
    if (b) { b.setAttribute('aria-pressed', 'false'); b.innerHTML = PLAY_LABEL; }
  }
  function schedule() {
    clearTimeout(playing.timer);
    playing.timer = setTimeout(() => {
      if (!playing.on) return;
      const a = document.activeElement;
      goStep(step + 1, { auto: true, focus: false });
      // focus stays where the reader put it (a switch, a zoom button); if the step rebuilt it, it goes to the player
      if (!a || a === document.body || !a.isConnected) document.getElementById(playing.on ? 'play' : 'done')?.focus({ preventScroll: true });
    }, PLAY_MS);
  }
  function startPlay() {
    playing.on = true;
    if (step === null || step >= N) goStep(0, { auto: true }); else schedule();
    const b = document.getElementById('play');
    if (b) { b.setAttribute('aria-pressed', 'true'); b.innerHTML = PAUSE_LABEL; b.focus({ preventScroll: true }); }
  }
  const togglePlay = () => (playing.on ? stopPlay() : startPlay());

  function showOverview(animate = false, { hash = true } = {}) {
    stopPlay();
    step = null;
    selected = null; hover = null;
    fig.show(N, false, animate);
    svg.setAttribute('aria-label', baseLabel);
    if (hash) history.replaceState(null, '', location.pathname + location.search + '#recipe');
    panel.innerHTML = `
      <h3 id="recipe-title">Recipe</h3>
      <p class="step-text">Rebuild the sheet in ${N} steps, then see it completed: grid, circle, diagonal, chord, the points on x = −1, the colored pieces and the golden ruler.</p>
      <div class="step-nav"><button type="button" class="primary" id="start-steps">See steps to construct <span aria-hidden="true">→</span></button></div>`;
    document.getElementById('start-steps').addEventListener('click', () => goStep(0));
    refreshInfo();
  }

  // After a step change, keep the steps and the Back / Next buttons on screen with the least scrolling. On a narrow
  // screen the figure is sticky on top, so the steps go just under it.
  function keepStepInView() {
    const r = panel.getBoundingClientRect();
    const narrow = matchMedia('(max-width: 820px)').matches;
    const under = narrow ? document.querySelector('.stage').getBoundingClientRect().bottom + 4 : 60;
    if (r.top < under) window.scrollBy({ top: r.top - under, behavior: 'instant' });
    else if (r.bottom > innerHeight) window.scrollBy({ top: Math.min(r.bottom - innerHeight + 8, r.top - under), behavior: 'instant' });
  }
  function goStep(i, { auto = false, focus = true, hash = true } = {}) {
    if (!auto) stopPlay();
    i = Math.max(0, Math.min(i, N));
    if (tab !== 'recipe') showTab('recipe');
    if (i === step) return;
    const forward = step === null || i > step;
    step = i;
    selected = null; hover = null;
    if (cutNow !== null || segNow !== null || shapeNow !== null) { cutNow = null; segNow = null; shapeNow = null; renderCuts(); syncFormulas(); renderShapes(); }
    const done = i === N;
    fig.show(done ? N : i + 1, done, forward);
    if (hash) history.replaceState(null, '', location.pathname + location.search + hashFor(i));
    const dots = recipe.map((_, k) => `<button type="button" class="dot${k < i ? ' past' : ''}${k === i ? ' now' : ''}" data-step="${k}" aria-label="Step ${k + 1}"${k === i ? ' aria-current="step"' : ''}></button>`).join('')
      + `<button type="button" class="dot end${done ? ' now' : ''}" data-step="${N}" aria-label="Completed"${done ? ' aria-current="step"' : ''}></button>`;
    if (!done) {
      svg.setAttribute('aria-label', `Step ${i + 1} of ${N}: ${c.steps[i].caption}`);
      panel.innerHTML = `
        <h3 id="recipe-title">Recipe</h3>
        <p class="eyebrow">Step ${i + 1} of ${N}</p>
        <p class="step-text" aria-live="polite">${esc(c.steps[i].caption)}</p>
        <div class="dots">${dots}</div>
        <div class="step-nav">
          <button type="button" class="secondary" id="back" ${i === 0 ? 'disabled' : ''}><span aria-hidden="true">←</span> Back</button>
          <button type="button" class="primary" id="next">${i === N - 1 ? 'Complete' : 'Next'} <span aria-hidden="true">→</span></button>
          <button type="button" class="secondary play" id="play" aria-pressed="false">${PLAY_LABEL}</button>
        </div>
        <button type="button" class="link" id="exit">Show the finished sheet</button>
        <p class="hint">Tip: use the ← → keys; P plays or pauses; Esc shows the finished sheet.</p>`;
      document.getElementById('next').addEventListener('click', () => goStep(i + 1));
      document.getElementById('back').addEventListener('click', () => goStep(i - 1));
      document.getElementById('exit').addEventListener('click', () => showOverview());
      document.getElementById('play').addEventListener('click', togglePlay);
      if (playing.on) { const b = document.getElementById('play'); b.setAttribute('aria-pressed', 'true'); b.innerHTML = PAUSE_LABEL; schedule(); if (focus) b.focus({ preventScroll: true }); }
      else if (focus) document.getElementById('next').focus({ preventScroll: true });
    } else {
      stopPlay();
      svg.setAttribute('aria-label', `${baseLabel}: completed.`);
      panel.innerHTML = `
        <h3 id="recipe-title">Recipe</h3>
        <p class="completed" aria-live="polite"><span class="check" aria-hidden="true">✓</span> Completed</p>
        <p class="step-text">${esc(c.completed || '')}</p>
        <div class="dots">${dots}</div>
        <div class="step-nav">
          <button type="button" class="secondary" id="back"><span aria-hidden="true">←</span> Back</button>
          <button type="button" class="secondary" id="replay">Replay</button>
          <button type="button" class="primary" id="done">Done</button>
          <button type="button" class="secondary play" id="play" aria-pressed="false">${PLAY_LABEL}</button>
        </div>`;
      document.getElementById('play').addEventListener('click', () => { step = null; startPlay(); });
      document.getElementById('back').addEventListener('click', () => goStep(N - 1));
      document.getElementById('replay').addEventListener('click', () => { step = null; goStep(0); });
      document.getElementById('done').addEventListener('click', () => showOverview());
      if (focus) document.getElementById('done').focus({ preventScroll: true });
    }
    panel.querySelectorAll('.dots .dot').forEach((b) => b.addEventListener('click', () => goStep(Number(b.dataset.step))));
    refreshInfo();
    if (focus && !auto) keepStepInView();
  }

  document.addEventListener('keydown', (e) => {
    if (step === null || tab !== 'recipe' || e.target.closest('input, textarea, select')) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return; // Alt+← is the browser's Back
    // P also works with focus on Next, Play or a dot (goStep focuses Next), as the hint says.
    if (e.key === 'ArrowRight') { e.preventDefault(); goStep(step + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); goStep(step - 1); }
    if (e.key === 'Escape') showOverview();
    if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (step >= N) step = null;
      togglePlay();
    }
  });

  // #recipe-4 is step 4; #recipe-done is Completed; #recipe is the finished sheet.
  function fromHash(initial) {
    const lit = /^#(cut|shape|aspect)-([a-z0-9-]+)$/.exec(location.hash.toLowerCase());
    if (lit) { // I23: #cut-b-on-ac lights one golden cut, #aspect-tall (or the older #shape-tall) lays one aspect over the figure
      const k = lit[1] === 'cut' ? data.cuts.findIndex((ct) => slug(ct.id) === lit[2]) : sh3.shapes.findIndex((sh) => slug(sh.id) === lit[2]);
      if (k >= 0) {
        if (lit[1] === 'cut') { if (k !== cutNow) selectCut(k, { hash: false }); } else if (k !== shapeNow) selectShape(k, { hash: false });
        document.querySelector('.explorer-layout').scrollIntoView({ block: 'start' });
        return;
      }
    }
    if (location.hash === '#formulas') { showTab('formulas'); if (!initial) document.querySelector('.explorer-layout').scrollIntoView({ block: 'start' }); return; }
    if (location.hash === '#aspects' || location.hash === '#shapes') { showTab('shapes'); if (!initial) document.querySelector('.explorer-layout').scrollIntoView({ block: 'start' }); return; }
    if (location.hash === '#cuts') { showTab('cuts'); if (!initial) document.querySelector('.explorer-layout').scrollIntoView({ block: 'start' }); return; }
    const m = /^#recipe-(\d+|done)$/.exec(location.hash);
    if (m) {
      const i = m[1] === 'done' ? N : Number(m[1]) - 1;
      if (i >= 0 && i <= N) { goStep(i, { focus: false, hash: false }); if (!initial) panel.scrollIntoView({ block: 'nearest' }); return; }
    }
    if (!initial && location.hash === '#recipe') { showTab('recipe'); if (step !== null) showOverview(false, { hash: false }); }
  }
  window.addEventListener('hashchange', () => fromHash(false));
  showOverview(false, { hash: false });

  // ----- golden cuts explorer: pick a row, see its cut on the figure and the ratio worked out -----
  const cutsBox = document.getElementById('cuts-body');
  const PHI = (1 + Math.sqrt(5)) / 2; // Φ, computed
  // A cut's parts in the chosen unit (I22). The data gives them in grid squares; a part that is a piece or a
  // sheet-2 segment also has its coordinate length, and the axis and area rows scale by 2 (lengths) or 4 (areas).
  const segOf = new Map([...data.pieces, ...data.lengths].map((q) => [q.id, q]));
  function cutLen(ct, which) {
    const q = segOf.get(ct[which]);
    if (!inCoords()) return q ? q.lengthSquares : ct[`${which}Value`];
    if (q) return q.lengthCoordinates;
    const v = ct[`${which}Value`]; const k = ct.unit.endsWith('²') ? 4 : 2;
    return { exact: /^\d+$/.test(v.exact) ? String(k * Number(v.exact)) : `${k}${v.exact}`, decimal: k * v.decimal };
  }
  const cutUnit = (ct) => (inCoords() ? ct.unit.replace('grid squares', 'coordinate units') : ct.unit);
  // One line for the info bar under the figure, so a lit cut can be read without scrolling to its card.
  function cutInfo(ct) {
    const L = cutLen(ct, 'long'); const S = cutLen(ct, 'short');
    return { title: ct.id, html: `${ct.long}: ${dec(L.decimal)}; ${ct.short}: ${dec(S.decimal)} ${cutUnit(ct)}. Long ÷ short = ${dec(L.decimal / S.decimal)} = Φ.` };
  }
  function cutDetail(ct) {
    const L = cutLen(ct, 'long'); const S = cutLen(ct, 'short');
    const ratio = L.decimal / S.decimal;
    const isArea = ct.unit !== 'grid squares';
    const part = (name, v) => `${esc(name)} = ${esc(v.exact)} ≈ ${dec(v.decimal)}`;
    return `
      <h3 id="cut-title">${esc(ct.id)}</h3>
      <p class="cut-statement num">${esc(ct.statement)} <span class="muted">(${esc(ct.ratio)})</span></p>
      <dl class="cut-facts">
        <dt>Where</dt><dd>${esc(ct.point)} cuts ${esc(ct.segment)}.</dd>
        <dt>Long</dt><dd class="num">${part(ct.long, L)} ${esc(cutUnit(ct))}</dd>
        <dt>Short</dt><dd class="num">${part(ct.short, S)} ${esc(cutUnit(ct))}</dd>
        <dt>Exactly</dt><dd class="num">${esc(ct.work)}${inCoords() ? ' <span class="muted">(in grid squares; the ratio has no unit)</span>' : ''}</dd>
        <dt>Decimals</dt><dd class="num">${dec(L.decimal)} ÷ ${dec(S.decimal)} = ${dec(ratio)}, and Φ = (1 + √5) ÷ 2 = ${dec(PHI)}.</dd>
      </dl>
      ${isArea ? '<p class="muted small">Areas: the rectangle below the chord y = √5 (from y = 1) is 1 × φ grid squares, the sliver from the chord up to y = 3 is 1 × φ².</p>' : ''}`;
  }
  function renderCuts() {
    const list = data.cuts.map((ct, k) => `<li><button type="button" class="cut-row" data-cut="${k}" aria-pressed="${k === cutNow}"><span class="cut-name">${esc(ct.id)}</span><span class="cut-eq num">${esc(ct.statement)}</span></button></li>`).join('');
    cutsBox.innerHTML = `
      <div id="cut-detail" class="cut-detail" aria-live="polite">${cutNow === null
        ? '<p class="muted">Pick a row. Its segment and cut point light up on the figure, with long ÷ short worked out here.</p>'
        : cutDetail(data.cuts[cutNow])}</div>
      <ul class="cut-list">${list}</ul>
      ${cutNow === null ? '' : '<button type="button" class="link" id="cut-clear">Clear the highlight</button>'}`;
    cutsBox.querySelectorAll('.cut-row').forEach((b) => b.addEventListener('click', () => selectCut(Number(b.dataset.cut))));
    document.getElementById('cut-clear')?.addEventListener('click', () => selectCut(null));
  }
  function showLit() { // keep the figure in view after a row is picked
    const r = svg.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) svg.scrollIntoView({ block: 'nearest', behavior: scrollMotion() });
  }
  // stay: true lights the cut but keeps the current tab (the formulas list links here).
  function selectCut(k, { stay = false, hash = true } = {}) {
    k = k === cutNow ? null : k;
    if (k !== null && step !== null) showOverview(false); // cuts are shown on the finished sheet
    cutNow = k; segNow = null; shapeNow = null;
    if (!stay) showTab('cuts');
    if (hash) setHash(k === null ? tabHash(tab) : `#cut-${slug(data.cuts[k].id)}`);
    selected = null; hover = null;
    drawMarks(); refreshInfo(); renderCuts(); syncFormulas(); renderShapes();
    if (k !== null) {
      showLit();
      if (!stay) cutsBox.querySelector(`.cut-row[data-cut="${k}"]`)?.focus({ preventScroll: true });
    }
  }
  function selectSeg(id) {
    id = id === segNow ? null : id;
    if (id !== null && step !== null) showOverview(false);
    if (cutNow !== null || shapeNow !== null) setHash(tabHash(tab));
    segNow = id; cutNow = null; shapeNow = null;
    selected = null; hover = null;
    drawMarks(); refreshInfo(); renderCuts(); syncFormulas(); renderShapes();
    if (id !== null) showLit();
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || step !== null) return;
    if (cutNow !== null) selectCut(null, { stay: tab !== 'cuts' });
    else if (segNow !== null) selectSeg(segNow);
    else if (shapeNow !== null) selectShape(shapeNow);
  });
  renderCuts();

  // ----- formulas: sheet 2 as readable sections beside the figure -----
  const fBox = document.getElementById('formulas');
  const cutIndex = new Map(data.cuts.map((ct, k) => [ct.id, k]));
  const f6 = (v) => minus(v.toFixed(6));
  function renderFormulas() {
    const s2 = data.sheet2;
    const consts = s2.constants.rows.map((r) => `<li><span class="num">${esc(r.lhs)} = ${esc(r.rhs)} ≈ ${f6(r.decimal)}</span></li>`).join('')
      + `<li><span class="num">${s2.constants.identities.map(esc).join('<span class="gap"></span>')}</span></li>`;
    const why = s2.why5.steps.map((t) => `<li class="num">${esc(t.text)}${t.note ? ` <span class="muted">(${esc(t.note)})</span>` : ''}</li>`).join('');
    const total = data.ruler.steps.reduce((a, t) => a + t.squares, 0);
    const bar = data.ruler.steps.map((t) => `<span class="f-step ${STEP_CLASS[t.step]}" style="flex:${t.squares}">${esc(t.label)}</span>`).join('');
    const ticks = data.ruler.levels.map((v, i) => `<span style="left:${((v + 3) / 6 * 100).toFixed(2)}%">${esc(data.ruler.exact[i])}</span>`).join('');
    const rows = s2.table.map((id) => {
      const q = segData.get(id);
      const exact = inCoords() ? uniq([q.labelCoordinates, q.lengthCoordinates.exact]).join(' = ') : uniq([q.label, q.lengthSquares.exact]).join(' = ');
      const v = inCoords() ? q.lengthCoordinates.decimal : q.lengthSquares.decimal;
      return `<tr data-seg="${esc(id)}"><th scope="row"><button type="button" class="seg-row" data-seg="${esc(id)}" aria-pressed="false">${esc(id)}</button></th>`
        + `<td class="f-label ${q.step ? STEP_CLASS[q.step] : ''}">${esc(exact)}</td><td class="num r">${minus(v.toFixed(3))}</td></tr>`;
    }).join('');
    const unitHead = inCoords() ? 'coordinates, side 2' : 'grid squares';
    const groups = s2.whyGolden.groups.map((g) => `
      <div class="f-group"><p class="num f-work">${esc(g.work)}</p>${g.note ? `<p class="muted small">${esc(g.note)}</p>` : ''}
      <p class="chips">${g.cuts.map((id) => `<button type="button" class="chip" data-cutid="${esc(id)}" aria-pressed="false">${esc(id)}</button>`).join('')}</p></div>`).join('');
    fBox.innerHTML = `
      <p class="formulas-intro muted small">${esc(s2.intro)} Capital Φ = 1.618…, small φ = 0.618…. Ratios have no unit; lengths say whether they are in grid squares or in coordinates (grid side 2).</p>
      <section class="f-sec" aria-labelledby="f-constants"><h3 id="f-constants">Constants</h3><ul class="f-lines">${consts}</ul></section>
      <section class="f-sec" aria-labelledby="f-why5"><h3 id="f-why5">Why √5 starts it</h3><p>${esc(s2.why5.intro)}</p><ul class="f-lines">${why}</ul><p>${esc(s2.why5.outro)}</p></section>
      <section class="f-sec" aria-labelledby="f-ruler"><h3 id="f-ruler">The golden ruler</h3>
        <div class="f-ruler" role="img" aria-label="The ruler from −3 to 3 in five steps: φ², φ, 1, φ, φ²"><div class="f-bar">${bar}</div><div class="f-ticks">${ticks}</div></div>
        <p class="num">steps (grid squares): ${esc(s2.ruler.stepsLine)} <span class="gap"></span>${esc(s2.ruler.sum)} (computed: ${dec(total)})</p>
        <p class="num">lengths (coordinates, side 2): ${s2.ruler.lengths.map(esc).join(', ')}</p>
        <p class="muted small">${esc(s2.ruler.note)}</p></section>
      <section class="f-sec" aria-labelledby="f-table"><h3 id="f-table">Segment lengths</h3>
        <p class="muted small">Pick a segment to light it on the figure.</p>
        <table class="f-table"><thead><tr><th scope="col">segment</th><th scope="col">${inCoords() ? 'length' : 'sheet label'} (${unitHead})</th><th scope="col" class="r">decimal (${unitHead})</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="muted small">${esc(s2.tableNote)}</p></section>
      <section class="f-sec" aria-labelledby="f-golden"><h3 id="f-golden">Why each cut is golden</h3><p>${esc(s2.whyGolden.intro)}</p>${groups}</section>
      <section class="f-sec" aria-labelledby="f-not"><h3 id="f-not">Not golden</h3>${s2.notGolden.map((t) => `<p>${esc(t)}</p>`).join('')}</section>`;
    syncFormulas();
  }
  function syncFormulas() {
    for (const b of fBox.querySelectorAll('.seg-row')) {
      const on = b.dataset.seg === segNow;
      b.setAttribute('aria-pressed', String(on));
      b.closest('tr').classList.toggle('lit', on);
    }
    for (const b of fBox.querySelectorAll('.chip')) b.setAttribute('aria-pressed', String(cutIndex.get(b.dataset.cutid) === cutNow));
  }
  fBox.addEventListener('click', (e) => {
    const row = e.target.closest('tr[data-seg]');
    if (row && !e.target.closest('button')) { selectSeg(row.dataset.seg); return; }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.seg) selectSeg(b.dataset.seg);
    else if (b.dataset.cutid) selectCut(cutIndex.get(b.dataset.cutid), { stay: true });
  });
  renderFormulas();
  initCalipers(document.getElementById('calipers'), document.getElementById('calipers-open'), document.getElementById('calipers-readout'));

  // ----- shapes: sheet 3 as overlays on the same figure, with the notes under the list -----
  const shBox = document.getElementById('shapes');
  const sh3 = data.sheet3;
  const KNOWN = {}; // constants the data may name in `equals` / `times`, computed from Φ
  for (const [name, v] of [['Φ', PHI], ['φ', 1 / PHI], ['φ²', PHI ** -2], ['φ³', PHI ** -3], ['φ⁴', PHI ** -4], ['Φ²', PHI ** 2], ['Φ³', PHI ** 3], ['Φ⁴', PHI ** 4]]) KNOWN[name] = v;
  const d4 = (v) => minus(String(Number(v.toFixed(4))));
  function shapeInfo(sh) { return { title: sh.name, html: sh.info }; }
  // ratios are worked out from the decimals of `measures`: (sum of num) ÷ (sum of den) × times; angle: true shows arctan in degrees
  function shapeRatio(sh, r) {
    const sum = (names) => names.reduce((a, n) => a + sh.measures[n].decimal, 0);
    const v = sum(r.num) / sum(r.den) * (r.times ? KNOWN[r.times] : 1);
    if (r.angle) return `${esc(r.label)} = arctan ${dec(v)} ≈ ${minus((Math.atan(v) * 180 / Math.PI).toFixed(1))}°`;
    const ok = r.equals && Math.abs(v - KNOWN[r.equals]) < 1e-4 * KNOWN[r.equals];
    return `${esc(r.label)} = ${d4(v)}${r.equals ? (ok ? ` = ${esc(r.equals)}` : ` (expected ${esc(r.equals)} = ${d4(KNOWN[r.equals])})`) : ''}`;
  }
  function shapeDetail(sh) {
    const facts = sh.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    const meas = Object.entries(sh.measures).map(([n, m]) => `<dt>${esc(n)}</dt><dd class="num">${esc(m.exact)} ≈ ${d4(m.decimal)} ${esc(m.unit)}</dd>`).join('');
    const ratios = sh.ratios.map((r) => `<li class="num">${shapeRatio(sh, r)}</li>`).join('');
    return `
      <h3 id="shape-title">${esc(sh.name)}</h3>
      <p class="cut-statement num">${esc(sh.statement)}</p>
      <dl class="cut-facts">${facts}</dl>
      <h4 class="shape-sub">Measures</h4>
      <dl class="cut-facts">${meas}</dl>
      <h4 class="shape-sub">Worked out from the exact values</h4>
      <ul class="f-lines">${ratios}</ul>`;
  }
  function renderShapes() {
    const list = sh3.shapes.map((sh, k) => `<li><button type="button" class="cut-row" data-shape="${k}" aria-pressed="${k === shapeNow}"><span class="cut-name">${esc(sh.name)}</span><span class="cut-eq num">${esc(sh.statement)}</span></button></li>`).join('');
    shBox.innerHTML = `
      <p class="cuts-intro muted small">${esc(sh3.intro)}</p>
      <div class="shapes-body">
        <div class="cut-detail" aria-live="polite">${shapeNow === null
          ? '<p class="muted">Pick an aspect. It is drawn over the finished sheet, with its measures and ratios worked out here.</p>'
          : shapeDetail(sh3.shapes[shapeNow])}</div>
        <ul class="cut-list">${list}</ul>
        ${shapeNow === null ? '' : '<button type="button" class="link" id="shape-clear">Clear display</button>'}
        <section class="f-sec" aria-labelledby="s3-also"><h3 id="s3-also">Also true</h3>${sh3.alsoTrue.map((t) => `<p>${esc(t)}</p>`).join('')}</section>
        <section class="f-sec" aria-labelledby="s3-not"><h3 id="s3-not">Checked, not golden</h3>${sh3.notGolden.map((t) => `<p>${esc(t)}</p>`).join('')}</section>
      </div>`;
    shBox.querySelectorAll('.cut-row').forEach((b) => b.addEventListener('click', () => selectShape(Number(b.dataset.shape))));
    document.getElementById('shape-clear')?.addEventListener('click', () => selectShape(shapeNow));
  }
  function selectShape(k, { hash = true } = {}) {
    k = k === shapeNow ? null : k;
    if (k !== null && step !== null) showOverview(false); // shapes are laid over the finished sheet
    shapeNow = k; cutNow = null; segNow = null;
    if (k !== null && tab !== 'shapes') showTab('shapes');
    if (hash) setHash(k === null ? tabHash(tab) : `#aspect-${slug(sh3.shapes[k].id)}`);
    selected = null; hover = null;
    drawMarks(); refreshInfo(); renderCuts(); syncFormulas(); renderShapes();
    if (k !== null) {
      showLit();
      shBox.querySelector(`.cut-row[data-shape="${k}"]`)?.focus({ preventScroll: true });
    }
  }
  renderShapes();

  document.getElementById('zoom-in').onclick = () => fig.zoom(1.25);
  document.getElementById('zoom-out').onclick = () => fig.zoom(1 / 1.25);
  // I24: Fit puts the whole sheet back in view and clears whatever is lit on it.
  function clearLit() {
    selected = null; hover = null;
    if (cutNow !== null || segNow !== null || shapeNow !== null) {
      cutNow = null; segNow = null; shapeNow = null;
      renderCuts(); syncFormulas(); renderShapes();
      if (/^#(cut|shape|aspect)-/.test(location.hash)) setHash(tabHash(tab));
    }
    refreshInfo();
  }
  document.getElementById('zoom-fit').onclick = () => { clearLit(); fig.fit(true); };

  // Layer switches, and the two presets over them (I25): all labels, or minimal = point letters and the colored pieces only.
  const boxes = Object.fromEntries(Object.keys(show).map((name) => [name, document.getElementById(`show-${name}`)]));
  const PRESETS = { all: { labels: true, lengths: true, ruler: true, rects: true }, minimal: { labels: true, lengths: false, ruler: false, rects: false } };
  function syncPresets() {
    for (const b of document.querySelectorAll('[data-preset]')) {
      b.setAttribute('aria-pressed', String(Object.entries(PRESETS[b.dataset.preset]).every(([k, v]) => show[k] === v)));
    }
  }
  function setShow(next) {
    const refit = next.ruler !== show.ruler && !fig.userMoved;
    Object.assign(show, next);
    for (const [name, box] of Object.entries(boxes)) box.checked = show[name];
    syncPresets();
    if (refit) fig.fit(false); else fig.render(false);
  }
  for (const [name, box] of Object.entries(boxes)) {
    box.checked = show[name];
    box.addEventListener('change', () => setShow({ [name]: box.checked }));
  }
  for (const b of document.querySelectorAll('[data-preset]')) b.addEventListener('click', () => setShow(PRESETS[b.dataset.preset]));
  syncPresets();

  // I22: lengths in grid squares or in coordinates, on the figure, in the info bar, the cut card and the segment table.
  for (const b of document.querySelectorAll('[data-units]')) {
    b.addEventListener('click', () => {
      if (units === b.dataset.units) return;
      units = b.dataset.units;
      for (const o of document.querySelectorAll('[data-units]')) o.setAttribute('aria-pressed', String(o === b));
      fig.render(false); refreshInfo(); renderCuts(); renderFormulas();
    });
  }

  // I21: the point legend under the figure, with each point's letter.
  document.getElementById('points-intro').textContent = data.legend.intro;
  const ptBody = document.getElementById('points-body');
  ptBody.innerHTML = data.points.map((p) => {
    const ex = `(${p.exact.join(', ')})`; const de = `(${p.at.map(dec).join(', ')})`;
    return `<tr><th scope="row"><button type="button" class="seg-row" data-point="${esc(p.id)}" aria-pressed="false">${esc(p.id)}</button></th>`
      + `<td class="num">${esc(ex)}</td><td class="num r">${ex === de ? '' : esc(de)}</td><td>${esc(p.where || '')}${p.shapeOnly ? ' <span class="muted">(drawn with its cut or shape)</span>' : ''}</td></tr>`;
  }).join('');
  ptBody.addEventListener('click', (e) => {
    const b = e.target.closest('[data-point]');
    if (!b) return;
    if (step !== null) showOverview(false);
    selected = { kind: 'point', id: b.dataset.point }; hover = null;
    drawMarks(); refreshInfo(); showLit();
  });

  fromHash(true);
}
// Hero Replay: restart the logo's CSS drawing (circle, then the dark belt, then the dots) from the start,
// as golden-angle's seeds Replay does. With reduced motion nothing animates and CSS hides the button.
const logoReplay = document.getElementById('logo-replay');
if (logoReplay) {
  const logo = document.querySelector('.hero .logo');
  if (!logo?.getAnimations) logoReplay.hidden = true;
  else logoReplay.addEventListener('click', () => {
    for (const anim of logo.getAnimations({ subtree: true })) { anim.cancel(); anim.play(); }
  });
}

main().catch((e) => fail(e.message));
