import { test, expect } from "@playwright/test";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// The module is copied next to the page and opened from file://, matching standalone delivery.
let work;
test.beforeAll(() => {
  work = mkdtempSync(join(tmpdir(), "musekit-density-field-e2e-"));
  copyFileSync(resolve("plugins/musekit/assets/density-field.js"), join(work, "density-field.js"));
  writeFileSync(
    join(work, "index.html"),
    `<!doctype html><meta charset="utf-8"><style>
:root {
  --color-paper: #f6f6f3;
  --color-ink: #1b1c19;
  --color-grid-line: rgba(28, 29, 26, 0.045);
  --color-tile-ochre: #bf9a6a;
  --color-tile-ash: #a9a8a1;
}
:root[data-theme="dark"] {
  --color-paper: #121311;
  --color-ink: #ecebe5;
  --color-grid-line: rgba(255, 255, 255, 0.04);
  --color-tile-ochre: #8c6f45;
  --color-tile-ash: #55554f;
}
html, body { margin: 0; padding: 0; background: var(--color-paper); height: 100%; }
#bg { position: fixed; inset: 0; pointer-events: none; z-index: 0; }
.glass { position: relative; z-index: 1; margin: 120px auto; width: 320px; height: 160px; }
</style>
<body>
<canvas id="bg"></canvas>
<div class="glass" id="card"></div>
<script src="density-field.js"></script>
</body>`,
  );
});
test.afterAll(() => rmSync(work, { recursive: true, force: true }));

test("mount renders interactive frosted grid from file://, tracks pointer & specular, repaints on theme switch and cleans up", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto(pathToFileURL(join(work, "index.html")).href);

  // Mount the interactive engine with a calm open region at (300, 300).
  const initial = await page.evaluate(() => {
    window.__ctrl = window.MusekitDensityField.mount(document.getElementById("bg"), {
      cell: 16,
      majorStep: 5,
      pointer: true,
      ripple: true,
      specular: ".glass",
    });
    const canvas = document.getElementById("bg");
    const ctx = canvas.getContext("2d");
    const sample = (cx, cy, size) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { data } = ctx.getImageData(
        Math.round((cx - size / 2) * dpr),
        Math.round((cy - size / 2) * dpr),
        Math.round(size * dpr),
        Math.round(size * dpr),
      );
      let alphaSum = 0;
      for (let i = 3; i < data.length; i += 4) alphaSum += data[i];
      return alphaSum;
    };
    window.__sample = sample;
    return {
      ready: document.documentElement.dataset.frostedCanvas,
      width: canvas.width,
      height: canvas.height,
      beforeHover: sample(300, 300, 96),
      clusterArea: sample(1030, 190, 140),
    };
  });

  expect(initial.ready).toBe("ready");
  expect(initial.width).toBeGreaterThanOrEqual(1200);
  expect(initial.height).toBeGreaterThanOrEqual(800);
  expect(initial.clusterArea).toBeGreaterThan(20000);

  // Hovering an open area illuminates nearby density cells.
  await page.mouse.move(300, 300);
  await page.waitForTimeout(320);
  const afterHover = await page.evaluate(() => window.__sample(300, 300, 96));
  expect(afterHover).toBeGreaterThan(initial.beforeHover * 2);

  // Moving pointer over .glass updates specular coordinates --mx / --my.
  const box = await page.locator("#card").boundingBox();
  await page.mouse.move(box.x + 80, box.y + 45);
  await page.waitForTimeout(100);
  const specular = await page.evaluate(() => {
    const el = document.getElementById("card");
    return { mx: el.style.getPropertyValue("--mx"), my: el.style.getPropertyValue("--my") };
  });
  expect(specular.mx).toMatch(/^80(\.0)?px$/);
  expect(specular.my).toMatch(/^45(\.0)?px$/);

  // Manual dark theme change triggers automatic canvas repaint via MutationObserver.
  const themeDiff = await page.evaluate(async () => {
    const canvas = document.getElementById("bg");
    const ctx = canvas.getContext("2d");
    const readBlueSum = () => {
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let r = 0, b = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 20) { r += data[i]; b += data[i + 2]; }
      }
      return { r, b };
    };
    const light = readBlueSum();
    document.documentElement.dataset.theme = "dark";
    await new Promise((r) => setTimeout(r, 80));
    const dark = readBlueSum();
    return { light, dark };
  });
  expect(themeDiff.dark.r).not.toBe(themeDiff.light.r);

  // destroy() clears dataset marker cleanly.
  const afterDestroy = await page.evaluate(() => {
    window.__ctrl.destroy();
    return document.documentElement.dataset.frostedCanvas ?? null;
  });
  expect(afterDestroy).toBeNull();
});

test("mount draws a static frame and stays quiet under prefers-reduced-motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 960, height: 640 });
  await page.goto(pathToFileURL(join(work, "index.html")).href);

  const before = await page.evaluate(() => {
    window.__ctrl = window.MusekitDensityField.mount(document.getElementById("bg"), {
      cell: 16,
      majorStep: 5,
      pointer: true,
      ripple: true,
    });
    const canvas = document.getElementById("bg");
    const ctx = canvas.getContext("2d");
    const sumArea = (cx, cy, size) => {
      const { data } = ctx.getImageData(cx - size / 2, cy - size / 2, size, size);
      let s = 0;
      for (let i = 3; i < data.length; i += 4) s += data[i];
      return s;
    };
    window.__sumArea = sumArea;
    return { cluster: sumArea(820, 150, 140), open: sumArea(300, 300, 96) };
  });
  expect(before.cluster).toBeGreaterThan(10000);

  await page.mouse.move(300, 300);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(260);
  const after = await page.evaluate(() => window.__sumArea(300, 300, 96));
  expect(after).toBe(before.open);
});
