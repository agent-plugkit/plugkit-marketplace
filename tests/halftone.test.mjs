import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import vm from 'node:vm';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = readFileSync(join(root, 'plugins/musekit/assets/halftone.js'), 'utf8');

// Load the file the way a page does: a classic script that sets one global.
function load() {
  const context = vm.createContext({});
  vm.runInContext(source, context);
  return context.MusekitHalftone;
}

const H = load();
const constant = (d) => () => d;
const base = { width: 240, height: 180, cell: 12, angle: 45 };
const share = ({ alpha }) => alpha.reduce((sum, a) => sum + a, 0) / 255 / alpha.length;

test('the module is a dependency-free classic script', () => {
  assert.deepEqual(Object.keys(H).sort(), ['fade', 'noise', 'pixels', 'plate', 'print', 'ramp', 'split', 'watch']);
  assert.doesNotMatch(source, /^\s*(import|export)\s/m);
  // The SVG namespace is a name, not an address.
  assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest|require)\s*\(|https?:\/\/(?!www\.w3\.org\/2000\/svg')/);
  // Single-file pages inline the module, so nothing in it may close the script element early.
  assert.doesNotMatch(source, /<\/script/i);
});

test('the same input gives the same plate in any page', () => {
  const opts = { ...base, field: (x) => x / 240 };
  assert.deepEqual(H.plate(opts), H.plate({ ...opts }));
  assert.equal(JSON.stringify(load().plate(opts)), JSON.stringify(H.plate(opts)));
  assert.equal(load().noise(3, 20)(17, 5), H.noise(3, 20)(17, 5));
  assert.notEqual(H.noise(4, 20)(17, 5), H.noise(3, 20)(17, 5));
});

test('a plate prints as much area as the ink asks for, at every angle and pixel ratio', () => {
  for (const ink of [0.1, 0.3, 0.5, 0.7, 0.9]) {
    for (const angle of [45, 75]) {
      const printed = share(H.plate({ ...base, angle, dpr: 2, field: constant(ink) }));
      assert.ok(Math.abs(printed - ink) < 0.03, `ink ${ink} at ${angle}° printed ${printed.toFixed(3)}`);
    }
  }
  const { width, height, dpr } = H.plate({ ...base, dpr: 2, field: constant(1) });
  assert.deepEqual([width, height, dpr], [480, 360, 2]);
});

test('full ink is solid and no ink is bare paper, so a solid runs into dots without a seam', () => {
  assert.equal(share(H.plate({ ...base, field: constant(1) })), 1);
  assert.equal(share(H.plate({ ...base, field: constant(0) })), 0);
  const { alpha, width } = H.plate({ ...base, field: (x) => (x < 120 ? 1 : 1 - (x - 120) / 120) });
  const column = (x) => share({ alpha: alpha.filter((_, i) => i % width === x) });
  assert.equal(column(60), 1);
  assert.ok(column(236) < 0.15);
  // Dots are dots, not a gray film: most pixels are either inked or bare.
  const half = H.plate({ ...base, field: constant(0.5) }).alpha;
  assert.ok(half.filter((a) => a > 20 && a < 235).length / half.length < 0.35);
});

test('the mask cuts dots at the outline, so coarse dots still have a clean edge', () => {
  const { alpha, width } = H.plate({ ...base, field: constant(0.6), mask: (x) => (x < 100 ? 1 : 0) });
  assert.ok(alpha.some((a, i) => a > 200 && i % width === 99));
  assert.ok(alpha.every((a, i) => i % width < 100 || a === 0));
});

test('ramp and noise stay inside their range', () => {
  const ramp = H.ramp([[0, 1], [0.5, 1], [1, 0.1]]);
  assert.deepEqual([ramp(-1), ramp(0.25), ramp(2)], [1, 1, 0.1]);
  assert.ok(Math.abs(ramp(0.75) - 0.55) < 1e-9);
  const noise = H.noise(7, 10), values = Array.from({ length: 400 }, (_, i) => noise(i * 3.7, i * 1.3));
  assert.ok(values.every((v) => v >= -1 && v <= 1));
  assert.ok(Math.max(...values) - Math.min(...values) > 0.8);
});

// A grey block 60 × 60 with a dark spot in it, a 4px rod under it, and transparent ground.
function thing() {
  const width = 100, height = 100, data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const block = x >= 20 && x < 80 && y >= 10 && y < 70, rod = x >= 48 && x < 52 && y >= 70;
      const v = Math.hypot(x - 50, y - 40) < 6 ? 0 : 190;
      data.set([v, v, v, block || rod ? 255 : 0], (y * width + x) * 4);
    }
  }
  return { width, height, data };
}

test('split puts tone on one plate and detail on the other, and prints thin parts solid', () => {
  const { mask, body, detail } = H.split(thing(), { width: 200, height: 200, cell: 16, floor: 0.45 });
  assert.equal(mask(100, 80), 1);
  assert.equal(mask(10, 10), 0);
  // The dark spot goes to the detail plate; the light block leaves it bare but keeps ink on the body plate.
  assert.equal(detail(100, 80), 1);
  assert.equal(detail(60, 40), 0);
  assert.ok(body(60, 40) >= 0.45 && body(60, 40) < 1);
  assert.equal(body(100, 185), 1, 'a rod narrower than a dot is printed solid');
  const solid = H.split(thing(), { width: 200, height: 200, cell: 16, solid: (x, y) => (y < 60 ? 1 : 0) });
  assert.equal(solid.body(60, 40), 1);
  assert.ok(solid.body(60, 120) < 1);
});

test('fade is an SVG mask that tiles across its run and thins out along it', () => {
  const down = H.fade({ tile: 24, height: 96, stops: [[0, 1], [1, 0.05]] });
  assert.match(down.url, /^data:image\/svg\+xml,%3Csvg /);
  // The url sits unquoted in CSS and inside style attributes, so it carries no raw markup or double quotes.
  assert.doesNotMatch(down.url, /[<>"#]/);
  assert.deepEqual([down.width, down.height], [24, 96]);
  const across = H.fade({ tile: 24, height: 96, stops: [[0, 1], [1, 0.05]], across: true });
  assert.deepEqual([across.width, across.height], [96, 24]);
  assert.equal(H.fade({ tile: 24, height: 100, stops: [[0, 1], [1, 0]] }).height % 12, 0, 'a whole number of rows');
});
