---
name: zsh-modern-completion
description: "迁移或配置现代化 Zsh 补全栈（fzf-tab + carapace + zsh-autosuggestions + 语法高亮），可选补装 Starship Prompt，支持 Oh My Zsh 存量环境的兼容接入或平滑迁移至无框架轻量栈，并为 Carapace 未内置的本地 CLI 生成与实测 YAML 补全规范。用于迁移旧补全钩子（Kiro/CodeWhisperer 等）、改造或脱离 Oh My Zsh、搭建低延迟 Zsh 补全，或为任意本地 CLI 补充 Carapace 补全。"
---

# zsh-modern-completion

将任意现有 Zsh 环境安全升级为低延迟补全栈（`fzf-tab + carapace + zsh-autosuggestions + 语法高亮`），按现场状态处理 Prompt（无现代 Prompt 时交互式推荐安装 Starship）与 Oh My Zsh（兼容保留或平滑迁移至无框架），并可为 Carapace 未内置的本地 CLI 生成自定义 YAML 补全规范。

按场景读取对应参考（仅加载命中分支）：
- 补全栈加载顺序、Starship 可选安装与跨平台路径 → [`references/completion-stack.md`](references/completion-stack.md)
- 检测到 Oh My Zsh（兼容接入、资产盘点、平滑迁移与逃生舱回滚）→ [`references/omz-migration.md`](references/omz-migration.md)
- 为未内置 CLI 生成 Carapace 补全规范 → [`references/carapace-spec.md`](references/carapace-spec.md)

## 安全与零回显护栏

- 严禁在对话、日志或 `diff` 输出中回显明文 API Key / Token / Secret。
- 勘察阶段若 `zsh-audit` 脚本可用，先运行只读 `scan` 检测是否存在明文密钥；若待改动文件含明文密钥，先建议通过 `zsh-audit` 零回显抽离，或在展示变更时仅输出经脱敏过滤的差异片段（绝不把相邻密钥上下文直接贴进对话）。
- 任何手工备份均在 `umask 077` 下创建（`0600` 权限），避免以宽权限复制含敏感信息的配置。

---

## 分支 A：补全栈迁移、Prompt 选择与框架处理

### 1. 备份与现场勘察

1. 任何修改前，为待改动文件创建 `0600` 权限的时间戳备份：
   ```bash
   ts=$(date +%Y%m%d%H%M%S)
   (umask 077 && cp ~/.zshrc ~/.zshrc.bak."$ts")
   ```
   （若需修改 `~/.zprofile`，同样在 `umask 077` 下备份；若目标文件为软链，记录其真实指向路径以保留软链。）
2. 优先运行只读体检 `node <zsh-audit-dir>/scripts/zsh-audit.mjs scan --format json`（若可用）并核对 `~/.zshrc`、`~/.zprofile`、`~/.zshenv`，确认以下 4 类现场状态：
   - **架构模式**：是否加载了 Oh My Zsh（`$ZSH/oh-my-zsh.sh`）或其他重型框架；若检测到 OMZ，盘点 `ZSH_THEME`、`plugins=(...)`、`${ZSH_CUSTOM:-~/.oh-my-zsh/custom}/*.zsh` 并实测基线冷启动耗时 `TERM=xterm-256color /usr/bin/time -p zsh -i -l -c exit`。
   - **Prompt 状态**：已有现代 Prompt（Starship / Powerlevel10k / Pure / OMZ 主题）还是原生 Zsh Prompt。
   - **旧补全与冲突点**：待清理的旧补全钩子（Kiro CLI / CodeWhisperer 等）、全部 `compinit` 调用及 `fpath` 追加（特别排查末尾第三方安装器的二次 `compinit`）。
   - **依赖现状**：`fzf`、`carapace`、`zsh-autosuggestions`、语法高亮插件、`~/.zsh/fzf-tab` 及 `starship`。

完成判据：已产出 `0600` 备份路径，并明确架构模式（无框架 / 已有 OMZ）、Prompt 状态、缺失依赖与待清理项。

### 2. 交互式决策（仅在存在真实分支时询问）

- **场景 1 · 无框架且无任何现代 Prompt**（既无 Starship 也无 p10k / Pure / OMZ）：
  向用户确认是否顺手安装现代 Prompt（不将 OMZ 作为无框架新用户的推荐选项）：
  1. **（推荐）安装 Starship**：无框架耦合、版本感知静态缓存加载（~5 ms），并提醒配置 Nerd Font 显示图标。
  2. **保持现有原生 Prompt**：仅配置补全栈。
  （仅当用户主动明确提出想装 OMZ 时，说明其接管 `compinit` 与启动开销的权衡后再按 [`references/omz-migration.md`](references/omz-migration.md) 处理。）
