// Print sheets and SVG copy (S11). Pure builders: no access to the page state, so app.js decides what to draw.
// The print sheet is three landscape pages, as in the PDF: sheet 1 the figure, sheet 2 formulas and the
// rebuild recipe, sheet 3 the shapes. Every number is computed from the exact data (I15: AD = 4.576).

const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const minus = (s) => s.replace(/-/g, '−');
const dec = (v) => minus(String(Number(v.toFixed(3))));
const para = (list) => (list || []).map((t) => `<p>${esc(t)}</p>`).join('');

/** The print sheet's HTML. `figureSvg` is the finished figure as an SVG string, `steps` the recipe captions. */
export function printSheetHtml(data, { figureSvg, steps, url }) {
  const s2 = data.sheet2;
  const s3 = data.sheet3;
  const seg = new Map([...data.pieces, ...data.lengths].map((q) => [q.id, q]));
  const cuts = new Map(data.cuts.map((k) => [k.id, k]));

  const constants = s2.constants.rows.map((r) => `<li><span class="num">${esc(r.lhs)} = ${esc(r.rhs)} ≈ ${dec(r.decimal)}</span></li>`).join('')
    + s2.constants.identities.map((t) => `<li><span class="num">${esc(t)}</span></li>`).join('');
  const why5 = s2.why5.steps.map((q) => `<li><span class="num">${esc(q.text)}</span>${q.note ? ` <em>${esc(q.note)}</em>` : ''}</li>`).join('');
  const ruler = data.ruler.steps.map((q) => `<span class="ps-step ps-${q.step}" style="flex:${q.squares}">${esc(q.label)}</span>`).join('');
  const rows = s2.table.map((id) => {
    const q = seg.get(id);
    return `<tr><th scope="row">${esc(id)}</th><td class="num">${esc(q.label)}</td><td class="num">${esc(q.lengthCoordinates.exact)}</td><td class="num">${dec(q.lengthCoordinates.decimal)}</td></tr>`;
  }).join('');
  const golden = s2.whyGolden.groups.map((g) => `<li><span class="num">${esc(g.work)}</span><br><small>${g.cuts.map((id) => esc(cuts.get(id)?.statement || id)).join(' · ')}</small></li>`).join('');
  const shapes = s3.shapes.map((q) => `<li><strong>${esc(q.name)}</strong>: <span class="num">${esc(q.statement)}</span><br><small>${esc(q.info)}</small></li>`).join('');

  return `
    <section class="ps-page">
      <h1>Sheet 1 · The golden ruler</h1>
      <p class="ps-sub">The circle x² + y² = 10 over a 3×3 grid of squares. Labels are lengths in grid squares (side 2 in coordinates); the golden ruler runs along the left and bottom edges.</p>
      <div class="ps-figure">${figureSvg}</div>
      <p class="ps-foot">Nine Square by Giacomo Aureo · Made with AI · ${esc(url)}</p>
    </section>
    <section class="ps-page ps-two">
      <h1>Sheet 2 · Formulas and rebuild recipe</h1>
      <p class="ps-sub">${esc(s2.intro)}</p>
      <div class="ps-cols">
        <div>
          <h2>Constants</h2><ul class="ps-list">${constants}</ul>
          <h2>Why √5</h2><p>${esc(s2.why5.intro)}</p><ul class="ps-list">${why5}</ul><p>${esc(s2.why5.outro)}</p>
          <h2>The golden ruler</h2>
          <div class="ps-bar">${ruler}</div>
          <p class="num">steps (squares): ${esc(s2.ruler.stepsLine)} · ${esc(s2.ruler.sum)}<br>lengths (side 2): ${s2.ruler.lengths.map(esc).join(', ')}</p>
        </div>
        <div>
          <h2>Rebuild recipe</h2>
          <ol>${steps.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
          <h2>Why each cut is golden</h2><ul class="ps-list">${golden}</ul>
        </div>
        <div>
          <h2>Segment lengths</h2>
          <table><thead><tr><th scope="col">segment</th><th scope="col">sheet 1 label (squares)</th><th scope="col">length (coordinates)</th><th scope="col">decimal</th></tr></thead><tbody>${rows}</tbody></table>
          <p class="small">${esc(s2.tableNote)}</p>
          <h2>Not golden</h2>${para(s2.notGolden)}
        </div>
      </div>
      <p class="ps-foot">Decimals are computed from the exact values. Nine Square by Giacomo Aureo · Made with AI · ${esc(url)}</p>
    </section>
    <section class="ps-page ps-two">
      <h1>Sheet 3 · ${esc(s3.title)}</h1>
      <p class="ps-sub">${esc(s3.intro)}</p>
      <div class="ps-cols ps-cols2">
        <div><h2>Aspects</h2><ul class="ps-list">${shapes}</ul></div>
        <div><h2>Also true</h2>${para(s3.alsoTrue)}<h2>Checked, not golden</h2>${para(s3.notGolden)}</div>
      </div>
      <p class="ps-foot">Nine Square by Giacomo Aureo · Made with AI · ${esc(url)}</p>
    </section>`;
}

