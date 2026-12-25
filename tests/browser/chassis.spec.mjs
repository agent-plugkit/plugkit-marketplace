import { test, expect } from "@playwright/test";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// The module and its stylesheet are copied next to the page and opened from file://, matching standalone delivery.
// One grey sheet with a key, a window, a slide with a pointer, and a sticky face of its own. Time is stepped by hand,
// so nothing depends on speed; a pixel is read in the same task as the last drawing. CI draws WebGL on a few CPU cores,
// where compiling the shader takes seconds for each face and drawings left over from one test hold up the next. So the
// second face is there only for the tests about it, the canvas is half size, and time goes in coarse steps.
let work;
test.describe.configure({ timeout: 60000 });
test.beforeAll(() => {
  work = mkdtempSync(join(tmpdir(), "musekit-chassis-e2e-"));
  for (const name of ["chassis.js", "chassis.css"]) copyFileSync(resolve(`plugins/musekit/assets/${name}`), join(work, name));
  writeFileSync(
    join(work, "index.html"),
    `<!doctype html><meta charset="utf-8"><style>
:root { --color-paper: #c0c0c0; --color-metal-edge: #909090; --color-key: #d0d0d0; --color-key-hover: #f4f4f4; --color-key-chosen: #a8a8a8; --color-key-dark: #303030; --color-on-key-dark: #ffffff; --color-accent: #ff5a1a; --color-on-accent: #000000; --color-well: #e8e8e8; --color-tray: #a8a8a8; --color-slot: #a8a8a8; --color-table: #606060; --color-ink: #101010; --color-rule: #888888; --color-disabled: #777777; --color-focus: #101010; --radius-control: 8px; --radius-container: 16px; --radius-overlay: 20px; --rule-width: 1px; --rule-state: 2px; --metal-face: linear-gradient(transparent, transparent); --key-face: linear-gradient(transparent, transparent); --elevation-raised: 4px 6px 8px #0008; --elevation-overlay: 4px 6px 8px #0008; --well-inset: inset 4px 6px 8px #0008; --key-dark-relief: 4px 6px 8px #0008; --key-down: 1px 1px 1px #0008; --engrave-lip: 1px 1px 0 #fff; }
*, ::before, ::after { transition: none !important; }
:root[data-theme="dark"] { --color-paper: #202020; --color-key: #303030; --color-key-chosen: #262626; --color-well: #101010; }
body { margin: 0; } main { height: 1400px; }
main > *, aside > * { position: absolute; margin: 0; box-sizing: border-box; }
#key { left: 60px; top: 60px; width: 120px; height: 60px; } #other { left: 60px; top: 170px; width: 120px; height: 60px; }
#well { left: 260px; top: 60px; width: 200px; height: 160px; } #tip { left: 60px; top: 290px; width: 90px; height: 40px; } #word { left: 260px; top: 270px; font: 700 90px/1 sans-serif; }
aside { position: sticky !important; top: 0; margin-left: 480px !important; width: 120px; height: 400px; } #inner { left: 20px; top: 40px; width: 80px; height: 80px; }
</style><link rel="stylesheet" href="chassis.css">
<main data-chassis><button id="key" data-part="key" data-rise="16" data-socket="0">按</button><button id="other" data-part="key" data-rise="16" data-socket="0" aria-pressed="true">选中</button>
<div id="well" data-part="well" data-depth="40"></div><div id="tip" data-part="tip" data-hot data-rise="20"></div><p id="word" data-engrave="1">一</p>
<aside data-chassis><div id="inner" data-part="well" data-depth="12"></div></aside></main>
<script src="chassis.js"></script>
<script>
const $ = (q) => document.querySelector(q);
const start = (opts) => MusekitChassis.mount(Object.assign({ manual: true, dpr: 0.5 }, opts)).then((c) => (changed(), (window.chassis = c)));
const run = (s, fps = 20) => { for (let t = 0; t < s; t += 1 / fps) chassis.step(1 / fps); changed(); };
// Drawn once, then read as often as needed: another picture is taken only after something changed.
let shots = new Map();
const changed = () => (shots = new Map());
const look = (face) => { if (!shots.has(face)) { chassis.settle(); const c = $(face).querySelector(":scope > canvas"), s = document.createElement("canvas"); s.width = c.width; s.height = c.height; const t = s.getContext("2d", { willReadFrequently: true }); t.drawImage(c, 0, 0); shots.set(face, { t, r: c.getBoundingClientRect(), k: c.width / c.getBoundingClientRect().width }); } return shots.get(face); };
const pixel = (x, y, face = "main") => { const { t, r, k } = look(face); return [...t.getImageData(Math.round((x - r.left) * k), Math.round((y - r.top) * k), 1, 1).data]; };
const grey = (x, y, face) => { let t = 0; for (const [i, j] of [[0, 0], [2, 1], [-2, -1], [1, -2], [-1, 2]]) t += pixel(x + i, y + j, face).slice(0, 3).reduce((a, b) => a + b) / 15; return t; };
const orange = (x, y) => { const [r, , b] = pixel(x, y); return r - b > 110; };
</script>`,
  );
});
test.afterAll(() => rmSync(work, { recursive: true, force: true }));

