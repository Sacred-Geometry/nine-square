// Golden-ratio calipers and the golden circle, for the "Φ and φ" section.
//
// The calipers are a real linkage, not a picture: legs PA and PB pivot at P,
// the pointer KM hangs from K on leg PB (PK = φ·L) and is held parallel to
// PA by the link HJ (a parallelogram P-H-J-K). Its tip M therefore always
// sits φ of the way from A to B, so a / b = Φ at every opening.

import { GOLDEN_ANGLE } from './geometry.js';

const NS = 'http://www.w3.org/2000/svg';
const PHI_BIG = (1 + Math.sqrt(5)) / 2; // Φ ≈ 1.618
const PHI_SMALL = PHI_BIG - 1; // φ ≈ 0.618

const el = (name, attrs = {}, parent) => {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
};

/** A tapered bar from p to q, width w0 at p and w1 at q. */
function bar(p, q, w0, w1) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const n = Math.hypot(dx, dy);
  const nx = -dy / n;
  const ny = dx / n;
  return `M${p.x + nx * w0} ${p.y + ny * w0}L${q.x + nx * w1} ${q.y + ny * w1}L${q.x - nx * w1} ${q.y - ny * w1}L${p.x - nx * w0} ${p.y - ny * w0}Z`;
}

export function initCalipers(svg, slider, readout) {
  const W = 420;
  const H = 300;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const L = 230; // leg length
  const P = { x: W / 2, y: 28 };
  const t = PHI_SMALL; // K sits φ of the way down leg PB
  const s = 0.26; // H and J sit this far along PA and the pointer

  const layer = el('g', {}, svg);

  const draw = (halfDeg) => {
    layer.replaceChildren();
    const a = (halfDeg * Math.PI) / 180;
    const u = { x: -Math.sin(a), y: Math.cos(a) }; // along leg PA
    const v = { x: Math.sin(a), y: Math.cos(a) }; // along leg PB
    const at = (base, dir, k) => ({ x: base.x + dir.x * k, y: base.y + dir.y * k });
    const A = at(P, u, L);
    const B = at(P, v, L);
    const K = at(P, v, t * L);
    const M = at(K, u, (1 - t) * L);
    const Hh = at(P, u, s * L);
    const J = at(K, u, s * L);

    // Measured span under the tips: a (longer, A to M) and b (shorter, M to B).
    const y = A.y + 14;
    el('path', { d: `M${A.x} ${y}H${M.x}`, class: 'cal-a' }, layer);
    el('path', { d: `M${M.x} ${y}H${B.x}`, class: 'cal-b' }, layer);
    for (const p of [A, M, B]) el('path', { d: `M${p.x} ${y - 6}V${y + 6}`, class: 'cal-tick' }, layer);
    el('text', { x: (A.x + M.x) / 2, y: y + 24, class: 'cal-label cal-label-a', 'text-anchor': 'middle' }, layer).textContent = 'a';
    el('text', { x: (M.x + B.x) / 2, y: y + 24, class: 'cal-label cal-label-b', 'text-anchor': 'middle' }, layer).textContent = 'b';
    for (const p of [A, M, B]) el('path', { d: `M${p.x} ${p.y}V${y}`, class: 'cal-guide' }, layer);

    // Instrument: link, pointer, legs, joints.
    el('path', { d: bar(Hh, J, 3, 3), class: 'cal-metal' }, layer);
    el('path', { d: bar(K, M, 4.5, 1), class: 'cal-metal' }, layer);
    el('path', { d: bar(P, A, 7, 1.2), class: 'cal-metal' }, layer);
    el('path', { d: bar(P, B, 7, 1.2), class: 'cal-metal' }, layer);
    for (const [p, r] of [[P, 9], [K, 4.5], [Hh, 4], [J, 4]]) el('circle', { cx: p.x, cy: p.y, r, class: 'cal-joint' }, layer);
    el('circle', { cx: P.x, cy: P.y - 13, r: 7, class: 'cal-ring' }, layer);

    const ra = (M.x - A.x) / (B.x - M.x);
    readout.innerHTML = `a / b = <strong>${ra.toFixed(4)}</strong> = Φ &nbsp;·&nbsp; b / a = <strong>${(1 / ra).toFixed(4)}</strong> = φ`;
    svg.setAttribute('aria-label', `Golden-ratio calipers opened to span ${Math.round(B.x - A.x)} units; the middle tip divides it into a and b with a / b = ${ra.toFixed(4)}.`);
  };

  slider.min = '6';
  slider.max = '44';
  slider.step = '0.5';
  slider.value = '26';
  slider.addEventListener('input', () => draw(Number(slider.value)));
  draw(26);
}

/** A circle cut into arcs a and b (a / b = Φ); arc b spans the golden angle. */
export function drawGoldenCircle(svg) {
  const S = 240;
  svg.setAttribute('viewBox', `${-S / 2} ${-S / 2} ${S} ${S}`);
  const r = 82;
  const G = (GOLDEN_ANGLE * Math.PI) / 180;
  // Bearings clockwise from straight up, as everywhere on this site.
  const pt = (b, rr = r) => ({ x: rr * Math.sin(b), y: -rr * Math.cos(b) });
  const Q = pt(G);
  // Arc b: from the top, clockwise through G (gold). Arc a: the rest (blue).
  el('path', { d: `M0 ${-r}A${r} ${r} 0 0 1 ${Q.x} ${Q.y}`, class: 'gc-b' }, svg);
  el('path', { d: `M${Q.x} ${Q.y}A${r} ${r} 0 1 1 0 ${-r}`, class: 'gc-a' }, svg);
  const w = 30;
  const q = pt(G, w);
  el('path', { d: `M0 0L0 ${-w}A${w} ${w} 0 0 1 ${q.x} ${q.y}Z`, class: 'gc-wedge' }, svg);
  el('path', { d: `M0 ${-r}L0 0L${Q.x} ${Q.y}`, class: 'gc-ray' }, svg);
  el('circle', { cx: 0, cy: 0, r: 3, class: 'gc-dot' }, svg);
  const lb = pt(G / 2, r + 16);
  const la = pt(G + (2 * Math.PI - G) / 2, r + 16);
  el('text', { x: lb.x, y: lb.y + 5, class: 'cal-label cal-label-b', 'text-anchor': 'middle' }, svg).textContent = 'b';
  el('text', { x: la.x, y: la.y + 5, class: 'cal-label cal-label-a', 'text-anchor': 'middle' }, svg).textContent = 'a';
  const lg = pt(G / 2, w + 16);
  el('text', { x: lg.x, y: lg.y + 5, class: 'gc-g', 'text-anchor': 'middle' }, svg).textContent = 'G';
}
