// Render Musepool template specimens to WebP: npm run build:specimens [-- <template-id>...]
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
// 需要 Pillow。平色为主的样张减到 256 色再无损最省；照片和软影多的有损最省，减色还会出色带，所以无损要小一成以上才用
const ENCODE = `
import io, sys
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGB")
# WebP 每边最多 16383 像素，更长的样张等比缩小到放得下
if im.height > 16383:
    im = im.resize((round(im.width * 16383 / im.height), 16383), Image.LANCZOS)
def webp(image, **options):
    out = io.BytesIO()
    image.save(out, "WEBP", method=6, **options)
    return out.getvalue()
# 长图上直接聚类要十几分钟：在隔行取样的小图上定色板，NEAREST 取样保住色块的原色
small = im.resize((im.width // 4, im.height // 4), Image.NEAREST)
palette = small.quantize(colors=256, method=Image.Quantize.MAXCOVERAGE, kmeans=3, dither=Image.Dither.NONE)
flat = im.quantize(palette=palette, dither=Image.Dither.NONE).convert("RGB")
lossy = webp(im, quality=82, use_sharp_yuv=True)
lossless = webp(flat, lossless=True, quality=100)
open(sys.argv[2], "wb").write(lossless if len(lossless) < len(lossy) * 0.9 else lossy)
`;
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
    const shot = join(work, `${id}.png`);
    await page.screenshot({ path: shot, fullPage: true });
    execFileSync("python3", ["-B", "-c", ENCODE, shot, join(templates, `${id}.webp`)], { stdio: "inherit" });
    console.log(`Rendered ${id}.webp`);
  }
} finally {
  await browser.close();
  rmSync(work, { recursive: true, force: true });
}
