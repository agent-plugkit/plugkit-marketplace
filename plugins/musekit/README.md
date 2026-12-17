# Musekit

设计风格库与按场景制作成品的工作流插件：把**风格定义（`musepool` / `style-builder`）**与**媒介制作（6 个场景 Workflow）**分成两层，中间通过单一解析产物 `style.md` 解耦。风格库内置 11 套已验收（`verified`）风格，涵盖新瑞士国际主义、日式留白、编辑衬线、新粗野主义、双色印版、报纸大版、雾面网格、隔纱、光场，以及面向高密度工作台与技术架构的 Light / Dark 双主题风格精密机身（`tactile-chassis`）与规格图册（`datasheet-ledger`）。

## 包含的 Skill

| Skill | 适用场景 |
| --- | --- |
| `musepool` | 设计风格与灵感库：按场景检索风格 Template、组合 Seed，或将用户品牌规范整理为同形 `style.md` |
| `style-builder` | 新增长期复用的风格 Template：从零创建或从既有网站、代码库、设计系统提取 |
| `web-design` | 设计并实现网站、落地页与高密度 Web App / SaaS 界面，并在浏览器评审 |
| `graphic-design` | 制作海报、封面、社媒图等单页平面作品 |
| `slides-design` | 制作演示文稿，交付可翻页的 HTML、矢量 PDF 与逐页 PNG |
| `diagram-design` | 把 Mermaid 或关系说明做成内置离线布局编辑器与 PNG 导出的可编辑图解 |
| `data-figure` | 用标准绘图库制作准确的数据图与学术出版结果图 |
| `article-illustration` | 为整篇 Markdown 文章编排配图，确认后委托各场景 Skill 制作并无损写入副本 |

## 运行环境要求

- **检索与解析风格（`musepool`）、封装离线图解（`diagram-design`）**：仅需 Python 3 标准库，零第三方依赖。
- **浏览器机检、海报/图解 PNG 与幻灯片 PDF 导出**：需要 Node.js 20+ 与 Playwright + Chromium。检查脚本会优先从当前工作目录解析 `playwright`，未安装时自动回退至用户级共享缓存目录（`${XDG_CACHE_HOME:-$HOME/.cache}/musekit`，可通过 `MUSEKIT_CACHE_DIR` 覆盖），避免污染非 Node 项目目录。

一次性配置共享缓存（推荐）：

```bash
mkdir -p "${XDG_CACHE_HOME:-$HOME/.cache}/musekit" && (cd "${XDG_CACHE_HOME:-$HOME/.cache}/musekit" && ([ -f package.json ] || npm init -y >/dev/null) && npm install --no-save playwright && npx playwright install chromium)
```

## 字体与网络受限环境

- `musepool` 登记的开源字体同时提供官方链接与 jsDelivr `@fontsource` 镜像地址，均输出在解析后的 `style.md`「字体」一节中。
- 在 Google Fonts 不可达或加载较慢的网络环境下，可直接改用 `style.md` 中列出的镜像地址，或在解析时传入 `--font-source mirror`。
