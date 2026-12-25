import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import vm from 'node:vm';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = readFileSync(join(root, 'plugins/musekit/assets/orihon.js'), 'utf8');

// Load the file the way a page does: a classic script that sets one global.
function load() {
  const context = vm.createContext({});
  vm.runInContext(source, context);
  return context.MusekitOrihon;
}

const O = load();
const plain = (value) => JSON.parse(JSON.stringify(value));
// Every point a path visits, control points included.
const points = (path) => [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
// Share of the 100 × 100 square under ink, by the even-odd rule on the path's corner points.
function coverage(path) {
  const loops = path.split('Z').filter(Boolean).map((d) => points(d));
  let hit = 0;
  for (let y = 1; y < 100; y += 2) for (let x = 1; x < 100; x += 2) {
    let inside = false;
    for (const loop of loops) for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
      const [ax, ay] = loop[i], [bx, by] = loop[j];
      if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    }
    if (inside) hit++;
  }
  return hit / 2500;
}

test('the module is a dependency-free classic script', () => {
  assert.deepEqual(Object.keys(O).sort(), ['folds', 'mask', 'stamp']);
  assert.doesNotMatch(source, /^\s*(import|export)\s/m);
  assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest|require)\s*\(/);
  // The SVG namespace is a name, not an address: nothing is loaded from anywhere.
  assert.deepEqual([...new Set(source.match(/https?:\/\/[^' ]+/g))], ['http://www.w3.org/2000/svg']);
  assert.doesNotMatch(source, /Math\.random|Date/);
  // Single-file pages inline the module, so nothing in it may close the script element early.
  assert.doesNotMatch(source, /<\/script/i);
});

test('folds alternate light and dark and put a crease between each pair of panels', () => {
  const { panels, creases, background } = O.folds({ panels: 4 });
  assert.deepEqual(plain(creases), [25, 50, 75]);
  assert.deepEqual(plain(panels.map((p) => p.dark)), [false, true, false, true]);
  assert.deepEqual(plain(O.folds({ panels: 3, from: 1 }).panels.map((p) => p.dark)), [true, false, true]);
  // The stops never step back, or the browser would drop the shading of a panel.
  const stops = [...background.matchAll(/\) ([\d.]+)%/g)].map((m) => Number(m[1]));
  assert.ok(stops.every((v, i) => i === 0 || v >= stops[i - 1]), stops.join(' '));
  assert.equal(stops.at(-1), 100);
  // Depth scales the shading, and a dark sheet can bring its own shade.
  assert.match(O.folds({ panels: 2, depth: 2, shade: '0, 0, 0' }).background, /rgba\(0, 0, 0, 0\.26\)/);
});

test('a dab of seal paste is the same for the same seed and different for another', () => {
  assert.equal(O.stamp({ seed: 3 }), O.stamp({ seed: 3 }));
  assert.equal(load().stamp({ seed: 3 }), O.stamp({ seed: 3 }));
  assert.equal(new Set([1, 2, 3, 4].map((seed) => O.stamp({ seed }))).size, 4);
  for (const shape of ['square', 'round']) for (const seed of [1, 2, 3, 4, 5, 6]) {
    const path = O.stamp({ seed, shape });
    assert.doesNotMatch(path, /NaN|undefined|Infinity/);
    assert.ok(points(path).every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100), `${shape} ${seed} stays in its square`);
    // Most of the square is inked, or a checked box would not read as checked.
    assert.ok(coverage(path) > 0.5, `${shape} ${seed} covers ${coverage(path)}`);
    // Masks carry the path in every checkbox, so it stays short.
    assert.ok(path.length < 5000, `${shape} ${seed} is ${path.length} long`);
  }
});

test('pressing harder leaves less bare paper, and a carved seal shows its strokes', () => {
  const light = coverage(O.stamp({ seed: 4, press: 0.4 })), firm = coverage(O.stamp({ seed: 4, press: 1 }));
  assert.ok(firm > light + 0.05, `${firm} against ${light}`);
  const carved = (cut) => coverage(O.stamp({ seed: 4, press: 1, carve: 'M20 30H80M20 50H80M20 70H80', cut }));
  assert.ok(carved(12) < carved(3) - 0.1, `a wide cut leaves ${carved(12)}, a thin one ${carved(3)}`);
});

test('mask wraps a path as a quoted data URI for CSS', () => {
  const mask = O.mask(O.stamp({ seed: 2 }));
  assert.match(mask, /^url\("data:image\/svg\+xml,%3Csvg [^"]*%3C\/svg%3E"\)$/);
  assert.doesNotMatch(mask, /[<>#]/);
});
