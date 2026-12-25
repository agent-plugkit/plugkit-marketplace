import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import vm from 'node:vm';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const plugin = join(root, 'plugins/musekit');
const source = readFileSync(join(plugin, 'assets/veil.js'), 'utf8');

// Load the file the way a page does: a classic script that sets one global.
const context = vm.createContext({});
vm.runInContext(source, context);
const V = context.MusekitVeil;

test('the veil module is a dependency-free classic script', () => {
  for (const name of ['weave', 'soften', 'luminance', 'mount']) assert.equal(typeof V[name], 'function', name);
  assert.doesNotMatch(source, /^\s*(import|export)\s/m);
  assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest|require)\s*\(|https?:\/\//);
  // Single-file pages inline the module, so nothing in it may close the script element early.
  assert.doesNotMatch(source, /<\/script/i);
});

test('the depth seed ships the module with every cloth its header names', () => {
  const seed = readFileSync(join(plugin, 'skills/musepool/library/seeds/depth/veil-blur.md'), 'utf8');
  const tools = /^tools: \[(.+)\]$/m.exec(seed)[1].split(', ');
  const named = [...new Set(source.match(/veil-[a-z]+\.webp/g))].map((name) => `assets/${name}`);
  assert.deepEqual([...tools].sort(), ['assets/veil.js', ...named].sort());
  for (const tool of tools) assert.ok(existsSync(join(plugin, tool)), tool);
});

test('luminance follows WCAG', () => {
  assert.equal(V.luminance([0, 0, 0]), 0);
  assert.ok(Math.abs(V.luminance([255, 255, 255]) - 1) < 1e-9);
  assert.ok(Math.abs(V.luminance([119, 119, 119]) - 0.184) < 0.001);
});

test('soften keeps a flat field flat up to its border and spreads a single point evenly', () => {
  const w = 24, h = 16;
  const flat = V.soften(new Uint8ClampedArray(w * h * 4).fill(200), w, h, 4);
  assert.ok(flat.every((v) => Math.abs(v - 200) < 0.01));
  const dot = new Float32Array(w * h * 4), at = (x, y) => (y * w + x) * 4;
  dot[at(12, 8)] = 1000;
  const spread = V.soften(dot, w, h, 1);
  assert.ok(spread[at(12, 8)] < 400);
  assert.ok(Math.abs(spread[at(10, 8)] - spread[at(14, 8)]) < 0.01);
  assert.ok(Math.abs(spread[at(12, 6)] - spread[at(10, 8)]) < 0.01);
  // Channels never bleed into one another.
  assert.equal(spread[at(12, 8) + 1], 0);
});