- **场景 2 · 无框架且已有 Starship / p10k / Pure**：直接保留现有 Prompt，不打扰询问。
- **场景 3 · 检测到已有 Oh My Zsh**：先向用户展示实测冷启动耗时与已启用的 `plugins=(...)` / `ZSH_THEME` / `$ZSH_CUSTOM` 盘点结果，让用户二选一（按数据动态标出推荐项：若实测冷启动 `> 200 ms` 或启用了多个已被 Carapace 覆盖的补全插件，默认推荐模式 B2；否则默认推荐模式 B1）：
  1. **模式 B1 · 保留 OMZ 兼容接入**：保留原有 OMZ 生态，按兼容顺序安全接入 `carapace + fzf-tab`。
  2. **模式 B2 · 平滑迁移至无框架轻量栈 + Starship**：按 [`references/omz-migration.md`](references/omz-migration.md) 映射插件与补齐 `lib/` 手感，停用 OMZ 加载并**保留 `~/.oh-my-zsh` 作为回滚逃生舱**。

完成判据：所有需要用户取舍的分支已明确确认（无需额外确认的场景直接进入下一步）。

### 3. 清理旧钩子与安装缺失依赖

1. 仅移除已确认清理的旧补全钩子，保留用户所有其他环境变量与工具链（移除前确认 `$HOME/.local/bin` 等有效路径已在别处保留）。
2. 按平台包管理器安装缺失包（macOS/Linux Homebrew 用 `brew install fzf carapace zsh-autosuggestions`；用户选择安装 Starship 时一并安装 `starship`；跳过已有包）。
3. 若 `~/.zsh/fzf-tab` 不存在（且非采用 OMZ 插件目录方式），克隆：`git clone https://github.com/Aloxaf/fzf-tab ~/.zsh/fzf-tab`。

完成判据：`command -v fzf carapace`（及用户选装的 `starship`）可解析，且 `fzf-tab.plugin.zsh` 与 `zsh-autosuggestions.zsh` 均存在。

### 4. 按模式更新 `~/.zshrc`

- **模式 A（无框架）**与 **模式 B2（OMZ 平滑迁移后）**：
  - 模式 B2 先按 [`references/omz-migration.md`](references/omz-migration.md) 补齐基础手感集（历史、上下键搜索、`AUTO_CD`、大小写不敏感匹配）并落地用户确认保留的 alias / `$ZSH_CUSTOM` 脚本，**绝不执行 `rm -rf ~/.oh-my-zsh`**。
  - 将全部 `fpath=(... $fpath)` 收拢至唯一一次 `compinit` 之前，按 [`references/completion-stack.md`](references/completion-stack.md) 的严格顺序写入：
    1. 全部 `fpath` 追加
    2. 单次 `compinit`（推荐 24 小时缓存 `compinit -C`，消除任何二次 `compinit`）
    3. 第三方静态补全脚本（如 `google-cloud-sdk/completion.zsh.inc`、`.dart-cli-completion/zsh-config.zsh`）
    4. `carapace`（`CARAPACE_BRIDGES` + `zstyle ':completion:*:descriptions' format '[%d]'` + `source <(carapace _carapace)`）
    5. `fzf-tab`（`source ~/.zsh/fzf-tab/fzf-tab.plugin.zsh` + `zstyle ':fzf-tab:*' fzf-flags ...`）
    6. `zsh-autosuggestions`（复用 `${HOMEBREW_PREFIX:-$(brew --prefix)}` 或 Linux 包路径）
    7. 语法高亮插件（若已安装/配置，必须位于 `zsh-autosuggestions` 之后）
    8. Prompt 初始化（保留原有，或按模板写入 Starship 版本感知静态缓存）
- **模式 B1（已有 OMZ 兼容接入）**：
  - 严格按 [`references/omz-migration.md`](references/omz-migration.md) 的模式 B1 规范写入：复用 `oh-my-zsh.sh` 内置 `compinit`（不重复调用 `compinit`），并将 `fzf-tab` 排在 `zsh-autosuggestions` 与语法高亮之前。

完成判据：`~/.zshrc` 中仅存在 1 处逻辑 `compinit`（OMZ 兼容模式下由 `oh-my-zsh.sh` 承担），且 `fzf-tab` / `carapace` / `autosuggestions` / 语法高亮 / Prompt 顺序严格合规。

