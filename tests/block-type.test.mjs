import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import vm from 'node:vm';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = readFileSync(join(root, 'plugins/musekit/assets/block-type.js'), 'utf8');

// Load the file the way a page does: a classic script that sets one global.
function load() {
  const context = vm.createContext({});
  vm.runInContext(source, context);
  return context.MusekitBlockType;
}

const B = load();
const font = { ascent: 880, descent: 210 };
// Where the ink lands, worked out from the returned style: a line-height of 1, scaled from its top left corner.
function ink(at, m) {
  const k = at.size / 1000, base = ((1000 - font.ascent - font.descent) / 2 + font.ascent) * k;
  return {
    left: at.left - m.left * k, right: at.left + m.right * k,
    top: at.top + (base - m.ascent * k) * at.stretch, bottom: at.top + (base + m.descent * k) * at.stretch,
  };
}

test('the module is a dependency-free classic script', () => {
  assert.deepEqual(Object.keys(B).sort(), ['fill', 'place', 'start']);
  assert.doesNotMatch(source, /^\s*(import|export)\s/m);
  assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest|require)\s*\(|https?:/);
  assert.doesNotMatch(source, /Math\.random|Date/);
  // Single-file pages inline the module, so nothing in it may close the script element early.
  assert.doesNotMatch(source, /<\/script/i);
});

test('the ink meets all four sides of the board', () => {
  // Two characters whose ink starts 30 units after the pen, as wide CJK glyphs do.
  const m = { left: -30, right: 1960, ascent: 850, descent: 90 };
  const box = { left: 48, top: 40, width: 984, height: 360 };
  const at = B.place(m, font, box), got = ink(at, m);
  assert.equal(at.short, false);
  for (const [side, want] of [['left', 48], ['right', 1032], ['top', 40], ['bottom', 400]]) assert.ok(Math.abs(got[side] - want) < 0.6, `${side} ${got[side]}`);
});

test('a line can bring its own range, for faces whose hairlines take a longer stretch', () => {
  const m = { left: 0, right: 2000, ascent: 850, descent: 90 }, box = { left: 0, top: 0, width: 1000, height: 800 };
  const usual = B.place(m, font, box), serif = B.place(m, font, box, [0.72, 1.9]);
  assert.deepEqual([usual.stretch, usual.short], [1.4, true]);
  assert.deepEqual([serif.stretch, serif.short], [1.702, false]);
  const got = ink(serif, m);
  assert.ok(Math.abs(got.top) < 0.6 && Math.abs(got.bottom - 800) < 0.6, `${got.top} ${got.bottom}`);
});

test('a board too tall or too flat stops at the limit, says so and centres the line', () => {
  const m = { left: 0, right: 2000, ascent: 850, descent: 90 };
  const flat = B.place(m, font, { left: 0, top: 0, width: 1000, height: 200 });
  assert.deepEqual([flat.stretch, flat.short], [0.72, true]);
  const tall = B.place(m, font, { left: 0, top: 0, width: 1000, height: 1000 });
  assert.deepEqual([tall.stretch, tall.short], [1.4, true]);
  const got = ink(tall, m);
  assert.ok(Math.abs(got.top - (1000 - got.bottom)) < 1, `${got.top} ${got.bottom}`);
});
