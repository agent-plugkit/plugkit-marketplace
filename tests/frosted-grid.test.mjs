import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import vm from 'node:vm';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = readFileSync(join(root, 'plugins/musekit/assets/frosted-grid.js'), 'utf8');

// Load the file the way a page does: a classic script that sets one global.
function load() {
  const context = vm.createContext({});
  vm.runInContext(source, context);
  return context.MusekitFrostedGrid;
}

const G = load();
// Values from the script's own realm, compared as plain data.
const plain = (v) => JSON.parse(JSON.stringify(v));
const tray = { type: 'box', x: 2, y: 2, w: 20, h: 10, r: 3 };
const head = { type: 'circle', x: 26, y: 10, r: 6 };

test('the module is a dependency-free classic script', () => {
  for (const name of ['distance', 'outline', 'cells', 'tone', 'flip', 'mount']) assert.equal(typeof G[name], 'function', name);
  assert.doesNotMatch(source, /^\s*(import|export)\s/m);
  assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest|require)\s*\(|https?:\/\//);
  // Single-file pages inline the module, so nothing in it may close the script element early.
  assert.doesNotMatch(source, /<\/script/i);
});

test('distance is negative inside the glass, zero on its edge, and melting fills the seam between two shapes', () => {
  assert.equal(G.distance([head], 26, 10, 0), -6);
  assert.equal(G.distance([head], 32, 10, 0), 0);
  assert.equal(G.distance([head], 26, 20, 0), 4);
  // A point in the notch between tray and head: outside while the shapes only touch, inside once they melt.
  assert.ok(G.distance([tray, head], 20, 13, 0) > 0);
  assert.ok(G.distance([tray, head], 20, 13, 6) < 0);
  // Every shape kind closes around its own centre.
  for (const s of [tray, head, { type: 'drop', x: 10, y: 10, r: 4, tip: 0.5, h: 8 }, { type: 'poly', x: 10, y: 10, r: 4, n: 6, round: 1 }]) {
    const [x, y] = s.type === 'box' ? [s.x + s.w / 2, s.y + s.h / 2] : [s.x, s.y];
    assert.ok(G.distance([s], x, y, 0) < 0, s.type);
    assert.ok(G.distance([s], x + 40, y, 0) > 0, s.type);
  }
  // The drop is pointed upwards: its tip reaches far above the round end.
  const drop = { type: 'drop', x: 10, y: 10, r: 4, tip: 0.5, h: 8 };
  assert.ok(G.distance([drop], 10, 2, 0) < 0 && G.distance([drop], 10, 18, 0) > 0);
});

test('outline gives one closed path per piece of glass, in pixels', () => {
  const box = (d) => { const n = d.match(/-?[\d.]+/g).map(Number), x = n.filter((_, i) => !(i % 2)), y = n.filter((_, i) => i % 2); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
  const one = G.outline([tray, head], { melt: 5, cell: 20 });
  assert.match(one, /^M[\d. Q-]+Z$/);
  // Tray left edge at 2 cells, head right edge at 32 cells.
  const [l, t, r, b] = box(one);
  assert.ok(Math.abs(l - 40) < 4 && Math.abs(t - 40) < 4 && Math.abs(r - 640) < 6 && Math.abs(b - 320) < 6, [l, t, r, b].join());
  // A small drop beside the main shape stays a separate piece.
  assert.equal(G.outline([tray, { type: 'circle', x: 40, y: 10, r: 2, melt: 0.05 }], { cell: 20 }).match(/Z/g).length, 2);
  // grow pushes the whole edge out.
  assert.ok(box(G.outline([head], { cell: 20, grow: 1 }))[2] > box(G.outline([head], { cell: 20 }))[2] + 15);
});

test('cells average the photo per grid cell, and stray cells depend only on position', () => {
  const cols = 24, rows = 18, w = cols * G.SUB, data = new Uint8ClampedArray(w * rows * G.SUB * 4);
  // A solid orange block from cell (8, 6) to cell (15, 11).
  for (let y = 6 * G.SUB; y < 12 * G.SUB; y++) for (let x = 8 * G.SUB; x < 16 * G.SUB; x++) data.set([240, 120, 20, 255], (y * w + x) * 4);
  const cells = G.cells(data, cols, rows, 0.4), at = (i, j) => cells[j * cols + i];
  assert.deepEqual(plain(at(10, 8)), { r: 240, g: 120, b: 20, a: 1 });
  assert.equal(at(0, 0), null);
  const loose = cells.flatMap((c, k) => (c && c.loose ? [[k % cols, Math.floor(k / cols)]] : []));
  assert.ok(loose.length > 0, 'some stray cells');
  // Strays stay within three cells of the shape and are fainter than it.
  for (const [i, j] of loose) {
    assert.ok(i >= 5 && i <= 18 && j >= 3 && j <= 14, `${i},${j}`);
    assert.ok(at(i, j).a < 0.75);
  }
  assert.deepEqual(plain(load().cells(data, cols, rows, 0.4)), plain(cells));
  assert.equal(G.cells(data, cols, rows, 0).filter((c) => c && c.loose).length, 0);
});

test('a darker cell gets a denser glyph, inked in the same hue', () => {
  const dark = G.tone({ r: 20, g: 40, b: 60, a: 1 }), light = G.tone({ r: 240, g: 230, b: 210, a: 1 });
  assert.ok(G.GLYPHS.indexOf(dark.glyph) > G.GLYPHS.indexOf(light.glyph));
  assert.equal(light.fill, 'rgba(240, 230, 210, 1)');
  // Light cells take darker ink, dark cells lighter ink.
  assert.equal(light.ink, 'rgba(149, 143, 130, 0.6)');
  assert.equal(dark.ink, 'rgba(61, 96, 131, 0.6)');
});

test('flipping starts at the lens and ends with every cell on the new picture', () => {
  const a = { id: 'a' }, b = { id: 'b' };
  assert.deepEqual(plain(G.flip(a, b, 0, 5, 5, 5, 5)), [a, 1]);
  assert.deepEqual(plain(G.flip(a, b, 0.4, 5, 5, 5, 5))[0], b);
  assert.deepEqual(plain(G.flip(a, b, 0.4, 60, 40, 5, 5)), [a, 1]);
  for (const [i, j] of [[5, 5], [60, 40], [0, 44]]) {
    const [cell, size] = G.flip(a, b, 1, i, j, 5, 5);
    assert.equal(cell, b);
    assert.ok(size > 0.999, `${i},${j}: ${size}`);
  }
  assert.deepEqual(plain(G.flip(a, null, 0.7, 5, 5, 5, 5)), [a, 1]);
});
