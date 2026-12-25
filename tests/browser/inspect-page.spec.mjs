import { test, expect, chromium } from "@playwright/test";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { inspectPage, parseArgs } from "../../plugins/musekit/scripts/inspect_page.mjs";

// Each page carries known problems; the report must name each of them and nothing intended.
let work;
// The face this machine draws for Arial: Arial itself on macOS, its metric twin Liberation Sans on Linux.
// Tests that need a Latin face that is really installed use its name, so they do not turn on the host's fonts.
let SANS;
// A stack as the report names it: the computed style quotes a family name that has a space in it.
const stackName = (face) => (/\s/.test(face) ? `"${face}"` : face);
const write = (name, text) => writeFileSync(join(work, name), text);
const png = (path) => {
  const b = readFileSync(path);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
};

async function installedFace(family) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<p style="font:20px ${family}">Ab</p>`);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("DOM.enable");
    await cdp.send("CSS.enable");
    const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
    const text = (n) => (n.nodeType === 3 ? n : (n.children || []).map(text).find(Boolean));
    const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId: text(root).nodeId });
    return fonts[0].familyName;
  } finally {
    await browser.close();
  }
}

test.beforeAll(async () => {
  SANS = await installedFace("Arial");
  work = realpathSync(mkdtempSync(join(tmpdir(), "musekit-inspect-")));
  write("style.md", ":root { --color-paper: #ffffff; --color-ink: #111111; --color-accent: #cc2200; }\n@media (min-width: 700px) { :root { --margin: 40px; } }\n");
  write("facts.txt", "城市里的植物\n2027.03.06 14:30\n南门书房二楼\n第 3 场\n");
  write(
    "poster.html",
    `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;overflow:hidden;background:#fff;color:#111;font-family:Arial,sans-serif}
h1{position:absolute;left:20px;top:20px;margin:0;font-size:40px;white-space:nowrap}
.date{position:absolute;left:20px;top:120px;font-size:20px}
.badge{position:absolute;left:10px;top:110px;width:120px;height:40px;background:#cc2200}
.tail{position:absolute;left:300px;top:250px;font-size:20px;white-space:nowrap}
.mix{position:absolute;left:20px;top:200px;font-size:18px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
</style><h1>城市里的植物</h1><div class="date">2027.03.06 14:30</div><div class="badge"></div>
<div class="tail">超出画布的一行字</div><div class="mix">第 <span style="font-family:monospace;font-size:26px">3</span> 场</div><p class="sr">只给读屏的说明文字</p>`,
  );
  write(
    "index.html",
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html{scroll-behavior:smooth}
body{margin:0;background:#fff;color:#111;font-family:"Missing Webfont",serif}
.wide{width:1000px;height:20px}
@media (min-width:700px){.wide{width:auto}}
.stack{position:relative;height:60px}
.stack p{margin:0;font-size:18px}
.cover{position:absolute;left:0;top:0;width:200px;height:30px;background:#123456;pointer-events:none}
.strip{overflow:hidden;white-space:nowrap;width:200px}
.box{overflow:hidden;width:120px;height:24px;white-space:nowrap}
.spin{display:inline-block;animation:spin 2s linear infinite}
@keyframes spin{to{transform:rotate(1turn)}}
button:focus{outline:none}
.field{border:1px solid #111;outline:none}.field:focus{border-width:2px}
</style>
<div id="topmark" style="height:40px;background:#ff0000"></div>
<a href="#x">第一个链接</a>
<div class="wide">宽块</div>
<div class="stack"><p>被盖住的一行说明文字</p><div class="cover"></div></div>
<div class="strip" data-inspect-ignore><span>跑马灯 跑马灯 跑马灯 跑马灯 跑马灯 跑马灯 跑马灯</span></div>
<div class="box">盒子里装不下的一长串文字内容</div>
<div style="position:relative"><h2 style="font-size:120px;margin:0;line-height:1.1;white-space:nowrap">大标题</h2><div class="sticker" style="position:absolute;left:250px;top:70px;width:160px;height:70px;background:#cc2200;transform:rotate(-6deg)"></div></div>
<p>城市里的植物，<br>南门书房二楼</p>
<p style="font-size:40px;line-height:0.8;width:300px;margin:0"><span style="white-space:nowrap">ocean waves</span> <span style="white-space:nowrap">moon over sea</span></p>
<p style="font-size:30px;margin:0">被字压住的一行</p><p style="font-size:30px;margin:-30px 0 0;position:relative">压上来的字</p>
<span class="spin">✱</span>
<button id="go">报名</button>
<input class="field" aria-label="邮箱">
<div id="msg" hidden>完成</div>
<div style="height:3000px"></div>
<script>document.getElementById("go").onclick=()=>{document.getElementById("msg").hidden=false}</script>`,
  );
  write(
    "flow.mjs",
    `export default async ({ page, shot, check, tabs, log }) => {
  await page.click("#go");
  log("message", await page.textContent("#msg"));
  await shot("done");
  await check("after submit");
  await tabs("after submit");
};`,
  );
});
test.afterAll(() => rmSync(work, { recursive: true, force: true }));

