import { test, expect } from "@playwright/test";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// The module is copied next to the page and opened from file://, matching standalone delivery.
// The wall is flat white, so a pixel is exactly the colour of what falls on it: red where lit, blue in the shade.
// Three stops, one screen apart; the middle one is a group of two rows. Time is stepped by hand, so nothing depends on speed.
// CI draws WebGL on a few CPU cores, so time goes in coarse steps and a drawing is read many times.
let work;
test.beforeAll(() => {
  work = mkdtempSync(join(tmpdir(), "musekit-light-e2e-"));
  copyFileSync(resolve("plugins/musekit/assets/light.js"), join(work, "light.js"));
  writeFileSync(
    join(work, "index.html"),
    `<!doctype html><meta charset="utf-8"><style>
:root { --color-sunlit: #ff0000; --color-shade-near: #0000ff; --color-shade: #0000ff; --color-beam: #00ff00; --light-gap: 20px; --light-leaf: 0; --light-bloom: 0; }
:root[data-theme="dark"] { --color-sunlit: #800000; }
body { margin: 0; }
main { position: relative; height: 1800px; }
main > *, li { position: absolute; margin: 0; padding: 0; list-style: none; }
#a { left: 100px; top: 200px; width: 200px; height: 200px; } #b { left: 0; top: 800px; width: 600px; height: 200px; } #c { left: 300px; top: 1400px; width: 200px; height: 200px; }
#b1, #b2 { left: 100px; width: 400px; height: 80px; } #b1 { top: 0; } #b2 { top: 120px; }
</style>
<main id="wall" data-light-wall><div id="a" data-light="circle"></div><ul id="b" data-light-group><li id="b1" data-light="beam"></li><li id="b2" data-light="beam"></li></ul><div id="c" data-light="arch"></div></main>
<script src="light.js"></script>
<script>
const seen = []; addEventListener("light", (e) => seen.push(e.target.id));
const start = (opts) => MusekitLight.mount(Object.assign({ manual: true, open: false }, opts)).then((l) => (window.light = l));
// Drawn once, then read as often as needed: another picture is taken only after something changed.
let shot = null;
const changed = () => (shot = null);
const step = (dt) => { light.step(dt); changed(); };
const run = (s) => { for (let t = 0; t < s; t += 1 / 20) step(1 / 20); };
// One pixel of the wall, in page coordinates, read in the same task as the last drawing.
const look = () => { light.step(0); const c = document.querySelector("#wall canvas"), s = document.createElement("canvas"); s.width = c.width; s.height = c.height; const t = s.getContext("2d", { willReadFrequently: true }); t.drawImage(c, 0, 0); return { t, k: c.width / wall.clientWidth }; };
const pixel = (x, y) => { const { t, k } = (shot ??= look()); return [...t.getImageData(Math.floor(x * k), Math.floor(y * k), 1, 1).data].slice(0, 3); };
const at = (x, y) => { const [r, , b] = pixel(x, y); return r > 180 && b < 60 ? "lit" : b > 180 && r < 60 ? "shade" : "edge"; };
const line = (x, y) => Math.max(...[-2, -1, 0, 1, 2].map((d) => pixel(x + d, y)[1]));
</script>`,
  );
});
test.afterAll(() => rmSync(work, { recursive: true, force: true }));

const open = async (page) => {
  await page.setViewportSize({ width: 600, height: 600 });
  await page.goto(pathToFileURL(join(work, "index.html")).href);
};

test("one light, on the stop in view, with the hairline a gap outside it", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start();
    run(0.5);
    const c = document.querySelector("#wall canvas");
    return { mode: document.documentElement.dataset.lightMode, hidden: c.getAttribute("aria-hidden"), pointer: getComputedStyle(c).pointerEvents, lit: [...document.querySelectorAll("[data-lit]")].map((e) => e.id), seen, inside: at(200, 300), beside: at(500, 300), next: at(300, 840), ring: line(80, 300), off: line(50, 300) };
  });
  expect([got.mode, got.hidden, got.pointer]).toEqual(["drawn", "true", "none"]);
  expect([got.lit, got.seen]).toEqual([["a"], ["a"]]);
  // Everything else on the wall, the next stop included, stays in the shade.
  expect([got.inside, got.beside, got.next]).toEqual(["lit", "shade", "shade"]);
  expect(got.ring).toBeGreaterThan(120);
  expect(got.off).toBeLessThan(20);
});

