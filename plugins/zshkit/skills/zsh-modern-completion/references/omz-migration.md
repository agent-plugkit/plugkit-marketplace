# Oh My Zsh 存量环境双路径处理参考

仅在探测到用户 `~/.zshrc` 加载了 Oh My Zsh（如 `source $ZSH/oh-my-zsh.sh`）或用户明确提出使用 OMZ 时加载本文档。

---

## 1. 迁移前资产盘点与推荐判定

修改前先只读采集 4 项现场事实：

1. **基线启动耗时**：`for i in 1 2 3; do TERM=xterm-256color /usr/bin/time -p zsh -i -l -c exit 2>&1 | grep real; done`
2. **已启用插件**：解析 `~/.zshrc` 中的 `plugins=(...)`（支持跨行数组，忽略 `#` 注释）。
3. **当前主题**：读取 `ZSH_THEME="..."`（确认是否为 `powerlevel10k/powerlevel10k` 等独立重型主题）。
4. **自定义脚本**：列出 `${ZSH_CUSTOM:-$HOME/.oh-my-zsh/custom}/*.zsh`（排除 `example.zsh`）。

**数据驱动的默认推荐规则**：
- 若实测冷启动 `> 200 ms`，或 `plugins=(...)` 中包含大量已被 Carapace 内置覆盖的补全类插件（如 `docker`、`kubectl`、`brew`、`npm`、`gh`、`helm`、`terraform`）→ 默认推荐 **模式 B2（平滑迁移至无框架轻量栈 + Starship）**，同时提供模式 B1 备选。
- 若实测冷启动 `<= 200 ms` 且用户深度依赖多个 OMZ 特有交互插件或自定义主题 → 默认推荐 **模式 B1（保留 OMZ 兼容接入）**，同时提供模式 B2 备选。

---

## 2. 模式 B1：保留 Oh My Zsh（兼容接入）

保留用户原有 OMZ 与主题，只解决补全栈兼容与两大高频冲突：

### 冲突 1：禁止在 OMZ 之外再次调用 `compinit`

`source $ZSH/oh-my-zsh.sh` 内部已执行 `compinit`。必须：
- 把自定义 `fpath=(... $fpath)` 全部放在 `source $ZSH/oh-my-zsh.sh` **之前**；
- 删除 `~/.zshrc` 中其他多余的 `autoload -Uz compinit && compinit`（尤其是末尾第三方安装器追加的）。

### 冲突 2：`plugins=()` 中的 `autosuggestions`/语法高亮抢跑在 `fzf-tab` 之前

当 `zsh-autosuggestions` 或 `zsh-syntax-highlighting` / `fast-syntax-highlighting` 放在 OMZ `plugins=(...)` 中时，若把 `fzf-tab` 写在 `source $ZSH/oh-my-zsh.sh` 之后，会直接打破「`fzf-tab` 必须在两者之前」的顺序铁律。

**推荐解法（统一后置，最稳妥清晰）**：

```zsh
# 1) 自定义 fpath 放在 oh-my-zsh.sh 之前
[[ -d "$HOME/.docker/completions" ]] && fpath=("$HOME/.docker/completions" $fpath)

# 2) plugins=() 中移除 zsh-autosuggestions / zsh-syntax-highlighting / fast-syntax-highlighting
plugins=(git ...)

[[ -f "$ZSH/oh-my-zsh.sh" ]] && source "$ZSH/oh-my-zsh.sh"

# 3) 在 oh-my-zsh.sh（已跑完 compinit）之后按严格顺序挂载补全栈
export CARAPACE_BRIDGES='zsh,fish,bash,inshellisense'
zstyle ':completion:*:descriptions' format '[%d]'
source <(carapace _carapace)

if [[ -f "$HOME/.zsh/fzf-tab/fzf-tab.plugin.zsh" ]]; then
  source "$HOME/.zsh/fzf-tab/fzf-tab.plugin.zsh"
  zstyle ':fzf-tab:*' fzf-flags --height=40% --layout=reverse --border
fi

_brew_prefix="${HOMEBREW_PREFIX:-$(brew --prefix 2>/dev/null)}"
[[ -f "${_brew_prefix}/share/zsh-autosuggestions/zsh-autosuggestions.zsh" ]] && source "${_brew_prefix}/share/zsh-autosuggestions/zsh-autosuggestions.zsh"
[[ -f "${_brew_prefix}/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh" ]] && source "${_brew_prefix}/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh"
unset _brew_prefix
```

**备选解法（全量 OMZ 插件目录式）**：若用户坚持所有插件都走 `plugins=(...)`，将 `fzf-tab` 克隆到 `${ZSH_CUSTOM:-$HOME/.oh-my-zsh/custom}/plugins/fzf-tab`，并在 `plugins=(...)` 中严格排在 `zsh-autosuggestions` 与语法高亮**之前**；`carapace _carapace` 置于 `oh-my-zsh.sh` 之后（注意实测 `bindkey "^I"` 仍为 `fzf-tab-complete` 且 `_comps[git]` 为 `_carapace_completer`）。

---

## 3. 模式 B2：平滑迁移至无框架轻量栈

### 步骤 1：逐项映射 OMZ 插件

将盘点出的每个插件按类别决定去留（遇到肌肉记忆类插件务必向用户确认）：

