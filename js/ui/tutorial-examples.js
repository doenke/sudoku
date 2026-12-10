// Examples for the tutorial page (anleitung.html). Each one builds a small
// candidate situation; the page runs the real technique on it and draws what
// it finds. tests/tutorial.test.js checks that every example triggers its
// technique. No DOM here, so Node can import it.

import { buildModel } from '../core/model.js';
import { Grid } from '../core/human/grid.js';
import { bit, maskOf } from '../core/bits.js';
import { TECHNIQUE_BY_KEY } from '../core/human/techniques.js';

export const rc = (r, c) => r * 9 + c;
const row = (r) => Array.from({ length: 9 }, (_, c) => rc(r, c));
const col = (c) => Array.from({ length: 9 }, (_, r) => rc(r, c));
const others = (cells, keep) => cells.filter((c) => !keep.includes(c));

function grid({ cages = [], givens = null } = {}) {
  const g = givens ? Int8Array.from(givens) : new Int8Array(81);
  const model = buildModel({ variant: cages.length ? 'killer' : 'classic', givens: g, cages, level: 0 });
  return new Grid(model, g);
}
const set = (g, cell, digits) => { g.cands[cell] = maskOf(digits); };
const drop = (g, d, cells) => { for (const c of cells) g.cands[c] &= ~bit(d); };
function givens(list) {
  const v = new Int8Array(81);
  for (const [r, c, d] of list) v[rc(r, c)] = d;
  return v;
}

/**
 * view: digit (show only this digit everywhere) or cells (show all candidates
 *       of these cells; eliminated digits elsewhere are shown struck through)
 * highlight: pattern cells, secondary: further marked cells (e.g. a house)
 * links: [cellA, digitA, cellB, digitB, 'strong' | 'weak'] for chains
 * crop: [firstRow, lastRow] to draw only part of the grid
 */
