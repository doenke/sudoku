// Combination calculator: a movable, non-modal panel. Enter a number of
// cells and a sum, mark digits as required or excluded, and see every set of
// distinct digits that fits.

import { combosFor } from '../core/combos.js';
import { bit, digitsOf } from '../core/bits.js';
import { load, save } from './store.js';

const $ = (id) => document.getElementById(id);

export function createCalc() {
  const panel = $('calc');
  // struck: combination masks the player ruled out by tapping them
  const state = { cells: 2, sum: 10, required: 0, excluded: 0, struck: new Set() };
  const cellsOut = $('calc-cells'), sumIn = $('calc-sum');

  // digit buttons: neutral -> required -> excluded -> neutral
  const digitButtons = [];
  for (let d = 1; d <= 9; d++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = d;
    b.addEventListener('click', () => {
      const m = bit(d);
      if (state.required & m) { state.required &= ~m; state.excluded |= m; }
      else if (state.excluded & m) state.excluded &= ~m;
      else state.required |= m;
      update();
    });
    $('calc-digits').append(b);
    digitButtons.push(b);
  }

  const clamp = () => {
    state.cells = Math.min(9, Math.max(1, state.cells));
    state.sum = Math.min(45, Math.max(1, state.sum || 0));
  };
  /** A new cell count or sum is a new question: the digit marks start over. */
  const setTarget = (cells, sum, writeSum = true) => {
    const before = [state.cells, state.sum];
    state.cells = cells;
    state.sum = sum;
    clamp();
    if (state.cells !== before[0] || state.sum !== before[1]) { state.required = 0; state.excluded = 0; state.struck.clear(); }
    update(writeSum);
  };
  $('calc-cells-minus').addEventListener('click', () => setTarget(state.cells - 1, state.sum));
  $('calc-cells-plus').addEventListener('click', () => setTarget(state.cells + 1, state.sum));
  $('calc-sum-minus').addEventListener('click', () => setTarget(state.cells, state.sum - 1));
  $('calc-sum-plus').addEventListener('click', () => setTarget(state.cells, state.sum + 1));
  sumIn.addEventListener('input', () => {
    const v = parseInt(sumIn.value, 10);
    if (!Number.isNaN(v)) setTarget(state.cells, v, false);
  });
  sumIn.addEventListener('change', () => update());
  $('calc-reset').addEventListener('click', () => { state.required = 0; state.excluded = 0; state.struck.clear(); update(); });
  $('calc-close').addEventListener('click', () => close());

  function update(writeSum = true) {
    clamp();
    cellsOut.textContent = state.cells;
    if (writeSum) sumIn.value = state.sum;
    digitButtons.forEach((b, k) => {
      const m = bit(k + 1);
      const mode = state.required & m ? 'must' : state.excluded & m ? 'out' : '';
      b.className = mode;
      b.setAttribute('aria-label', `${k + 1}${mode === 'must' ? ' muss vorkommen' : mode === 'out' ? ' ausgestrichen' : ''}`);
    });
    const list = combosFor(state.sum, state.cells)
      .filter((m) => (m & state.required) === state.required && !(m & state.excluded))
      .map((m) => ({ m, text: digitsOf(m).join('') }))
      .sort((a, b) => a.text.localeCompare(b.text));
    const left = list.filter(({ m }) => !state.struck.has(m));
    const n = left.length;
    const struckCount = list.length - n;
    $('calc-count').textContent = (n === 1 ? '1 Möglichkeit' : `${n} Möglichkeiten`) + (struckCount ? ` (${struckCount} weggeklickt)` : '');
    const ul = $('calc-list');
    if (!list.length) {
      ul.innerHTML = '<li class="empty">Keine Kombination passt.</li>';
      $('calc-summary').textContent = '';
    } else {
      ul.replaceChildren(...list.map(({ m, text }) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        const out = state.struck.has(m);
        b.className = out ? 'out' : '';
        b.setAttribute('aria-pressed', String(out));
        b.title = out ? 'weggeklickt – antippen zum Zurückholen' : 'antippen zum Wegklicken';
        b.addEventListener('click', () => {
          if (state.struck.has(m)) state.struck.delete(m); else state.struck.add(m);
          update(false);
        });
        li.append(b);
        return li;
      }));
      let all = 0x1ff, any = 0;
      for (const { m } of left) { all &= m; any |= m; }
      const parts = [];
      if (n && all) parts.push(`in allen: ${digitsOf(all).join(' ')}`);
      const never = 0x1ff & ~any & ~state.excluded;
      if (never) parts.push(`nie: ${digitsOf(never).join(' ')}`);
      $('calc-summary').textContent = parts.join(' · ');
    }
    if (!panel.hidden) place(panel.offsetLeft, panel.offsetTop);
  }

  // ---- Dragging by the title bar ----
  const handle = $('calc-head');
  let drag = null;
  handle.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    const r = panel.getBoundingClientRect();
    drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top };
    handle.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  handle.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    place(e.clientX - drag.dx, e.clientY - drag.dy);
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    const r = panel.getBoundingClientRect();
    save('calc', { x: r.left, y: r.top });
  };
  handle.addEventListener('pointerup', endDrag);
  handle.addEventListener('pointercancel', endDrag);

  function place(x, y) {
    const w = panel.offsetWidth, h = panel.offsetHeight;
    x = Math.min(Math.max(4, x), window.innerWidth - w - 4);
    y = Math.min(Math.max(4, y), Math.max(4, window.innerHeight - h - 4)); // keep it fully visible
    panel.style.left = `${x}px`;
    panel.style.top = `${y}px`;
  }
  window.addEventListener('resize', () => {
    if (!panel.hidden) place(panel.offsetLeft, panel.offsetTop);
  });

  function open(preset) {
    if (preset) apply(preset);
    panel.hidden = false;
    update(); // fill first, so the placement knows the real height
    const pos = load('calc', null);
    if (pos) place(pos.x, pos.y);
    else {
      // default: lower part of the screen on phones, next to the board on laptops
      const wide = window.innerWidth >= 860;
      place(wide ? window.innerWidth - panel.offsetWidth - 24 : (window.innerWidth - panel.offsetWidth) / 2,
        wide ? 90 : window.innerHeight - panel.offsetHeight - 12);
    }
  }

  function close() { panel.hidden = true; }

  /** preset: { cells, sum? } from the current selection. */
  function apply(preset) {
    setTarget(preset.cells, preset.sum || state.sum, true);
  }

  return {
    open,
    close,
    toggle: (preset) => (panel.hidden ? open(preset) : close()),
    isOpen: () => !panel.hidden,
    apply,
  };
}