test("scrolling takes the light to the next stop; stopping halfway leaves it on a stop with the line ahead", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start();
    run(0.5);
    // Two fifths of the way: the line has gone ahead to the second stop, the light has not left the first.
    scrollTo(0, 240);
    run(1.5);
    const half = { ring: line(80, 840), left: line(80, 300), light: at(200, 300), next: at(300, 840) };
    scrollTo(0, 600);
    step(1 / 60);
    // On its way the light keeps an edge and the line fades, so it never sweeps across the text in between.
    const crossing = [];
    for (let i = 0; i < 40; i++) { step(1 / 60); crossing.push(line(80, 600)); }
    run(2);
    return { half, crossing: Math.max(...crossing), inside: at(300, 840), left: at(200, 300), lit: [...document.querySelectorAll("[data-lit]")].map((e) => e.id), seen };
  });
  expect(got.half.ring).toBeGreaterThan(60);
  expect(got.half.left).toBeLessThan(20);
  expect([got.half.light, got.half.next]).toEqual(["lit", "shade"]);
  expect(got.crossing).toBeLessThan(60);
  expect([got.inside, got.left]).toEqual(["lit", "shade"]);
  expect([got.lit, got.seen]).toEqual([["b1"], ["a", "b1"]]);
});

test("a group taller than the window lights the row that is in view", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    b.dataset.lightGroup = "scroll";
    b.style.height = "1000px";
    b2.style.top = "860px";
    c.style.top = "2300px";
    wall.style.height = "2700px";
    await start();
    const lit = () => document.querySelector("[data-lit]").id, out = [];
    for (const y of [700, 1250, 700]) { scrollTo(0, y); run(2); out.push(lit()); }
    return out;
  });
  expect(got).toEqual(["b1", "b2", "b1"]);
});

test("choosing a row moves the light within the group; a hint moves only the line", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start();
    scrollTo(0, 600);
    run(2);
    light.hint("#b2");
    run(1);
    const hint = { first: at(300, 840), second: at(300, 960), lit: document.querySelector("[data-lit]").id };
    light.hint(null);
    light.to("#b2");
    run(1.5);
    return { hint, first: at(300, 840), second: at(300, 960), lit: [...document.querySelectorAll("[data-lit]")].map((e) => e.id), stop: light.stop.id };
  });
  expect(got.hint).toEqual({ first: "lit", second: "shade", lit: "b1" });
  expect([got.first, got.second]).toEqual(["shade", "lit"]);
  expect([got.lit, got.stop]).toEqual([["b2"], "b"]);
});

test("go scrolls to where the light rests on that stop", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start();
    light.go("#c");
    await new Promise((r) => { let last = -1, still = 0; const f = () => { still = scrollY === last ? still + 1 : 0; last = scrollY; still > 10 ? r() : requestAnimationFrame(f); }; f(); });
    run(3);
    return { y: scrollY, inside: at(400, 1500), lit: document.querySelector("[data-lit]").id };
  });
  expect(got).toEqual({ y: 1200, inside: "lit", lit: "c" });
});

test("reduced motion puts the light straight on the stop", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const got = await page.evaluate(async () => {
    await start({ open: true });
    const first = at(200, 300);
    scrollTo(0, 600);
    step(1 / 60);
    const jump = [at(300, 840), at(200, 300)];
    light.to("#b2");
    step(1 / 60);
    return { first, jump, row: [at(300, 840), at(300, 960)] };
  });
  expect(got).toEqual({ first: "lit", jump: ["lit", "shade"], row: ["shade", "lit"] });
});

test("a still page stops drawing", async ({ page }) => {
  await open(page);
  const frames = await page.evaluate(async () => {
    await start({ manual: false });
    await new Promise((r) => setTimeout(r, 6500));
    let n = 0;
    const raf = window.requestAnimationFrame;
    window.requestAnimationFrame = (f) => { n++; return raf(f); };
    await new Promise((r) => setTimeout(r, 500));
    const rest = n;
    scrollTo(0, 300);
    await new Promise((r) => setTimeout(r, 200));
    return { rest, moving: n };
  });
  expect(frames.rest).toBe(0);
  expect(frames.moving).toBeGreaterThan(2);
});

