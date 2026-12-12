#!/usr/bin/env node
// 组件去色对照：几个风格的组件样张逐个区块去色、去阴影后截图，拼成一行一个组件、一列一个风格的对照图。
// 用法（在仓库根目录运行），对照图写成 <输出目录>/components.png：
//   node docs/musekit/compare-components.mjs <输出目录> <id>[/<变体>][@light|@dark] ...
// 第一个是正在精修的风格，最左边的「零号」列用它的 token 画基准片段（通用画法），看它自己的画法比只换 token 多了什么。
// 例：node docs/musekit/compare-components.mjs out/components neo-swiss@light neo-swiss@dark mono-print frosted-grid
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const [outArg, ...specs] = process.argv.slice(2);
if (!outArg || !specs.length) {
  console.error("用法：node docs/musekit/compare-components.mjs <输出目录> <id>[/<变体>][@light|@dark] ...");
  process.exit(1);
}
const out = resolve(outArg);
mkdirSync(out, { recursive: true });
const muse = resolve("plugins/musekit/skills/musepool/scripts/muse.py");

const columns = specs.map((spec) => {
  const match = /^([a-z0-9-]+)(?:\/([a-z0-9+-]+))?(?:@(light|dark))?$/.exec(spec);
  if (!match) throw new Error(`参数应为 <id>[/<变体>][@light|@dark]：${spec}`);
  const [, id, variant, scheme] = match;
  return { label: spec, id, args: [...(variant ? ["--variant", variant] : []), ...(scheme ? ["--scheme", scheme] : [])] };
});
columns.unshift({ ...columns[0], label: `零号（${columns[0].label} 的 token）`, baseline: true });

const browser = await chromium.launch();
const cells = [];
let names = [];
try {
  for (const [index, column] of columns.entries()) {
    const html = join(out, `${String(index).padStart(2, "0")}.html`);
    execFileSync("python3", ["-B", muse, "specimen", column.id, ...column.args, ...(column.baseline ? ["--baseline"] : []), "--out", html]);
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(pathToFileURL(html).href, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    // 组件在 shadow root 里，去阴影的样式要放进去；去色加在整页上。
    const found = await page.evaluate(() => {
      const host = document.querySelector(".components");
      if (!host) return null;
      const style = document.createElement("style");
      style.textContent = "*,*::before,*::after{box-shadow:none!important;text-shadow:none!important;animation:none!important;transition:none!important}";
      host.shadowRoot.append(style);
      document.documentElement.style.filter = "grayscale(1)";
      return [...host.shadowRoot.querySelectorAll("[data-component]")].map((block) => block.dataset.component);
    });
    if (!found) {
      console.warn(`${column.label}：还没有组件样张，跳过`);
      await page.close();
      continue;
    }
    names = names.length ? names : found;
    for (const [row, name] of found.entries()) {
      const png = `${String(index).padStart(2, "0")}-${String(row + 1).padStart(2, "0")}.png`;
      await page.locator(`[data-component="${name}"]`).screenshot({ path: join(out, png) });
      cells.push({ column: index, name, png });
    }
    await page.close();
    console.log(`${column.label}：${found.length} 个区块`);
  }

  // 每格按 440px 显示，对照图用 2 倍像素截，区块的细节不丢。
  const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const shown = columns.map((column, index) => ({ ...column, index })).filter((column) => cells.some((cell) => cell.column === column.index));
  const head = `<tr><th></th>${shown.map((c) => `<th>${escape(c.label)}</th>`).join("")}</tr>`;
  const rows = names.map((name) => `<tr><th>${escape(name)}</th>${shown.map((c) => {
    const cell = cells.find((item) => item.column === c.index && item.name === name);
    return `<td>${cell ? `<img src="${cell.png}">` : ""}</td>`;
  }).join("")}</tr>`).join("");
  const sheet = join(out, "sheet.html");
  writeFileSync(sheet, `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#fff;font:600 14px/1.4 system-ui,sans-serif}table{border-collapse:collapse}th,td{padding:12px;vertical-align:top;text-align:left;border-bottom:1px solid #ccc}tbody th{width:120px}img{display:block;width:440px}</style><h2>组件 · 灰度，去阴影</h2><table><thead>${head}</thead><tbody>${rows}</tbody></table>`);
  const page = await browser.newPage({ viewport: { width: 200 + 464 * shown.length, height: 800 }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(sheet).href, { waitUntil: "load" });
  await page.screenshot({ path: join(out, "components.png"), fullPage: true });
  console.log(`对照图：${join(out, "components.png")}`);
} finally {
  await browser.close();
}
