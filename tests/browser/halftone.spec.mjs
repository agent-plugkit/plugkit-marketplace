import { test, expect } from "@playwright/test";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// The module is copied next to the page and opened from file://, as a work directory would.
let work;
test.beforeAll(() => {
  work = mkdtempSync(join(tmpdir(), "musekit-halftone-e2e-"));
  copyFileSync(resolve("plugins/musekit/assets/halftone.js"), join(work, "halftone.js"));
  writeFileSync(
    join(work, "index.html"),
    `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#fff">
<canvas id="a"></canvas><canvas id="b"></canvas><script src="halftone.js"></script>`,
  );
});
test.afterAll(() => rmSync(work, { recursive: true, force: true }));

test("two plates render from file:// and the overlap multiplies into a third colour", async ({ page }) => {
  await page.goto(pathToFileURL(join(work, "index.html")).href);
  const result = await page.evaluate(() => {
    const H = window.MusekitHalftone;
    const size = { width: 120, height: 80, dpr: 2 };
    const box = (x0, x1) => (x) => (x >= x0 && x < x1 ? 1 : 0);
    const print = (id, color, items) => H.print(document.getElementById(id), items, { ...size, color });
    const block = (x0, x1) => H.plate({ ...size, cell: 12, angle: 45, field: () => 1, mask: box(x0, x1) });
    print("a", "#09806F", [{ plate: block(0, 70) }]);
    // The same plate twice, the second one moved: one ink never darkens itself.
    print("b", "#FF7A66", [{ plate: block(50, 90) }, { plate: block(50, 90), x: 10, y: 0 }]);
    const pixel = (id, x) => [...document.getElementById(id).getContext("2d").getImageData(x * 2, 80, 1, 1).data];
    for (const id of ["a", "b"]) document.getElementById(id).style.cssText += ";position:absolute;left:0;top:0;mix-blend-mode:multiply";
    const { width, height, style } = document.getElementById("a");
    return { size: [width, height, style.width, style.height], teal: pixel("a", 20), bare: pixel("a", 100), coral: pixel("b", 65), moved: pixel("b", 95) };
  });
  expect(result.size).toEqual([240, 160, "120px", "80px"]);
  expect(result.teal).toEqual([9, 128, 111, 255]);
  expect(result.bare[3]).toBe(0);
  expect(result.coral).toEqual([255, 122, 102, 255]);
  expect(result.moved).toEqual([255, 122, 102, 255]);
  const shot = await page.screenshot({ clip: { x: 0, y: 0, width: 120, height: 80 } });
  const third = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = data;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const g = canvas.getContext("2d");
    g.drawImage(image, 0, 0);
    return [...g.getImageData(60 * (image.width / 120), 40, 1, 1).data].slice(0, 3);
  }, `data:image/png;base64,${shot.toString("base64")}`);
  // #09806F × #FF7A66 on white paper.
  [9, 61, 44].forEach((value, i) => expect(Math.abs(third[i] - value)).toBeLessThanOrEqual(2));
});

test("pixels reads a cut-out with its alpha, and split and plate keep the ground bare", async ({ page }) => {
  await page.goto(pathToFileURL(join(work, "index.html")).href);
  const inked = await page.evaluate(() => {
    const H = window.MusekitHalftone;
    const shape = document.createElement("canvas");
    shape.width = 120;
    shape.height = 80;
    const g = shape.getContext("2d");
    g.fillStyle = "#777";
    g.fillRect(30, 20, 60, 40);
    const size = { width: 120, height: 80 };
    const { body, mask } = H.split(H.pixels(shape), { ...size, cell: 8 });
    const { alpha } = H.plate({ ...size, cell: 8, angle: 45, field: body, mask });
    let inside = 0, outside = 0;
    alpha.forEach((a, i) => {
      const x = i % 120, y = Math.floor(i / 120);
      if (x >= 30 && x < 90 && y >= 20 && y < 60) inside += a / 255 / 2400;
      else outside = Math.max(outside, a);
    });
    return { inside, outside };
  });
  expect(inked.inside).toBeGreaterThan(0.45);
  expect(inked.inside).toBeLessThan(0.98);
  expect(inked.outside).toBe(0);
});

test("watch renders once fonts are ready, redraws when the container resizes and stops on request", async ({ page }) => {
  await page.goto(pathToFileURL(join(work, "index.html")).href);
  const calls = await page.evaluate(async () => {
    const box = document.createElement("div");
    box.style.cssText = "width:200px;height:100px";
    document.body.append(box);
    const seen = [];
    const settle = () => new Promise((done) => setTimeout(done, 250));
    const stop = window.MusekitHalftone.watch(box, (size) => seen.push(size), { delay: 50 });
    await settle();
    box.style.width = "300px";
    await settle();
    stop();
    box.style.width = "400px";
    await settle();
    return seen;
  });
  expect(calls.map((c) => c.width)).toEqual([200, 300]);
  expect(calls[0]).toMatchObject({ height: 100 });
  expect(calls[0].dpr).toBeGreaterThan(0);
  expect(calls[0].dpr).toBeLessThanOrEqual(2);
});