---

## 分支 B：为未内置 CLI 生成 Carapace Spec

### 1. 核验内置状态与采集本地帮助

1. 解析 `carapace --list` 顶层 JSON 键精确判断是否已内置（不直接 `grep` 整段 JSON，避免命中元数据键如 `name`/`group`/`bridge`）：
   ```bash
   carapace --list | node -e 'const d = JSON.parse(require("fs").readFileSync(0, "utf8")); console.log(Object.hasOwn(d, process.argv[1]) ? "BUILTIN" : "NOT_BUILTIN")' "<cli>"
   ```
   若返回 `BUILTIN` 则告知用户即可，无需重复生成。
2. 运行 `<cli> --help` 及各主要子命令的 `<cli> help <subcmd>` 获取本地真实命令树、flag 与枚举值。
   - **防交互卡死**：对代理/执行型子命令（如 `exec`、`spawn`、`run`）优先使用 `<cli> help <subcmd>` 而非 `<cli> <subcmd> --help`，防止把 `--help` 当作业务参数执行或触发交互确认。

### 2. 编写规范并适配平台 Specs 目录

1. 先运行 `carapace --help` 核实当前 OS 的实际 specs 加载目录：
   - **macOS**：主文件写入 `~/.config/carapace/specs/<cli>.yaml`，并软链到 Carapace 实际加载目录：
     `mkdir -p "$HOME/Library/Application Support/carapace/specs" && ln -sf "$HOME/.config/carapace/specs/<cli>.yaml" "$HOME/Library/Application Support/carapace/specs/<cli>.yaml"`
   - **Linux**：直接写入 `${XDG_CONFIG_HOME:-$HOME/.config}/carapace/specs/<cli>.yaml`（与 Carapace 实际配置根目录保持一致）。
2. 生成符合 `carapace --schema` 的 YAML 规范；代理内置 CLI 的子命令使用 `$carapace.bridge.CarapaceBin([...])`（前置位置参数用 `$shift(n)`）。细节见 [`references/carapace-spec.md`](references/carapace-spec.md)。

### 3. 实测 Spec 生效

执行顶层键校验、`compdef` 精确 token 校验与至少两组 `carapace <cli> export <cli> ""`（含子命令、flag 枚举或桥接子命令）验证返回非空 JSON 候选且无报错（命令见 [`references/carapace-spec.md`](references/carapace-spec.md)）。

完成判据：顶层键检查返回 `BUILTIN`、`compdef` 列表包含 `<cli>` 且 `carapace <cli> export` 返回非空合法 JSON。

---

## 最终验证与交付（按实际执行分支核验）

1. **分支 A 验证**（修改了 `~/.zshrc` / `~/.zprofile` 时必做）：
   - 语法检查：`zsh -n ~/.zshrc`（若修改了 `~/.zprofile` 一并执行 `zsh -n ~/.zprofile`）。
   - 纯净交互式子 shell 验证（以 `TERM=xterm-256color` 避免 Starship 等 Prompt 在 `TERM=dumb` 下跳过或误报）：
     ```zsh
     TERM=xterm-256color zsh -i -l -c '
       echo "TAB=$(bindkey "^I")"
       echo "PRECMD=${precmd_functions[*]}"
       echo "COMP_GIT=${_comps[git]:-UNSET}"
     '
     ```
     确认零报错、零警告、`TAB` 绑定至 `fzf-tab-complete`；若为模式 B2（OMZ 迁移），额外复测 `TERM=xterm-256color /usr/bin/time -p zsh -i -l -c exit` 对比迁移前后启动耗时。
2. **分支 B 验证**（生成了 `<cli>` Carapace Spec 时必做）：
   - 若用户环境中已加载 Carapace，在交互式子 shell 中核实目标命令绑定：`TERM=xterm-256color zsh -i -l -c 'echo "COMP_TARGET=${_comps[<cli>]:-UNSET}"'`（纯分支 B 不强求用户安装 `fzf-tab`）。
3. **安全交付**：向用户展示脱敏后的变更摘要或安全 diff（确认上下文不含明文密钥）、备份路径、新增的 Spec/软链路径（选装 Starship 提醒配置 Nerd Font；模式 B2 提醒 `~/.oh-my-zsh` 已保留作回滚逃生舱，清理前须先核实无残留引用），最后提醒重启终端或执行 `exec zsh` 生效。
