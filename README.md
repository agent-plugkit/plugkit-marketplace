# Agent Plugkit Marketplace

The official plugin marketplace maintained by the Agent Plugkit organization.

| | 插件 | 用途 |
| --- | --- | --- |
| <img src="plugins/musekit/assets/icon.svg" width="40" height="40" alt=""> | [Musekit](#musekit-设计工具箱) | 设计风格库，以及网页、平面、演示文稿、图解、数据图和文章配图工作流 |
| <img src="plugins/agent-wake/assets/icon.svg" width="40" height="40" alt=""> | [Agent Wake](#agent-wake-长任务叫醒) | Claude Code / Codex 长任务结束后经 webhook 叫醒 Bot |
| <img src="plugins/zshkit/assets/icon.svg" width="40" height="40" alt=""> | [Zshkit](#zshkit-zsh-配置与补全工具箱) | Zsh 补全栈搭建与迁移、配置体检、密钥分离 |
| <img src="plugins/plugkit/assets/icon.svg" width="40" height="40" alt=""> | [Plugkit](plugins/plugkit/skills/setup/SKILL.md) | 用 agent-plugkit 搭建和维护插件 marketplace |

## Musekit 设计工具箱

Musekit 把「风格」和「场景制作」分成两层：

- **风格库**由 `musepool` 管理：Seed 是按设计元素分类的可复用单元（配色、字体、网格、间距、形态、手法等），Template 是由 Seed 组合而成的风格（含新瑞士国际主义、日式留白、编辑衬线、新粗野主义、双色印版、报纸大版、雾面网格、隔纱、光场、精密机身、规格图册 11 种风格；其中新瑞士国际主义、雾面网格、光场、精密机身、规格图册支持 Light/Dark 双主题），写明精神、文法、各场景适配与常见误用；17 个真实作品的拆解记录作为范例（14 个来自 0.x 的 seed，3 个随报纸大版新增）。musepool 按场景检索或组合风格，并解析成一份 `style.md`。
- **场景工作流**负责制作：先写场景 Brief，再从 musepool 取 `style.md`，选结构原型、用风格文法排版，制作后按共享的评审循环检查。用户的品牌规范或既有设计系统会被整理成同形的风格。

| Skill | 用途 |
| --- | --- |
| `musepool` | 设计风格与灵感库：按场景检索 Template、组合 Seed、解析 `style.md` |
| `style-builder` | 新增一套可长期复用的风格：从零创建，或从已有网站、代码库、设计系统中提取 |
| `web-design` | 设计并实现网站、落地页与 Web App 界面，在浏览器评审 |
| `graphic-design` | 制作海报、封面和社媒图等单页平面作品 |
| `slides-design` | 制作演示文稿，交付可翻页的 HTML、PDF 和逐页 PNG |
| `diagram-design` | 从 Mermaid 或关系说明制作精美图解，共用测量与连线代码，成品内置离线布局编辑和 PNG 导出 |
| `data-figure` | 把数据做成准确、好看的数据图，学术出版图另守统计与出版规范 |
| `article-illustration` | 为一整篇文章编排配图，确认后交给图解、平面或数据图 Skill，并把 PNG 插入不改原文的副本 |

`article-illustration` 只编排整篇文章，不替代单张图的场景 Skill，也不做公众号排版。字体只登记可合法获得的开源字体；版权字体作为风格原型登记，并给出开源替代。

每个 Workflow 都附制作示例，记录一次完整制作从 Brief 到评审的判断过程，并附可编辑源文件：[官网首页](plugins/musekit/skills/web-design/references/examples.md)和[活动海报](plugins/musekit/skills/graphic-design/references/examples.md)各五种风格，[演示文稿](plugins/musekit/skills/slides-design/references/examples.md)、[图解](plugins/musekit/skills/diagram-design/references/examples.md)、[数据图](plugins/musekit/skills/data-figure/references/examples.md)和[文章配图](plugins/musekit/skills/article-illustration/references/examples.md)各有对应示例。图解另有六种图型的[接入示例](plugins/musekit/skills/diagram-design/references/integration.md)。

Musekit `0.3.0` 的图解成品支持节点查找与直接关系定位，内置按错误和提示分组的布局诊断。点击“编辑布局”可调整模块、分组、连线与标签，按编号定位或删除折点；属性区与对象列表独立滚动，窄窗口使用底部双栏。保存新 HTML 后可离线继续编辑，使用者直接在桌面 Chrome 或 Edge 打开文件。[布局编辑说明](plugins/musekit/skills/diagram-design/references/editor.md)包含保存和 PNG 导出操作。

制作端按[接入协议](plugins/musekit/skills/diagram-design/references/protocol.md)标记作品，再用随 Skill 分发的 Python 封装脚本内嵌运行资源。Musekit `0.5.0` 起，新模板默认让相对模块的连线成直线并分散其余端点，首次打开时整理构图：对齐直线关系，统一同类节点尺寸与链上间距，居中分叉与汇合；旧图缺省配置保持原行为；[验证后交付](plugins/musekit/skills/diagram-design/references/html.md#验证后交付)可先封装、检查并保存证据，通过后再替换成品，严格模式还会阻止带提示的交付。

### 从 0.x 迁移到 1.0

Musekit `1.0.0` 重做了风格层：`ui-design` 改名为 `web-design`；musepool 的 `muse_local.py` 与 `ui`/`graphic`/`information` 分类、Markdown seed 简报不再提供，改用 `scripts/muse.py` 的 `search/show/resolve/compose/check` 与 `style.md`。原 29 个 seed 里仍有参考价值的 14 个作为范例保留在 `library/precedents/`（id 改为小写），`muse.py show <id>` 可以查看。不提供旧名称和旧命令的兼容别名。

0.6.x 起 musepool 内置的 Muspro Seeds 快照、`seeds.lock` 与 `npm run sync:seeds`、`muse_local.py` 的中文检索与 `MUSEPOOL_SEEDS_DIR` 在 1.0 中都不再提供；风格库改由插件自己维护，仍有参考价值的 seed 转为范例，并带上了 0.6.x 对它们做的配色修正与去标识化。

### 从旧设计插件迁移

Musekit `0.1.0` 整体替换 `musepool`、`design-compile` 和 `mermaid-render` 三个插件。安装新插件后使用上面的 Skill 名称；旧的已安装副本不会由仓库变更自动迁移，请在所用客户端移除或停用旧副本，避免重复触发。

`musepool-export` 已合并到 `musepool` 的 Markdown seed 简报；旧 JSON reference bundle、编译 manifest 和 `design-compile` 状态契约不再提供。已有材料可提取为普通设计参考，不需要转换器。`render` 的图解制作入口改为 `diagram-design`。1.0 起图解不再提供整图生图，插画式表达交给 `graphic-design`。

## agent-wake 长任务叫醒

agent-wake 在后台运行 `claude -p` 或 `codex exec` 长任务，任务结束（完成、失败或中断）时经 webhook 叫醒发起任务的 Bot；状态落盘在 `~/.agent-wake/`，通知丢失时可用 `pending` 补查。支持 Linux 与 macOS（Node.js 20+），不改动 Claude 或 Codex 的全局配置。Bot 侧按 tag 取源码安装，不经下文的 `agent-plugkit install`。安装、启动与醒来规程见 [agent-wake Skill](plugins/agent-wake/skills/agent-wake/SKILL.md)。

## Zshkit Zsh 配置与补全工具箱

Zshkit 提供面向 macOS / Linux 的无框架 Zsh 现代化配置方法论与本地诊断工具（Node.js 20+ 零外部依赖）：

| Skill | 用途 |
| --- | --- |
| `zsh-modern-completion` | 按严格顺序迁移/搭建 `fzf-tab + carapace + zsh-autosuggestions + 语法高亮` 补全栈，无现代 Prompt 时交互式推荐安装 Starship，支持 Oh My Zsh 存量环境的兼容接入或平滑迁移（保留逃生舱），并为 Carapace 未内置的本地 CLI 生成与实测自定义 YAML 补全规范 |
| `zsh-audit` | 体检并重构 `~/.zshrc` / `~/.zprofile`（重复 `compinit`、OMZ 插件顺序冲突、失效补全、无守卫 `source`、`PATH` 漂移、Homebrew LLVM 全局污染与启动耗时），并通过零回显脚本将明文 API-KEY 抽离至 `0600` 权限的 `~/.config/shell/secrets.zsh` |

安装示例（Claude Code / Codex）：

```bash
# Claude Code
npx agent-plugkit install agent-plugkit/plugkit-marketplace --agent claude --plugin zshkit

# Codex
npx agent-plugkit install agent-plugkit/plugkit-marketplace --agent codex --plugin zshkit
```

## Install

You need Node.js 20+ (for `npx`) and the agent's own CLI on `PATH`. One command registers this
marketplace and installs Musekit through that CLI:

### Claude Code

```bash
npx agent-plugkit install agent-plugkit/plugkit-marketplace --agent claude --plugin musekit
```

This runs `claude plugin marketplace add agent-plugkit/plugkit-marketplace` followed by
`claude plugin install musekit@agent-plugkit`; you can run those two commands yourself instead.
Start a new Claude Code session afterwards so the skills are loaded.

### Codex

Needs Codex 0.146.0 or later, the first version that reads standard Agent Plugins manifests.

```bash
npx agent-plugkit install agent-plugkit/plugkit-marketplace --agent codex --plugin musekit
```

This runs `codex plugin marketplace add agent-plugkit/plugkit-marketplace` followed by
`codex plugin add musekit@agent-plugkit`. Start a new Codex session afterwards. To export PNG
diagrams from inside Codex's default sandbox, see [Troubleshooting](#chromium-is-killed-inside-codex).

### Cursor

The marketplace ships `.cursor-plugin/marketplace.json`, but Cursor has no CLI for registering it.
A Cursor Team/Enterprise administrator imports it in the Dashboard: Plugins → Add Marketplace →
Import from Repo → `agent-plugkit/plugkit-marketplace`. `agent-plugkit` cannot automate this step.

### Other clients

`--agent grok`, `--agent copilot` and `--agent vscode` (or `--all`) register the marketplace; install
Musekit from that client afterwards. If an agent CLI is missing, the command reports `[缺少 CLI]`
with an install hint and exits non-zero.

### Try it

Ask the agent, from the directory where the result should be saved:

```text
用 Musekit 的 diagram-design，把这个流程做成一张图解，保存到当前目录：flowchart LR; A[写文章]-->B[配图]-->C[发布]
```

(“Use Musekit's diagram-design to turn this flow into a diagram and save it to the current
directory.”) The result is a self-contained `.html` with a built-in layout editor plus a `.png`.

## Runtime requirements

| Task | Needs |
| --- | --- |
| Open or edit a delivered diagram `.html` | A desktop Chrome or Edge; nothing to install |
| Package diagrams (`diagram-design`), search and resolve styles (`musepool`) | Python 3 |
| Export diagram PNGs and run the browser checks | Node.js 20+, Playwright (in the working directory or shared `~/.cache/musekit`), and a Chromium browser |
| Other skills | The agent's own tools; a browser when the agent previews pages |

Install the PNG / browser-check dependencies once in the user-level shared cache (keeps non-Node working directories clean; scripts still prefer project-local Playwright when present):

```bash
mkdir -p "${XDG_CACHE_HOME:-$HOME/.cache}/musekit" && (cd "${XDG_CACHE_HOME:-$HOME/.cache}/musekit" && ([ -f package.json ] || npm init -y >/dev/null) && npm install --no-save playwright && npx playwright install chromium)
```

The `npm init -y` step only runs when the directory has no `package.json`: npm 9 refuses to install
there (`Tracker "idealTree" already exists`). You can also override the shared cache path via
`MUSEKIT_CACHE_DIR` or install Playwright directly in your working directory.

On a fresh Linux machine, `npx playwright install --with-deps chromium` also installs the system
libraries Chromium needs (requires sudo). When these are missing, the diagram is still delivered as
HTML and the command prints the exact fix.

## Troubleshooting

### `PNG not exported: ... Playwright is not installed`

Run the one-time shared cache setup (or install in the working directory), then ask the agent to export again:
`mkdir -p "${XDG_CACHE_HOME:-$HOME/.cache}/musekit" && (cd "${XDG_CACHE_HOME:-$HOME/.cache}/musekit" && ([ -f package.json ] || npm init -y >/dev/null) && npm install --no-save playwright && npx playwright install chromium)`.

### `PNG not exported: ... its browser has not been downloaded`

Run `npx playwright install chromium`, or use an installed Google Chrome with `--browser chrome`.
If the export used `--browser chrome` or `--browser msedge`, the message names that browser instead:
install it with `npx playwright install chrome` (or `msedge`), or install Chromium and export again
with `--browser chromium`.

### `PNG not exported: ... missing libraries the browser needs to start`

Linux reported `Host system is missing dependencies to run browsers` or
`error while loading shared libraries`. Run `npx playwright install --with-deps chromium` (needs
sudo), then export again.

When the requested HTML already exists, the unverified HTML is written to the first free
`<name>.unverified.html`, `<name>.unverified-2.html`, … next to it; existing files are never
replaced.

### Chromium is killed inside Codex

Symptom: the browser exits immediately with `setsockopt: Operation not permitted` or
`shutdown: Operation not permitted` (`Target page, context or browser has been closed`, SIGTRAP).
Codex's default `workspace-write` sandbox turns off network access, and on Linux it does that with a
seccomp filter that also blocks the socket calls Chromium makes for its crash handler and process
IPC at startup. Browser flags cannot work around it. Allow network access in the sandbox instead:

```bash
codex -c sandbox_workspace_write.network_access=true
# non-interactive:
codex exec -s workspace-write -c sandbox_workspace_write.network_access=true "..."
```

or make it permanent in `~/.codex/config.toml`:

```toml
[sandbox_workspace_write]
network_access = true
```

This also lets other commands the agent runs reach the network. If you prefer to keep it off, keep
the delivered HTML and run the PNG export command yourself outside Codex. Verified with Codex CLI
0.162.1 on Linux.

## Contents

Each directory under `plugins/` is a standard [Agent Plugins](https://agent-plugins.org/specification)
package, listed in `marketplace.yaml`. The client indexes (`.claude-plugin/marketplace.json` and the
others like it) are generated from them and must not be edited by hand.

## Development

```bash
npm ci
npx playwright install chromium
npm run check
```

`npm run check` checks the bundled diagram runtime and examples, regenerates the marketplace
indexes, validates the plugins, and runs geometry, packaging and browser tests. It also checks
that public content contains no internal planning or machine-local material. Browser evidence and
downloads go to the system temporary directory. After changing diagram runtime sources or example
artwork in `references/examples/source/`, run `npm run build:diagram` before the check. The
development dependencies above are only for this repository; what plugin users need is listed under
[Runtime requirements](#runtime-requirements).

The Plugkit skills use `npx agent-plugkit` so a local dev dependency works without a global CLI
install.

## Releases

After a plugin version change is merged into `main`, tag the merge commit as
`<plugin>-v<version>` (for example `musekit-v0.6.4`) and create a GitHub Release for that tag.

## License

MIT
