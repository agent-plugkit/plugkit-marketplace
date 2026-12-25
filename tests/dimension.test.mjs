import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import vm from 'node:vm';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const plugin = join(root, 'plugins/musekit');
const source = readFileSync(join(plugin, 'assets/dimension.js'), 'utf8');

// Load the file the way a page does: a classic script that sets one global.
const context = vm.createContext({});
vm.runInContext(source, context);
const D = context.MusekitDimension;
const plain = (value) => JSON.parse(JSON.stringify(value));

test('the dimension module is a dependency-free classic script', () => {
  for (const name of ['mount', 'dimension', 'callout', 'place']) assert.equal(typeof D[name], 'function', name);
  assert.doesNotMatch(source, /^\s*(import|export)\s/m);
  assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest|require)\s*\(|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
  // Single-file pages inline the module, so nothing in it may close its element early.
  assert.doesNotMatch(source, /<\/script/i);
});

test('every seed that names the module ships with it', () => {
  const seeds = ['grid/lines-make-cells', 'motion/lines-pull-out', 'data-encoding/measured-span', 'technique/measure-one-thing', 'shape/drawing-lines'];
  const naming = seeds.filter((seed) => readFileSync(join(plugin, `skills/musepool/library/seeds/${seed}.md`), 'utf8').includes('assets/dimension.js'));
  assert.ok(naming.length > 0);
  for (const seed of naming) {
    const text = readFileSync(join(plugin, `skills/musepool/library/seeds/${seed}.md`), 'utf8');
    const tools = /^tools: \[(.+)\]$/m.exec(text)?.[1].split(', ') ?? [];
    assert.ok(tools.includes('assets/dimension.js'), `${seed} mentions the module without listing it in tools`);
    for (const tool of tools) assert.ok(existsSync(join(plugin, tool)), tool);
  }
});

test('a long span keeps its arrows inside, tips on the two lines', () => {
  const span = { from: { main: 100, cross: 300 }, to: { main: 500, cross: 260 }, reach: [0, 800], line: 40 };
  const g = plain(D.dimension(span));
  assert.deepEqual(g.rules, [{ main: 100, a: 0, b: 800 }, { main: 500, a: 0, b: 800 }]);
  assert.deepEqual(g.bars, [{ cross: 40, a: 100, b: 500 }]);
  assert.deepEqual(g.heads, [{ cross: 40, main: 100, dir: -1 }, { cross: 40, main: 500, dir: 1 }]);
});

test('a gap too small for two arrows is pinched from outside', () => {
  const g = plain(D.dimension({ from: { main: 480, cross: 300 }, to: { main: 500, cross: 260 }, reach: [0, 800], line: 40 }));
  assert.equal(g.bars.length, 2);
  assert.ok(g.bars[0].a < 480 && g.bars[0].b === 480 && g.bars[1].a === 500 && g.bars[1].b > 500);
  assert.deepEqual(g.heads.map((h) => [h.main, h.dir]), [[480, 1], [500, -1]]);
  // The gap has closed: both tips meet on the same line.
  const shut = plain(D.dimension({ from: { main: 500, cross: 300 }, to: { main: 500, cross: 260 }, reach: [0, 800], line: 40 }));
  assert.deepEqual(shut.heads.map((h) => h.main), [500, 500]);
});

test('lines leave the thing first, the arrows follow, and nothing is drawn at rest', () => {
  const span = { from: { main: 100, cross: 300 }, to: { main: 500, cross: 260 }, reach: [0, 800], line: 40 };
  assert.deepEqual(plain(D.dimension({ ...span, p: 0 })), { rules: [], bars: [], heads: [] });
  const early = plain(D.dimension({ ...span, p: 0.3 }));
  assert.equal(early.bars.length, 0);
  assert.ok(early.rules[0].a > 0 && early.rules[0].a < 300 && early.rules[0].b > 300 && early.rules[0].b < 800);
  const late = plain(D.dimension({ ...span, p: 0.8 }));
  assert.equal(late.heads.length, 0);
  assert.ok(late.bars[0].a > 100 && late.bars[0].b < 500);
});

test('one side can stay still, and lines without a bar only connect', () => {
  const span = { from: { main: 100, cross: 300 }, to: { main: 500, cross: 260 }, reach: [900], line: null };
  const g = plain(D.dimension({ ...span, pull: 'from' }));
  assert.deepEqual(g.rules, [{ main: 100, a: 300, b: 900 }]);
  assert.deepEqual([g.bars, g.heads], [[], []]);
  assert.equal(D.dimension({ ...span, pull: 'none', line: 20 }).rules.length, 0);
});

test('a chosen row opens into a plate beside it, or below it when there is no room beside', () => {
  const row = { left: 0, right: 600, top: 200, bottom: 240 };
  const beside = plain(D.callout(row, { left: 640, right: 1000, top: 60, bottom: 700 }));
  assert.deepEqual(beside.fill, [[600, 200], [640, 60], [640, 700], [600, 240]]);
  assert.deepEqual(beside.lines[0], [[0, 200], [600, 200], [640, 60], [1000, 60]]);
  const below = plain(D.callout(row, { left: 0, right: 600, top: 240, bottom: 640 }));
  assert.deepEqual(below.fill, [[0, 240], [0, 240], [600, 240], [600, 240]]);
  assert.deepEqual(below.lines[0], [[0, 200], [0, 240], [0, 240], [0, 640]]);
});

test('positions read as selector, side and shift, and a typo says how to write one', () => {
  assert.deepEqual(plain(D.place('#cell@right-24')), { selector: '#cell', side: 'right', shift: -24 });
  assert.deepEqual(plain(D.place('@left')), { selector: '', side: 'left', shift: 0 });
  assert.throws(() => D.place('#cell right'), /读不懂/);
});
