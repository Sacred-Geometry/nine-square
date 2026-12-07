// Draws a built construction into an <svg> on a coordinate grid.
// Math coordinates have y pointing up; the screen has y pointing down.

import { fmtNum, minus } from './geometry.js';

const NS = 'http://www.w3.org/2000/svg';
const LABEL_OFFSETS = {
  n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1],
  s: [0, 1], sw: [-1, 1], w: [-1, 0], nw: [-1, -1],
};

function el(name, attrs = {}, parent) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

/** 1, 2, 5, 10, 20, 50, … — the first one at least `min`. */
/** n·√3 ÷ 2 as text: √3/2, √3, 3√3/2, −2√3; a decimal when n is not a whole number. */
function rowLabel(n) {
  if (!Number.isInteger(n)) return fmtNum((n * Math.sqrt(3)) / 2, 2);
  const c = (m) => (m === 1 ? '' : m === -1 ? '−' : minus(String(m)));
  return n % 2 === 0 ? `${c(n / 2)}√3` : `${c(n)}√3/2`;
}

function niceStep(min) {
  const p = 10 ** Math.floor(Math.log10(min));
  for (const m of [1, 2, 5, 10]) if (m * p >= min) return m * p;
  return 10 * p;
}

export class Figure {
  constructor(svg, { readout } = {}) {
    this.svg = svg;
    this.readout = readout;
    this.c = null;
    this.shown = 0; // how many steps are visible
    this.completed = false;
    this.view = { cx: 0, cy: 0, scale: 20 };
    this.size = { w: 600, h: 600 };
    this.userMoved = false;
    this.math = false; // true: mirrored so the angle runs counterclockwise from +x
    this.tri = false; // true: triangular (hexagonal) background grid instead of the square one

    this.layers = {};
    for (const name of ['grid', 'axes', 'shapes', 'angle', 'points']) {
      this.layers[name] = el('g', { class: `layer-${name}` }, svg);
    }

    new ResizeObserver(() => this.resize()).observe(svg);
    this.resize();
    this.bindPointer();
  }

  resize() {
    const r = this.svg.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    this.size = { w: r.width, h: r.height };
    this.svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
    if (!this.userMoved) this.fit(false);
    else this.render(false);
  }

  /** Math convention: reflect in the line y = x, so the angle reads counterclockwise from +x. */
  setMath(on) {
    if (this.math === !!on) return;
    this.math = !!on;
    this.userMoved = false;
    this.fit(false);
  }

  /** Background grid: square (default) or triangular. Only the background changes. */
  setTriangular(on) {
    if (this.tri === !!on) return;
    this.tri = !!on;
    this.render(false);
  }

  /** Math (x, y) to the screen-space pair (a, b) the view works in. */
  tp(x, y) { return this.math ? [y, x] : [x, y]; }
  /** Math (x, y) to pixels. */
  px(x, y) { const [a, b] = this.tp(x, y); return [this.toX(a), this.toY(b)]; }

  /** Show a construction. */
  set(c) {
    this.c = c;
    this.userMoved = false;
    this.fit(false);
  }

  /** Show steps [0, count) ; completed adds the measured angle. */
  show(count, completed, animate = true) {
    this.shown = count;
    this.completed = completed;
    this.render(animate);
  }

  // ---------- view ----------

  toX(x) { return this.size.w / 2 + (x - this.view.cx) * this.view.scale; }
  toY(y) { return this.size.h / 2 - (y - this.view.cy) * this.view.scale; }
  fromScreen(px, py) {
    return {
      x: this.view.cx + (px - this.size.w / 2) / this.view.scale,
      y: this.view.cy - (py - this.size.h / 2) / this.view.scale,
    };
  }