export const EXAMPLES = {
  nakedSingle: {
    tech: 'nakedSingle',
    build: () => grid({ givens: givens([[4, 0, 1], [4, 1, 2], [4, 2, 3], [0, 4, 4], [1, 4, 5], [8, 4, 6], [3, 3, 7], [5, 5, 8]]) }),
    view: { cells: [rc(4, 4)] },
    highlight: [rc(4, 4)],
    secondary: [...row(4), ...col(4), rc(3, 3), rc(3, 5), rc(5, 3), rc(5, 5)],
  },
  hiddenSingle: {
    tech: 'hiddenSingle',
    build: () => grid({ givens: givens([[2, 1, 7], [1, 5, 7], [4, 6, 7], [7, 7, 7], [0, 1, 3], [0, 4, 1]]) }),
    view: { digit: 7 },
    highlight: [rc(0, 8)],
    secondary: row(0),
  },
  cageCombo: {
    tech: 'cageCombo',
    build: () => grid({ cages: [{ cells: [rc(0, 0), rc(0, 1)], sum: 3 }, { cells: [rc(1, 0), rc(1, 1), rc(1, 2)], sum: 23 }] }),
    view: { cells: [rc(0, 0), rc(0, 1), rc(1, 0), rc(1, 1), rc(1, 2)] },
    crop: [0, 2],
  },
  pointing: {
    tech: 'lockedCandidates',
    build: () => { const g = grid(); drop(g, 4, [rc(1, 0), rc(1, 1), rc(1, 2), rc(2, 0), rc(2, 1), rc(2, 2)]); drop(g, 4, [rc(1, 5), rc(2, 7), rc(4, 3), rc(5, 8)]); return g; },
    view: { digit: 4 },
    highlight: [rc(0, 0), rc(0, 1), rc(0, 2)],
    crop: [0, 2],
  },
  boxLine: {
    tech: 'lockedCandidates',
    build: () => { const g = grid(); drop(g, 2, others(row(4), [rc(4, 0), rc(4, 1)])); return g; },
    view: { digit: 2 },
    highlight: [rc(4, 0), rc(4, 1)],
    crop: [3, 5],
  },
  nakedPair: {
    tech: 'nakedPair',
    build: () => { const g = grid(); set(g, rc(0, 0), [1, 2]); set(g, rc(0, 4), [1, 2]); for (const c of [1, 2, 3, 5, 6, 7, 8]) set(g, rc(0, c), [1, 2, 3, 5, 8].filter((d, k) => (k + c) % 2 || d < 3)); return g; },
    view: { cells: row(0) },
    highlight: [rc(0, 0), rc(0, 4)],
    crop: [0, 0],
  },
  nakedTriple: {
    tech: 'nakedTriple',
    build: () => { const g = grid(); set(g, rc(0, 0), [1, 2]); set(g, rc(0, 4), [2, 3]); set(g, rc(0, 8), [1, 3]); for (const c of [1, 2, 3, 5, 6, 7]) set(g, rc(0, c), c % 2 ? [1, 4, 6] : [3, 5, 9]); return g; },
    view: { cells: row(0) },
    highlight: [rc(0, 0), rc(0, 4), rc(0, 8)],
    crop: [0, 0],
  },
  hiddenPair: {
    tech: 'hiddenPair',
    build: () => { const g = grid(); drop(g, 6, others(row(0), [rc(0, 0), rc(0, 5)])); drop(g, 7, others(row(0), [rc(0, 0), rc(0, 5)])); set(g, rc(0, 0), [2, 4, 6, 7]); set(g, rc(0, 5), [3, 6, 7, 9]); for (const c of [1, 2, 3, 4, 6, 7, 8]) set(g, rc(0, c), [[1, 2], [3, 4], [5, 8], [2, 9], [1, 5], [4, 8], [3, 9]][[1, 2, 3, 4, 6, 7, 8].indexOf(c)]); return g; },
    view: { cells: row(0) },
    highlight: [rc(0, 0), rc(0, 5)],
    crop: [0, 0],
  },
  sumElimination: {
    tech: 'sumElimination',
    build: () => { const g = grid({ cages: [{ cells: [rc(0, 0), rc(0, 1)], sum: 10 }] }); set(g, rc(0, 0), [1, 2, 3]); set(g, rc(0, 1), [1, 2, 3, 4, 6, 7, 8, 9]); return g; },
    view: { cells: [rc(0, 0), rc(0, 1)] },
    highlight: [rc(0, 0)],
    crop: [0, 1],
  },
  cagePointing: {
    tech: 'cagePointing',
    build: () => { const g = grid({ cages: [{ cells: [rc(0, 3), rc(0, 4)], sum: 3 }] }); set(g, rc(0, 3), [1, 2]); set(g, rc(0, 4), [1, 2]); return g; },
    view: { cells: [rc(0, 3), rc(0, 4)] },
    highlight: [rc(0, 3), rc(0, 4)],
    crop: [0, 2],
  },
  innies45: {
    tech: 'innies45',
    build: () => grid({ cages: [{ cells: [0, 1, 2, 3, 4], sum: 15 }, { cells: [5, 6, 7], sum: 24 }, { cells: [8, 17], sum: 10 }] }),
    view: { cells: [rc(0, 8)] },
    highlight: [rc(0, 8)],
    secondary: row(0),
    crop: [0, 1],
  },
  xWing: {
    tech: 'xWing',
    build: () => { const g = grid(); drop(g, 5, others(row(1), [rc(1, 1), rc(1, 5)])); drop(g, 5, others(row(6), [rc(6, 1), rc(6, 5)])); drop(g, 5, [rc(0, 0), rc(2, 3), rc(3, 7), rc(4, 2), rc(5, 4), rc(7, 6), rc(8, 8), rc(0, 7), rc(4, 8)]); return g; },
    view: { digit: 5 },
    highlight: [rc(1, 1), rc(1, 5), rc(6, 1), rc(6, 5)],
    links: [[rc(1, 1), 5, rc(1, 5), 5, 'strong'], [rc(6, 1), 5, rc(6, 5), 5, 'strong']],
  },
  swordfish: {
    tech: 'swordfish',
    build: () => { const g = grid(); drop(g, 3, others(row(0), [rc(0, 0), rc(0, 4)])); drop(g, 3, others(row(3), [rc(3, 4), rc(3, 8)])); drop(g, 3, others(row(7), [rc(7, 0), rc(7, 8)])); drop(g, 3, [rc(1, 1), rc(2, 6), rc(4, 2), rc(5, 7), rc(6, 3), rc(8, 5), rc(1, 3), rc(5, 2)]); return g; },
    view: { digit: 3 },
    highlight: [rc(0, 0), rc(0, 4), rc(3, 4), rc(3, 8), rc(7, 0), rc(7, 8)],
  },
  jellyfish: {
    tech: 'jellyfish',
    build: () => { const g = grid(); drop(g, 9, others(row(0), [rc(0, 0), rc(0, 3)])); drop(g, 9, others(row(2), [rc(2, 3), rc(2, 6)])); drop(g, 9, others(row(4), [rc(4, 6), rc(4, 8)])); drop(g, 9, others(row(7), [rc(7, 0), rc(7, 8)])); return g; },
    view: { digit: 9 },
    highlight: [rc(0, 0), rc(0, 3), rc(2, 3), rc(2, 6), rc(4, 6), rc(4, 8), rc(7, 0), rc(7, 8)],
  },
  xyWing: {
    tech: 'xyWing',
    build: () => { const g = grid(); set(g, rc(0, 0), [1, 2]); set(g, rc(0, 4), [1, 3]); set(g, rc(4, 0), [2, 3]); set(g, rc(4, 4), [3, 5, 8]); return g; },
    view: { cells: [rc(0, 0), rc(0, 4), rc(4, 0), rc(4, 4)] },
    highlight: [rc(0, 0), rc(0, 4), rc(4, 0)],
    crop: [0, 5],
  },
  xyzWing: {
    tech: 'xyzWing',
    build: () => { const g = grid(); set(g, rc(0, 0), [1, 2, 3]); set(g, rc(0, 1), [1, 3]); set(g, rc(0, 4), [2, 3]); for (const c of [2, 3, 5, 6, 7, 8]) set(g, rc(0, c), [3, 4 + (c % 3), 8]); return g; },
    view: { cells: [rc(0, 0), rc(0, 1), rc(0, 4), rc(0, 2), rc(0, 3)] },
    highlight: [rc(0, 0), rc(0, 1), rc(0, 4)],
    crop: [0, 2],
  },
  uniqueRectangle: {
    tech: 'uniqueRectangle',
    build: () => { const g = grid(); for (const c of [rc(0, 0), rc(0, 3), rc(1, 0)]) set(g, c, [1, 2]); set(g, rc(1, 3), [1, 2, 5, 7]); return g; },
    view: { cells: [rc(0, 0), rc(0, 3), rc(1, 0), rc(1, 3)] },
    highlight: [rc(0, 0), rc(0, 3), rc(1, 0), rc(1, 3)],
    crop: [0, 2],
  },
  comboConflict: {
    tech: 'comboConflict',
    build: () => { const g = grid({ cages: [{ cells: [rc(0, 0), rc(0, 1)], sum: 10 }] }); drop(g, 9, row(0).slice(2)); for (const c of [0, 1]) set(g, rc(0, c), [1, 2, 3, 4, 6, 7, 8, 9]); return g; },
    view: { cells: [rc(0, 0), rc(0, 1)] },
    highlight: [rc(0, 0), rc(0, 1)],
    secondary: row(0),
    crop: [0, 1],
  },
  cageSplit: {
    tech: 'cageSplit',
    build: () => { const g = grid({ cages: [{ cells: [0, 1], sum: 3 }, { cells: [2, 3, 4, 5, 6, 7, 11], sum: 42 }, { cells: [8, 17], sum: 10 }] }); set(g, 11, [8, 9]); return g; },
    view: { cells: [rc(0, 8), rc(1, 2)] },
    highlight: [rc(0, 8), rc(1, 2)],
    secondary: row(0),
    crop: [0, 2],
  },
  multi45: {
    tech: 'multi45',
    build: () => {
      const sol = [1, 2, 3, 4, 5, 6, 7, 8, 9, 4, 5, 6, 7, 8, 9, 1, 2, 3];
      const cages = [];
      for (let c = 0; c < 8; c++) cages.push({ cells: [c, c + 9], sum: sol[c] + sol[c + 9] });
      cages.push({ cells: [8, 17, 26], sum: 16 });
      return grid({ cages });
    },
    view: { cells: [rc(0, 8), rc(1, 8)] },
    highlight: [rc(0, 8), rc(1, 8)],
    secondary: [...row(0), ...row(1)],
    crop: [0, 3],
  },
  xChain: {
    tech: 'xChain',
    build: () => { const g = grid(); drop(g, 1, others(col(0), [rc(0, 0), rc(6, 0)])); drop(g, 1, others(col(4), [rc(1, 4), rc(6, 4)])); drop(g, 1, [rc(2, 2), rc(3, 6), rc(4, 8), rc(5, 3), rc(7, 7), rc(8, 5), rc(0, 6), rc(1, 7), rc(2, 8)]); return g; },
    view: { digit: 1 },
    highlight: [rc(0, 0), rc(6, 0), rc(6, 4), rc(1, 4)],
    links: [[rc(0, 0), 1, rc(6, 0), 1, 'strong'], [rc(6, 0), 1, rc(6, 4), 1, 'weak'], [rc(6, 4), 1, rc(1, 4), 1, 'strong']],
  },
  xyChain: {
    tech: 'xyChain',
    build: () => { const g = grid(); set(g, rc(0, 0), [1, 2]); set(g, rc(0, 4), [2, 3]); set(g, rc(4, 4), [3, 4]); set(g, rc(4, 8), [1, 4]); set(g, rc(0, 8), [1, 6, 7]); set(g, rc(4, 0), [1, 5, 9]); return g; },
    view: { cells: [rc(0, 0), rc(0, 4), rc(4, 4), rc(4, 8), rc(0, 8), rc(4, 0)] },
    highlight: [rc(0, 0), rc(0, 4), rc(4, 4), rc(4, 8)],
    links: [[rc(0, 0), 2, rc(0, 4), 2, 'weak'], [rc(0, 4), 3, rc(4, 4), 3, 'weak'], [rc(4, 4), 4, rc(4, 8), 4, 'weak']],
    crop: [0, 5],
  },
  aic: {
    tech: 'aic',
    build: () => {
      const g = grid();
      drop(g, 5, others(row(0), [rc(0, 0), rc(0, 6)]));
      drop(g, 7, others(col(6), [rc(0, 6), rc(4, 6)]));
      drop(g, 8, others(row(4), [rc(4, 0), rc(4, 6)]));
      set(g, rc(0, 0), [2, 5, 8]);
      set(g, rc(0, 6), [5, 7]);
      set(g, rc(4, 6), [7, 8]);
      set(g, rc(4, 0), [3, 5, 8]);
      return g;
    },
    view: { cells: [rc(0, 0), rc(0, 6), rc(4, 6), rc(4, 0)] },
    highlight: [rc(0, 0), rc(0, 6), rc(4, 6), rc(4, 0)],
    links: [[rc(0, 0), 5, rc(0, 6), 5, 'strong'], [rc(0, 6), 5, rc(0, 6), 7, 'weak'], [rc(0, 6), 7, rc(4, 6), 7, 'strong'], [rc(4, 6), 7, rc(4, 6), 8, 'weak'], [rc(4, 6), 8, rc(4, 0), 8, 'strong']],
    crop: [0, 5],
  },
  forcingChain: {
    tech: 'forcingChain',
    build: () => {
      const g = grid();
      set(g, rc(0, 0), [1, 2, 3]);
      set(g, rc(0, 4), [1, 5]);
      set(g, rc(4, 0), [2, 5]);
      set(g, rc(0, 8), [3, 6]);
      set(g, rc(4, 8), [5, 6]);
      set(g, rc(4, 4), [4, 5, 8]);
      return g;
    },
    view: { cells: [rc(0, 0), rc(0, 4), rc(4, 0), rc(0, 8), rc(4, 8), rc(4, 4)] },
    highlight: [rc(0, 0)],
    secondary: [rc(0, 4), rc(4, 0), rc(0, 8), rc(4, 8)],
    crop: [0, 5],
  },
};

/** The step the real technique finds in an example. */
export function exampleStep(ex, g) {
  return TECHNIQUE_BY_KEY[ex.tech].find(g) || {};
}

/**
 * Notes a player would have in the app before the step: all candidates of the
 * shown cells, elsewhere only the focus digit and the candidates that go.
 */
export function appNotes(ex, g, step = exampleStep(ex, g)) {
  const gone = new Uint16Array(81);
  for (const [c, m] of step.elim || []) gone[c] |= m;
  const shown = new Set(ex.view.cells || []);
  const notes = new Uint16Array(81);
  for (let i = 0; i < 81; i++) {
    if (g.values[i]) continue;
    for (let d = 1; d <= 9; d++) {
      const b = bit(d);
      if (!(g.cands[i] & b)) continue;
      if (shown.has(i) || gone[i] & b || d === ex.view.digit) notes[i] |= b;
    }
  }
  return notes;
}
