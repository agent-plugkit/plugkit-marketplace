import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import vm from 'node:vm';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = readFileSync(join(root, 'plugins/musekit/assets/construct.js'), 'utf8');

// Load the file the way a page does: a classic script that sets one global.
function load() {
  const context = vm.createContext({});
  vm.runInContext(source, context);
  return context.MusekitConstruct;
}

const C = load();
const near = (actual, expected, message, slack = 0.02) => assert.ok(Math.abs(actual - expected) < slack, `${message}: ${actual} is not ${expected}`);
// Every polygon in a path, as lists of [x, y] points.
const polygons = (path) => path.split('Z').filter(Boolean).map((d) => d.slice(1).split('L').map((p) => p.split(' ').map(Number)));
const span = (points) => [Math.min(...points.map((p) => p[0])), Math.max(...points.map((p) => p[0]))];
const doors = { x: 100, y: 50, step: 80, height: 400 };

test('the module is a dependency-free classic script', () => {
  assert.deepEqual(Object.keys(C).sort(), ['arc', 'hinges', 'open', 'openAngle', 'series', 'slice', 'step', 'turn']);
  assert.doesNotMatch(source, /^\s*(import|export)\s/m);
  assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest|require)\s*\(|https?:\/\//);
  // Single-file pages inline the module, so nothing in it may close the script element early.
  assert.doesNotMatch(source, /<\/script/i);
});

test('the same numbers give the same figure, in this realm or another', () => {
  const opts = { ...doors, values: [0, 0.2, 0.55, 1], right: 460 };
  assert.equal(JSON.stringify(C.open(opts)), JSON.stringify(C.open({ ...opts })));
  assert.equal(JSON.stringify(load().open(opts)), JSON.stringify(C.open(opts)));
});

test('hinge lines divide the canvas into columns, one gutter apart', () => {
  const { step, column, lines } = C.hinges({ width: 1080, margin: 64, gutter: 16 });
  assert.equal(lines.length, 13);
  assert.equal(lines[0], 64);
  near(column + 16, step, 'a column and its gutter make one step');
  near(lines[11] + column, 1080 - 64, 'the last column ends on the right margin');
  assert.equal(C.hinges({ width: 1080, margin: 64, gutter: 16, columns: 7 }).lines.length, 8);
});

test('a door opens by exactly its share of the column, perspective included', () => {
  for (const depth of [4, 6, 9]) {
    for (const share of [0.08, 0.25, 0.5, 0.75, 0.95]) {
      const [unit] = C.open({ ...doors, values: [share], depth }).units;
      near((doors.x + doors.step - unit.edge) / doors.step, share, `share ${share} at depth ${depth}`, 0.001);
    }
  }
  // More room is always a wider opening, and nothing left is a shut door without a slanted edge.
  const angles = C.series(12, 0, 1).map((share) => C.openAngle(share, 6));
  assert.equal(angles[0], 0);
  assert.ok(angles.every((angle, i) => i === 0 || angle > angles[i - 1]));
  near(angles.at(-1), 90, 'fully open stands edge on', 0.001);
});

test('light shows only behind open doors; shut ones are told apart by a seam', () => {
  const { light, seams, units } = C.open({ ...doors, values: [0, 0, 0.4, 0.6, 0, 0], right: 600 });
  // The two open doors are neighbours, so their light is one block from hinge to hinge.
  assert.deepEqual(polygons(light).map(span), [[260, 420]]);
  // Shut doors 1, 2 and 5 leave a seam before the next hinge; the last one runs to the bleed edge without one.
  assert.deepEqual(polygons(seams).map(span), [[178.5, 180], [258.5, 260], [498.5, 500]]);
  assert.equal(units.at(-1).edge, 600);
  assert.equal(C.open({ ...doors, values: [0, 0, 0] }).light, '');
  assert.equal(C.open({ ...doors, values: [0.5, 0.5] }).seams, '');
});

