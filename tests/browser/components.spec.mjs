import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const muse = resolve("plugins/musekit/skills/musepool/scripts/muse.py");
const templates = readdirSync(resolve("plugins/musekit/skills/musepool/library/templates"))
  .filter((name) => name.endsWith(".md"))
  .map((name) => name.slice(0, -3));

let work;
test.beforeAll(() => {
  work = mkdtempSync(join(tmpdir(), "musekit-components-e2e-"));
});
test.afterAll(() => rmSync(work, { recursive: true, force: true }));

// The baseline is the skeleton every style copies and the zero column of the grayscale comparison,
// so it has to hold up under every library style's tokens: all twelve blocks drawn, nothing clipped or spilling.
for (const id of templates) {
  test(`the baseline components hold up in ${id}'s tokens`, async ({ page }) => {
    const html = join(work, `${id}.html`);
    execFileSync("python3", ["-B", muse, "specimen", id, "--baseline", "--out", html]);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(pathToFileURL(html).href, { waitUntil: "load" });
    const report = await page.evaluate(() => {
      const root = document.querySelector(".components").shadowRoot;
      const width = document.documentElement.clientWidth;
      const problems = [];
      for (const el of root.querySelectorAll("*")) {
        const box = el.getBoundingClientRect();
        if (box.width === 0) continue;
        if (box.right > width + 1) problems.push(`${el.tagName} ${el.className} spills ${Math.round(box.right - width)}px`);
        const style = getComputedStyle(el);
        if (style.overflow !== "visible" && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) {
          problems.push(`${el.tagName} ${el.className} is clipped`);
        }
      }
      // A block that spills past its own 880px column would overlap the next style in the comparison sheet.
      for (const block of root.querySelectorAll("[data-component]")) {
        if (block.scrollWidth > block.clientWidth + 1) problems.push(`${block.dataset.component} is wider than its column`);
      }
      return { blocks: [...root.querySelectorAll("[data-component]")].map((b) => b.dataset.component), problems };
    });
    expect(report.blocks).toEqual(["按钮", "输入框", "选择控件", "分段控件与标签页", "导航", "表格行", "徽标与状态标签", "提示", "弹层", "面板与卡片", "加载与空状态", "操作结果"]);
    expect(report.problems).toEqual([]);
  });
}