const open = async (page, { aside = false } = {}) => {
  await page.setViewportSize({ width: 600, height: 400 });
  await page.goto(pathToFileURL(join(work, "index.html")).href);
  if (!aside) await page.evaluate(() => $("aside").remove());
};

test("each face gets one decorative canvas, and the stylesheet's own drawing steps aside", async ({ page }) => {
  await open(page, { aside: true });
  const before = await page.evaluate(() => getComputedStyle($("#key")).boxShadow);
  const got = await page.evaluate(async () => {
    await start();
    const c = [...document.querySelectorAll("canvas")];
    return { mode: chassis.mode, owners: c.map((e) => e.parentElement.localName), hidden: c.map((e) => e.getAttribute("aria-hidden")), pointer: c.map((e) => getComputedStyle(e).pointerEvents), key: getComputedStyle($("#key")).backgroundColor, name: $("#key").textContent };
  });
  expect(before).not.toBe("");
  expect(got).toEqual({ mode: "drawn", owners: ["main", "aside"], hidden: ["true", "true"], pointer: ["none", "none"], key: "rgba(0, 0, 0, 0)", name: "按" });
});

test("the light comes from the upper left: a key throws its shadow to the lower right, a window is dark along its upper left", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start();
    const plain = grey(220, 250);
    return { plain, right: grey(184, 122), left: grey(52, 54), wall: [grey(266, 100), grey(448, 200)], face: grey(120, 90) };
  });
  expect(got.right).toBeLessThan(got.plain - 25);
  expect(Math.abs(got.left - got.plain)).toBeLessThan(14);
  expect(got.wall[0]).toBeLessThan(got.wall[1] - 20);
});

test("a chosen key sits low, a pressed one goes down and comes back", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start();
    // Same spot beside each key: the higher the key, the darker it is there.
    const beside = (y) => grey(185, y);
    const out = { high: beside(124), low: beside(234) };
    $("#key").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    run(0.3);
    out.held = [beside(124), "pressing" in $("#key").dataset];
    dispatchEvent(new PointerEvent("pointerup"));
    run(0.5);
    out.back = [beside(124), "pressing" in $("#key").dataset];
    return out;
  });
  expect(got.low).toBeGreaterThan(got.high + 15);
  expect(got.held[0]).toBeGreaterThan(got.high + 15);
  expect(got.held[1]).toBe(true);
  expect(Math.abs(got.back[0] - got.high)).toBeLessThan(3);
  expect(got.back[1]).toBe(false);
});

test("a chosen key is darker than its neighbours and one under the mouse is lighter, drawn or plain", async ({ page }) => {
  for (const webgl of [true, false]) {
    await open(page);
    await page.evaluate(async (webgl) => {
      await start({ webgl });
      run(1);
    }, webgl);
    const read = () => page.evaluate((webgl) => (webgl ? [grey(82, 76), grey(82, 186)] : [$("#key"), $("#other")].map((e) => Number(getComputedStyle(e).backgroundColor.match(/\d+/)[0]))), webgl);
    const [still, chosen] = await read();
    expect(chosen).toBeLessThan(still - 25);
    await page.mouse.move(120, 90);
    await page.evaluate(() => run(1));
    const [over] = await read();
    expect(over).toBeGreaterThan(still + 15);
    await page.mouse.move(120, 200);
    await page.evaluate(() => run(1));
    expect(Math.abs((await read())[1] - chosen)).toBeLessThan(6);
  }
});

test("a wrong answer marks the window's own edge and leaves room for the focus ring outside it", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    const box = Object.assign(document.createElement("div"), { innerHTML: '<input id="mail" aria-invalid="true">' });
    box.dataset.part = "well";
    box.style.cssText = "left:60px;top:340px;width:160px;height:40px;--color-error:#a00020;--rule-state:2px";
    $("main").append(box);
    await start();
    const read = () => { const c = getComputedStyle($("#mail")); return [c.outlineStyle, c.outlineColor, c.outlineOffset]; };
    const wrong = read();
    $("#mail").setAttribute("aria-invalid", "false");
    return { wrong, right: read()[0] };
  });
  expect(got).toEqual({ wrong: ["solid", "rgb(160, 0, 32)", "0px"], right: "none" });
});