// A style that declares layout rules, and a page that breaks each of them once.
const rulesStyle = `## Tokens

\`\`\`css
:root {
  --color-paper: #ffffff;
  --color-ink: #111111;
  --rule-width: 3px;
  --dominant-ratio: 2;
  --fill-ratio: 0.9;
  --axis-tolerance: 0.02;
  --veil-min: 0.2;
  --veil-max: 0.45;
}
/* mobile */
@media (max-width: 767px) {
  :root {
    --dominant-ratio: 1.5;
  }
}
\`\`\`

## 机检

\`\`\`json musekit-checks
${JSON.stringify({ rules: [
  { kind: "seams", group: "wall", item: "panel", max: "rule-width" },
  { kind: "dominant", group: "wall", item: "panel", main: "main", exclude: "list", min: "dominant-ratio" },
  { kind: "fill", text: "title", box: "panel", min: "fill-ratio" },
  { kind: "covers", item: "sticker", over: "panel", count: 2, avoid: "ink" },
  { kind: "axis", item: "axis", field: "axis-field", tolerance: "axis-tolerance" },
  { kind: "max-size", item: "title", than: "hero" },
  { kind: "max-size", item: "ghost", than: "hero" },
  { kind: "area", item: "veil", of: "frame", min: "veil-min", max: "veil-max" },
  { kind: "scale", group: "veil", item: "glyph", than: "vtitle", min: 6 },
  { kind: "scale", group: "veil", item: "glyph", than: "figure", min: 2 },
  { kind: "scale", group: "veil", item: "glyph", than: "caption", min: 2, optional: true },
  { kind: "scale", group: "veil", item: "glyph", than: "subtitle", min: 6 },
] })}
\`\`\`
`;
const rulesPage = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
body{margin:0;background:#fff;color:#111;font-family:Arial,sans-serif}
.wall{display:grid;position:relative;margin-bottom:40px}
#w1{grid-template-columns:17fr 10fr;column-gap:20px}
#w2{grid-template-columns:3fr 1fr}
.panel{border:3px solid #111;height:160px;position:relative;padding:0 10px}
.ink{background:#111;color:#fff}
.vframe{position:relative;width:100%;max-width:600px;height:300px;margin-bottom:20px}
.veil{position:absolute;top:0;height:100%}
.veil p{margin:0;line-height:1}
.sticker{position:absolute;margin:0;background:#ffcc00;border:3px solid #111;width:80px;height:40px;transform:rotate(-6deg)}
#s1{left:10px;top:10px}
#s2{left:calc(75% - 40px);top:60px}
h2,h1{margin:0;white-space:nowrap}
</style>
<section class="wall" id="w1" data-mk="wall">
  <div class="panel" data-mk="panel main"><h2 data-mk="title" style="font-size:40px">短标题</h2><p class="sticker" id="s1" data-mk="sticker">贴</p></div>
  <div class="panel" data-mk="panel"></div>
</section>
<section class="wall" id="w2" data-mk="wall">
  <div class="panel" data-mk="panel main"><h1 data-mk="title hero" style="font-size:30px">首屏标题首屏标题首屏标题首屏标题首屏</h1></div>
  <div class="panel ink" data-mk="panel"></div>
  <p class="sticker" id="s2" data-mk="sticker">压</p>
</section>
<div style="width:600px"><p data-mk="axis">齐左的一行，不在中轴上</p></div>
<p data-mk="axis" style="text-align:center"><span style="position:relative">居中的一句<span style="position:absolute;left:100%;white-space:nowrap">挂在行尾外的示例小标</span></span></p>
<div class="vframe" data-mk="frame"><div class="veil" style="right:0;width:40%" data-mk="veil">
  <p data-mk="glyph" style="font-size:120px">字</p><p data-mk="vtitle" style="font-size:20px">标题</p><p data-mk="figure" style="font-size:72px">4</p>
</div></div>
<div class="vframe" data-mk="frame"><div class="veil" style="left:-33.333%;width:83.333%;text-align:right" data-mk="veil"><p data-mk="glyph" style="font-size:100px">纱</p></div></div>`;


test("a canvas run exports the PNG and reports what is covered, past the canvas and missing", async () => {
  test.setTimeout(60000);
  const report = await inspectPage(parseArgs([join(work, "poster.html"), "--canvas", "400x300", "--facts", join(work, "facts.txt")]));
  expect(png(report.files.png)).toEqual({ width: 400, height: 300 });
  expect(report.files.png).toBe(join(work, "poster.png"));
  for (const k of ["gray", "at-0.25", "at-0.35", "report"]) expect(existsSync(report.files[k])).toBe(true);
  expect(png(report.files["at-0.25"])).toEqual({ width: 100, height: 75 });
  expect(report.visualReview).toBe("not-performed");

  const [view] = report.views;
  expect(view.occlusions.map((o) => o.text)).toEqual(["2027.03.06 14:30"]);
  expect(view.occlusions[0].by).toBe("div.badge");
  expect(view.outside.map((o) => o.text)).toEqual(["超出画布的一行字"]);
  // Screen-reader-only text is neither a covered line nor a clipped one.
  expect(JSON.stringify(view)).not.toContain("只给读屏");

  const facts = Object.fromEntries(view.facts.map((f) => [f.text, f]));
  expect(facts["城市里的植物"]).toMatchObject({ count: 1, exact: true, lines: 1, fontSize: 40, shownAt: { 0.25: 10, 0.35: 14 } });
  expect(facts["南门书房二楼"].count).toBe(0);
  // A monospace digit inside a Chinese line is still one line.
  expect(facts["第 3 场"]).toMatchObject({ count: 1, lines: 1 });
  expect(report.problems).toContain('fact missing: "南门书房二楼"');
  expect(report.problems.some((p) => p.startsWith('text covered: "2027.03.06 14:30"'))).toBe(true);
  expect(report.offPalette).toEqual([]);
});

test("colours off the palette are found on borders, outlines and SVG paint too, each named by its property", async () => {
  test.setTimeout(60000);
  // Each finding once: a grey box border, the focus outline of the field that has focus, a chart line.
  // The rest stay quiet: a border mixed from ink, a transparent border, an outline whose style is none, the black
  // fill an SVG container or a clip path never paints, a line's fill, a gradient whose id has digits, a zero-width stroke.
  write("lines.html", `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;background:#fff;color:#111;font-family:Arial,sans-serif}
div{position:absolute;top:10px;width:100px;height:50px}
.card{left:10px;border:1px solid #cccccc}
.soft{left:130px;border:1px solid rgba(17,17,17,.16)}
.clear{left:250px;border:2px solid transparent;outline:3px none #00ff00}
input{position:absolute;left:10px;top:90px;width:160px;border:0;border-bottom:1px solid #111;background:#fff;color:#111;font:16px Arial,sans-serif}
input:focus{outline:2px solid #3366ff;outline-offset:2px}
svg{position:absolute;left:10px;top:140px}
</style><div class="card"></div><div class="soft"></div><div class="clear"></div>
<input aria-label="邮箱" autofocus>
<svg width="300" height="120" viewBox="0 0 300 120">
<defs><clipPath id="c1"><rect width="300" height="120"/></clipPath><linearGradient id="g1"><stop offset="0" stop-color="#cc2200"/></linearGradient><symbol id="s1"><path d="M0 0h10v10z"/></symbol></defs>
<g clip-path="url(#c1)">
<polyline points="0,100 60,40 120,70 180,20" fill="none" stroke="#999999" stroke-width="2"/>
<line x1="0" y1="110" x2="300" y2="110" stroke="#111111"/>
<rect x="200" y="60" width="40" height="40" fill="url(#g1)"/>
<rect x="250" y="60" width="40" height="40" fill="none" stroke="#ff00ff" stroke-width="0"/>
<use href="#s1" x="250" y="10" fill="#111111"/>
</g></svg>`);
  const report = await inspectPage(parseArgs([join(work, "lines.html"), "--canvas", "400x300", "--out", join(work, "lines-review")]));
  expect(report.offPalette.map((o) => `${o.value} ×${o.count} ${o.sample}`).sort()).toEqual([
    "border rgb(204, 204, 204) ×1 div.card",
    "outline rgb(51, 102, 255) ×1 input",
    "stroke rgb(153, 153, 153) ×1 polyline",
  ]);
  for (const line of ["border rgb(204, 204, 204) (1×, e.g. div.card)", "outline rgb(51, 102, 255) (1×, e.g. input)", "stroke rgb(153, 153, 153) (1×, e.g. polyline)"])
    expect(report.problems).toContain(`colour not in style.md: ${line}`);
});

test("a data figure's SVG is checked at its own size: facts, substitute fonts, and the colours its marks paint", async ({ page }) => {
  test.setTimeout(60000);
  // Shaped like matplotlib output: pt units (300 pt = 400 px), a grid in ink-muted at 35 % opacity, markers drawn
  // with <use>, a tick label nobody styled (black), one marker in a colour style.md does not have; a label whose ink
  // sits flush with the left edge while its em box pokes past it, ticks "07" "08" side by side, a label past the edge.
  const dir = join(work, "figure");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "style.md"), "```css\n:root {\n  --color-paper: #ffffff;\n  --color-ink: #111111;\n  --color-ink-muted: #5a5a5a;\n  --color-accent: #2f62e8;\n  --font-text: \"Inter\", \"Noto Sans SC\", sans-serif;\n  --font-cjk: \"Noto Sans SC\", sans-serif;\n  --font-mono: \"IBM Plex Mono\", monospace;\n}\n```\n");
  writeFileSync(join(dir, "facts.txt"), "北渡 8 月约是 2 月的 4.4 倍\n虚构示例数据。\n70\n");
  writeFileSync(join(dir, "figure.svg"), `<?xml version="1.0" encoding="utf-8" standalone="no"?>
<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN"
  "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">
<svg xmlns:xlink="http://www.w3.org/1999/xlink" width="300pt" height="150pt" viewBox="0 0 300 150" xmlns="http://www.w3.org/2000/svg" version="1.1">
 <metadata><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><dc:type xmlns:dc="http://purl.org/dc/elements/1.1/">StillImage</dc:type></rdf:RDF></metadata>
 <defs><style type="text/css">*{stroke-linejoin: round; stroke-linecap: butt}</style><path id="m1" d="M 0 -3 A 3 3 0 1 0 0 3 A 3 3 0 1 0 0 -3 z"/><path id="t1" d="M 0 0 L 0 3"/></defs>
 <path d="M 0 150 L 300 150 L 300 0 L 0 0 z" style="fill: #ffffff"/>
 <path d="M 0 100 L 300 100" style="fill: none; stroke: #5a5a5a; stroke-opacity: 0.35; stroke-width: 0.75"/>
 <path d="M 20 90 L 150 60 L 280 40" style="fill: none; stroke: #2f62e8; stroke-width: 2.25"/>
 <use xlink:href="#m1" x="20" y="90" style="fill: #2f62e8"/>
 <use xlink:href="#m1" x="150" y="60" style="fill: #ffffff; stroke: #123456; stroke-width: 1"/>
 <use xlink:href="#t1" x="20" y="120" style="stroke: #5a5a5a; stroke-width: 0.75"/>
 <text x="0" y="20" style="font-size: 21px; font-family: 'Arial'; fill: #111111">北渡 8 月约是 2 月的 4.4 倍</text>
 <text x="20" y="132" style="font-size: 9.75px; font-family: 'Arial'">01</text>
 <text x="0" y="146" style="font-size: 9.75px; font-family: 'Arial'; fill: #5a5a5a">虚构示例数据。</text>
 <text x="-1.2" y="45" transform="rotate(-0 -1.2 45)" style="font-size: 21px; font-family: 'Arial'; fill: #111111">Hd</text>
 <text x="100" y="132" style="font-size: 9.75px; font-family: 'Arial'; fill: #5a5a5a">07</text>
 <text x="120" y="132" style="font-size: 9.75px; font-family: 'Arial'; fill: #5a5a5a">08</text>
 <text x="270" y="80" style="font-size: 9.75px; font-family: 'Arial'; fill: #5a5a5a">Past the edge</text>
</svg>`);
  const report = await inspectPage(parseArgs([join(dir, "figure.svg"), "--facts", join(dir, "facts.txt")]));
  expect(report.canvas).toEqual({ width: 400, height: 200 });
  // Every file lands in review/: the PNG the plotting script wrote next to the SVG is never replaced.
  expect(report.files.png).toBe(join(dir, "review", "figure-svg.png"));
  expect(png(report.files.png)).toEqual({ width: 400, height: 200 });
  expect(existsSync(report.files.page)).toBe(true);
  expect(readdirSync(dir).sort()).toEqual(["facts.txt", "figure.svg", "review", "style.md"]);
  // The render draws what the SVG references: a marker <use> sits at (20 pt, 90 pt) = (27 px, 120 px) in accent.
  await page.setContent(`<img src="data:image/png;base64,${readFileSync(report.files.png).toString("base64")}">`);
  const marker = await page.evaluate(() => {
    const img = document.querySelector("img");
    const c = Object.assign(document.createElement("canvas"), { width: img.naturalWidth, height: img.naturalHeight });
    c.getContext("2d").drawImage(img, 0, 0);
    return [...c.getContext("2d").getImageData(27, 120, 1, 1).data.slice(0, 3)];
  });
  expect(marker).toEqual([47, 98, 232]);

  const facts = Object.fromEntries(report.views[0].facts.map((f) => [f.text, f]));
  // Sizes are what the reader sees: 21 user units in a pt viewBox shown in px are 28 px, 9.75 are 13 px.
  expect(facts["北渡 8 月约是 2 月的 4.4 倍"]).toMatchObject({ count: 1, exact: true, lines: 1, fontSize: 28 });
  expect(facts["虚构示例数据。"]).toMatchObject({ count: 1, fontSize: 13 });
  // Each <text> stands alone: the ticks "07" and "08" do not make the fact "70".
  expect(facts["70"].count).toBe(0);
  // Clipping is judged on the ink at the shown size: the flush label is not clipped, the label past the edge is.
  expect(report.views[0].clipped.map((c) => c.text)).toEqual(["Past the edge"]);
  expect(report.views[0].fontSizes.map((f) => f.value).sort()).toEqual(["13px", "28px"]);
  expect(JSON.stringify(report.views[0])).not.toContain("StillImage");

  // The tick nobody styled is painted black; the off-palette marker edge is found on its <use>. The grid's opacity,
  // the marker that only sets a stroke, and the text's inherited CSS color are not findings.
  expect(report.offPalette.map((o) => `${o.value} ×${o.count} ${o.sample}`).sort()).toEqual(["fill rgb(0, 0, 0) ×1 text", "stroke rgb(18, 52, 86) ×1 use"]);
  expect(report.svg).toEqual({ liveText: true, styleFonts: ["Inter", "Noto Sans SC", "IBM Plex Mono"] });
  expect(report.problems.some((p) => /^font not named in style\.md: Arial 400 rendered with .+ \(style\.md names Inter, Noto Sans SC, IBM Plex Mono\)/.test(p))).toBe(true);

  // Outlined text (svg.fonttype "path") cannot be read back: one finding, not every fact missing.
  writeFileSync(join(dir, "outlined.svg"), `<svg xmlns="http://www.w3.org/2000/svg" width="200px" height="100px"><path d="M 0 0 L 10 10" style="stroke: #111111"/></svg>`);
  const outlined = await inspectPage(parseArgs([join(dir, "outlined.svg"), "--facts", join(dir, "facts.txt"), "--style", join(dir, "style.md")]));
  expect(outlined.canvas).toEqual({ width: 200, height: 100 });
  expect(outlined.problems.filter((p) => /fact missing/.test(p))).toEqual([]);
  expect(outlined.problems.some((p) => /^the SVG has no live text/.test(p))).toBe(true);
});

test("thumbnails show the real reduced size at any export scale, and a fact may break only where it is marked", async ({ page }) => {
  test.setTimeout(60000);
  write("marked.html", `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;background:#fff;color:#111;font-family:Arial,sans-serif}
h1{margin:0;width:200px;font-size:40px}
p{margin:0;width:70px;font-size:30px}
h2{margin:0;font-size:20px}
body::after{content:"";position:absolute;right:0;bottom:0;width:40px;height:40px;background:#cc2200}
</style><div aria-hidden="true" data-inspect-ignore style="position:absolute;left:0;bottom:0;font-size:48px;white-space:nowrap">城市里的植物</div><h1>河岸图书节 2027</h1><p>城市里的植物</p><h2>南门<br>书房</h2>
<h3 style="margin:0;font-size:20px">书房二楼</h3><small style="display:block;width:30px;font-size:20px">书房二楼</small>`);
  write("marked-facts.txt", "河岸图书节 |2027\n城市里的植物\n南门|书房\n书房二楼\n");
  const report = await inspectPage(parseArgs([join(work, "marked.html"), "--canvas", "400x300", "--scale", "2", "--facts", join(work, "marked-facts.txt"), "--out", join(work, "marked-review")]));
  expect(png(report.files.png)).toEqual({ width: 800, height: 600 });
  for (const [key, width, height] of [["at-0.25", 100, 75], ["at-0.35", 140, 105]]) {
    expect(png(report.files[key])).toEqual({ width, height });
    // The colour marker should survive downscaling at the far edge of the poster.
    const pixel = await page.evaluate(async (data) => {
      const img = new Image();
      img.src = "data:image/png;base64," + data;
      await img.decode();
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.drawImage(img, 0, 0);
      return [...ctx.getImageData(img.width - 5, img.height - 5, 1, 1).data];
    }, readFileSync(report.files[key]).toString("base64"));
    expect(pixel).toEqual([204, 34, 0, 255]);
  }
  const facts = Object.fromEntries(report.views[0].facts.map((f) => [f.text, f]));
  expect(facts["河岸图书节 |2027"]).toMatchObject({ count: 1, exact: true, lines: 2 });
  expect(report.problems.some((p) => p.includes('"河岸图书节 |2027"'))).toBe(false);
  // A mark with no space beside it still matches the text broken there.
  expect(facts["南门|书房"]).toMatchObject({ count: 1, exact: true, lines: 2, unmarkedBreak: false });
  expect(report.problems.some((p) => p.startsWith('fact breaks across') && p.includes('"城市里的植物"'))).toBe(true);
  // A wordmark repeats the fact as decoration at display size: the size it is read at is reported beside it.
  expect(facts["城市里的植物"]).toMatchObject({ count: 2, fontSize: 48, textSize: 30 });
  expect(facts["河岸图书节 |2027"].textSize).toBeUndefined();
  // Every occurrence counts: one line in the heading, broken in the narrow note, and the note is named.
  expect(facts["书房二楼"]).toMatchObject({ count: 2, unmarkedBreak: true, breaksIn: "small" });
  expect(report.problems.some((p) => p.startsWith('fact breaks across') && p.includes('"书房二楼" in small'))).toBe(true);
});

test("fonts are read per stack from each element's own text, and a webfont reports the weights the page loaded", async () => {
  test.setTimeout(60000);
  // A real webfont file: the icon font Playwright ships, drawn through its private-use code points.
  const icons = join(dirname(createRequire(import.meta.url).resolve("playwright-core/package.json")), "lib/vite/traceViewer");
  copyFileSync(join(icons, readdirSync(icons).find((f) => /^codicon.*\.ttf$/.test(f))), join(work, "probe.ttf"));
  write("fonts.html", `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:"Probe Face";src:url(probe.ttf);font-weight:700}
html,body{margin:0;background:#fff;color:#111}
h1{margin:0;font:700 40px "Probe Face",monospace}
span{font:400 20px Georgia,serif}
</style><h1>&#xEA60;&#xEA61; <span>serif inside</span></h1>`);
  const report = await inspectPage(parseArgs([join(work, "fonts.html"), "--canvas", "600x200", "--out", join(work, "fonts-review")]));
  const probe = report.fonts.find((f) => f.stack.includes("Probe Face"));
  const serif = report.fonts.find((f) => f.stack.includes("Georgia"));
  expect(probe.rendered.find((r) => r.custom)).toMatchObject({ name: "Probe Face", glyphs: 2, loadedWeights: ["700"] });
  // The serif child is its own stack, not part of the heading's.
  const serifNames = serif.rendered.map((r) => r.name);
  expect(serifNames.length).toBeGreaterThan(0);
  expect(probe.rendered.some((r) => serifNames.includes(r.name))).toBe(false);
  expect(serif.rendered.every((r) => !r.custom && r.faces.length)).toBe(true);

  // Stacks met in the order A B A C C B: each keeps its own samples, none borrows another stack's element.
  const p = (family) => `<p style="margin:0;font:20px ${family}">${family} sample</p>`;
  write("stacks.html", `<!doctype html><meta charset="utf-8"><body style="margin:0">${["monospace", "serif", "monospace", "sans-serif", "sans-serif", "serif"].map(p).join("")}`);
  const stacks = await inspectPage(parseArgs([join(work, "stacks.html"), "--canvas", "600x200", "--out", join(work, "stacks-review")]));
  const names = Object.fromEntries(stacks.fonts.map((f) => [f.stack, f.rendered.map((r) => r.name)]));
  expect(Object.keys(names).sort()).toEqual(["monospace", "sans-serif", "serif"]);
  expect(names.serif.some((n) => names["sans-serif"].includes(n) || names.monospace.includes(n))).toBe(false);
});

test("a symbol the face lacks is sampled even after other symbols in the same stack, and its fallback reported", async () => {
  test.setTimeout(60000);
  // Arial and Liberation Sans have © and ®, not ✕: the third symbol-only element is the one that falls back.
  write("symbols.html", `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#fff;color:#111}p{margin:0;font:20px "${SANS}"}</style><p>©</p><p>®</p><p>✕</p>`);
  const report = await inspectPage(parseArgs([join(work, "symbols.html"), "--canvas", "300x120", "--out", join(work, "symbols-review")]));
  const [sans] = report.fonts;
  expect(sans.rendered.some((r) => r.name === SANS)).toBe(true);
  expect(sans.fallback.length).toBeGreaterThan(0);
  expect(report.problems.some((p) => p.startsWith(`font fallback: ${stackName(SANS)} 400 rendered with`))).toBe(true);
});

test("a display glyph whose em box pokes out of its frame is not clipped while its ink is inside; cut ink still is", async () => {
  test.setTimeout(60000);
  write("glyph.html", `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;background:#fff;color:#111;font-family:Arial,sans-serif}
.frame{position:absolute;left:0;width:560px;overflow:hidden}
#a{top:0;height:200px}
#a p{margin:0;font-size:200px;line-height:1}
#b{top:300px;height:60px}
#b p{margin:0;font-size:60px;line-height:1;position:relative;top:8px}
#c{top:420px;left:20px;margin:0;font-size:60px;line-height:1;position:absolute;right:-30px;text-align:right}
#d{top:520px;height:200px}
#d p{margin:0;font-size:200px;line-height:1;letter-spacing:-16px}
</style><div class="frame" id="a"><p>HE</p></div><div class="frame" id="b"><p>gypsy</p></div><p id="c">EH</p><div class="frame" id="d"><p>EF</p></div>`);
  const report = await inspectPage(parseArgs([join(work, "glyph.html"), "--canvas", "600x750", "--out", join(work, "glyph-review")]));
  const [view] = report.views;
  // HE at line-height 1: the em box runs past the 200px frame, the capitals do not. EF the same, set tight:
  // the letter spacing is measured as the page lays it out, so its ink is still read.
  // gypsy: the descenders are cut by the frame's bottom edge, so it stays reported.
  expect(view.clipped.map((c) => c.text)).toEqual(["gypsy"]);
  // EH: the box runs past the canvas by 30px, and so does the ink.
  expect(view.outside.map((c) => c.text)).toEqual(["EH"]);
});

test("a number split over lines and a box running past its panel are reported; shared borders, stickers and overhanging titles are not", async () => {
  test.setTimeout(60000);
  write("panels.html", `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;background:#fff;color:#111;font-family:Arial,sans-serif}
.cell{position:absolute;left:20px;top:20px;width:40px;font-size:64px;line-height:1;overflow-wrap:anywhere;border:3px solid #111}
.date{position:absolute;left:200px;top:20px;width:40px;font-size:20px;white-space:nowrap}
.board{position:absolute;left:20px;top:200px;width:400px;height:100px;border:3px solid #111;background:#ffd23f}
.row{height:60px;border-bottom:3px solid #111;background:#fff}
.seam{margin:0 -3px;height:20px;border:3px solid #111;background:#fff}
.title{margin:0;font-size:80px;line-height:1;white-space:nowrap}
.sticker{position:absolute;right:-40px;bottom:-30px;width:120px;height:40px;background:#cc2200;transform:rotate(-6deg)}
</style><div class="cell">17</div><div class="date">2027.03.15</div>
<div class="board"><div class="seam"></div><div class="row">第一行</div><div class="row">第二行</div><div class="sticker"></div></div>
<div class="board" style="top:400px;height:90px"><p class="title">超出主板的大标题文字</p></div>`);
  const report = await inspectPage(parseArgs([join(work, "panels.html"), "--canvas", "800x600", "--out", join(work, "panels-review")]));
  const [view] = report.views;
  expect(view.splitNumbers.map((n) => n.text)).toEqual(["17"]);
  // The board's outer box is 106px tall; the second row ends 3 + 26 + 2 × 63 = 155px down it: 49px past its bottom edge. The seam pulled
  // over the board's border, the turned sticker and the title that runs past the board are no boxes overflowing.
  expect(view.overflowsBox.map((o) => [o.element, o.by, o.px])).toEqual([["div.row", "div.board", 49]]);
  expect(report.problems.some((p) => /number split over 2 lines: "17"/.test(p))).toBe(true);
  expect(report.problems.some((p) => /box runs 49px past its panel: div\.row out of div\.board \("第二行"\)/.test(p))).toBe(true);
});

test("a check SVG already in review/ writes its report there and reads style.md from the work above", async () => {
  test.setTimeout(60000);
  const dir = join(work, "figure-in-review");
  mkdirSync(join(dir, "review"), { recursive: true });
  writeFileSync(join(dir, "style.md"), "```css\n:root {\n  --color-paper: #ffffff;\n  --color-ink: #111111;\n}\n```\n");
  writeFileSync(join(dir, "review", "figure.svg"), `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100"><rect width="200" height="100" fill="#ffffff"/><text x="10" y="50" style="font-size:20px;font-family:Arial;fill:#111111">图</text></svg>`);
  const report = await inspectPage(parseArgs([join(dir, "review", "figure.svg")]));
  expect(existsSync(join(dir, "review", "report.json"))).toBe(true);
  expect(existsSync(join(dir, "review", "review"))).toBe(false);
  expect(report.style).toBe(join(dir, "style.md"));
});

test("the fold is shot after scroll-driven state has settled back at the top", async ({ page }) => {
  test.setTimeout(60000);
  write("nav.html", `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
body{margin:0;background:#fff;color:#111;font-family:Arial,sans-serif}
nav{position:fixed;top:0;left:0;display:flex;gap:20px;padding:10px}
nav a{display:block;width:100px;height:40px;transition:background-color .6s}
nav a.on{background:#cc2200}
</style><nav><a id="a1" class="on">一</a><a id="a2">二</a></nav><div style="height:3000px"></div>
<script>const on=()=>{const deep=scrollY>300;a1.classList.toggle("on",!deep);a2.classList.toggle("on",deep)};addEventListener("scroll",()=>requestAnimationFrame(on))</script>`);
  const report = await inspectPage(parseArgs([join(work, "nav.html"), "--viewports", "800x600", "--style", join(work, "style.md"), "--out", join(work, "nav-review")]));
  const fold = readFileSync(report.files["800x600-fold"]).toString("base64");
  await page.setContent(`<img id="i" src="data:image/png;base64,${fold}">`);
  const at = (x, y) => page.evaluate(async ([x, y]) => {
    const img = document.getElementById("i");
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    return [...g.getImageData(x, y, 1, 1).data.slice(0, 3)];
  }, [x, y]);
  // The first item is current at the top; the second has finished fading out.
  expect(await at(15, 45)).toEqual([204, 34, 0]);
  expect(await at(135, 45)).toEqual([255, 255, 255]);
});

test("a pinned header that lets body text show through once scrolled is reported; an opaque or frosted one is not", async () => {
  test.setTimeout(90000);
  const page = (header, extra = "") => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
body{margin:0;background:#fff;color:#111;font-family:Arial,sans-serif}
header{position:sticky;top:0;height:60px;display:flex;gap:40px;align-items:center;padding:0 20px;${header}}
p{margin:0 20px;font-size:18px;line-height:30px}
</style><header><a>首页</a><a>日程</a><a>报名</a></header>
<h1 style="margin:20px">标题在导航下方</h1>
${Array.from({ length: 80 }, (_, i) => `<p>正文第 ${i + 1} 行，滚动时会经过导航</p>`).join("\n")}${extra}`;
  write("bar-clear.html", page(""));
  write("bar-paper.html", page("background:#fff"));
  write("bar-glass.html", page("background:rgba(255,255,255,.7);backdrop-filter:blur(12px)"));
  // Clear at the top of the page; a scroll handler gives it a background, faded in.
  write("bar-js.html", page("transition:background-color .4s", '<style>header.on{background:#fff}</style><script>addEventListener("scroll",()=>document.querySelector("header").classList.toggle("on",scrollY>10))</script>'));
  const run = (name) => inspectPage(parseArgs([join(work, name), "--viewports", "800x600", "--style", join(work, "style.md"), "--out", join(work, `${name}-review`)]));

  const clear = await run("bar-clear.html");
  const [view] = clear.views;
  expect(view.underHeader.length).toBeGreaterThan(0);
  expect(view.underHeader[0].text).toMatch(/^正文第/);
  expect(view.underHeader[0].header).toBe("header");
  // The title sits below the bar at the top of the page, so it is never reported.
  expect(view.underHeader.some((u) => u.text.startsWith("标题"))).toBe(false);
  expect(clear.problems.some((p) => /^text shows through the pinned header @800x600: "正文第/.test(p))).toBe(true);
  // Ordinary occlusion still skips pinned elements: the same lines are not also "covered".
  expect(view.occlusions).toEqual([]);

  for (const name of ["bar-paper.html", "bar-glass.html", "bar-js.html"]) {
    const report = await run(name);
    expect(report.views[0].underHeader).toEqual([]);
    expect(report.problems.some((p) => p.includes("pinned header"))).toBe(false);
  }
});

test("motion leftovers: first-screen text an entrance animation left invisible, and transition: all", async () => {
  test.setTimeout(90000);
  write("motion.html", `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
body{margin:0;background:#fff;color:#111;font-family:Arial,sans-serif}
@keyframes rise{to{opacity:1}}
@keyframes arrive{from{opacity:0}}
.stuck{opacity:0;animation:rise .3s}
.arrived{animation:arrive .3s both}
.menu{position:absolute;top:0;right:0;opacity:0}
.later{opacity:0;margin-top:2000px}
.btn{transition:all .2s}
a{transition:color .2s}
</style>
<h1 class="stuck">没有回来的标题</h1>
<p class="arrived">正常入场的导读</p>
<div class="menu">收起的菜单</div>
<button class="btn">报名</button><button class="btn">取消</button>
<a href="#">链接</a>
<p class="hidden-note" hidden style="opacity:0">隐藏的说明</p>
<p class="later">首屏以下还没出现的段落</p>`);
  const report = await inspectPage(parseArgs([join(work, "motion.html"), "--viewports", "800x600", "--style", join(work, "style.md"), "--out", join(work, "motion-review")]));
  const [view] = report.views;
  expect(view.invisibleAtRest).toEqual([{ text: "没有回来的标题", element: "h1.stuck" }]);
  expect(view.transitionAll).toEqual([{ value: "button.btn", count: 2 }]);
  expect(report.problems).toContain('first-screen text invisible after motion settled @800x600: "没有回来的标题" (h1.stuck at opacity 0)');
  expect(report.problems.some((p) => /^transition: all on 2 elements \(button\.btn ×2\)/.test(p))).toBe(true);
});

test("a web run screenshots each viewport, sweeps widths and walks keyboard, motion and the flow", async ({ page }) => {
  test.setTimeout(90000);
  const out = join(work, "web-review");
  const report = await inspectPage(
    parseArgs([join(work, "index.html"), "--viewports", "1024x700,375x700", "--facts", join(work, "facts.txt"), "--flow", join(work, "flow.mjs"), "--out", out]),
  );
  for (const tag of ["1024x700", "375x700"])
    for (const k of ["fold", "full", "full-gray"]) expect(existsSync(report.files[`${tag}-${k}`])).toBe(true);
  expect(png(report.files["375x700-fold"]).width).toBe(375);
  // The short screens the sweep visits get a first-screen shot each, without being listed.
  for (const tag of ["1366x768", "1280x720", "1024x768", "375x667"]) expect(existsSync(report.files[`${tag}-fold`])).toBe(true);
  expect(png(report.files["375x667-fold"])).toEqual({ width: 375, height: 667 });
  expect(report.files["375x667-full"]).toBeUndefined();
  // The page scrolls smoothly; the fold is still shot at the very top, not partway back.
  const top = readFileSync(report.files["1024x700-fold"]).toString("base64");
  await page.setContent(`<img id="i" src="data:image/png;base64,${top}">`);
  const pixel = await page.evaluate(async () => {
    const img = document.getElementById("i");
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    return [...g.getImageData(5, 5, 1, 1).data.slice(0, 3)];
  });
  expect(pixel).toEqual([255, 0, 0]);

  const [desk, phone] = report.views;
  // The overlay ignores the pointer, yet it still covers the text.
  // Also a display title whose corner alone is under a tilted sticker.
  // At a tight line-height the next line's em box overlaps this one, but its ink does not: not covered.
  // A line pulled onto another one is.
  expect(desk.occlusions.map((o) => o.text)).toEqual(["被盖住的一行说明文字", "大标题", "被字压住的一行"]);
  expect(desk.occlusions[1].by).toBe("div.sticker");
  expect(desk.occlusions[2].by).toBe("p");
  expect(desk.clipped.map((o) => o.text)).toEqual(["盒子里装不下的一长串文字内容"]);
  expect(JSON.stringify(desk)).not.toContain("跑马灯");
  expect(desk.overflowX).toBe(0);
  expect(phone.overflowX).toBeGreaterThan(600);

  // A fact broken by <br> is still found, and the break is reported.
  const city = desk.facts.find((f) => f.text === "城市里的植物");
  expect(city.count).toBe(1);
  expect(desk.facts.find((f) => f.text === "南门书房二楼").count).toBe(1);

  const sweep = Object.fromEntries(report.sweep.filter((s) => s.height === 900).map((s) => [s.width, s]));
  // Short screens are swept too: the wide block overflows a 375 × 667 phone.
  expect(report.sweep.find((s) => s.width === 375 && s.height === 667).overflowX).toBeGreaterThan(0);
  expect(report.problems.some((p) => /^sweep 375px × 667px high: overflow/.test(p))).toBe(true);
  expect(sweep[699].overflowX).toBeGreaterThan(0);
  expect(sweep[700].overflowX).toBe(0);
  expect(report.problems.some((p) => /^sweep 320(–\d+)?px: overflow/.test(p))).toBe(true);
  expect(report.problems.some((p) => /^sweep (\d+–)?699px: overflow/.test(p))).toBe(true);

  expect(report.fonts.some((f) => f.stack.includes("Missing Webfont") && f.fallback.length)).toBe(true);
  expect(report.keyboard.stops.map((s) => [s.label, s.visibleFocus])).toEqual([["第一个链接", true], ["报名", false], ["邮箱", true]]);
  // The last viewport walks its own tab order, and its findings name it.
  expect(report.keyboard.more.map((m) => m.viewport)).toEqual(["375x700"]);
  expect(report.keyboard.more[0].stops.map((s) => s.label)).toEqual(["第一个链接", "报名", "邮箱"]);
  expect(report.problems).toContain('no visible focus change @375x700: button#go "报名"');
  expect(report.reducedMotion.running.some((r) => r.includes("spin") && r.includes("infinite"))).toBe(true);

  const flow = report.flow["1024x700"];
  expect(flow.error).toBeUndefined();
  expect(flow.log).toEqual(["message 完成"]);
  expect(existsSync(join(out, "flow-1024x700-done.png"))).toBe(true);
  expect(flow.checks[0].label).toBe("after submit");
  // tabs() walks on from where the path left focus: the clicked button first.
  expect(flow.keyboard["after submit"].map((s) => s.label)).toEqual(["邮箱", "第一个链接", "报名"]);
  expect(report.problems).toContain('no visible focus change in flow @1024x700 "after submit": button#go "报名"');
  expect(Object.keys(report.flow)).toEqual(["1024x700", "375x700"]);
  expect(JSON.parse(readFileSync(join(out, "report.json"), "utf8")).problems).toEqual(report.problems);
});

test("layout rules from style.md: each broken rule is named with its reading, thresholds follow the breakpoint", async () => {
  test.setTimeout(90000);
  write("rules.html", rulesPage);
  write("rules-style.md", rulesStyle);
  const report = await inspectPage(parseArgs([join(work, "rules.html"), "--viewports", "1024x900,375x900", "--style", join(work, "rules-style.md"), "--out", join(work, "rules-review")]));
  const [desk, phone] = report.views;
  const d = desk.rules;
  const kind = (rules, k, n = 0) => rules.filter((r) => r.kind === k)[n];

  expect(kind(d, "seams").status).toBe("fail");
  expect(kind(d, "seams").items[0].gaps).toEqual([20, 20]);
  // 1.7 is below the desktop ratio 2 but above the phone ratio 1.5.
  expect(kind(d, "dominant").items.map((i) => [i.ratio, i.ok])).toEqual([[1.7, false], [3, true]]);
  expect(kind(phone.rules, "dominant").threshold).toBe(1.5);
  expect(kind(phone.rules, "dominant").items[0].ok).toBe(true);
  // Fill is judged on the first viewport only; elsewhere it reports the reading.
  expect(kind(d, "fill").status).toBe("fail");
  expect(kind(phone.rules, "fill").status).toBe("info");
  // A sticker inside one panel covers one; a sticker across the seam covers two but sits on the ink panel.
  expect(kind(d, "covers").items.map((i) => [i.covers, !!i.onAvoided, i.ok])).toEqual([[1, false, false], [2, true, false]]);
  expect(kind(d, "axis").items[0].ok).toBe(false);
  // A label hung past the line end with position: absolute does not pull the centred line off the axis.
  expect(kind(d, "axis").items[1].ok).toBe(true);
  expect(kind(d, "max-size").items.map((i) => [i.size, i.limit, i.ok])).toEqual([[40, 30, false]]);
  // An unmarked role is reported as not measured, never as a silent pass.
  expect(kind(d, "max-size", 1)).toMatchObject({ status: "unmarked" });
  expect(report.problems.find((p) => p.startsWith("layout rule max-size not measured"))).toMatch(/^layout rule max-size not measured @1024x900(, [\dx]+)*: no element marked data-mk="ghost"$/);
  expect(report.problems.some((p) => p.startsWith("layout rule dominant fails @1024x900: section#w1"))).toBe(true);
  expect(report.problems.some((p) => p.startsWith("layout rule dominant fails @375x900"))).toBe(false);
  expect(report.problems.some((p) => /^sweep .*rule seams fails/.test(p))).toBe(true);
  // Area counts only the part of a veil inside its frame: the second one bleeds a third past the edge.
  expect(kind(d, "area").items.map((i) => [i.ratio, i.ok])).toEqual([[0.4, true], [0.5, false]]);
  expect(report.problems).toContain('layout rule area fails @1024x900: div.veil "纱" area 0.5 (0.2–0.45)');
  // Scale compares within a veil, and only where the reference is there: the second veil has no title or figure.
  expect(kind(d, "scale", 0).items.map((i) => [i.size, i.than, i.ratio, i.ok])).toEqual([[120, 20, 6, true]]);
  expect(kind(d, "scale", 1).items.map((i) => [i.ratio, i.ok])).toEqual([[1.67, false]]);
  expect(report.problems.some((p) => p.startsWith('layout rule scale fails @1024x900: p "字" 120px, 1.67× 72px (min 2×)'))).toBe(true);
  // An optional reference missing everywhere: nothing compared, which is said but is not a finding.
  expect(kind(d, "scale", 2)).toMatchObject({ status: "info", items: [] });
  expect(report.problems.some((p) => p.includes("caption"))).toBe(false);
  // A required one missing everywhere is not measured, never a silent pass.
  expect(kind(d, "scale", 3)).toMatchObject({ status: "unmarked" });
  expect(report.problems.find((p) => p.startsWith("layout rule scale not measured"))).toMatch(/^layout rule scale not measured @1024x900(, [\dx]+)*: no element marked data-mk="subtitle"$/);
});

test("shot rules: a foreground's cut into the wordmark, and the photo's brightness under a frame's text; the poster is left as it was", async () => {
  test.setTimeout(120000);
  const style = `\`\`\`css
:root {
  --color-paper: #0d0c0b;
  --color-ink: #efe9e1;
  --color-edge-floor: #383430;
  --mark-sink-min: 0.2;
  --mark-sink-max: 0.33;
}
\`\`\`

\`\`\`json musekit-checks
${JSON.stringify({ rules: [
  { kind: "sink", item: "mark", over: "front", every: "across", min: "mark-sink-min", max: "mark-sink-max" },
  { kind: "backdrop", item: "frame", ceiling: "edge-floor" },
] })}
\`\`\`
`;
  // Each front is placed from the mark's measured ink: its top edge cuts a set share of the ink height,
  // over all of the word or over its first letter only.
  const frame = (top, cut, span, across) => `<div class="fr" data-mk="frame" style="top:${top}px">
  <span class="mk" data-mk="mark" aria-hidden="true" data-inspect-ignore>HE</span>
  <div class="front" data-mk="front${across ? " across" : ""}" data-cut="${cut}" data-span="${span}"></div></div>`;
  const page = (marks) => `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;background:#0d0c0b;color:#efe9e1;font-family:Arial,sans-serif}
.fr{position:absolute;left:0;width:600px;height:160px;overflow:hidden;background:#1a1816}
.mk{position:absolute;left:40px;top:20px;font:700 100px/1 Arial,sans-serif;color:#efe9e1}
.front{position:absolute;left:0;bottom:0;background:#3a5060}
.lit{position:absolute;left:0;top:560px;width:600px;height:120px;background:linear-gradient(#fff 50%,#1a1816 50%)}
.lit h2{margin:0;padding:8px 20px;font-size:20px}
.lit a{position:absolute;left:300px;top:8px;background:#0d0c0b;padding:4px 8px;color:#efe9e1}
.dark{position:absolute;left:0;top:700px;width:600px;height:60px;background:#111}
.dark p{margin:0;padding:8px 20px}
</style>${marks ? frame(0, 0.25, "word", true) + frame(180, 0.25, "first", true) + frame(360, 0.25, "first", false) : ""}
<div class="lit" data-mk="frame"><h2>亮处的标题</h2><a href="#">按钮</a></div>
<div class="dark" data-mk="frame"><p>暗处的说明</p></div>
<script>
const g = document.createElement("canvas").getContext("2d");
for (const f of document.querySelectorAll(".front")) {
  const mk = f.parentElement.querySelector(".mk"), cs = getComputedStyle(mk);
  g.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
  const m = g.measureText("HE"), A = m.fontBoundingBoxAscent, D = m.fontBoundingBoxDescent, size = parseFloat(cs.fontSize);
  const base = mk.offsetTop + (size - (A + D)) / 2 + A, inkTop = base - m.actualBoundingBoxAscent, inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  f.style.top = inkTop + inkH * (1 - Number(f.dataset.cut)) + "px";
  f.style.width = f.dataset.span === "word" ? "600px" : (mk.offsetLeft + g.measureText("H").width) + "px";
}
</script>`;
  write("shots.html", page(true));
  write("shots-style.md", style);
  const report = await inspectPage(parseArgs([join(work, "shots.html"), "--canvas", "600x780", "--style", join(work, "shots-style.md"), "--out", join(work, "shots-review")]));
  const [sink, backdrop] = report.views[0].rules;
  // Across the word: both letters cut by a quarter. Across, over the first letter only: E is not cut, which
  // an across front may not leave. A single object over the first letter: one letter cut is enough.
  expect(sink.items.map((i) => [i.every, i.ok])).toEqual([[true, true], [true, false], [false, true]]);
  for (const i of sink.items) expect(i.max).toBeGreaterThanOrEqual(0.22), expect(i.max).toBeLessThanOrEqual(0.28);
  expect(sink.items[1].depths).toMatch(/^H 0\.2\d, E 0$/);
  expect(report.problems.some((p) => p.startsWith('layout rule sink fails: span "HE" cut H 0.2'))).toBe(true);
  // The marks are decoration and are not read for brightness; the bright title is, the button on its own
  // ground is not, and the dark caption passes.
  const lit = backdrop.items.find((i) => i.where.startsWith("div.lit"));
  expect(lit).toMatchObject({ line: "亮处的标题", ok: false });
  expect(lit.ratio).toBeGreaterThan(20);
  expect(backdrop.items.find((i) => i.where.startsWith("div.dark"))).toMatchObject({ ok: true });
  expect(backdrop.items.filter((i) => i.where.startsWith("div.fr")).every((i) => i.ok && i.note)).toBe(true);
  expect(report.problems.some((p) => p.startsWith('layout rule backdrop fails: div.lit under "亮处的标题"'))).toBe(true);

  // Measuring takes shots with the page changed; the exported poster is the page as it was.
  const withRules = readFileSync(report.files.png);
  write("shots-plain-style.md", ":root { --color-paper: #0d0c0b; }\n");
  const plain = await inspectPage(parseArgs([join(work, "shots.html"), "--canvas", "600x780", "--style", join(work, "shots-plain-style.md"), "--out", join(work, "shots-plain")]));
  expect(readFileSync(plain.files.png).equals(withRules)).toBe(true);
});

test("backdrop on a web page: a chapter frame taller than the screen is read where its title sits, under a pinned bar, and the page is put back", async () => {
  test.setTimeout(120000);
  write("chapters-style.md", `\`\`\`css
:root {
  --color-paper: #0d0c0b;
  --color-ink: #efe9e1;
  --color-edge-floor: #383430;
}
\`\`\`

\`\`\`json musekit-checks
${JSON.stringify({ rules: [{ kind: "backdrop", item: "frame", ceiling: "edge-floor" }] })}
\`\`\`
`);
  const chapter = (id, ground) => `<section id="${id}" class="ch" data-mk="frame"><div class="ground" style="background:${ground}"></div><h2>贴底的章节标题</h2></section>`;
  write("chapters.html", `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
body{margin:0;background:#0d0c0b;color:#efe9e1;font-family:Arial,sans-serif}
header{position:sticky;top:0;z-index:2;height:48px;background:#0d0c0b;border-bottom:1px solid #333}
header a{color:#efe9e1;margin:0 16px;line-height:48px}
header a:focus{outline:none;color:#ffcc00}
.hero{height:552px;background:#16130f;position:relative}
.hero p{margin:0;position:absolute;left:24px;bottom:24px}
.ch{position:relative;height:1200px;background:#16130f;overflow:hidden}
.ground{position:absolute;left:0;right:0;bottom:0;height:160px}
.ch h2{position:absolute;left:24px;bottom:40px;margin:0;font-size:24px}
</style><header><a href="#a">一</a><a href="#b">二</a></header>
<section class="hero" data-mk="frame"><p>首屏底部的说明</p></section>
${chapter("bright", "#f4efe6")}${chapter("dark", "#120f0c")}<div style="height:400px"></div>`);
  const report = await inspectPage(parseArgs([join(work, "chapters.html"), "--viewports", "800x600", "--style", join(work, "chapters-style.md"), "--out", join(work, "chapters-review")]));
  const [backdrop] = report.views[0].rules;
  expect(backdrop.items.map((i) => [i.where, i.ok])).toEqual([["section.hero", true], ["section#bright.ch", false], ["section#dark.ch", true]]);
  expect(backdrop.items[1].line).toBe("贴底的章节标题");
  // The pinned bar was hidden for the shot, not read as the title's ground.
  expect(backdrop.items[1].ratio).toBeGreaterThan(20);
  // Put back: the links' colour-change focus still shows on the walk that follows the measurement.
  expect(report.keyboard.stops.map((s) => s.visibleFocus)).toEqual([true, true]);
  expect(report.problems.some((p) => p.startsWith('layout rule backdrop fails @800x600: section#bright.ch under "贴底的章节标题"'))).toBe(true);
});

test("a flow that opens another address of the page logs no refetch noise, and a missing file still shows", async () => {
  write(
    "address.html",
    `<!doctype html><meta charset="utf-8"><title>地址</title><style>body{margin:0;font:16px/1.5 Arial,sans-serif;color:#111;background:#fff}</style>
<p id="s">已载入</p><script>if (location.search.includes("loading")) { document.getElementById("s").textContent = "正在载入"; const i = new Image(); i.src = "missing.png"; document.body.append(i); }</script>`,
  );
  write(
    "address-flow.mjs",
    `export default async ({ page, check }) => {
  await page.goto(page.url().split("?")[0] + "?loading");
  await check("loading");
};`,
  );
  const report = await inspectPage(parseArgs([join(work, "address.html"), "--viewports", "800x600", "--flow", join(work, "address-flow.mjs"), "--out", join(work, "address-review")]));
  // Reading fonts refetches the open document, which a file:// page refuses: that is not the page's error.
  const errors = report.flow["800x600"].errors;
  expect(errors.some((e) => e.includes("address.html?loading"))).toBe(false);
  // A file the page asks for and does not find is.
  expect(errors.some((e) => e.startsWith("request failed") && e.includes("missing.png"))).toBe(true);
});

test("the keyboard walk leaves the page as it was, and a flow check reads the facts its sentences break", async () => {
  test.setTimeout(60000);
  const rows = Array.from({ length: 40 }, (_, i) => `<div class="row"><div class="cell"><input type="checkbox" id="c${i}" aria-label="选择 第${i + 1}人"></div><div class="cell"><button class="name">第${i + 1}人</button></div></div>`).join("");
  write(
    "walk.html",
    `<!doctype html><meta charset="utf-8"><style>
body{margin:0;font:16px/1.5 Arial,sans-serif;background:#fff;color:#111}
#menu:focus{outline:2px solid #111}
#panel a:focus{outline:2px solid #111}
#panel[hidden]{display:none}
.row{position:relative;display:flex;gap:8px;padding:4px}
.row:focus-within::before{content:"";position:absolute;inset:0;border:3px solid #111;pointer-events:none}
.row input:focus,.row button:focus{outline:none}
.name{border:0;background:none;font:inherit;color:#111}
@supports (display:grid){@media (max-width:1179px){.row{gap:4px}}}
</style>
<p id="msg" hidden style="width:2.5em;margin:0">已保存签售协助</p>
<div style="overflow-y:auto;height:60px;padding:0"><input id="tight" aria-label="贴边的输入框" style="display:block;width:100%;box-sizing:border-box;border:1px solid #111"></div>
<div style="overflow-y:auto;height:60px;padding:0"><input id="inset" aria-label="内描边的输入框" style="display:block;width:100%;box-sizing:border-box;border:1px solid #111"></div>
<style>#tight{outline:none}#tight:focus{outline:3px solid #111;outline-offset:2px}#inset:focus{outline:3px solid #111;outline-offset:-3px}</style>
<nav><button id="menu" aria-expanded="false">菜单</button><div id="panel" hidden><a href="#a">排班表</a><a href="#b">每日人数</a></div></nav>
<main>${rows}</main>
<script>
const menu = document.getElementById("menu"), panel = document.getElementById("panel");
menu.addEventListener("click", () => { panel.hidden = !panel.hidden; menu.setAttribute("aria-expanded", String(!panel.hidden)); });
// The menu folds once focus leaves it, as many phone menus do.
panel.addEventListener("focusout", (e) => { if (!panel.contains(e.relatedTarget) && e.relatedTarget !== menu) { panel.hidden = true; menu.setAttribute("aria-expanded", "false"); } });
</script>`,
  );
  write("walk-facts.txt", "签售协助\n");
  write(
    "walk-flow.mjs",
    `export default async ({ page, tabs, check }) => {
  await page.click("#menu");
  await page.focus("#menu");
  await tabs("menu open");
  await page.evaluate(() => { document.getElementById("msg").hidden = false; });
  await check("saved");
};`,
  );
  const report = await inspectPage(parseArgs([join(work, "walk.html"), "--viewports", "800x600", "--flow", join(work, "walk-flow.mjs"), "--facts", join(work, "walk-facts.txt"), "--out", join(work, "walk-review")]));
  // The probe that asks whether focus shows must not fold the menu: the walk goes through both links.
  const open = report.flow["800x600"].keyboard["menu open"].map((s) => [s.label, s.inView]);
  expect(open.slice(0, 2)).toEqual([["排班表", true], ["每日人数", true]]);
  // A frame drawn on the row (an ancestor's ::before) is a visible focus.
  const stops = report.keyboard.stops;
  expect(stops.filter((s) => s.label.startsWith("第")).every((s) => s.visibleFocus)).toBe(true);
  // A checkbox is named by its label, not by its value.
  expect(stops.some((s) => s.label === "选择 第1人")).toBe(true);
  expect(stops.some((s) => s.label.endsWith("=on"))).toBe(false);
  // A walk longer than 60 stops goes on to the end.
  expect(stops.at(-1).label).toBe("第40人");
  expect(report.problems.some((p) => p.startsWith("no visible focus change"))).toBe(false);
  // A focus ring that sticks out of a scrolling box is cut by it: the walk says so.
  expect(report.problems.some((p) => p.startsWith("focus ring clipped") && p.includes('"贴边的输入框"'))).toBe(true);
  // One drawn inward (an offset as deep as its width) stays inside the box and is not cut.
  expect(report.problems.some((p) => p.startsWith("focus ring clipped") && p.includes('"内描边的输入框"'))).toBe(false);
  // A sentence the flow brings up is read for broken facts; a fact missing from it is not reported.
  expect(report.problems.some((p) => p.startsWith('fact breaks across') && p.includes('in flow @800x600 "saved": "签售协助"'))).toBe(true);
  expect(report.problems.some((p) => p.includes("in flow") && p.includes("fact missing"))).toBe(false);
  // A breakpoint the page adds on its own, nested in @supports, is swept on both sides.
  expect(report.pageBreakpoints).toEqual([1179, 1180]);
  expect(report.sweep.filter((s) => s.height === 900).map((s) => s.width)).toEqual(expect.arrayContaining([1179, 1180]));
});

test("a local page takes a query for its state, and a page with none of the facts is named as maybe the wrong one", async () => {
  test.setTimeout(60000);
  write("state.html", `<!doctype html><meta charset="utf-8"><title>排班后台</title><style>body{margin:0;font:16px/1.5 Arial,sans-serif;background:#fff;color:#111}</style>
<p id="s">Ready</p><script>if (location.search.includes("loading")) document.getElementById("s").textContent = "Loading roster";</script>`);
  write("state-facts.txt", "Loading roster\n");
  const loading = await inspectPage(parseArgs([join(work, "state.html") + "?loading", "--viewports", "800x600", "--facts", join(work, "state-facts.txt"), "--out", join(work, "state-review")]));
  expect(loading.page.url.endsWith("state.html?loading")).toBe(true);
  expect(loading.page.title).toBe("排班后台");
  expect(loading.views[0].facts[0].count).toBe(1);
  write("other-facts.txt", "River Book Fair\n2027.05.02\n");
  const other = await inspectPage(parseArgs([join(work, "state.html"), "--viewports", "800x600", "--facts", join(work, "other-facts.txt"), "--out", join(work, "other-review")]));
  expect(other.problems.some((p) => p.startsWith("none of the 2 facts is on the page @800x600") && p.includes('"排班后台"'))).toBe(true);
});

test("a flow check reports colours and fallback fonts that only a later state shows", async () => {
  test.setTimeout(60000);
  write("later.html", `<!doctype html><meta charset="utf-8"><style>body{margin:0;font:16px/1.5 "${SANS}",sans-serif;background:#fff;color:#111}
button{background:#fff;color:#111;border:1px solid #111;font:inherit}
#err{display:none;border:2px solid #00aa00;font-family:"${SANS}"}</style>
<button id="go">Save</button><p id="err">已保存</p>
<script>document.getElementById("go").addEventListener("click", () => { document.getElementById("err").style.display = "block"; });</script>`);
  write("later-flow.mjs", `export default async ({ page, check }) => { await page.click("#go"); await check("saved"); };`);
  const report = await inspectPage(parseArgs([join(work, "later.html"), "--viewports", "800x600", "--style", join(work, "style.md"), "--flow", join(work, "later-flow.mjs"), "--out", join(work, "later-review")]));
  // The first screen is clean: an installed Latin face, in the palette.
  expect(report.offPalette).toEqual([]);
  expect(report.fonts.every((f) => !f.fallback.length)).toBe(true);
  // After the click: the green border and the Chinese text the Latin face has no glyphs for.
  expect(report.problems.some((p) => p.startsWith('colour not in style.md in flow @800x600 "saved": border rgb(0, 170, 0)'))).toBe(true);
  expect(report.problems.some((p) => p.startsWith(`font fallback in flow @800x600 "saved": ${stackName(SANS)} 400 rendered with`))).toBe(true);
});

test("a style that follows the system is also shot in dark, and a page that ignores dark or hardcodes light colours is told so", async () => {
  test.setTimeout(90000);
  write("scheme-style.md", `\`\`\`css
:root {
  color-scheme: light dark;
  --color-paper: #ffffff;
  --color-ink: #111111;
}
/* 深色：跟随系统 */
@media (prefers-color-scheme: dark) {
  :root {
    --color-paper: #121311;
    --color-ink: #ecebe5;
  }
}
\`\`\`
`);
  const page = (css) => `<!doctype html><meta charset="utf-8"><style>
:root{--color-paper:#ffffff;--color-ink:#111111}
${css}
html,body{margin:0;background:var(--color-paper);color:var(--color-ink);font-family:Arial,sans-serif}
.note{color:#111111}
.tint{background:color-mix(in srgb, var(--color-ink) 8%, transparent)}
</style><h1>城市里的植物</h1><p class="note">写死的墨色</p><p class="tint">由墨色调出的浅底</p>`;
  write("follows.html", page("@media (prefers-color-scheme: dark){:root{--color-paper:#121311;--color-ink:#ecebe5}}"));
  write("ignores.html", page(""));
  const run = (name) => inspectPage(parseArgs([join(work, `${name}.html`), "--viewports", "800x600", "--style", join(work, "scheme-style.md"), "--out", join(work, `${name}-review`)]));

  const follows = await run("follows");
  for (const k of ["fold", "full"]) expect(existsSync(follows.files[`800x600-dark-${k}`])).toBe(true);
  expect(follows.dark.map((d) => d.same)).toEqual([false]);
  // The hardcoded ink is on the light palette but not on the dark one; a tint mixed from a token is on both.
  expect(follows.offPalette).toEqual([]);
  expect(follows.dark[0].offPalette.map((o) => o.value)).toEqual(["color rgb(17, 17, 17)"]);
  expect(follows.problems.some((p) => p.startsWith("colour not in style.md (dark) @800x600: color rgb(17, 17, 17)"))).toBe(true);
  expect(follows.problems.some((p) => /looks the same/.test(p))).toBe(false);

  const ignores = await run("ignores");
  expect(ignores.dark.map((d) => d.same)).toEqual([true]);
  expect(ignores.problems.some((p) => p.startsWith("dark scheme looks the same as light @800x600"))).toBe(true);
});

test("the dark run measures backdrop again against the dark ceiling, on the dark page's own photo", async () => {
  test.setTimeout(90000);
  write("dark-backdrop-style.md", `\`\`\`css
:root {
  color-scheme: light dark;
  --color-paper: #f0eae1;
  --color-on-photo: #ffffff;
  --color-photo-quiet: #706c66;
}
/* 深色：跟随系统 */
@media (prefers-color-scheme: dark) {
  :root {
    --color-paper: #100e0c;
    --color-photo-quiet: #625e58;
  }
}
\`\`\`

\`\`\`json musekit-checks
${JSON.stringify({ rules: [{ kind: "backdrop", item: "photo", ceiling: "photo-quiet" }] })}
\`\`\`
`);
  // The light "photo" is dark under the caption; the dark one swaps in a ground brighter than the dark ceiling.
  write("dark-backdrop.html", `<!doctype html><meta charset="utf-8"><style>
:root{--color-paper:#f0eae1;--color-on-photo:#ffffff;--ground:#2a2622}
@media (prefers-color-scheme: dark){:root{--color-paper:#100e0c;--ground:#8a847c}}
html,body{margin:0;background:var(--color-paper);font-family:Arial,sans-serif}
.ph{height:300px;background:var(--ground);color:var(--color-on-photo);padding:40px}
.ph p{margin:0;font-size:24px}
</style><div class="ph" data-mk="photo"><p>照片上的说明</p></div>`);
  const report = await inspectPage(parseArgs([join(work, "dark-backdrop.html"), "--viewports", "800x600", "--style", join(work, "dark-backdrop-style.md"), "--out", join(work, "dark-backdrop-review")]));
  expect(report.views[0].rules[0]).toMatchObject({ kind: "backdrop", status: "pass" });
  const dark = report.dark[0].rules[0];
  expect(dark).toMatchObject({ kind: "backdrop", status: "fail", threshold: "≤ photo-quiet" });
  expect(dark.items[0]).toMatchObject({ line: "照片上的说明", ok: false });
  expect(report.problems.some((p) => p.startsWith('layout rule backdrop fails @800x600 dark: div.ph under "照片上的说明"'))).toBe(true);
});

// Decks are built on the slides-design starter, shrunk to an 800 × 450 canvas to keep the run short.
const starter = readFileSync(new URL("../../plugins/musekit/skills/slides-design/assets/deck.html", import.meta.url), "utf8")
  .replaceAll("1920px", "800px").replaceAll("1080px", "450px");
const deck = (slides, css = "") => {
  const head = starter.replace("/* 3. 版式：", `${css}\n.slide{font-family:Arial,sans-serif}\n/* 3. 版式：`);
  if (head === starter) throw new Error("starter deck no longer has the layout section marker");
  const a = head.indexOf("<body>") + "<body>".length;
  return `${head.slice(0, a)}\n${slides}\n${head.slice(head.indexOf("<script>"))}`;
};
const deckSlides = `
<section class="slide"><div data-mk="wall" style="position:absolute;left:20px;top:20px;display:grid;grid-template-columns:2fr 1fr">
  <div data-mk="panel" style="height:200px;border:3px solid #111"><h1 style="margin:0;font-size:48px">城市里的植物</h1></div>
  <div data-mk="panel" style="height:200px;border:3px solid #111;border-left:0"></div>
  <p data-mk="sticker" style="position:absolute;left:calc(66% - 40px);top:120px;margin:0;width:80px;height:30px;background:#cc2200;transform:rotate(-6deg)"></p>
</div></section>
<section class="slide"><p style="position:absolute;left:40px;top:200px;margin:0;font-size:24px">2027.03.06 14:30</p><div style="position:absolute;left:30px;top:195px;width:120px;height:40px;background:#cc2200"></div></section>
<section class="slide"><p style="position:absolute;left:700px;top:100px;margin:0;font-size:24px;white-space:nowrap">出画布的一行字很长</p><p style="position:absolute;left:40px;top:400px;margin:0;font-size:12px">来源：小字</p></section>
<section class="slide"><h2 style="margin:40px;font-size:32px">第四页</h2><p style="margin:40px;width:70px;font-size:20px">城市里的植物</p></section>`;
const deckStyle = `\`\`\`css
:root {
  --color-paper: #ffffff;
  --color-ink: #111111;
  --color-accent: #cc2200;
  --size-meta: 16px;
  --rule-width: 3px;
}
\`\`\`

\`\`\`json musekit-checks
${JSON.stringify({ rules: [
  { kind: "seams", group: "wall", item: "panel", max: "rule-width" },
  { kind: "covers", item: "sticker", over: "panel", count: 2 },
  { kind: "max-size", item: "ghost", than: "hero" },
  { kind: "backdrop", item: "wall", ceiling: "ink" },
] })}
\`\`\`
`;

test("a deck run checks each slide alone, counts facts over the deck and exports PNG, PDF and the overview", async () => {
  test.setTimeout(90000);
  write("deck.html", deck(deckSlides));
  write("deck-style.md", deckStyle);
  write("deck-facts.txt", "城市里的植物\n2027.03.06 14:30\n南门书房\n");
  const report = await inspectPage(parseArgs([join(work, "deck.html"), "--canvas", "800x450", "--slides", ".slide", "--style", join(work, "deck-style.md"), "--facts", join(work, "deck-facts.txt"), "--out", join(work, "deck-review")]));
  expect(report.mode).toBe("slides");
  expect(report.views.map((v) => v.slide)).toEqual([1, 2, 3, 4]);
  for (let n = 1; n <= 4; n++) expect(png(report.files[`slide-${n}`])).toEqual({ width: 800, height: 450 });
  expect(report.files["slide-1"]).toBe(join(work, "deck-slides", "01.png"));
  expect(report.files.pdf).toBe(join(work, "deck.pdf"));
  expect(report.pdf.pages).toBe(4);
  // 450px is 337.5pt; the PDF stores whole points, so the height can read 451px.
  expect(report.pdf.sizes.length).toBe(1);
  expect(report.pdf.sizes[0]).toMatch(/^800x45[01]$/);
  for (const k of ["sheet", "sheet-gray", "report"]) expect(existsSync(report.files[k])).toBe(true);
  // Every slide sits alone at the top-left of the canvas in the print layout.
  expect(report.problems.some((p) => /sits at|PDF/.test(p))).toBe(false);

  expect(report.facts.map((f) => [f.text, f.count, f.slides])).toEqual([["城市里的植物", 2, [1, 4]], ["2027.03.06 14:30", 1, [2]], ["南门书房", 0, []]]);
  // Each slide keeps its own reading: broken over two lines in the 20px column on slide 4 only.
  expect(report.facts[0].at).toEqual([{ slide: 1, lines: 1, unmarkedBreak: false, fontSize: 48 }, { slide: 4, lines: 2, unmarkedBreak: true, breaksIn: "p", fontSize: 20 }]);
  expect(report.problems.some((p) => p.startsWith('fact breaks across 2 lines @slide 4: "城市里的植物" in p'))).toBe(true);
  expect(report.problems.some((p) => /breaks across .* @slide 1:/.test(p))).toBe(false);
  expect(report.problems).toContain('fact missing from every slide: "南门书房"');
  expect(report.problems.some((p) => p.startsWith('text covered @slide 2: "2027.03.06 14:30"'))).toBe(true);
  expect(report.problems.some((p) => p.startsWith('text clipped @slide 3: "出画布的一行字很长"'))).toBe(true);
  expect(report.problems.some((p) => p.startsWith("text below size-meta (16px) @slide 3: 12px"))).toBe(true);
  // Rules measured where their roles are; a role on no slide at all is reported once.
  expect(report.views[0].rules.map((r) => r.status)).toEqual(["pass", "pass", "unmarked", "fail"]);
  // A rule read off screenshots is measured on the slide alone: the title's white ground is brighter than ink.
  expect(report.views[0].rules[3].items[0]).toMatchObject({ line: "城市里的植物", ok: false });
  expect(report.problems.some((p) => p.startsWith('layout rule backdrop fails @slide 1: div under "城市里的植物"'))).toBe(true);
  expect(report.problems.some((p) => /backdrop .*@slide [234]/.test(p))).toBe(false);
  expect(report.problems).toContain('layout rule max-size not measured on any slide: no element marked data-mk="ghost", "hero"');
  expect(report.problems.some((p) => /seams|covers/.test(p))).toBe(false);
});

test("a deck whose print layout is off is told so: slide offset and PDF page size", async () => {
  test.setTimeout(60000);
  const broken = deck(deckSlides.split("</section>").slice(0, 2).join("</section>") + "</section>", "body{padding:12px}").replace(/@page \{[^}]*\}/, "@page { size: A4; margin: 0; }");
  write("broken.html", broken);
  write("deck-style.md", deckStyle);
  const report = await inspectPage(parseArgs([join(work, "broken.html"), "--canvas", "800x450", "--slides", ".slide", "--style", join(work, "deck-style.md"), "--out", join(work, "broken-review")]));
  expect(report.problems.some((p) => p.startsWith("slide 1 sits at 12,12 as 800x450"))).toBe(true);
  expect(report.problems.some((p) => /^PDF page size \d+x\d+ is not the canvas 800x450/.test(p))).toBe(true);
});

test("a deck is told which effects the PDF will not show as the PNG does: blurred shadows and backdrop-filter, not hard ones", async () => {
  test.setTimeout(60000);
  const box = "position:absolute;top:40px;width:120px;height:80px;background:#fff";
  write("effects.html", deck(`
<section class="slide">
  <div class="soft" style="${box};left:40px;box-shadow:inset 0 1px 0 #111,0 12px 28px -14px rgba(17,17,17,.4)"></div>
  <div style="${box};left:200px;box-shadow:6px 6px 0 0 #111"></div>
  <div style="${box};left:360px;box-shadow:0 0 0 3px #fff,0 0 0 5px #111,inset 0 0 0 2px #111"></div>
  <div style="${box};left:520px;box-shadow:0 0 20px transparent"></div>
  <p style="position:absolute;left:40px;top:200px;margin:0;font-size:24px;text-shadow:2px 2px 0 #cc2200">硬的字影</p>
  <div class="lifted" style="${box};left:40px;top:300px;isolation:isolate"></div>
</section>
<section class="slide">
  <div class="soft" style="${box};left:40px;box-shadow:inset 0 1px 0 #111,0 12px 28px -14px rgba(17,17,17,.4)"></div>
  <div class="well" style="${box};left:200px;box-shadow:inset 0 1px 1px rgba(17,17,17,.2)"></div>
  <div class="halo" style="position:absolute;left:40px;top:200px;font-size:24px;text-shadow:0 0 10px #fff"><p style="margin:0">带光晕的字</p><span></span></div>
  <div class="glass" style="${box};left:360px;background:rgba(255,255,255,.5);backdrop-filter:blur(8px)"></div>
  <i class="dot" style="position:absolute;left:520px;top:60px;width:10px;height:10px"></i>
</section>`, `.lifted::before{content:"";position:absolute;z-index:-1;inset:26px 14px 2px;background:rgba(17,17,17,.4);filter:blur(14px)}
.dot::after{content:"";position:absolute;inset:0;border-radius:50%;background:#cc2200;box-shadow:0 0 8px 1px #cc2200}`));
  write("deck-style.md", deckStyle);
  const report = await inspectPage(parseArgs([join(work, "effects.html"), "--canvas", "800x450", "--slides", ".slide", "--style", join(work, "deck-style.md"), "--out", join(work, "effects-review")]));
  const effects = report.problems.filter((p) => /^(blurred|backdrop-filter) /.test(p)).map((p) => p.split(": ").slice(0, 2).join(": "));
  // Hard offsets, spread-only rings, a transparent layer and a blur drawn as filter: blur() are left alone; the
  // inset highlight next to a soft layer is not named. An inherited text-shadow is counted once, where the text is.
  expect(effects).toEqual([
    "blurred box-shadow @slide 1, 2: 0px 12px 28px -14px rgba(17, 17, 17, 0.4) (e.g. div.soft)",
    "blurred box-shadow @slide 2: 0px 1px 1px 0px inset rgba(17, 17, 17, 0.2) (e.g. div.well)",
    "blurred text-shadow @slide 2: 0px 0px 10px rgb(255, 255, 255) (e.g. p)",
    "backdrop-filter @slide 2: blur(8px) (e.g. div.glass)",
    "blurred box-shadow @slide 2: 0px 0px 8px 1px rgb(204, 34, 0) (e.g. i.dot::after)",
  ]);
  expect(report.problems.find((p) => p.startsWith("blurred box-shadow"))).toMatch(/the macOS system renderer \(Preview, Quick Look; iOS shares it\) can paint it as a solid block in the PDF; draw the blur as filter: blur\(\)/);
  expect(report.problems.find((p) => p.startsWith("backdrop-filter"))).toMatch(/the PDF is printed without it/);
});

test("the starter deck shows one slide at a time, scaled to the window, and turns pages by key and address", async ({ page }) => {
  write("present.html", deck(deckSlides));
  await page.setViewportSize({ width: 1000, height: 700 });
  await page.goto(pathToFileURL(join(work, "present.html")).href);
  const shown = () => page.evaluate(() => [...document.querySelectorAll(".slide")].map((s, i) => [i + 1, getComputedStyle(s).visibility]).filter(([, v]) => v === "visible").map(([n]) => n));
  expect(await shown()).toEqual([1]);
  // Hidden slides keep their layout, so a script that sizes a canvas at load measures every slide.
  expect(await page.evaluate(() => [...document.querySelectorAll(".slide")].map((s) => s.offsetWidth))).toEqual([800, 800, 800, 800]);
  // 800 × 450 scaled into 1000 × 700 is limited by the width.
  expect(await page.evaluate(() => Math.round(document.querySelector(".slide").getBoundingClientRect().width))).toBe(1000);
  await page.keyboard.press("ArrowRight");
  expect(await shown()).toEqual([2]);
  expect(new URL(page.url()).hash).toBe("#2");
  await page.keyboard.press("End");
  expect(await shown()).toEqual([4]);
  await page.keyboard.press("ArrowRight");
  expect(await shown()).toEqual([4]);
  await page.goto(pathToFileURL(join(work, "present.html")).href + "#3");
  expect(await shown()).toEqual([3]);
  await page.keyboard.press("Home");
  expect(await shown()).toEqual([1]);
});

test("facts match whole words and numbers, run into the next block only where marked or whole, and are told when spaced otherwise", async () => {
  test.setTimeout(60000);
  write("words.html", `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#fff;color:#111;font:18px/1.4 Arial,sans-serif}p,div,h1{margin:0}</style>
<p>增长 38%</p><p>占 8%</p><p>图　1</p><p>城市里的植物，<br>南门书房二楼</p><p>第3场</p>
<div><span style="display:block">电动工具</span><span style="display:block">借用人</span></div>
<h1 style="font-size:20px"><span style="display:block">河岸</span><span style="display:block">书市</span></h1><p>Fairy tales</p>`);
  write("words-facts.txt", "8%\n图　1\n城市里的植物，南门书房二楼\n第 3 场\n工具借用\n河岸书市\nFair\n");
  const report = await inspectPage(parseArgs([join(work, "words.html"), "--canvas", "400x400", "--facts", join(work, "words-facts.txt"), "--out", join(work, "words-review")]));
  const facts = Object.fromEntries(report.views[0].facts.map((f) => [f.text, f]));
  // "8%" is not counted again inside "38%"; a Latin word is not found inside a longer one.
  expect(facts["8%"].count).toBe(1);
  expect(facts.Fair.count).toBe(0);
  // An ideographic space is kept as written; a <br> is a line break, not a difference in spacing.
  expect(facts["图　1"]).toMatchObject({ count: 1, exact: true });
  expect(facts["城市里的植物，南门书房二楼"]).toMatchObject({ count: 1, exact: true, unmarkedBreak: true });
  // The same characters spaced otherwise are found, and said to be spaced otherwise.
  expect(facts["第 3 场"]).toMatchObject({ count: 1, exact: false, shown: "第3场" });
  expect(report.problems).toContain('fact spaced differently: "第 3 场" reads "第3场" on the page');
  // Two fields stacked in a row do not make a fact out of their ends; a title set as two block lines is the fact, broken.
  expect(facts["工具借用"].count).toBe(0);
  expect(facts["河岸书市"]).toMatchObject({ count: 1, unmarkedBreak: true });

  // A plotting tool writes each line of a title as its own <text>: a mark between them lets the fact run on.
  const dir = join(work, "lines");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "facts.txt"), "北渡随季节起落最大，|临川每月都最多\n70\n");
  writeFileSync(join(dir, "figure.svg"), `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="120" viewBox="0 0 400 120">
 <text x="0" y="24" style="font-size: 20px; font-family: Arial">北渡随季节起落最大，</text>
 <text x="0" y="52" style="font-size: 20px; font-family: Arial">临川每月都最多</text>
 <text x="100" y="100" style="font-size: 10px; font-family: Arial">07</text>
 <text x="111" y="100" style="font-size: 10px; font-family: Arial">08</text>
</svg>`);
  const figure = await inspectPage(parseArgs([join(dir, "figure.svg"), "--facts", join(dir, "facts.txt")]));
  const lines = Object.fromEntries(figure.views[0].facts.map((f) => [f.text, f]));
  expect(lines["北渡随季节起落最大，|临川每月都最多"]).toMatchObject({ count: 1, exact: true, lines: 2, unmarkedBreak: false });
  expect(lines["70"].count).toBe(0);
});

test("a line stretched to fill its board is read on its stretched ink, and a thing that only dips over a seam covers both boards", async () => {
  write("stretch-style.md", `\`\`\`css
:root {
  --color-paper: #ffffff;
  --color-ink: #111111;
  --rule-width: 8px;
}
\`\`\`

## 机检

\`\`\`json musekit-checks
${JSON.stringify({ rules: [{ kind: "covers", item: "thing", over: "panel", count: 2 }] })}
\`\`\`
`);
  // At scaleY(.5) the em box of the 200px line is 100px and more tall and starts above the margin; its capitals do not.
  // The second line is stretched too, and its ink really runs past the right margin. A turned line keeps its box.
  write("stretch.html", `<!doctype html><meta charset="utf-8"><style>
body{margin:0;width:800px;height:600px;position:relative;font-family:Arial,sans-serif;color:#111}
section{position:absolute;left:0;width:800px;height:300px} p{position:absolute;margin:0;line-height:1;white-space:nowrap;transform-origin:0 0}
</style><section data-mk="panel" style="top:0;background:#fd2"><p style="left:40px;top:30px;font-size:200px;transform:scaleY(.5)">HHH</p>
<p id="over" style="left:560px;top:180px;font-size:100px;transform:scaleY(1.2)">HHH</p></section>
<section data-mk="panel" style="top:300px;background:#f8c"></section>
<div data-mk="thing" style="position:absolute;left:300px;top:285px;width:200px;height:200px;background:#23a"></div>`);
  const report = await inspectPage(parseArgs([join(work, "stretch.html"), "--canvas", "800x600", "--margin", "40", "--style", join(work, "stretch-style.md"), "--out", join(work, "stretch-review")]));
  const past = report.problems.filter((p) => p.startsWith("text past the margin"));
  expect(past).toHaveLength(1);
  expect(past[0]).toMatch(/"HHH" \(p#over\) \d+px past the right margin/);
  // 15 of its 200px lie over the upper board.
  expect(report.views[0].rules[0]).toMatchObject({ status: "pass", items: [{ covers: 2, ok: true }] });
});

test("a deck's text is kept inside the margin style.md gives, read on its ink; hanging punctuation and a folio may sit outside", async () => {
  test.setTimeout(60000);
  write("margin-style.md", "```css\n:root {\n  --color-paper: #ffffff;\n  --color-ink: #111111;\n  --size-meta: 14px;\n  --margin: 40px;\n}\n```\n");
  const slides = `
<section class="slide"><p style="position:absolute;left:40px;top:410px;margin:0;font:24px/1 Arial">低过版心底的一行</p>
<p style="position:absolute;left:20px;top:100px;margin:0;font:40px/1 Arial,sans-serif">「挂进页边的引号</p>
<p style="position:absolute;right:40px;bottom:34px;margin:0;font:16px/1.6 Arial">02</p>
<p style="position:absolute;right:12px;bottom:12px;margin:0;font:14px/1 Arial">页码在页边</p></section>
<section class="slide"><p style="position:absolute;left:40px;top:40px;margin:0;font:24px/1 Arial">版心里的一行</p></section>`;
  write("margin.html", deck(slides));
  const report = await inspectPage(parseArgs([join(work, "margin.html"), "--canvas", "800x450", "--slides", ".slide", "--style", join(work, "margin-style.md"), "--out", join(work, "margin-review")]));
  expect(report.margin).toEqual({ top: 40, right: 40, bottom: 40, left: 40, from: "style.md" });
  const past = report.problems.filter((p) => p.startsWith("text past the margin"));
  expect(past).toHaveLength(1);
  expect(past[0]).toMatch(/^text past the margin @slide 1: "低过版心底的一行" \(p\) \d+px past the bottom margin \(40px from the edge\)$/);
  // --margin 0 turns it off; a poster is checked only when --margin is given.
  const off = await inspectPage(parseArgs([join(work, "margin.html"), "--canvas", "800x450", "--slides", ".slide", "--style", join(work, "margin-style.md"), "--margin", "0", "--out", join(work, "margin-off-review")]));
  expect(off.margin).toBeUndefined();
  expect(off.problems.some((p) => p.startsWith("text past the margin"))).toBe(false);
});

test("the axis is read on the ink: a line ending in a full-width comma is off it, one hung by half a character is on it", async () => {
  test.setTimeout(60000);
  // The comma's ink sits differently in each Chinese face (PingFang on macOS, WenQuanYi on Linux); the tolerance
  // lies between the two readings, a plain line off by 0.021–0.034 and a hung one by 0.004–0.009.
  write("axis-style.md", "```css\n:root {\n  --color-paper: #ffffff;\n  --color-ink: #111111;\n  --axis-tolerance: 0.015;\n}\n```\n\n```json musekit-checks\n" + JSON.stringify({ rules: [{ kind: "axis", item: "axis", tolerance: "axis-tolerance" }] }) + "\n```\n");
  write("axis.html", `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#fff;color:#111}h1{margin:0;text-align:center;font:80px/1.2 Arial,sans-serif}</style>
<h1 data-mk="axis">第二程，</h1><h1 data-mk="axis">第二程<span style="margin-right:-0.5em">，</span></h1>`);
  const report = await inspectPage(parseArgs([join(work, "axis.html"), "--canvas", "800x300", "--style", join(work, "axis-style.md"), "--out", join(work, "axis-review")]));
  const [plain, hung] = report.views[0].rules[0].items;
  expect(plain.ok).toBe(false);
  expect(hung.ok).toBe(true);
  // Hanging half the comma brings the line's ink at least halfway back to the axis.
  expect(plain.deviation).toBeGreaterThan(hung.deviation * 2);
});

test("a pinned bar whose box ends right after it, or that an overflow holds, is told it scrolls away", async () => {
  test.setTimeout(90000);
  write("sticky.html", `<!doctype html><meta charset="utf-8"><style>
body{margin:0;font:16px/1.5 Arial,sans-serif;background:#fff;color:#111}
.bar{position:sticky;top:0;background:#fff;height:40px;margin:0}
</style>
<div class="filters"><p style="margin:0;height:30px">筛选</p><div class="bar" id="lost">批量操作</div></div>
<div style="height:1500px">长表格</div>
<div class="wrap"><div class="bar" id="kept">表头</div><div style="height:1500px">表格行</div></div>
<div style="overflow:hidden"><div class="bar" id="held">被裁的吸顶条</div><div style="height:1500px">行</div></div>
<div style="overflow:auto;height:300px"><div class="bar" id="framed">框里的表头</div><div style="height:1500px">行</div></div>`);
  const report = await inspectPage(parseArgs([join(work, "sticky.html"), "--viewports", "800x600", "--out", join(work, "sticky-review")]));
  const away = report.problems.filter((p) => p.startsWith("pinned element scrolls away"));
  expect(away).toHaveLength(2);
  expect(away[0]).toMatch(/^pinned element scrolls away @800x600: div#lost\.bar \(top: 0px\) .* its sticky range ends with div\.filters/);
  expect(away[1]).toMatch(/^pinned element scrolls away @800x600: div#held\.bar .* div has overflow other than visible/);
});

test("in a flow, a focus frame the selected rows' fill covers is no visible focus; a shot of an element is whole under scroll-padding", async ({ page }) => {
  test.setTimeout(90000);
  const rows = [0, 1, 2].map((i) => `<div class="row"><div class="cell"><input type="checkbox" id="c${i}" aria-label="选择第${i + 1}行"></div><div class="cell">第${i + 1}行</div></div>`).join("");
  write("selected.html", `<!doctype html><meta charset="utf-8"><style>
html{scroll-padding-top:150px}
body{margin:0;font:16px/1.5 Arial,sans-serif;background:#fff;color:#111}
#start:focus{outline:2px solid #111}
.row{display:flex}
.row:focus-within{box-shadow:inset 0 0 0 3px #111}
.cell{flex:1;padding:8px}
.row.sel .cell{background:#dddddd}
.row input{outline:none}
#chart{height:500px;position:relative;background:#eeeeee}
#chart p{position:absolute;bottom:0;margin:0;height:40px;width:100%;background:#cc2200;color:#fff}
</style><button id="start">开始</button>${rows}<div style="height:900px"></div><section id="chart"><p>图注</p></section><div style="height:900px"></div>
<script>document.querySelectorAll(".row input").forEach((i) => i.addEventListener("change", () => i.closest(".row").classList.toggle("sel", i.checked)));</script>`);
  write(
    "selected-flow.mjs",
    `export default async ({ page, tabs, shot }) => {
  await page.click("#c0");
  await page.click("#c1");
  await page.focus("#start");
  await tabs("selected");
  await page.evaluate(() => document.getElementById("chart").scrollIntoView({ block: "center" }));
  await shot("chart", { selector: "#chart" });
};`,
  );
  const report = await inspectPage(parseArgs([join(work, "selected.html"), "--viewports", "800x600", "--flow", join(work, "selected-flow.mjs"), "--out", join(work, "selected-review")]));
  // Before anything is selected, the frame shows on every row.
  expect(report.keyboard.stops.filter((s) => s.label.startsWith("选择")).every((s) => s.visibleFocus)).toBe(true);
  const walk = Object.fromEntries(report.flow["800x600"].keyboard.selected.map((s) => [s.label, s]));
  expect(walk["选择第1行"]).toMatchObject({ visibleFocus: false, covered: true });
  expect(walk["选择第2行"]).toMatchObject({ visibleFocus: false, covered: true });
  expect(walk["选择第3行"].visibleFocus).toBe(true);
  expect(report.problems).toContain('no visible focus change in flow @800x600 "selected": input#c0 "选择第1行" (its style changes, but the screen does not: the change is covered, or drawn in the colour behind it)');
  // The element's foot is in the shot, not a blank band where the screen ended.
  const path = report.flow["800x600"].shots[0];
  expect(png(path)).toEqual({ width: 800, height: 500 });
  await page.setContent(`<img src="data:image/png;base64,${readFileSync(path).toString("base64")}">`);
  const foot = await page.evaluate(async () => {
    const img = document.querySelector("img");
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    return [...g.getImageData(790, 495, 1, 1).data.slice(0, 3)];
  });
  expect(foot).toEqual([204, 34, 0]);
});

test("a face asked for first and not there is named, an icon face that has none of the text is not, and a webfont that failed is", async () => {
  test.setTimeout(60000);
  const icons = join(dirname(createRequire(import.meta.url).resolve("playwright-core/package.json")), "lib/vite/traceViewer");
  copyFileSync(join(icons, readdirSync(icons).find((f) => /^codicon.*\.ttf$/.test(f))), join(work, "probe.ttf"));
  write("preferred.html", `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:"Probe Icons";src:url(probe.ttf)}
@font-face{font-family:"Broken Web";src:url(missing-face.woff2)}
html,body{margin:0;background:#fff;color:#111}p{margin:0}
.a{font:20px "No Such Face 19","${SANS}",sans-serif}.b{font:20px "Probe Icons","${SANS}",sans-serif}.c{font:20px "${SANS}","Broken Web",sans-serif}
</style><p class="a">Preferred</p><p class="b">Save &#xEA60;</p><p class="c">中文字</p>`);
  const report = await inspectPage(parseArgs([join(work, "preferred.html"), "--canvas", "400x200", "--out", join(work, "preferred-review")]));
  const notLoaded = report.problems.filter((p) => p.startsWith("font not loaded"));
  expect(notLoaded.some((p) => p.startsWith(`font not loaded: "No Such Face 19" 400 is neither installed nor loaded by the page; text in the stack No Such Face 19 400 rendered with ${SANS}`))).toBe(true);
  expect(notLoaded.some((p) => p.includes('"Broken Web"'))).toBe(true);
  expect(notLoaded.some((p) => p.includes("Probe Icons"))).toBe(false);
  // Latin text in a stack that starts with an icon face is set in the next face, as the stack intends.
  const icon = report.fonts.find((f) => f.stack.includes("Probe Icons"));
  expect(icon.rendered.find((r) => r.name === SANS).role).toBe("later");
});

test("text off the style's colours is held to WCAG next to its strokes; a style colour, a halo, reader-only, disabled and a pinned bar's edge are not", async ({ page }) => {
  test.setTimeout(90000);
  write("contrast-style.md", "```css\n:root {\n  --color-paper: #ffffff;\n  --color-ink: #111111;\n  --color-surface: #eeeeee;\n  --color-disabled: rgba(17, 17, 17, 0.4);\n}\n```\n");
  // Light stripes (white and #ddd), dark stripes (white and #333), a flat grey no token names (the even middle of a
  // blurred field) and a flat style colour.
  write("contrast.html", `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;background:#fff;color:#111;font-family:Arial,sans-serif}
.light,.dark,.blur,.flat{position:absolute;left:0;width:800px;height:100px}
.light{top:0;background:repeating-linear-gradient(90deg,#fff 0 4px,#ddd 4px 8px)}
.dark{top:100px;background:repeating-linear-gradient(90deg,#fff 0 4px,#333 4px 8px)}
.blur{top:200px;background:#6a6a6a}.flat{top:300px;background:#eee}
p,button{position:absolute;margin:0;line-height:1.4}
.light p{color:#767676}.dark p,.dark button{color:#333;font-size:16px}
.sr{width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
</style>
<div class="light"><p style="left:20px;top:10px;font-size:40px">大字过三</p><p style="left:20px;top:70px;font-size:16px">小字不到四点五</p></div>
<div class="dark"><p style="left:20px;top:10px">没有衬底的一行</p>
<p style="left:20px;top:40px;-webkit-text-stroke:6px #fff;paint-order:stroke fill">描边衬底的一行</p>
<p class="sr">只给读屏的说明</p><button disabled style="left:300px;top:10px;background:none;border:0">停用的按钮</button>
<div style="position:absolute;left:300px;top:50px;pointer-events:none"><p style="position:static;color:rgba(17,17,17,0.4)">不接点击的层里的字</p></div></div>
<div class="blur"><p style="left:20px;top:30px;color:#777;font-size:16px">虚化团心上的字</p></div>
<div class="flat"><p style="left:20px;top:20px;color:#bbb;font-size:16px">单色底上的浅字</p></div>`);
  const report = await inspectPage(parseArgs([join(work, "contrast.html"), "--canvas", "800x400", "--style", join(work, "contrast-style.md"), "--out", join(work, "contrast-review")]));
  const low = report.problems.filter((p) => p.startsWith("low contrast"));
  expect(low.map((p) => /"([^"]+)"/.exec(p)[1]).sort()).toEqual(["不接点击的层里的字", "小字不到四点五", "没有衬底的一行", "虚化团心上的字"].sort());
  expect(low.find((p) => p.includes("小字不到四点五"))).toMatch(/\(p\) 3\.\d+:1 against the ground around its strokes, at the worst 5%; WCAG asks 4\.5:1$/);
  expect(report.views[0].contrast).toMatchObject({ read: 5, paired: 2, pinned: 0 });
  // The exported poster is the page as it is: the check put the text back.
  await page.setViewportSize({ width: 800, height: 400 });
  await page.goto(pathToFileURL(join(work, "contrast.html")).href);
  expect((await page.screenshot()).equals(readFileSync(join(work, "contrast.png")))).toBe(true);

  // On a web page each screen is read where it sits: a line a pinned bar has scrolled up against is left alone,
  // a line on a busy band further down is read, with the scroll it was read at.
  write("contrast-web.html", `<!doctype html><meta charset="utf-8"><style>
body{margin:0;height:1300px;position:relative;background:#fff;font:16px/1.4 Arial,sans-serif;color:#444}
header{position:sticky;top:0;height:60px;background:#111;color:#fff}
p{position:absolute;left:20px;margin:0}
.band{position:absolute;top:900px;left:0;width:100%;height:80px;background:repeating-linear-gradient(90deg,#fff 0 4px,#444 4px 8px)}
</style><header>页头</header><p style="top:660px;line-height:1">贴着页头下沿的一行</p><div class="band"></div><p style="top:920px">条纹上的一行</p>`);
  const web = await inspectPage(parseArgs([join(work, "contrast-web.html"), "--viewports", "800x600", "--style", join(work, "contrast-style.md"), "--out", join(work, "contrast-web-review")]));
  const lowWeb = web.problems.filter((p) => p.startsWith("low contrast"));
  expect(lowWeb).toHaveLength(1);
  expect(lowWeb[0]).toMatch(/^low contrast against the ground @800x600: "条纹上的一行" \(p\)/);
  expect(web.views[0].contrast.low[0].scrollY).toBe(600);
  expect(web.views[0].contrast.pinned).toBeGreaterThan(0);
});