  bounds() {
    const b = { x0: 0, x1: 0, y0: 0, y1: 0 };
    const add = (mx, my) => {
      const [x, y] = this.tp(mx, my);
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x);
      b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
    };
    if (!this.c) return { x0: -10, x1: 10, y0: -10, y1: 10 };
    for (const o of this.c.objects.values()) {
      if (o.style === 'hidden') continue;
      if (o.kind === 'point') add(o.x, o.y);
      else if (o.kind === 'segment' || o.kind === 'ray') { add(o.a.x, o.a.y); add(o.b.x, o.b.y); }
      else if (o.kind === 'circle') {
        if (o.arcMid !== undefined) {
          for (let k = 0; k <= 8; k++) {
            const t = o.arcMid - o.arcSweep / 2 + (o.arcSweep * k) / 8;
            add(o.cx + o.r * Math.cos(t), o.cy + o.r * Math.sin(t));
          }
        } else { add(o.cx - o.r, o.cy - o.r); add(o.cx + o.r, o.cy + o.r); }
      }
    }
    const { F, T } = this.resultRays();
    add(F.x, F.y); add(T.x, T.y);
    return b;
  }

  fit(animate = false) {
    const b = this.bounds();
    const bw = Math.max(b.x1 - b.x0, 1);
    const bh = Math.max(b.y1 - b.y0, 1);
    const pad = 46; // px, room for labels
    const scale = Math.min((this.size.w - 2 * pad) / bw, (this.size.h - 2 * pad) / bh);
    this.view = { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, scale: Math.max(scale, 0.05) };
    this.userMoved = false;
    this.render(animate);
  }

  zoom(factor, px = this.size.w / 2, py = this.size.h / 2) {
    const before = this.fromScreen(px, py);
    this.view.scale = Math.min(Math.max(this.view.scale * factor, 0.02), 1e6);
    const after = this.fromScreen(px, py);
    this.view.cx += before.x - after.x;
    this.view.cy += before.y - after.y;
    this.userMoved = true;
    this.render(false);
  }

  bindPointer() {
    let drag = null;
    this.svg.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return; // let touch scroll the page
      drag = { x: e.clientX, y: e.clientY, cx: this.view.cx, cy: this.view.cy };
      this.svg.setPointerCapture(e.pointerId);
      this.svg.classList.add('is-dragging');
    });
    this.svg.addEventListener('pointermove', (e) => {
      const r = this.svg.getBoundingClientRect();
      if (this.readout && e.pointerType !== 'touch') {
        const q = this.fromScreen(e.clientX - r.left, e.clientY - r.top);
        const [mx, my] = this.tp(q.x, q.y);
        const p = { x: mx, y: my };
        const d = Math.max(0, Math.min(4, Math.ceil(-Math.log10(1 / this.view.scale)) + 1));
        this.readout.textContent = minus(`x ${p.x.toFixed(d)}   y ${p.y.toFixed(d)}`);
      }
      if (!drag) return;
      this.view.cx = drag.cx - (e.clientX - drag.x) / this.view.scale;
      this.view.cy = drag.cy + (e.clientY - drag.y) / this.view.scale;
      this.userMoved = true;
      this.render(false);
    });
    const end = () => { drag = null; this.svg.classList.remove('is-dragging'); };
    this.svg.addEventListener('pointerup', end);
    this.svg.addEventListener('pointercancel', end);
    this.svg.addEventListener('pointerleave', () => { if (this.readout) this.readout.textContent = ''; });
    // Pinch on a trackpad (or Ctrl/⌘ + wheel) zooms; a plain wheel scrolls the page.
    this.svg.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = this.svg.getBoundingClientRect();
      this.zoom(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
  }

  // ---------- drawing ----------

  render(animate) {
    for (const g of Object.values(this.layers)) g.replaceChildren();
    this.drawGrid();
    if (!this.c) return;
    const current = this.completed ? -1 : this.shown - 1;
    for (const o of this.c.objects.values()) {
      if (o.builtin || o.style === 'hidden') continue;
      if (o.step >= this.shown) continue;
      const isNew = o.step === current;
      const cls = ['shape', `style-${o.style}`, isNew ? 'is-new' : '', isNew && animate ? 'enter' : ''].join(' ');
      if (o.kind === 'point') this.drawPoint(o, cls);
      else this.drawShape(o, cls);
    }
    this.drawPoint(this.c.objects.get('O'), 'shape style-main origin');
    if (this.completed) this.drawAngle(animate);
  }

  drawGrid() {
    const { w, h } = this.size;
    const s = this.view.scale;
    const minor = niceStep(18 / s);
    const major = niceStep(90 / s);
    const tl = this.fromScreen(0, 0);
    const br = this.fromScreen(w, h);
    const g = this.layers.grid;
    const ax = this.layers.axes;
    // Triangular grid: three families of lines at 0°, 60° and 120°; nodes are `step` apart (math units).
    const tri = (step, cls) => {
      const cx = (tl.x + br.x) / 2;
      const cy = (tl.y + br.y) / 2;
      const R = Math.hypot(w, h) / s / 2 + step; // covers the screen from its centre
      const rowH = (step * Math.sqrt(3)) / 2;
      let d = '';
      for (const deg of [0, 60, 120]) {
        const a = (deg * Math.PI) / 180;
        const dir = [Math.cos(a), Math.sin(a)];
        const nor = [-Math.sin(a), Math.cos(a)];
        const t0 = cx * nor[0] + cy * nor[1];
        const along = cx * dir[0] + cy * dir[1];
        for (let k = Math.ceil((t0 - R) / rowH); k * rowH <= t0 + R; k++) {
          const t = k * rowH;
          const [x0, y0] = this.px(nor[0] * t + dir[0] * (along - R), nor[1] * t + dir[1] * (along - R));
          const [x1, y1] = this.px(nor[0] * t + dir[0] * (along + R), nor[1] * t + dir[1] * (along + R));
          d += `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`;
        }
      }
      el('path', { d, class: `${cls} tri` }, g);
    };
    const lines = (step, cls) => {
      if (this.tri) return tri(step, cls);
      let d = '';
      for (let x = Math.ceil(tl.x / step) * step; x <= br.x; x += step) d += `M${this.toX(x).toFixed(1)} 0V${h}`;
      for (let y = Math.ceil(br.y / step) * step; y <= tl.y; y += step) d += `M0 ${this.toY(y).toFixed(1)}H${w}`;
      el('path', { d, class: cls }, g);
    };
    if (minor * s >= 6) lines(minor, 'grid-minor');
    lines(major, 'grid-major');

    // Axes through O, with tick labels kept on screen.
    const ox = this.toX(0);
    const oy = this.toY(0);
    el('path', { d: `M0 ${oy}H${w}M${ox} 0V${h}`, class: 'axis' }, ax);
    // Name the axes, since the reflected view puts x on the vertical.
    const xEnd = this.math ? [Math.min(Math.max(ox + 10, 10), w - 10), 12] : [w - 12, Math.min(Math.max(oy - 8, 12), h - 6)];
    const yEnd = this.math ? [w - 12, Math.min(Math.max(oy - 8, 12), h - 6)] : [Math.min(Math.max(ox + 10, 10), w - 10), 12];
    el('text', { x: xEnd[0], y: xEnd[1], class: 'axis-name' }, ax).textContent = 'x';
    el('text', { x: yEnd[0], y: yEnd[1], class: 'axis-name' }, ax).textContent = 'y';
    const ly = Math.min(Math.max(oy + 14, 14), h - 6);
    const lx = Math.min(Math.max(ox - 6, 30), w - 4);
    // On the triangular grid the rows run along x, √3 ÷ 2 of a step apart in y (I8): the y ticks sit on the
    // rows and read as multiples of √3 ÷ 2. In the math view y is the horizontal axis, so it takes the rows.
    const ticks = (lo, hi, rows) => {
      const step = rows ? (major * Math.sqrt(3)) / 2 : major;
      const out = [];
      for (let k = Math.ceil(lo / step); k * step <= hi; k++) if (k !== 0) out.push([k * step, rows ? rowLabel(k * major) : fmtNum(k * major, 2)]);
      return out;
    };
    for (const [x, t] of ticks(tl.x, br.x, this.tri && this.math)) {
      el('text', { x: this.toX(x), y: ly, class: 'tick', 'text-anchor': 'middle' }, ax).textContent = t;
    }
    for (const [y, t] of ticks(br.y, tl.y, this.tri && !this.math)) {
      el('text', { x: lx, y: this.toY(y) + 4, class: 'tick', 'text-anchor': 'end' }, ax).textContent = t;
    }
  }

  /** Visible rectangle in math coordinates, with a margin. */
  rect(margin = 40) {
    const a = this.fromScreen(-margin, -margin);
    const b = this.fromScreen(this.size.w + margin, this.size.h + margin);
    return { x0: a.x, x1: b.x, y0: b.y, y1: a.y };
  }

  /** Clip the line p + t·d to the view: returns [tMin, tMax] or null. */
  clip(p0, d0, tMin = -Infinity, tMax = Infinity) {
    const [px, py] = this.tp(p0.x, p0.y);
    const [dx, dy] = this.tp(d0.x, d0.y);
    const p = { x: px, y: py };
    const d = { x: dx, y: dy };
    const r = this.rect();
    for (const [pv, dv, lo, hi] of [[p.x, d.x, r.x0, r.x1], [p.y, d.y, r.y0, r.y1]]) {
      if (Math.abs(dv) < 1e-15) { if (pv < lo || pv > hi) return null; continue; }
      let t1 = (lo - pv) / dv;
      let t2 = (hi - pv) / dv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
    }
    return tMin <= tMax ? [tMin, tMax] : null;
  }

  pathLine(p, d, t0, t1) {
    const [x0, y0] = this.px(p.x + t0 * d.x, p.y + t0 * d.y);
    const [x1, y1] = this.px(p.x + t1 * d.x, p.y + t1 * d.y);
    return `M${x0} ${y0}L${x1} ${y1}`;
  }

  drawShape(o, cls) {
    let d = '';
    if (o.kind === 'circle') {
      const [cx, cy] = this.px(o.cx, o.cy);
      const r = o.r * this.view.scale;
      // On screen the pen starts at (cx + r, cy) and turns counterclockwise; reflected, it turns the other way.
      const flag = this.math ? 1 : 0;
      const turn = flag ? 1 : -1;
      let sweepDeg = 360;
      let start = [1, 0];
      if (o.arcMid !== undefined) {
        const a0 = o.arcMid - o.arcSweep / 2;
        const a1 = o.arcMid + o.arcSweep / 2;
        const large = o.arcSweep > Math.PI ? 1 : 0;
        const [x0, y0] = this.px(o.cx + o.r * Math.cos(a0), o.cy + o.r * Math.sin(a0));
        const [x1, y1] = this.px(o.cx + o.r * Math.cos(a1), o.cy + o.r * Math.sin(a1));
        // A math arc runs counterclockwise (a0 to a1); the screen flag follows the reflection.
        d = `M${x0} ${y0}A${r} ${r} 0 ${large} ${flag} ${x1} ${y1}`;
        sweepDeg = (o.arcSweep * 180) / Math.PI;
        start = [(x0 - cx) / r, (y0 - cy) / r];
      } else {
        d = `M${cx + r} ${cy}A${r} ${r} 0 1 ${flag} ${cx - r} ${cy}A${r} ${r} 0 1 ${flag} ${cx + r} ${cy}`;
      }
      if (cls.includes('is-new')) this.drawCompass(cx, cy, r, start, turn * sweepDeg, cls.includes('enter'));
    } else if (o.kind === 'line') {
      const t = this.clip({ x: o.x, y: o.y }, { x: o.dx, y: o.dy });
      if (!t) return;
      d = this.pathLine({ x: o.x, y: o.y }, { x: o.dx, y: o.dy }, t[0], t[1]);
    } else if (o.kind === 'segment') {
      const [x0, y0] = this.px(o.a.x, o.a.y);
      const [x1, y1] = this.px(o.b.x, o.b.y);
      d = `M${x0} ${y0}L${x1} ${y1}`;
    } else if (o.kind === 'ray') {
      const dir = { x: o.b.x - o.a.x, y: o.b.y - o.a.y };
      const t = this.clip(o.a, dir, 0);
      if (!t) return;
      d = this.pathLine(o.a, dir, 0, t[1]);
    }
    el('path', { d, class: cls, pathLength: 1 }, this.layers.shapes);
  }

  drawPoint(o, cls) {
    const [x, y] = this.px(o.x, o.y);
    const g = el('g', { class: `${cls} point` }, this.layers.points);
    el('title', {}, g).textContent = `${o.id} = (${minus(o.x.toFixed(6))}, ${minus(o.y.toFixed(6))})`;
    el('circle', { cx: x, cy: y, r: 4.5, class: 'dot' }, g);
    const label = o.label === undefined ? o.id : o.label;
    if (label === false || label === '') return;
    const [ox, oy] = LABEL_OFFSETS[o.spec?.labelAt] || (o.builtin ? LABEL_OFFSETS.sw : LABEL_OFFSETS.ne);
    el('text', {
      x: x + ox * 10,
      y: y + oy * 10 + 5,
      class: 'label',
      'text-anchor': ox > 0 ? 'start' : ox < 0 ? 'end' : 'middle',
    }, g).textContent = label;
  }

  /** A compass at the centre of the circle being drawn: needle at the centre, pencil leg swinging round with the pen. */
  drawCompass(cx, cy, r, [ux, uy], sweepDeg, animate) {
    const g = el('g', { class: `compass${animate ? ' enter' : ''}` }, this.layers.points);
    el('circle', { cx, cy, r: 6, class: 'compass-needle' }, g);
    const leg = el('g', { class: 'compass-leg' }, g);
    leg.style.setProperty('--sweep', `${sweepDeg}deg`);
    leg.style.transformOrigin = `${cx}px ${cy}px`;
    el('line', { x1: cx, y1: cy, x2: cx + ux * r, y2: cy + uy * r }, leg);
    el('circle', { cx: cx + ux * r, cy: cy + uy * r, r: 3.5, class: 'compass-pencil' }, leg);
    // At rest the leg stands where the pen stopped.
    leg.style.transform = `rotate(${sweepDeg}deg)`;
  }

  /** The two rays of the finished angle, drawn to the same length. */
  resultRays() {
    const r = this.c.result;
    const V = r.vertex;
    const len = (P) => Math.hypot(P.x - V.x, P.y - V.y);
    const L = Math.max(len(r.from), len(r.to));
    const stretch = (P) => ({ x: V.x + ((P.x - V.x) * L) / len(P), y: V.y + ((P.y - V.y) * L) / len(P) });
    return { V, F: stretch(r.from), T: stretch(r.to), L };
  }

  drawAngle(animate) {
    const r = this.c.result;
    const { V, F, T, L } = this.resultRays();
    const g = el('g', { class: `result${animate ? ' enter' : ''}` }, this.layers.angle);
    const [vx, vy] = this.px(V.x, V.y);
    const rad = Math.min(Math.max(L * this.view.scale * 0.22, 28), 72);
    const unit = (P) => { const [qx, qy] = this.px(P.x, P.y); const dx = qx - vx; const dy = qy - vy; const n = Math.hypot(dx, dy); return [dx / n, dy / n]; };
    const [fx, fy] = unit(F);
    const [tx, ty] = unit(T);
    const large = r.angle > 180 ? 1 : 0;
    el('path', {
      d: `M${vx} ${vy}L${vx + fx * rad} ${vy + fy * rad}A${rad} ${rad} 0 ${large} ${this.math ? 0 : 1} ${vx + tx * rad} ${vy + ty * rad}Z`,
      class: 'wedge',
    }, g);
    const [fX, fY] = this.px(F.x, F.y);
    const [tX, tY] = this.px(T.x, T.y);
    el('path', { d: `M${fX} ${fY}L${vx} ${vy}L${tX} ${tY}`, class: 'result-ray', pathLength: 1 }, g);
    // The precision lens looks at this tip.
    el('circle', { cx: tX, cy: tY, r: 11, class: 'lens-ring' }, g);
    // Label on the bisector, outside the wedge.
    let bx = fx + tx;
    let by = fy + ty;
    const bn = Math.hypot(bx, by);
    if (bn < 1e-9) { bx = -fy; by = fx; } else { bx /= bn; by /= bn; }
    if (r.angle > 180) { bx = -bx; by = -by; }
    const lx = vx + bx * (rad + 14);
    const ly = vy + by * (rad + 14);
    el('text', {
      x: lx,
      y: ly + 5,
      class: 'angle-label',
      'text-anchor': bx > 0.2 ? 'start' : bx < -0.2 ? 'end' : 'middle',
    }, g).textContent = `${r.angle.toFixed(7)}°`;
  }
}