test("orange is handed from one part to the next, never on two at once", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start();
    const hot = () => [...document.querySelectorAll("[data-hot]")].map((e) => e.id);
    const first = { hot: hot(), tip: orange(90, 310), key: orange(80, 75) };
    chassis.hand("#key");
    let most = 0;
    for (let i = 0; i < 24; i++) { chassis.step(1 / 60); most = Math.max(most, hot().length); }
    changed();
    const next = { hot: hot(), tip: orange(90, 310), key: orange(80, 75) };
    chassis.hand(null);
    run(1);
    return { first, most, next, none: { hot: hot(), key: orange(80, 75) } };
  });
  expect(got.first).toEqual({ hot: ["tip"], tip: true, key: false });
  expect(got.most).toBe(1);
  expect(got.next).toEqual({ hot: ["key"], tip: false, key: true });
  expect(got.none).toEqual({ hot: [], key: false });
});

test("a pointer travels notch by notch and lands exactly; dragging sets it straight away", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    // Only the numbers matter here, so every frame is stepped and none is drawn.
    await start({ webgl: false });
    const seen = [];
    let done = 0;
    const t = chassis.travel(0, { notch: 1, seconds: 0.6, draw: (v, arrived) => { $("#tip").style.left = 60 + v * 40 + "px"; if (!arrived) seen.push(v); }, end: () => done++ });
    t.to(3);
    run(0.3, 60);
    const half = t.value;
    run(0.6, 60);
    const there = [t.value, done, $("#tip").style.left];
    t.set(1.4);
    // Time spent close to a whole notch against time spent in between.
    const near = seen.filter((v) => Math.abs(v - Math.round(v)) < 0.12).length;
    return { half, there, dragged: t.value, near: near / seen.length };
  });
  expect(got.half).toBeGreaterThan(0.5);
  expect(got.half).toBeLessThan(2.9);
  expect(got.there).toEqual([3, 1, "180px"]);
  expect(got.dragged).toBe(1.4);
  expect(got.near).toBeGreaterThan(0.4);
});

test("reduced motion arrives at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const got = await page.evaluate(async () => {
    await start();
    const seen = [], t = chassis.travel(0, { notch: 1, draw: (v) => seen.push(v) });
    t.to(3);
    chassis.hand("#key");
    return { value: t.value, seen, hot: [...document.querySelectorAll("[data-hot]")].map((e) => e.id) };
  });
  expect(got).toEqual({ value: 3, seen: [0, 3], hot: ["key"] });
});

test("the window shows one picture, then the other, as its number goes from 0 to 1", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    const paint = (c) => { const e = document.createElement("canvas"); e.width = 80; e.height = 64; const x = e.getContext("2d"); x.fillStyle = c; x.fillRect(0, 0, 80, 64); return e.toDataURL(); };
    $("#well").dataset.floor = "photo";
    $("#well").innerHTML = '<img data-view="from" src="' + paint("#c03030") + '"><img data-view="to" src="' + paint("#3030c0") + '">';
    await start();
    const side = () => { const [r, , b] = pixel(400, 170); return r > b + 40 ? "from" : b > r + 40 ? "to" : "between"; };
    const out = [side()];
    chassis.set($("#well"), { mix: 1 });
    changed();
    out.push(side());
    return { out, real: getComputedStyle($("#well img")).visibility };
  });
  expect(got).toEqual({ out: ["from", "to"], real: "hidden" });
});

test("engraved words stay real text and are cut dark into the sheet", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start();
    const r = $("#word").getBoundingClientRect();
    let dark = 255;
    for (let y = r.top; y < r.bottom; y += 3) dark = Math.min(dark, grey(r.left + r.width / 2, y));
    return { dark, plain: grey(220, 250), text: $("#word").textContent, colour: getComputedStyle($("#word")).color };
  });
  expect(got.dark).toBeLessThan(got.plain - 90);
  expect([got.text, got.colour]).toEqual(["一", "rgba(0, 0, 0, 0)"]);
});

test("a sticky face keeps its own parts beside the words while the sheet scrolls", async ({ page }) => {
  await open(page, { aside: true });
  const got = await page.evaluate(async () => {
    await start({ dpr: 1 });
    // The upper left inside the inner window is in shade; it must still be there after scrolling.
    const at = () => { const r = $("#inner").getBoundingClientRect(); return [grey(r.left + 6, r.top + 8, "aside"), grey(r.right - 8, r.bottom - 8, "aside")]; };
    const before = at();
    scrollTo(0, 300);
    run(0.1);
    return { before, after: at(), top: $("aside").getBoundingClientRect().top };
  });
  expect(got.top).toBe(0);
  for (const [a, b] of [got.before, got.after]) expect(a).toBeLessThan(b - 20);
  expect(Math.abs(got.before[0] - got.after[0])).toBeLessThan(8);
});

