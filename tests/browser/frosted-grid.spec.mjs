import { test, expect } from "@playwright/test";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// The module is copied next to the page and opened from file://, matching standalone delivery.
// The two "photos" are drawn as data URLs: an orange disc and a blue square on transparency.
let work;
test.beforeAll(() => {
  work = mkdtempSync(join(tmpdir(), "musekit-frosted-grid-e2e-"));
  copyFileSync(resolve("plugins/musekit/assets/frosted-grid.js"), join(work, "frosted-grid.js"));
  writeFileSync(
    join(work, "index.html"),
    `<!doctype html><meta charset="utf-8"><style>
:root { --color-paper: #f3f4f4; --color-surface: #fbfcfd; }
:root[data-theme="dark"] { --color-paper: #101315; --color-surface: #171b1d; }
body { margin: 0; background: var(--color-paper); }
main { position: relative; width: 480px; height: 320px; }
.tray { position: absolute; left: 20px; top: 60px; width: 200px; height: 200px; }
</style>
<main id="host"><div class="tray"></div></main>
<script src="frosted-grid.js"></script>
<script>
const draw = (paint) => { const c = document.createElement("canvas"); c.width = c.height = 200; paint(c.getContext("2d")); const i = new Image(); i.src = c.toDataURL(); return i; };
const things = [draw((x) => { x.fillStyle = "#f07814"; x.arc(100, 100, 98, 0, 7); x.fill(); }), draw((x) => { x.fillStyle = "#1450dc"; x.fillRect(10, 10, 180, 180); })];
const start = (opts) => MusekitFrostedGrid.mount(document.querySelector("#host"), Object.assign({
  cell: 20, things, scatter: 0,
  scene: ({ rect }) => ({ things: [{ x: 9, y: 2, w: 12 }, { x: 9, y: 2, w: 12 }], shapes: [{ type: "box", ...rect(".tray"), r: 2 }, { type: "circle", x: 12, y: 8, r: 4, lens: true }], melt: 3, veil: [] }),
}, opts));
// One pixel of a layer, straight alpha.
const pixel = (n, x, y) => { const c = document.querySelectorAll("#host canvas")[n], k = c.width / 480, s = document.createElement("canvas"); s.width = c.width; s.height = c.height; const t = s.getContext("2d"); t.drawImage(c, 0, 0); return [...t.getImageData(x * k, y * k, 1, 1).data]; };
</script>`,
  );
});
test.afterAll(() => rmSync(work, { recursive: true, force: true }));

const open = async (page) => {
  await page.setViewportSize({ width: 600, height: 400 });
  await page.goto(pathToFileURL(join(work, "index.html")).href);
};

test("mount draws the blocks and the glass over them, hidden from assistive tech and the pointer", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    const grid = await start({ sway: false });
    return {
      ready: host.dataset.frosted,
      index: grid.index,
      layers: [...host.querySelectorAll("canvas")].map((c) => [c.getAttribute("aria-hidden"), getComputedStyle(c).pointerEvents]),
      block: pixel(0, 390, 165), gap: pixel(0, 460, 300),
      glass: pixel(1, 260, 170), tray: pixel(1, 60, 160), bare: pixel(1, 440, 40),
    };
  });
  expect(got.ready).toBe("ready");
  expect(got.index).toBe(0);
  expect(got.layers).toEqual([["true", "none"], ["true", "none"]]);
  // A block carries the photo's colour; empty grid stays clear.
  expect(got.block[0]).toBeGreaterThan(200);
  expect(got.block[2]).toBeLessThan(80);
  expect(got.gap[3]).toBe(0);
  // Through the glass the same photo shows; the tray away from it is plain surface.
  expect(got.glass[3]).toBeGreaterThan(240);
  expect(got.glass[0] - got.glass[2]).toBeGreaterThan(100);
  expect(Math.min(...got.tray.slice(0, 3))).toBeGreaterThan(225);
  expect(got.bare[3]).toBe(0);
});

test("without WebGL the glass still shows the photo", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    const grid = await start({ sway: false, webgl: false });
    return { refracts: grid.refracts, glass: pixel(1, 260, 170), bare: pixel(1, 440, 40) };
  });
  expect(got.refracts).toBe(false);
  expect(got.glass[0] - got.glass[2]).toBeGreaterThan(100);
  expect(got.bare[3]).toBeLessThan(10);
});

test("show flips to the other picture and tells the page halfway; pause stops everything", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    const seen = [];
    const grid = await start({ webgl: false, onchange: (i) => seen.push(i) });
    await grid.show(1);
    grid.play(60000);
    const playing = grid.playing;
    grid.pause();
    const still = host.querySelector("canvas").toDataURL();
    await new Promise((r) => setTimeout(r, 300));
    return { seen, index: grid.index, block: pixel(0, 390, 165), playing, paused: grid.playing, same: still === host.querySelector("canvas").toDataURL() };
  });
  expect(got.seen).toEqual([1]);
  expect(got.index).toBe(1);
  expect(got.block[2]).toBeGreaterThan(180);
  expect(got.block[0]).toBeLessThan(80);
  expect([got.playing, got.paused, got.same]).toEqual([true, false, true]);
});

test("a theme switch and a resize redraw; destroy takes the layers away", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    const grid = await start({ sway: false, webgl: false }), light = pixel(1, 60, 160);
    document.documentElement.dataset.theme = "dark";
    await new Promise((r) => setTimeout(r, 80));
    const dark = pixel(1, 60, 160);
    host.style.width = "400px";
    await new Promise((r) => setTimeout(r, 120));
    const width = host.querySelector("canvas").style.width;
    grid.destroy();
    return { light, dark, width, left: host.querySelectorAll("canvas").length, ready: host.dataset.frosted ?? null };
  });
  expect(got.light[0]).toBeGreaterThan(225);
  expect(got.dark[0]).toBeLessThan(60);
  expect(got.width).toBe("400px");
  expect([got.left, got.ready]).toEqual([0, null]);
});

test("reduced motion holds one still frame, never plays, and swaps at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const got = await page.evaluate(async () => {
    const grid = await start({ webgl: false }), first = host.querySelector("canvas").toDataURL();
    grid.play(50);
    await new Promise((r) => setTimeout(r, 250));
    const still = first === host.querySelector("canvas").toDataURL(), playing = grid.playing, t = performance.now();
    await grid.show(1);
    return { still, playing, index: grid.index, quick: performance.now() - t < 500, block: pixel(0, 390, 165) };
  });
  expect(got.still).toBe(true);
  expect([got.playing, got.index, got.quick]).toEqual([false, 1, true]);
  expect(got.block[2]).toBeGreaterThan(180);
});

test("a scene without shapes draws blocks only and leaves the glass layer empty", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start({ sway: false, scene: () => ({ things: [{ x: 9, y: 2, w: 12 }, { x: 9, y: 2, w: 12 }], shapes: [], veil: [] }) });
    return { block: pixel(0, 390, 165), corner: pixel(1, 4, 4), middle: pixel(1, 300, 160) };
  });
  expect(got.block[0]).toBeGreaterThan(200);
  expect(got.corner[3]).toBe(0);
  expect(got.middle[3]).toBe(0);
});
