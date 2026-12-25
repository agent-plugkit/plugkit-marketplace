import { test, expect } from "@playwright/test";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// The module is copied next to the page and opened from file://, matching standalone delivery.
// One thing with four marked points, three spans, and a table row with a plate. Time is stepped by hand.
let work;
test.beforeAll(() => {
  work = mkdtempSync(join(tmpdir(), "musekit-dimension-e2e-"));
  copyFileSync(resolve("plugins/musekit/assets/dimension.js"), join(work, "dimension.js"));
  writeFileSync(
    join(work, "index.html"),
    `<!doctype html><meta charset="utf-8"><style>
:root { --color-accent: #c00047; --color-ink: #101010; --color-paper: #cfe1eb; --rule-state: 2.5px; }
* { box-sizing: border-box; margin: 0; padding: 0; } #stage { width: 100%; height: 500px; }
#thing { position: absolute; left: 30%; top: 100px; width: 40%; height: 300px; } #thing i { position: absolute; width: 0; height: 0; }
#high { left: 50%; top: 10%; } #low { left: 50%; top: 100%; } #l { left: 0; top: 50%; } #r { left: 100%; top: 50%; } #near { left: 50%; top: 96%; }
[data-dim] { position: absolute; left: 10px; top: 10px; width: 80px; opacity: var(--shown); }
#work { position: relative; height: 300px; } #row { position: absolute; left: 0; top: 100px; width: 300px; height: 40px; } #row2 { position: absolute; left: 0; top: 180px; width: 300px; height: 40px; } #plate { position: absolute; left: 340px; top: 0; width: 200px; height: 300px; }
</style>
<div id="stage"><div id="thing"><i id="high"></i><i id="low"></i><i id="l"></i><i id="r"></i><i id="near"></i></div>
<p data-dim="tall" data-axis="y" data-from="#high" data-to="#low" data-reach="@left @right" data-line="@left+40" data-pull="from">高</p>
<p data-dim="wide" data-axis="x" data-from="#l" data-to="#r" data-reach="@top" data-line="@top+30">宽</p>
<p data-dim="gap" data-axis="y" data-from="#near" data-to="#low" data-reach="@left @right" data-line="@right-40">缝</p></div>
<div id="work"><div id="row">一行</div><div id="row2">又一行</div><div id="plate"></div></div>
<script src="dimension.js"></script>
<script>
const $ = (q) => document.querySelector(q);
const run = (m, s) => { let busy = true; for (let t = 0; t < s && busy; t += 1 / 60) busy = m.step(1 / 60); return busy; };
const drawn = (where) => { const svg = $(where + " > svg"); return { lines: [...svg.querySelectorAll("line")].map((l) => ["x1", "y1", "x2", "y2"].map((k) => +l.getAttribute(k))), heads: [...svg.querySelectorAll("path[transform]")].map((p) => /translate\\(([-\\d.]+) ([-\\d.]+)\\)/.exec(p.getAttribute("transform")).slice(1).map(Number)) }; };
const mid = (q, where = "#stage") => { const r = $(q).getBoundingClientRect(), b = $(where).getBoundingClientRect(); return [r.left + r.width / 2 - b.left, r.top + r.height / 2 - b.top]; };
</script>`,
  );
});
test.afterAll(() => rmSync(work, { recursive: true, force: true }));

const open = async (page) => {
  await page.setViewportSize({ width: 800, height: 700 });
  await page.goto(pathToFileURL(join(work, "index.html")).href);
};

test("lines land on the marked points and still do after the page changes size", async ({ page }) => {
  await open(page);
  const read = () => page.evaluate(() => { const d = drawn("#stage"); return { rule: d.lines[0][1], heads: d.heads.map((h) => h[1]), high: mid("#high")[1], low: mid("#low")[1], right: d.lines[0][2], width: $("#stage").clientWidth, on: "on" in $("[data-dim=tall]").dataset, wide: "on" in $("[data-dim=wide]").dataset }; });
  await page.evaluate(() => { window.m = MusekitDimension.mount("#stage", { manual: true }); m.show("tall", true); });
  const first = await read();
  expect(Math.abs(first.rule - first.high)).toBeLessThan(0.2);
  expect(first.heads.map(Math.round).sort((a, b) => a - b)).toEqual([Math.round(first.high), Math.round(first.low)]);
  expect(first.right).toBeCloseTo(first.width, 0);
  expect([first.on, first.wide]).toEqual([true, false]);
  await page.setViewportSize({ width: 420, height: 700 });
  await expect.poll(async () => (await read()).right).toBeCloseTo(420, 0);
  const second = await read();
  expect(Math.abs(second.rule - second.high)).toBeLessThan(0.2);
});

