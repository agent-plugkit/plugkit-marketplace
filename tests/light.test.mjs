import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import vm from 'node:vm';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const plugin = join(root, 'plugins/musekit');
const source = readFileSync(join(plugin, 'assets/light.js'), 'utf8');

// Load the file the way a page does: a classic script that sets one global.
const context = vm.createContext({});
vm.runInContext(source, context);
const L = context.MusekitLight;
const box = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height });

test('the light module is a dependency-free classic script', () => {
  for (const name of ['mount', 'shape', 'between', 'progress', 'pads']) assert.equal(typeof L[name], 'function', name);
  assert.doesNotMatch(source, /^\s*(import|export)\s/m);
  assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest|require)\s*\(|https?:\/\//);
  // Single-file pages inline the module, so nothing in it may close the script element early.
  assert.doesNotMatch(source, /<\/script/i);
});

test('the seeds ship the module with the wall and the leaves', () => {
  for (const seed of ['depth/light-on-wall', 'motion/light-leads']) {
    const text = readFileSync(join(plugin, `skills/musepool/library/seeds/${seed}.md`), 'utf8');
    const tools = /^tools: \[(.+)\]$/m.exec(text)[1].split(', ');
    assert.ok(tools.includes('assets/light.js'), seed);
    for (const tool of tools) assert.ok(existsSync(join(plugin, tool)), tool);
  }
});

test('each shape wraps the element it is written on', () => {
  const circle = L.shape(box(100, 50, 300, 200), 'circle', [0, 0, 0, 0]);
  assert.deepEqual([circle.x, circle.y, circle.w, circle.h, circle.top, circle.foot], [250, 150, 150, 150, 150, 150]);
  const arch = L.shape(box(0, 0, 200, 400), 'arch', L.pads('20 30 0'));
  // The arch is round on top, straight down to the floor.
  assert.deepEqual([arch.w, arch.h, arch.y, arch.top, arch.foot], [130, 210, 190, 130, 0]);
  const beam = L.shape(box(0, 0, 900, 240), 'beam', [0, 0, 0, 0], 90);
  assert.deepEqual([beam.top, beam.foot], [90, 90]);
  assert.equal(L.shape(box(0, 0, 900, 100), 'beam', [0, 0, 0, 0]).top, 50);
  assert.equal(L.shape(box(0, 0, 100, 100), 'box', [0, 0, 0, 0]).top, 0);
});

test('padding reads like the CSS shorthand', () => {
  assert.deepEqual([...L.pads('8')], [8, 8, 8, 8]);
  assert.deepEqual([...L.pads('4 900')], [4, 900, 4, 900]);
  assert.deepEqual([...L.pads('20 28 0')], [20, 28, 0, 28]);
  assert.deepEqual([...L.pads(undefined)], [0, 0, 0, 0]);
});

test('scrolling only picks a stop, and the line goes first whichever way the page scrolls', () => {
  const at = [0, 1000, 2000];
  assert.deepEqual({ ...L.progress(at, -50, true) }, { light: 0, line: 0 });
  assert.deepEqual({ ...L.progress(at, 5000, true) }, { light: 2, line: 2 });
  assert.deepEqual({ ...L.progress([], 100, true) }, { light: 0, line: 0 });
  for (const y of [900, 1000, 1070]) assert.equal(L.progress(at, y, true).light, 1, y);
  assert.deepEqual({ ...L.progress(at, 1300, true) }, { light: 1, line: 2 }, 'scrolling down');
  assert.deepEqual({ ...L.progress(at, 1700, false) }, { light: 2, line: 1 }, 'scrolling up');
  // Wherever the page comes to rest, light and line are on a stop, never between two.
  let last = -1;
  for (let y = 0; y <= 2000; y += 20) for (const down of [true, false]) {
    const { light, line } = L.progress(at, y, down);
    assert.ok(Number.isInteger(light) && Number.isInteger(line) && light >= last, y);
    last = light;
  }
});

test('a stop taller than the window keeps the light until it has been scrolled through', () => {
  const at = [0, 1000, 2000], tall = [0, 300, 0];
  for (const y of [700, 1000, 1300]) assert.deepEqual({ ...L.progress(at, y, true, tall) }, { light: 1, line: 1 }, y);
  assert.equal(L.progress(at, 1700, true, tall).light, 2);
});

test('on its way the light starts and ends on the two stops and travels in a slight arc', () => {
  const a = L.shape(box(0, 0, 200, 200), 'circle', [0, 0, 0, 0]), b = L.shape(box(800, 0, 200, 400), 'arch', [0, 0, 0, 0]);
  assert.deepEqual({ ...L.between(a, b, 0) }, { ...a });
  const end = L.between(a, b, 1);
  for (const k of Object.keys(b)) assert.ok(Math.abs(end[k] - b[k]) < 1e-9, k);
  const mid = L.between(a, b, 0.5);
  assert.ok(mid.y < (a.y + b.y) / 2, 'bows upwards on a sideways move');
  assert.equal(mid.w, (a.w + b.w) / 2);
});
