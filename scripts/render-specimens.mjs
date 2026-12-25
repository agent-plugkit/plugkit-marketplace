// Render Musepool template specimens to PNG: npm run build:specimens [-- <template-id>...]
// Specimens are reviewed by eye (validation layer 2) and committed beside each template.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const skill = resolve(root, "plugins/musekit/skills/musepool");
const templates = join(skill, "library/templates");
// 靠模糊、软影和照片说话的风格，减色时开抖动
const SOFT = new Set(["frosted-grid", "veiled-frame", "light-field", "tactile-chassis", "datasheet-ledger"]);
const requested = process.argv.slice(2);
const ids = requested.length
  ? requested
  : readdirSync(templates).filter((name) => name.endsWith(".md")).map((name) => name.slice(0, -3));

const work = mkdtempSync(join(tmpdir(), "musepool-specimen-"));
const browser = await chromium.launch();
try {
  // 减弱动效：加载态停在固定的画面上，重渲不会因为动画相位产生漂移。
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  for (const id of ids) {
    const html = join(work, `${id}.html`);
    execFileSync("python3", [join(skill, "scripts/muse.py"), "specimen", id, "--out", html], { stdio: "inherit" });
    await page.goto(`file://${html}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const missing = await page.evaluate(() =>
      [...new Set([...document.fonts].filter((font) => font.status === "error").map((font) => font.family))]);
    if (missing.length) console.warn(`${id}: fonts failed to load, fallback used: ${missing.join(", ")}`);
    // 样张必须完整呈现每一段文字：任何元素被裁切或撑出页面都视为失败。
    const clipped = await page.evaluate(() => {
      const found = [];
      const pageWidth = document.documentElement.clientWidth;
      // 组件一节在 shadow root 里，一起查。
      const all = (root) => [...root.querySelectorAll('*')].flatMap((el) => [el, ...(el.shadowRoot ? all(el.shadowRoot) : [])]);
      for (const el of all(document.body)) {
        const style = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        if (box.width === 0) continue;
        if (box.right > pageWidth + 1) found.push(`${el.tagName.toLowerCase()}.${el.className} 超出页面 ${Math.round(box.right - pageWidth)}px`);
        if (style.overflow !== 'visible' && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) {
          found.push(`${el.tagName.toLowerCase()}.${el.className} 内容被裁切`);
        }
      }
      return found;
    });
    if (clipped.length) {
      process.exitCode = 1;
      console.error(`${id}: 样张有被裁切或溢出的内容：\n  ${clipped.join('\n  ')}`);
      continue;
    }
    const outPng = join(templates, `${id}.png`);
    await page.screenshot({ path: outPng, fullPage: true });
    try {
      execFileSync(
        "python3",
        [
          "-B",
          "-c",
          `import os, sys
from PIL import Image
p = sys.argv[1]
orig = os.path.getsize(p)
im = Image.open(p)
# 照片的渐变用 FASTOCTREE 会压出色带；MAXCOVERAGE 加 kmeans 留得住，色块也不偏色。
# 长图上直接聚类要十几分钟：在隔行取样的小图上定色板，再把整张图套进去，NEAREST 取样保住色块的原色
im = im.convert("RGB")
small = im.resize((im.width // 4, im.height // 4), Image.NEAREST)
if sys.argv[2] == "soft":
    # 满页是模糊和软影：开抖动才没有一圈圈色带；用得最多的 40 种平色原样留进色板，底面和字不起噪点
    flat = [c for _, c in sorted(small.getcolors(1 << 24), reverse=True)[:40]]
    n = 256 - len(flat)
    rest = small.quantize(colors=n, method=Image.Quantize.MAXCOVERAGE, kmeans=3, dither=Image.Dither.NONE).getpalette()[:3 * n]
    palette = Image.new("P", (1, 1))
    palette.putpalette([v for c in flat for v in c] + rest)
    q = im.quantize(palette=palette, dither=Image.Dither.FLOYDSTEINBERG)
else:
    palette = small.quantize(colors=256, method=Image.Quantize.MAXCOVERAGE, kmeans=3, dither=Image.Dither.NONE)
    q = im.quantize(palette=palette, dither=Image.Dither.NONE)
tmp = p + ".opt.png"
q.save(tmp, format="PNG", optimize=True)
if os.path.getsize(tmp) < orig * 0.85:
    os.replace(tmp, p)
else:
    os.remove(tmp)`,
          outPng,
          SOFT.has(id) ? "soft" : "flat",
        ],
        { stdio: "ignore" },
      );
    } catch {}
    console.log(`Rendered ${id}.png`);
  }
} finally {
  await browser.close();
  rmSync(work, { recursive: true, force: true });
}
