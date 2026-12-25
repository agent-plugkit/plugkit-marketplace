import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import vm from 'node:vm';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const plugin = join(root, 'plugins/musekit');
const source = readFileSync(join(plugin, 'assets/chassis.js'), 'utf8');
const css = readFileSync(join(plugin, 'assets/chassis.css'), 'utf8');

// Load the file the way a page does: a classic script that sets one global.
const context = vm.createContext({});
vm.runInContext(source, context);
const C = context.MusekitChassis;

test('the chassis module is a dependency-free classic script', () => {
  for (const name of ['mount', 'detent', 'heights', 'rest']) assert.equal(typeof C[name], 'function', name);
  assert.doesNotMatch(source, /^\s*(import|export)\s/m);
  assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest|require)\s*\(|https?:\/\//);
  // Single-file pages inline both files, so nothing in them may close its element early.
  assert.doesNotMatch(source, /<\/script/i);
  assert.doesNotMatch(css, /<\/style/i);
  assert.doesNotMatch(css, /@import|url\(\s*["']?https?:/);
});

test('the seeds ship the module together with its stylesheet', () => {
  const seeds = ['depth/recessed-keycap', 'motion/detent-travel'];
  for (const seed of seeds) {
    const text = readFileSync(join(plugin, `skills/musepool/library/seeds/${seed}.md`), 'utf8');
    const tools = /^tools: \[(.+)\]$/m.exec(text)[1].split(', ');
    assert.ok(tools.includes('assets/chassis.js'), seed);
    for (const tool of tools) assert.ok(existsSync(join(plugin, tool)), tool);
  }
});

test('the stylesheet draws every kind of part the module knows, from tokens only', () => {
  const kinds = /const KIND = \{([^}]+)\}/.exec(source)[1].match(/[a-z]+(?=:)/g);
  assert.deepEqual(kinds, ['key', 'well', 'fan', 'tip', 'needle', 'knob']);
  for (const kind of kinds) assert.match(css, new RegExp(`\\[data-part="${kind}"\\]`), kind);
  // The surface colours belong to the style; the file only adds black and white light.
  const colours = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/#[0-9a-f]{3,8}\b/gi) || [];
  assert.deepEqual([...new Set(colours)], ['#000']);
});

test('a detent rests on whole notches and only hurries between them', () => {
  assert.equal(C.detent(0.37, 0), 0.37, 'no notch, no change');
  for (const n of [-2, 0, 1, 7]) assert.ok(Math.abs(C.detent(n * 0.25, 0.25) - n * 0.25) < 1e-9, n);
  let last = -Infinity;
  for (let v = 0; v <= 3; v += 0.01) { const d = C.detent(v, 1); assert.ok(d >= last - 1e-9, `goes back at ${v}`); assert.ok(Math.abs(d - v) < 0.3); last = d; }
  // Near a notch it lingers; in the middle it moves faster than the value itself.
  assert.ok(C.detent(1.1, 1) - C.detent(1, 1) < 0.05);
  assert.ok(C.detent(1.6, 1) - C.detent(1.4, 1) > 0.3);
});

test('where two pictures differ least changes first', () => {
  const w = 40, h = 20, a = new Uint8ClampedArray(w * h * 4).fill(100), b = a.slice();
  // The right half of the second picture is much lighter.
  for (let y = 0; y < h; y++) for (let x = w / 2; x < w; x++) b.fill(240, (y * w + x) * 4, (y * w + x) * 4 + 3);
  const map = C.heights(a, b, w, h), at = (x) => map[10 * w + x];
  assert.equal(map.length, w * h);
  assert.ok(at(2) < 0.05 && at(w - 3) > 0.8, `${at(2)} ${at(w - 3)}`);
  assert.ok(Math.max(...map) <= 1);
});

test('a key rests high, low when chosen, flush when disabled', () => {
  const key = (attributes = {}, o = {}) => ({ dataset: {}, disabled: false, getAttribute: (k) => attributes[k] ?? null, matches: (q) => q === (o.tag || 'button'), querySelector: () => (o.checked ? {} : null), ...o.with });
  assert.equal(C.rest(key(), 12), 12);
  for (const k of ['aria-pressed', 'aria-selected', 'aria-current']) { assert.ok(C.rest(key({ [k]: 'true' }), 12) < 4, k); assert.equal(C.rest(key({ [k]: 'false' }), 12), 12, k); }
  assert.ok(C.rest(key({}, { tag: 'label', checked: true }), 12) < 4);
  assert.equal(C.rest(key({}, { with: { dataset: { down: '', low: '5' } } }), 12), 5);
  assert.ok(C.rest(key({}, { with: { disabled: true } }), 12) < 1);
  assert.ok(C.rest(key({ 'aria-disabled': 'true' }), 12) < 1);
});
