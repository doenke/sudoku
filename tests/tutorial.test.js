// Every example of the tutorial page must trigger its technique, so the
// pictures always show what the solver really does.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { EXAMPLES } from '../js/ui/tutorial-examples.js';
import { TECHNIQUE_BY_KEY } from '../js/core/human/techniques.js';

const page = readFileSync(new URL('../anleitung.html', import.meta.url), 'utf8');

for (const [key, ex] of Object.entries(EXAMPLES)) {
  test(`tutorial example ${key} triggers ${ex.tech}`, () => {
    const g = ex.build();
    const t = TECHNIQUE_BY_KEY[ex.tech];
    assert.ok(t.applies(g.model), 'technique applies');
    const step = t.find(g);
    assert.ok(step, 'technique finds a step');
    assert.ok((step.place || []).length + (step.elim || []).length > 0, 'step changes something');
    assert.ok(page.includes(`data-example="${key}"`), 'example is shown on the page');
    for (const s of ['hell', 'dunkel']) {
      assert.ok(existsSync(new URL(`../img/anleitung/${key}-${s}.jpg`, import.meta.url)), `screenshot ${key}-${s} (node tools/tutorial-shots.mjs)`);
    }
  });
}

test('every figure on the tutorial page has an example', () => {
  for (const [, key] of page.matchAll(/data-example="([^"]+)"/g)) assert.ok(EXAMPLES[key], key);
});