test("changing the span takes the old lines back before the new ones come out, then goes quiet", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const m = MusekitDimension.mount("#stage", { manual: true });
    m.show("tall", true);
    const seen = [];
    m.show("wide");
    for (let i = 0; i < 200; i++) { const busy = m.step(1 / 60), d = drawn("#stage"); seen.push([d.lines.some(([x1, y1, x2, y2]) => y1 === y2 && Math.abs(x2 - x1) > 1), d.lines.some(([x1, y1, x2, y2]) => x1 === x2 && Math.abs(y2 - y1) > 1), busy]); if (!busy) break; }
    const flat = seen.findLastIndex(([h]) => h), up = seen.findIndex(([, v], i) => v && i > 30);
    return { steps: seen.length, quiet: !seen.at(-1)[2], now: m.now, on: "on" in $("[data-dim=wide]").dataset, off: getComputedStyle($("[data-dim=tall]")).opacity, up: up > 0, flat };
  });
  expect(r.quiet).toBe(true);
  expect(r.steps).toBeLessThan(80);
  expect(r.now).toEqual(["wide"]);
  expect([r.on, r.off, r.up]).toEqual([true, "0", true]);
});

test("a change of mind on the way goes back instead of queueing, and ends where it was asked", async ({ page }) => {
  await open(page);
  const now = await page.evaluate(() => {
    const m = MusekitDimension.mount("#stage", { manual: true });
    m.show("tall", true);
    m.show("wide"); for (let i = 0; i < 10; i++) m.step(1 / 60);
    m.show("gap"); for (let i = 0; i < 5; i++) m.step(1 / 60);
    m.show("tall"); run(m, 5);
    return m.now;
  });
  expect(now).toEqual(["tall"]);
});

test("a small gap is pinched from outside, with both tips on the two edges", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => { const m = MusekitDimension.mount("#stage", { manual: true }); m.show("gap", true); const d = drawn("#stage"); return { heads: d.heads.map((h) => h[1]).sort((a, b) => a - b), near: mid("#near")[1], low: mid("#low")[1], bars: d.lines.filter(([x1, , x2]) => x1 === x2).length }; });
  expect(r.bars).toBe(2);
  expect(Math.abs(r.heads[0] - r.near)).toBeLessThan(0.2);
  expect(Math.abs(r.heads[1] - r.low)).toBeLessThan(0.2);
});

test("with reduced motion the new span is there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const r = await page.evaluate(() => { const m = MusekitDimension.mount("#stage", { manual: true }); m.show("tall", true); m.show("wide"); m.step(1 / 60); m.step(1 / 60); return { now: m.now, on: "on" in $("[data-dim=wide]").dataset }; });
  expect(r).toEqual({ now: ["wide"], on: true });
});

test("the open row joins its plate, follows to another row, and closes clean", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const m = MusekitDimension.mount("#work", { manual: true }), shape = () => $("#work > svg").innerHTML.match(/M([\d.]+) ([\d.]+)L/).slice(1).map(Number);
    m.open($("#row"), $("#plate"), true); const a = shape();
    m.open($("#row2"), $("#plate")); m.step(1 / 60); const part = shape(); run(m, 3); const b = shape();
    m.open(null); const empty = $("#work > svg").querySelectorAll("path, line").length;
    m.destroy();
    return { a, part, b, empty, left: document.querySelectorAll("#work > svg").length };
  });
  expect(r.a).toEqual([300, 100]);
  expect(r.part[1]).toBeGreaterThan(100);
  expect(r.part[1]).toBeLessThan(180);
  expect(r.b).toEqual([300, 180]);
  expect([r.empty, r.left]).toEqual([0, 0]);
});

test("a stage inside another keeps its own spans when the outer one redraws", async ({ page }) => {
  await open(page);
  const shown = await page.evaluate(() => {
    document.body.style.position = "relative";
    const outer = MusekitDimension.mount("body", { manual: true }), inner = MusekitDimension.mount("#stage", { manual: true });
    inner.show("tall", true);
    outer.open($("#row"), $("#plate"), true); outer.refresh(); outer.step(1 / 60);
    return [$("[data-dim=tall]").style.getPropertyValue("--shown"), "on" in $("[data-dim=tall]").dataset];
  });
  expect(shown).toEqual(["1", true]);
});

test("a still page shows every span without anyone asking", async ({ page }) => {
  await open(page);
  const on = await page.evaluate(() => { MusekitDimension.mount("#stage", { still: true }); return document.querySelectorAll("[data-dim][data-on]").length; });
  expect(on).toBe(3);
});
