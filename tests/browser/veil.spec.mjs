import { test, expect } from "@playwright/test";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// The module is copied next to the page and opened from file://, matching standalone delivery.
// The photo is a flat dark green and the cloth a flat grey, both drawn as data URLs, so any pixel
// tells which side of the edge it is on. The cloth hangs over the left half; the glyph is a full block across it.
let work;
test.beforeAll(() => {
  work = mkdtempSync(join(tmpdir(), "musekit-veil-e2e-"));
  copyFileSync(resolve("plugins/musekit/assets/veil.js"), join(work, "veil.js"));
  writeFileSync(
    join(work, "index.html"),
    `<!doctype html><meta charset="utf-8"><style>
:root { --color-paper: #e6e9ea; --color-ink: #111112; --color-on-photo: #f7f7f5; --color-veil-floor: #a7a7a8; --color-photo-ceiling: #5b5f61; }
:root[data-theme="dark"] { --color-paper: #1c2123; --color-ink: #f2f3f2; --color-veil-floor: #4a4f52; }
body { margin: 0; }
main { position: relative; width: 480px; height: 320px; }
.in, .out { position: absolute; top: 20px; width: 80px; height: 30px; } .in { left: 20px; } .out { left: 380px; }
</style>
<main id="host"><p class="in"></p><p class="out"></p></main>
<script src="veil.js"></script>
<script>
const draw = (w, h, paint) => { const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d")); const i = new Image(); i.src = c.toDataURL(); return i; };
const photo = draw(480, 320, (x) => { x.fillStyle = "#1e5a28"; x.fillRect(0, 0, 480, 320); });
// Like the real cloths, it ends inside its own picture: a clear border all round.
const plate = draw(240, 160, (x) => { x.fillStyle = "#808080"; x.fillRect(4, 4, 232, 152); });
const start = (opts) => MusekitVeil.mount(document.querySelector("#host"), Object.assign({
  photo, plate, sway: false,
  scene: ({ width, height, k }) => ({ box: [-width * k, 0, width / 2, height], quiet: 0, glyph: { text: "█", x: 180, y: 260, size: 120, family: "monospace", weight: 400, lean: 0, rise: 0, narrow: 2, tall: 1 } }),
}, opts));
// One pixel of what is on screen, in CSS pixels.
const pixel = (x, y) => { const c = document.querySelector("#host canvas"), k = c.width / 480, s = document.createElement("canvas"); s.width = c.width; s.height = c.height; const t = s.getContext("2d"); t.drawImage(c, 0, 0); return [...t.getImageData(x * k, y * k, 1, 1).data].slice(0, 3); };
const light = (rgb) => rgb.reduce((a, b) => a + b) / 3;
</script>`,
  );
});
test.afterAll(() => rmSync(work, { recursive: true, force: true }));

const open = async (page) => {
  await page.setViewportSize({ width: 600, height: 400 });
  await page.goto(pathToFileURL(join(work, "index.html")).href);
};

for (const webgl of [true, false]) {
  test(`the glyph is white on the photo and a shadow under the cloth (${webgl ? "WebGL" : "2D fallback"})`, async ({ page }) => {
    await open(page);
    const got = await page.evaluate(async (webgl) => {
      const veil = await start({ webgl }), canvas = host.querySelector("canvas");
      return {
        woven: veil.woven, ready: host.dataset.veil, hidden: canvas.getAttribute("aria-hidden"), pointer: getComputedStyle(canvas).pointerEvents,
        photo: pixel(460, 300), cloth: light(pixel(60, 160)), white: light(pixel(275, 200)), shadow: light(pixel(212, 200)),
      };
    }, webgl);
    expect(got.woven).toBe(webgl);
    expect([got.ready, got.hidden, got.pointer]).toEqual(["ready", "true", "none"]);
    // Outside the cloth the photo is untouched; under it, dark green has become a pale light.
    expect(Math.abs(got.photo[0] - 30) + Math.abs(got.photo[1] - 90) + Math.abs(got.photo[2] - 40)).toBeLessThan(12);
    expect(got.cloth).toBeGreaterThan(120);
    // One letter, two halves.
    expect(got.white).toBeGreaterThan(230);
    expect(got.shadow).toBeLessThan(got.cloth - 40);
  });
}