const SVG_PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin',
  'opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'paint-order', 'letter-spacing', 'display'];

/** A standalone copy of a live <svg>: computed styles written into each element, a background, no interactive parts. */
export function standaloneSvg(live, { background, title } = {}) {
  const clone = live.cloneNode(true);
  const src = [live, ...live.querySelectorAll('*')];
  const dst = [clone, ...clone.querySelectorAll('*')];
  src.forEach((node, i) => {
    const cs = getComputedStyle(node);
    const parent = node === live ? null : getComputedStyle(node.parentNode);
    // I20: write only what differs from the inherited value (or the default), so the copy stays small.
    const style = SVG_PROPS.filter((p) => {
      const v = cs.getPropertyValue(p);
      if (!parent || node.hasAttribute(p)) return true;
      if (p === 'opacity') return v !== '1';
      if (p === 'display') return v !== 'inline';
      return v !== parent.getPropertyValue(p);
    }).map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';');
    dst[i].setAttribute('style', style);
    for (const a of ['class', 'tabindex', 'role', 'aria-label', 'data-id', 'data-rect', 'data-box', 'data-piece', 'id']) dst[i].removeAttribute(a);
  });
  clone.querySelectorAll('title').forEach((t) => t.remove());
  clone.querySelectorAll('[style*="display:none"]').forEach((n) => n.remove());
  const vb = live.getAttribute('viewBox').split(/\s+/).map(Number);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(Math.round(vb[2])));
  clone.setAttribute('height', String(Math.round(vb[3])));
  clone.setAttribute('role', 'img');
  if (title) {
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'title');
    t.textContent = title;
    clone.insertBefore(t, clone.firstChild);
  }
  if (background) {
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('width', '100%'); bg.setAttribute('height', '100%'); bg.setAttribute('fill', background);
    clone.insertBefore(bg, clone.firstChild);
  }
  return new XMLSerializer().serializeToString(clone);
}

/** A class-styled copy for the print sheet: the print stylesheet forces the light palette, so no inlining. */
export function printableSvg(live) {
  const clone = live.cloneNode(true);
  clone.removeAttribute('id');
  clone.removeAttribute('style');
  for (const n of clone.querySelectorAll('[id],[tabindex]')) { n.removeAttribute('id'); n.removeAttribute('tabindex'); }
  clone.querySelectorAll('title').forEach((t) => t.remove());
  return new XMLSerializer().serializeToString(clone);
}

/** Copies text to the clipboard, with a fallback for pages that are not secure. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = document.createElement('textarea');
    box.value = text;
    box.setAttribute('readonly', '');
    box.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.append(box);
    box.select();
    box.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    box.remove();
    return ok;
  }
}