test('a cropped edge stays flat, and the door number moves to the light when the leaf is too narrow', () => {
  const slanted = polygons(C.open({ ...doors, values: [0.5] }).figure)[0];
  assert.ok(slanted[1][1] < doors.y && slanted[2][1] > doors.y + doors.height, 'the free edge comes towards the reader');
  const cropped = polygons(C.open({ ...doors, values: [0.5], crop: 'top' }).figure)[0];
  assert.equal(cropped[1][1], doors.y);
  assert.ok(cropped[2][1] > doors.y + doors.height);
  const [narrow, wide] = C.open({ ...doors, values: [0.9, 0.1] }).units;
  assert.ok(narrow.onLight && narrow.label > narrow.edge);
  assert.ok(!wide.onLight && wide.label > wide.x && wide.label < wide.edge);
  // Numbers that moved to the light keep the rhythm of the hinges instead of trailing each leaf's edge.
  const { units } = C.open({ ...doors, values: C.series(12, 0, 1) });
  const lit = units.filter((unit) => unit.onLight);
  assert.ok(lit.length > 3 && lit.every((unit) => unit.label > unit.edge));
  assert.deepEqual([...new Set(lit.map((unit) => unit.label - unit.x))], [38]);
});

test('rings turn through their share and grow by the ratio', () => {
  const { figure, light, units } = C.arc({ values: [0.25, 0.5, 1], cx: 0, cy: 0, radius: 100, ratio: 2, gap: 0, accent: 2 });
  assert.deepEqual(units.map((u) => u.sweep), [90, 180, 360]);
  const widths = units.map((u) => u.edge - u.inner);
  near(widths[1] / widths[0], 2, 'second ring');
  near(widths[2] / widths[1], 2, 'third ring');
  near(units[2].edge, 100, 'the outer ring ends on the radius');
  // The picked ring goes to the light, the others to the figure.
  assert.equal(light.split('M').length - 1, 2, 'a full turn is two circles');
  assert.equal(figure.split('M').length - 1, 2);
  assert.deepEqual(units.map((u) => u.onLight), [false, false, true]);
});

test('steps share edges, stand on the baseline or hang from the top', () => {
  const opts = { values: [0.25, 0, 1], x: 10, y: 20, step: 30, height: 200, accent: 2, right: 130 };
  const { figure, light, units } = C.step(opts);
  assert.deepEqual(units.map((u) => u.bottom), [220, 220, 220]);
  assert.deepEqual(units.map((u) => u.top), [170, 220, 20]);
  assert.equal(units[0].edge, units[1].x);
  assert.deepEqual(polygons(light).map(span), [[70, 130]]);
  assert.equal(polygons(figure).length, 1, 'an empty period draws nothing');
  assert.deepEqual(C.step({ ...opts, hang: true }).units.map((u) => u.top), [20, 20, 20]);
});

test('blades fill a grid row by row and turn about their own centre', () => {
  const { figure, units } = C.turn({ values: [0, 0.5, 0.25, 1], x: 0, y: 0, step: 60, columns: 2 });
  assert.deepEqual(units.map((u) => [u.x, u.top]), [[0, 0], [60, 0], [0, 60], [60, 60]]);
  assert.deepEqual(units.map((u) => u.angle), [0, 90, 45, 180]);
  for (const [i, points] of polygons(figure).entries()) {
    near(points.reduce((sum, p) => sum + p[0], 0) / 4, units[i].x + 30, `blade ${i} centre x`);
    near(points.reduce((sum, p) => sum + p[1], 0) / 4, units[i].top + 30, `blade ${i} centre y`);
  }
  // Half a turn lands the blade on itself.
  assert.deepEqual(span(polygons(figure)[3]).map((v) => v - 60), span(polygons(figure)[0]));
});

test('slices keep their column and move by their share of the shift', () => {
  const { units } = C.slice({ values: [0, 0.5, 1], x: 0, y: 0, step: 40, height: 300, shift: 90, right: 150 });
  assert.deepEqual(units.map((u) => u.dy), [0, 45, 90]);
  assert.deepEqual(units.map((u) => u.width), [40, 40, 70]);
  assert.deepEqual(polygons(units[1].clip)[0], [[40, 0], [80, 0], [80, 300], [40, 300]]);
});

test('series includes both ends', () => {
  assert.deepEqual([...C.series(5, 0, 1)], [0, 0.25, 0.5, 0.75, 1]);
  assert.deepEqual([...C.series(1, 3, 9)], [3]);
  const geometric = C.series(4, 1, 8, 'geometric');
  [1, 2, 4, 8].forEach((value, i) => near(geometric[i], value, `term ${i}`));
});
