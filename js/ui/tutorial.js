// Tutorial page: draws every <figure data-example="key"> from
// tutorial-examples.js. The marked eliminations and placements come from the
// real technique, run on the example.

import { EXAMPLES } from './tutorial-examples.js';
import { TECHNIQUE_BY_KEY } from '../core/human/techniques.js';
import { bit } from '../core/bits.js';
import { cageOutline } from './board.js';

const U = 100;
const rowOf = (i) => (i / 9) | 0;
const colOf = (i) => i % 9;

function candPos(cell, d, killer) {
  // with cages the candidates sit below the sum label
  const x = colOf(cell) * U + (killer ? 26 : 20) + ((d - 1) % 3) * (killer ? 26 : 30);
  const y = rowOf(cell) * U + (killer ? 47 : 30) + Math.floor((d - 1) / 3) * (killer ? 22 : 30);
  return [x, y];
}

function draw(ex) {
  const g = ex.build();
  const step = TECHNIQUE_BY_KEY[ex.tech].find(g) || {};
  const { model } = g;
  const killer = model.cages.length > 0;
  const [r0, r1] = ex.crop || [0, 8];
  const elim = new Map();
  for (const [c, m] of step.elim || []) elim.set(c, (elim.get(c) || 0) | m);
  const place = new Map((step.place || []).map(([c, d]) => [c, d]));
  const highlight = new Set(ex.highlight || []);
  const secondary = new Set(ex.secondary || []);
  const shown = new Set(ex.view.cells || []);
  const out = [];
  const y0 = r0 * U, h = (r1 - r0 + 1) * U;

  out.push(`<rect class="bg" x="0" y="${y0}" width="900" height="${h}"/>`);
  for (let i = r0 * 9; i < (r1 + 1) * 9; i++) {
    const cls = place.has(i) ? 'f-place' : highlight.has(i) ? 'f-hi' : secondary.has(i) ? 'f-sec' : '';
    if (cls) out.push(`<rect class="${cls}" x="${colOf(i) * U}" y="${rowOf(i) * U}" width="${U}" height="${U}"/>`);
  }
  // grid lines
  for (let k = 1; k < 9; k++) out.push(`<line class="${k % 3 ? 'thin' : 'thick'}" x1="${k * U}" y1="${y0}" x2="${k * U}" y2="${y0 + h}"/>`);
  for (let r = r0 + 1; r <= r1; r++) out.push(`<line class="${r % 3 ? 'thin' : 'thick'}" x1="0" y1="${r * U}" x2="900" y2="${r * U}"/>`);
  // cages
  model.cages.forEach((cage, k) => {
    if (cage.cells.every((c) => rowOf(c) < r0 || rowOf(c) > r1)) return;
    out.push(`<path class="cage" d="${cageOutline(model.cellCage, k, cage.cells[0], cage.sum)}"/>`);
    const f = cage.cells[0];
    out.push(`<text class="sum" x="${colOf(f) * U + 10}" y="${rowOf(f) * U + 27}">${cage.sum}</text>`);
  });
  // digits and candidates
  for (let i = r0 * 9; i < (r1 + 1) * 9; i++) {
    const cx = colOf(i) * U + 50, cy = rowOf(i) * U + 50;
    if (g.values[i]) { out.push(`<text class="given" x="${cx}" y="${cy + 20}">${g.values[i]}</text>`); continue; }
    if (place.has(i)) { out.push(`<text class="placed" x="${cx}" y="${cy + 20}">${place.get(i)}</text>`); continue; }
    const gone = elim.get(i) || 0;
    for (let d = 1; d <= 9; d++) {
      if (!(g.cands[i] & bit(d))) continue;
      const struck = (gone & bit(d)) !== 0;
      // shown cells: all candidates; elsewhere only the focus digit and what goes
      if (!shown.has(i) && !struck && d !== ex.view.digit) continue;
      const [x, y] = candPos(i, d, killer);
      out.push(`<text class="cand${struck ? ' struck' : ''}${killer ? ' small' : ''}" x="${x}" y="${y}">${d}</text>`);
      if (struck) out.push(`<line class="strike" x1="${x - 11}" y1="${y - 8}" x2="${x + 11}" y2="${y - 8}"/>`);
    }
  }
  // chain links
  for (const [a, da, b, db, kind] of ex.links || []) {
    const [x1, yy1] = candPos(a, da, killer), [x2, yy2] = candPos(b, db, killer);
    out.push(`<line class="link ${kind}" x1="${x1}" y1="${yy1 - 7}" x2="${x2}" y2="${yy2 - 7}"/>`);
    out.push(`<circle class="node" cx="${x1}" cy="${yy1 - 7}" r="12"/><circle class="node" cx="${x2}" cy="${yy2 - 7}" r="12"/>`);
  }
  out.push(`<rect class="border" x="0" y="${y0}" width="900" height="${h}"/>`);
  return `<svg viewBox="-4 ${y0 - 4} 908 ${h + 8}" role="img">${out.join('')}</svg>`;
}

function darkTheme() {
  const t = document.documentElement.dataset.theme;
  if (t) return t === 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

for (const fig of document.querySelectorAll('figure[data-example]')) {
  const ex = EXAMPLES[fig.dataset.example];
  if (!ex) continue;
  try {
    const key = fig.dataset.example;
    const shot = `img/anleitung/${key}-${darkTheme() ? 'dunkel' : 'hell'}.jpg`;
    fig.insertAdjacentHTML('afterbegin', `<div class="pair">
      <div class="pane"><p class="pane-label">So sieht es in der App aus</p>
        <img src="${shot}" alt="Screenshot des Beispiels im Spielgitter der App" loading="lazy" decoding="async"></div>
      <div class="pane"><p class="pane-label">Was die Technik findet</p>${draw(ex)}</div>
    </div>`);
  } catch (e) {
    console.error(fig.dataset.example, e);
  }
}
