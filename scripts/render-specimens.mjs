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
const requested = process.argv.slice(2);
const ids = requested.length
  ? requested
  : readdirSync(templates).filter((name) => name.endsWith(".md")).map((name) => name.slice(0, -3));

const work = mkdtempSync(join(tmpdir(), "musepool-specimen-"));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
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
q = im.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
tmp = p + ".opt.png"
q.save(tmp, format="PNG", optimize=True)
if os.path.getsize(tmp) < orig * 0.85:
    os.replace(tmp, p)
else:
    os.remove(tmp)`,
          outPng,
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
