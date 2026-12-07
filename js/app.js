// Nine Square: loads data/figure.json and draws it with the shared figure engine.
// Page layers (golden ruler, piece lengths, selection) sit on top of Figure without changing it:
// Figure.render is wrapped so they are redrawn on every pan and zoom.
import { buildConstruction, minus } from './geometry.js';
import { Figure } from './figure.js';

const NS = 'http://www.w3.org/2000/svg';
const errorBox = document.getElementById('data-errors');
function fail(msg) { errorBox.hidden = false; errorBox.textContent = msg; }

// Links that leave the page open in a new tab.
for (const a of document.querySelectorAll('a[href^="http"]')) { a.target = '_blank'; a.rel = 'noopener'; }

function el(name, attrs, parent) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs || {})) if (v !== undefined && v !== null) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

const dec = (v) => minus(String(Number(v.toFixed(3))));
const STEP_CLASS = { phi2: 'step-phi2', phi: 'step-phi', one: 'step-one' };
const SIDES = { n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0], nw: [-1, -1] };
const BAR = 16; // px, thickness of a ruler bar
const GAP = 3.85; // coordinate units from the axes to the ruler bars (just outside the grid)

async function main() {
  const res = await fetch('data/figure.json');
  if (!res.ok) throw new Error(`Could not load data/figure.json (${res.status}).`);
  const data = await res.json();
  const c = buildConstruction(data.construction);
  const svg = document.getElementById('figure');
  const fig = new Figure(svg, { readout: document.getElementById('readout') });
  const info = document.getElementById('info');

  const pts = new Map(data.points.map((p) => [p.id, p]));
  const hitPts = data.points.filter((p) => p.id !== 'O'); // O and C are the same point; C carries the note
  const show = { labels: true, lengths: true, ruler: true };
  let selected = null; // { kind: 'point' | 'piece', id }
  let hover = null;

  // Layers: ruler under the shapes, lengths and marks above them.
  const layer = (name) => el('g', { class: `layer-${name}` });
  const gRuler = layer('ruler');
  const gLengths = layer('lengths');
  const gMarks = layer('marks');
  svg.insertBefore(gRuler, fig.layers.shapes);
  svg.insertBefore(gLengths, fig.layers.points);
  svg.appendChild(gMarks);

  // The ruler sits outside the grid: make the fit leave room for it.
  const bounds0 = fig.bounds.bind(fig);
  fig.bounds = () => {
    const b = bounds0();
    if (show.ruler) { b.x0 = Math.min(b.x0, -GAP); b.y0 = Math.min(b.y0, -GAP - 0.5); }
    return b;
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
    if (!show.ruler) return;
    const segs = segments();
    const g = el('g', { class: 'ruler' }, gRuler);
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

  // ----- piece lengths -----
  function drawLengths() {
    gLengths.replaceChildren();
    if (!show.lengths) return;
    for (const p of data.pieces) {
      const [x0, y0] = fig.px(...P(p.from));
      const [x1, y1] = fig.px(...P(p.to));
      const [ox, oy] = SIDES[p.labelAt] || SIDES.n;
      const t = el('text', {
        class: `piece-label ${STEP_CLASS[p.step]}`,
        x: (x0 + x1) / 2 + ox * 12,
        y: (y0 + y1) / 2 + oy * 12 + 5,
        'text-anchor': ox > 0 ? 'start' : ox < 0 ? 'end' : 'middle',
        'data-piece': p.id,
      }, gLengths);
      t.textContent = p.label;
    }
  }

  // ----- selection marks and the info card -----
  function drawMarks() {
    gMarks.replaceChildren();
    const mark = (m, cls) => {
      if (!m) return;
      if (m.kind === 'point') {
        const [x, y] = fig.px(...P(m.id));
        el('circle', { cx: x, cy: y, r: 10, class: cls }, gMarks);
      } else {
        const p = data.pieces.find((q) => q.id === m.id);
        const [x0, y0] = fig.px(...P(p.from));
        const [x1, y1] = fig.px(...P(p.to));
        el('path', { d: `M${x0} ${y0}L${x1} ${y1}`, class: `${cls} piece-mark` }, gMarks);
      }
    };
    mark(selected, 'mark selected');
    if (hover && !(selected && hover.kind === selected.kind && hover.id === selected.id)) mark(hover, 'mark hover');
  }

  function infoText(m) {
    if (!m) return null;
    if (m.kind === 'point') {
      const p = pts.get(m.id);
      const note = m.id === 'C' ? ' Also the origin O, the centre of the circle.' : '';
      return {
        title: p.id,
        html: `(${p.exact.join(', ')}) ≈ (${p.at.map(dec).join(', ')}) in coordinates (grid side 2).${note}`,
        speak: `${p.id}: (${p.exact.join(', ')}), about (${p.at.map(dec).join(', ')}) in coordinates.`,
      };
    }
    const q = data.pieces.find((x) => x.id === m.id);
    const stepName = data.ruler.steps.find((s) => s.step === q.step).label;
    return {
      title: q.id,
      html: `${q.label} = ${dec(q.lengthSquares.decimal)} grid squares (ruler step ${stepName}); ${q.lengthCoordinates.exact} = ${dec(q.lengthCoordinates.decimal)} in coordinates (side 2).`,
    };
  }

  function refreshInfo() {
    const m = hover || selected;
    const t = infoText(m);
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
      const [x, y] = fig.px(...p.at);
      const d = Math.hypot(mx - x, my - y);
      if (d < bd) { bd = d; best = { kind: 'point', id: p.id }; }
    }
    if (best) return best;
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
    return best;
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
      if (!id || id === 'O' || !pts.has(id)) continue;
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
    drawLengths();
    drawMarks();
    tagPoints();
    svg.classList.toggle('hide-labels', !show.labels);
  };
  fig.set(c);
  fig.show(c.steps.length, false, false);
  refreshInfo();

  document.getElementById('caption').textContent = c.steps.map((s) => s.caption).join(' ');
  document.getElementById('zoom-in').onclick = () => fig.zoom(1.25);
  document.getElementById('zoom-out').onclick = () => fig.zoom(1 / 1.25);
  document.getElementById('zoom-fit').onclick = () => fig.fit(true);

  for (const name of Object.keys(show)) {
    const box = document.getElementById(`show-${name}`);
    box.checked = show[name];
    box.addEventListener('change', () => {
      show[name] = box.checked;
      if (name === 'ruler' && !fig.userMoved) fig.fit(false); else fig.render(false);
    });
  }
}
main().catch((e) => fail(e.message));