| 插件类别 | 常见 OMZ 插件 | 无框架替代方式 |
| --- | --- | --- |
| CLI 补全类 | `docker`, `docker-compose`, `kubectl`, `helm`, `brew`, `npm`, `yarn`, `pnpm`, `gh`, `git-extras`, `go`, `flutter`, `terraform`, `aws`, `gcloud` | 直接由 `carapace` 覆盖，无需保留独立插件（个别未内置 CLI 走分支 B 生成 Spec） |
| 核心交互类 | `zsh-autosuggestions`, `zsh-syntax-highlighting`, `fast-syntax-highlighting`, `fzf-tab` | 转为无框架独立按序加载（见 [`completion-stack.md`](completion-stack.md)） |
| 导航与工具类 | `z` / `autojump`、`fzf`、`nvm` / `rbenv` / `pyenv` | `zoxide init zsh`、`source <(fzf --zsh)`、`fnm` 或原生的延迟加载函数 |
| 肌肉记忆 Alias 类 | `git`（`gst`/`gco`/`gp`/`gaa`/`gcmsg`）、`extract`、`sudo`、`macos` | **显式询问用户**：① 只抽常用几条写进 `~/.zsh/aliases.zsh`；② 拷贝所需 alias 定义到 `~/.zsh/aliases.zsh` 脱离 OMZ 目录（若仅临时 `source ~/.oh-my-zsh/plugins/git/git.plugin.zsh` 过渡，务必在清理 OMZ 前迁出）；③ 舍弃 |
| 自定义脚本 | `${ZSH_CUSTOM:-~/.oh-my-zsh/custom}/*.zsh` | 拷贝到 `~/.zsh/custom/` 并在 `.zshrc` 中循环 `[[ -f ... ]] && source` |
| 主题 | `ZSH_THEME="robbyrussell"` 等内置主题 | 推荐替换为 Starship 静态缓存（若原为 `powerlevel10k` 且用户希望保留，改为独立克隆并 `source .../powerlevel10k.zsh-theme` 与 `~/.p10k.zsh`） |

### 步骤 2：补齐 OMZ `lib/` 最小基础手感集

OMZ 在后台通过 `lib/*.zsh` 注入了一批隐式体验；移除 OMZ 时在 `~/.zshrc` 顶部补齐以下最小集（已有配置则保留用户原值，不重复覆盖），避免迁移后“手感倒退”：

```zsh
# ================= 基础体验（替代 OMZ lib 默认行为） =================
HISTFILE="$HOME/.zsh_history"
HISTSIZE=50000
SAVEHIST=50000
setopt SHARE_HISTORY
setopt HIST_IGNORE_DUPS
setopt HIST_IGNORE_SPACE
setopt AUTO_CD
setopt EXTENDED_GLOB
typeset -U path PATH fpath FPATH

# 上下方向键按已输入前缀检索历史
autoload -Uz history-search-end
zle -N history-beginning-search-backward-end history-search-end
zle -N history-beginning-search-forward-end history-search-end
bindkey '^[[A' history-beginning-search-backward-end
bindkey '^[[B' history-beginning-search-forward-end

# 大小写不敏感补全匹配
zstyle ':completion:*' matcher-list 'm:{a-zA-Z}={A-Za-z}'
```

### 步骤 3：停用 OMZ 加载并保留逃生舱（硬护栏）

1. 在 `~/.zshrc` 中移除 `export ZSH=...`、`ZSH_THEME=...`、`plugins=(...)` 与 `source $ZSH/oh-my-zsh.sh` 块，改为接入无框架补全栈（[`completion-stack.md`](completion-stack.md)）与选定 Prompt（如 Starship）。
2. **禁止在迁移过程中删除 OMZ 目录**（包括 `$ZSH` 与自定义 `$ZSH_CUSTOM`）。保留原目录与所有被改文件的 `0600` 备份作为回滚逃生舱：
   - **安全回滚**：回滚前先另存当前已改动配置（避免丢失迁移后的新改动），并检查 `~/.zshrc` 是否为软链（如 Stow/chezmoi 管理时应写回软链指向的真实文件，而非覆盖软链本身），同时一并恢复所有被修改的配置文件后再执行 `exec zsh`。
   - **清理前核查（试用稳定后由用户本人决定）**：执行删除前，先用仅列出命中文件名的命令 `grep -rnlE '\.oh-my-zsh|\$ZSH\b' ~/.zshrc ~/.zprofile ~/.zsh 2>/dev/null`（不打印整行内容，避免回显潜在明文密钥）确认无任何残留引用（例如过渡期直接加载的 `git.plugin.zsh`），并确认 `$ZSH_CUSTOM` 中的自定义脚本均已迁出，最后再手动清理实际 `$ZSH` 目录。

---

## 4. 无框架用户主动要求新装 OMZ 时的说明

若无框架用户明确拒绝 Starship + 无框架方案、坚持要新装 Oh My Zsh：
- 客观告知：OMZ 会接管 `compinit` 与插件机制，通常带来 150–400 ms 启动开销，且与无框架低延迟方案存在结构重叠；
- 若用户仍确认安装，安装后直接按上方 **模式 B1（兼容接入）** 的统一后置顺序挂载 `carapace`、`fzf-tab`、`zsh-autosuggestions` 与语法高亮，确保零顺序冲突、零二次 `compinit`。