test("without WebGL the page keeps its stops and gets no canvas", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start({ webgl: false });
    const before = document.querySelector("[data-lit]").id;
    scrollTo(0, 600);
    run(2);
    light.to("#b2");
    run(1);
    return { before, after: document.querySelector("[data-lit]").id, mode: document.documentElement.dataset.lightMode, flat: light.flat, canvases: document.querySelectorAll("canvas").length };
  });
  expect(got).toEqual({ before: "a", after: "b2", mode: "flat", flat: true, canvases: 0 });
});

test("a theme switch repaints; destroy leaves nothing behind", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start();
    run(0.5);
    const day = pixel(200, 300)[0];
    document.documentElement.dataset.theme = "dark";
    await new Promise((r) => setTimeout(r, 60));
    changed();
    const night = pixel(200, 300)[0];
    light.destroy();
    return { day, night, left: document.querySelectorAll("canvas, [data-lit], [data-light-ready]").length, mode: document.documentElement.dataset.lightMode ?? null };
  });
  expect(got.day).toBeGreaterThan(200);
  expect(got.night).toBeLessThan(150);
  expect([got.left, got.mode]).toEqual([0, null]);
});

test("a photo without sun is lit by the module, and the light folds onto the floor", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    const c = document.createElement("canvas"); c.width = 60; c.height = 40; const x = c.getContext("2d"); x.fillStyle = "#505050"; x.fillRect(0, 0, 60, 40);
    wall.outerHTML = '<figure id="wall" data-light-photo data-floor=".8" style="position:relative;margin:0;width:600px;height:400px"><img data-shade style="width:100%;height:100%;display:block" src="' + c.toDataURL() + '"><i id="s" data-light="circle" style="position:absolute;left:200px;top:120px;width:200px;height:200px"></i></figure>';
    document.documentElement.style.setProperty("--color-photo-sun", "#ffffff");
    await start();
    run(0.5);
    const sum = (x, y) => pixel(x, y).reduce((a, b) => a + b);
    return { lit: sum(300, 220), dark: sum(40, 40), floor: sum(300, 335), corner: sum(40, 395) };
  });
  expect(got.lit).toBeGreaterThan(got.dark * 1.8);
  expect(got.floor).toBeGreaterThan(got.corner * 1.15);
});

test("when the browser takes a canvas back, the face shows its plain ground until it returns", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start();
    run(0.5);
    const c = document.querySelector("#wall canvas"), lose = c.getContext("webgl2").getExtension("WEBGL_lose_context"), wait = (type) => new Promise((r) => c.addEventListener(type, () => setTimeout(r, 0), { once: true }));
    const read = () => [document.documentElement.dataset.lightMode, "lightReady" in wall.dataset, getComputedStyle(c).visibility];
    const gone = wait("webglcontextlost");
    lose.loseContext();
    await gone;
    const lost = read(), back = wait("webglcontextrestored");
    lose.restoreContext();
    await back;
    return { lost, back: read(), inside: at(200, 300), lit: document.querySelector("[data-lit]").id };
  });
  expect(got.lost).toEqual(["flat", false, "hidden"]);
  expect(got.back).toEqual(["drawn", true, "visible"]);
  expect([got.inside, got.lit]).toEqual(["lit", "a"]);
});

test("a dim light is brightest where it comes from; a bright one, or a page that turns it off, stays even", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    // Green comes only from the beam colour, so it shows how much of the bright end reaches a spot.
    const read = async (sunlit, bloom) => {
      document.documentElement.style.cssText = `--color-sunlit: ${sunlit}; --light-bloom: ${bloom}`;
      await start();
      run(0.5);
      const near = pixel(255, 245), far = pixel(150, 350);
      light.destroy();
      return [near[1], far[1]];
    };
    return { dim: await read("#400000", ""), off: await read("#400000", 0), bright: await read("#ffe0ff", "") };
  });
  expect(got.dim[0]).toBeGreaterThan(got.dim[1] + 40);
  expect(got.off[0]).toBeLessThan(5);
  // Without the bright end only the slight falloff of the light itself is left.
  expect(Math.abs(got.bright[0] - got.bright[1])).toBeLessThan(40);
});
