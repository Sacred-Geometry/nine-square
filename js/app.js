// Nine Square: loads data/figure.json and draws it with the shared figure engine.
import { buildConstruction } from './geometry.js';
import { Figure } from './figure.js';

const errorBox = document.getElementById('data-errors');
function fail(msg) { errorBox.hidden = false; errorBox.textContent = msg; }

// Links that leave the page open in a new tab.
for (const a of document.querySelectorAll('a[href^="http"]')) { a.target = '_blank'; a.rel = 'noopener'; }

async function main() {
  const res = await fetch('data/figure.json');
  if (!res.ok) throw new Error(`Could not load data/figure.json (${res.status}).`);
  const data = await res.json();
  const c = buildConstruction(data.construction);
  const fig = new Figure(document.getElementById('figure'), { readout: document.getElementById('readout') });
  fig.set(c);
  fig.show(c.steps.length, false, false);
  document.getElementById('caption').textContent = c.steps.map((s) => s.caption).join(' ');
  document.getElementById('zoom-in').onclick = () => fig.zoom(1.25);
  document.getElementById('zoom-out').onclick = () => fig.zoom(1 / 1.25);
  document.getElementById('zoom-fit').onclick = () => fig.fit(true);
}
main().catch((e) => fail(e.message));