test("one drawing per frame while something moves, none once it is still", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    const raf = window.requestAnimationFrame, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    let asked = 0, frames = 0, open = true;
    window.requestAnimationFrame = (f) => { asked++; return raf(f); };
    await start({ manual: false });
    // Reading a pixel waits until the shader is compiled and drawn. The last passes then take a software renderer
    // a while, so wait for a quiet spell instead of a fixed time.
    grey(220, 250);
    let quiet = 0;
    for (const end = performance.now() + 12000; quiet < 5 && performance.now() < end; ) { asked = 0; await wait(100); quiet = asked ? 0 : quiet + 1; }
    const rest = asked;
    const count = () => { frames++; if (open) raf(count); };
    raf(count);
    asked = 0;
    // The pointer moves by a style change, which is itself a reason to draw: it must not queue a second frame.
    await new Promise((done) => chassis.travel(0, { seconds: 0.8, draw: (v) => ($("#tip").style.left = 60 + v + "px"), end: done }).to(200));
    open = false;
    return { rest, asked, frames };
  });
  expect(got.rest).toBe(0);
  expect(got.asked).toBeGreaterThan(2);
  expect(got.asked).toBeLessThanOrEqual(got.frames + 3);
});

test("without WebGL the stylesheet draws the same parts, and the numbers still move", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start({ webgl: false });
    chassis.hand("#key");
    run(0.5);
    chassis.set($("#tip"), { turn: 30 });
    run(0.1);
    return { mode: chassis.mode, canvases: document.querySelectorAll("canvas").length, key: getComputedStyle($("#key")).backgroundColor, shadow: getComputedStyle($("#well")).boxShadow, turn: $("#tip").style.getPropertyValue("--turn") };
  });
  expect(got).toMatchObject({ mode: "flat", canvases: 0, key: "rgb(255, 90, 26)", turn: "30deg" });
});

test("a fan and a needle have a plain drawing too: the needle turns about its foot", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(() => {
    $("#well").dataset.part = "fan";
    $("#well").insertAdjacentHTML("afterend", '<div id="hand" data-part="needle" data-hot style="left:350px;top:80px;width:10px;height:120px;--turn:20deg"></div>');
    const s = getComputedStyle($("#hand"), "::before"), [a, b] = s.transform.match(/-?[\d.]+/g).map(Number);
    return { angle: Math.round((Math.atan2(b, a) * 180) / Math.PI), origin: s.transformOrigin, colour: s.backgroundColor, fan: getComputedStyle($("#well")).backgroundColor };
  });
  expect(got).toEqual({ angle: 20, origin: "5px 120px", colour: "rgb(255, 90, 26)", fan: "rgb(232, 232, 232)" });
});

test("the pointer's shape is cut on its plain drawing, never on the element, so the focus ring stays whole", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(() => {
    const own = getComputedStyle($("#tip")), drawn = getComputedStyle($("#tip"), "::before");
    return { element: own.clipPath, shape: drawn.clipPath.startsWith("polygon"), colour: drawn.backgroundColor };
  });
  expect(got).toEqual({ element: "none", shape: true, colour: "rgb(255, 90, 26)" });
});

test("a theme switch repaints; destroy leaves nothing behind", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start();
    const day = grey(220, 250);
    document.documentElement.dataset.theme = "dark";
    await new Promise((r) => setTimeout(r, 60));
    changed();
    const night = grey(220, 250);
    chassis.destroy();
    return { day, night, left: document.querySelectorAll("canvas, [data-chassis-ready]").length, mode: document.documentElement.dataset.chassisMode ?? null, key: getComputedStyle($("#other")).backgroundColor };
  });
  expect(got.day).toBeGreaterThan(150);
  expect(got.night).toBeLessThan(70);
  expect([got.left, got.mode, got.key]).toEqual([0, null, "rgb(38, 38, 38)"]);
});

test("when the browser takes a canvas back, the stylesheet draws until it returns", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    await start();
    const c = $("main > canvas"), lose = c.getContext("webgl2").getExtension("WEBGL_lose_context"), wait = (type) => new Promise((r) => c.addEventListener(type, () => setTimeout(r, 0), { once: true }));
    const read = () => ["chassisReady" in $("main").dataset, getComputedStyle(c).visibility, getComputedStyle($("#other")).backgroundColor !== "rgba(0, 0, 0, 0)"];
    const gone = wait("webglcontextlost");
    lose.loseContext();
    await gone;
    const lost = read(), back = wait("webglcontextrestored");
    lose.restoreContext();
    await back;
    await new Promise((r) => setTimeout(r, 50));
    chassis.settle();
    changed();
    return { lost, back: read(), shadow: grey(220, 250) - grey(184, 122) };
  });
  expect(got.lost).toEqual([false, "hidden", true]);
  expect(got.back).toEqual([true, "visible", false]);
  expect(got.shadow).toBeGreaterThan(25);
});
