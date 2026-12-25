import { test, expect } from "@playwright/test";
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { newsprint, parseArgs } from "../../plugins/musekit/assets/newsprint.mjs";

// A photo becomes a grey print at the exact width it is shown at, with a fine dot that leaves whites clean.
let work;
test.beforeAll(() => { work = realpathSync(mkdtempSync(join(tmpdir(), "musekit-newsprint-"))); });

const draw = (page, w, h, paint) => page.evaluate(([w, h, paint]) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  new Function("g", "w", "h", paint)(c.getContext("2d"), w, h);
  return c.toDataURL("image/png").split(",")[1];
}, [w, h, paint]);
const save = (name, b64) => { const p = join(work, name); writeFileSync(p, Buffer.from(b64, "base64")); return p; };
const read = async (page, file, x, y, w, h) => {
  await page.setContent(`<img id="i" src="data:image/${file.split(".").pop()};base64,${readFileSync(file).toString("base64")}">`);
  return page.evaluate(async ([x, y, w, h]) => {
    const img = document.getElementById("i"); await img.decode();
    const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    const d = g.getImageData(x, y, w, h).data, v = [];
    let tint = 0;
    for (let i = 0; i < d.length; i += 4) { v.push(d[i]); tint = Math.max(tint, Math.abs(d[i] - d[i + 1]), Math.abs(d[i] - d[i + 2])); }
    const mean = v.reduce((a, b) => a + b, 0) / v.length;
    return { size: [img.naturalWidth, img.naturalHeight], mean, spread: Math.max(...v) - Math.min(...v), tint };
  }, [x, y, w, h]);
};

test("black, grey and white keep their order, the grey carries dots and nothing is tinted", async ({ page }) => {
  const photo = save("steps.png", await draw(page, 900, 300, 'g.fillStyle="#200";g.fillRect(0,0,300,h);g.fillStyle="#7a8f70";g.fillRect(300,0,300,h);g.fillStyle="#fffdf8";g.fillRect(600,0,300,h);'));
  const out = join(work, "steps-print.png");
  expect(await newsprint(parseArgs([photo, "--width", "600", "--out", out]))).toMatchObject({ width: 600, height: 200 });
  const [black, grey, white] = [await read(page, out, 40, 40, 120, 120), await read(page, out, 240, 40, 120, 120), await read(page, out, 440, 40, 120, 120)];
  expect(black.size).toEqual([600, 200]);
  expect(black.mean).toBeLessThan(40);
  expect(white.mean).toBeGreaterThan(245);
  expect(grey.mean).toBeGreaterThan(black.mean + 40);
  expect(grey.mean).toBeLessThan(white.mean - 40);
  expect(grey.spread).toBeGreaterThan(60);
  expect(Math.max(black.tint, grey.tint, white.tint)).toBeLessThanOrEqual(1);
});

test("the crop is a share of the photo, and the default output is a webp beside it", async ({ page }) => {
  const photo = save("wide.png", await draw(page, 800, 400, 'g.fillStyle="#fff";g.fillRect(0,0,w,h);g.fillStyle="#000";g.fillRect(400,0,400,h);'));
  expect(parseArgs([photo, "--width", "300"]).out).toBe(join(work, "wide-print.webp"));
  const r = await newsprint(parseArgs([photo, "--width", "300", "--crop", "0.5,0,0.5,1"]));
  expect(r).toMatchObject({ width: 300, height: 300 });
  expect(readFileSync(r.out).subarray(8, 12).toString()).toBe("WEBP");
  expect((await read(page, r.out, 60, 60, 180, 180)).mean).toBeLessThan(40);
  expect(() => parseArgs([])).toThrow(/Usage/);
  expect(() => parseArgs([photo])).toThrow(/--width/);
  expect(() => parseArgs([photo, "--width", "300", "--crop", "0.5,0,0.8,1"])).toThrow(/--crop/);
});