test("pull moves the cloth, and covers says which words are under it", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    const veil = await start({ words: ".in, .out" });
    const before = [veil.covers(".in"), veil.covers(".out"), light(pixel(60, 160))];
    veil.pull(0.5);
    return { before, k: veil.k, after: [veil.covers(".in"), veil.covers(".out"), light(pixel(60, 160))] };
  });
  expect(got.before[0]).toBeGreaterThan(0.95);
  expect(got.before[1]).toBeLessThan(0.05);
  expect(got.k).toBe(0.5);
  // Pulled right out of the frame: the words sit on the bare photo again.
  expect(got.after[0]).toBeLessThan(0.05);
  expect(got.before[2] - got.after[2]).toBeGreaterThan(60);
});

test("a quiet cloth over the whole frame is near white and hides the glyph", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start({ scene: ({ width, height }) => ({ box: [-width, -height, width * 3, height * 3], quiet: 1, glyph: { text: "█", x: 180, y: 260, size: 120, family: "monospace", weight: 400, narrow: 2 } }) });
    return [pixel(60, 160), pixel(240, 200), pixel(420, 60)].map(light);
  });
  for (const v of got) expect(v).toBeGreaterThan(200);
  // No trace of the letter in the middle.
  expect(Math.abs(got[1] - got[0])).toBeLessThan(8);
});

for (const webgl of [true, false]) {
  test(`slip carries the glyph up with the page (${webgl ? "WebGL" : "2D fallback"})`, async ({ page }) => {
    await open(page);
    const got = await page.evaluate(async (webgl) => {
      let slip = 0;
      const veil = await start({ webgl, scene: ({ width, height }) => ({ box: [-width, -height, width * 3, height * 3], slip, glyph: { text: "█", x: 180, y: 260, size: 120, family: "monospace", weight: 400, narrow: 2 } }) });
      const read = () => [light(pixel(60, 240)), light(pixel(240, 240)), light(pixel(240, 90))], before = read();
      slip = 140;
      veil.pull(0.01);
      return { before, after: read() };
    }, webgl);
    // At rest the shadow is low in the frame; after the page has moved 140px it is 140px higher.
    expect(got.before[1]).toBeLessThan(got.before[0] - 40);
    expect(got.after[1]).toBeGreaterThan(got.before[1] + 40);
    expect(got.after[2]).toBeLessThan(got.before[2] - 40);
  });
}

test("words on the cloth are lifted and words on the photo are held down", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    const bright = draw(480, 320, (x) => { x.fillStyle = "#c8c8c8"; x.fillRect(0, 0, 480, 320); }), dark = draw(480, 320, (x) => { x.fillStyle = "#050505"; x.fillRect(0, 0, 480, 320); });
    const read = async (photo, words, x) => { const veil = await start({ photo, words, wash: 0.3, fold: 0 }), v = MusekitVeil.luminance(pixel(x, 35)); veil.destroy(); return v; };
    return { photo: [await read(bright, "", 420), await read(bright, ".out", 420)], cloth: [await read(dark, "", 60), await read(dark, ".in", 60)] };
  });
  expect(got.photo[1]).toBeLessThan(got.photo[0] * 0.7);
  expect(got.cloth[1]).toBeGreaterThan(got.cloth[0] * 1.3);
});

test("a theme switch and a resize redraw; destroy takes the canvas away", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    const veil = await start(), day = light(pixel(60, 160));
    document.documentElement.dataset.theme = "dark";
    await new Promise((r) => setTimeout(r, 80));
    const night = light(pixel(60, 160)), white = light(pixel(275, 200));
    host.style.width = "400px";
    await new Promise((r) => setTimeout(r, 200));
    const width = host.querySelector("canvas").style.width;
    veil.destroy();
    return { day, night, white, width, left: host.querySelectorAll("canvas").length, ready: host.dataset.veil ?? null };
  });
  expect(got.day).toBeGreaterThan(120);
  expect(got.night).toBeLessThan(80);
  // The bare half of the glyph stays white at night.
  expect(got.white).toBeGreaterThan(230);
  expect([got.width, got.left, got.ready]).toEqual(["400px", 0, null]);
});

test("a stirred cloth moves and settles; reduced motion keeps it still", async ({ page }) => {
  await open(page);
  const moved = () => page.evaluate(async () => {
    const veil = await start({ sway: true }), shot = () => host.querySelector("canvas").toDataURL(), first = shot();
    veil.stir(1);
    await new Promise((r) => setTimeout(r, 400));
    const changed = shot() !== first;
    veil.destroy();
    return changed;
  });
  expect(await moved()).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await moved()).toBe(false);
});
