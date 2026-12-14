# Zsh 无框架补全栈与 Starship 参考

## 1. 强制加载顺序与模板

```zsh
# 1) 所有 fpath 追加必须在 compinit 之前
[[ -d "$HOME/.docker/completions" ]] && fpath=("$HOME/.docker/completions" $fpath)

# 2) 单次 compinit（24 小时内使用缓存 -C，需开启 setopt EXTENDED_GLOB）
autoload -Uz compinit
if [[ -n ${ZDOTDIR:-$HOME}/.zcompdump(#qN.m-1) ]]; then
  compinit -C
else
  compinit
fi

# 3) 第三方补全脚本（依赖 compdef 已定义，且让后方 Carapace 可按需覆盖同名命令）
# [[ -f "$HOME/.dart-cli-completion/zsh-config.zsh" ]] && source "$HOME/.dart-cli-completion/zsh-config.zsh"

# 4) Carapace（在 compinit 之后注册 compdef _carapace_completer）
export CARAPACE_BRIDGES='zsh,fish,bash,inshellisense'
zstyle ':completion:*:descriptions' format '[%d]'
source <(carapace _carapace)

# 5) fzf-tab（必须在 compinit 之后，且在 zsh-autosuggestions 与语法高亮之前）
if [[ -f "$HOME/.zsh/fzf-tab/fzf-tab.plugin.zsh" ]]; then
  source "$HOME/.zsh/fzf-tab/fzf-tab.plugin.zsh"
  zstyle ':fzf-tab:*' fzf-flags --height=40% --layout=reverse --border
fi

# 6) 自动建议与语法高亮（语法高亮必须在 zsh-autosuggestions 之后，位于插件链末尾）
_brew_prefix="${HOMEBREW_PREFIX:-$(brew --prefix 2>/dev/null)}"
[[ -f "${_brew_prefix}/share/zsh-autosuggestions/zsh-autosuggestions.zsh" ]] && source "${_brew_prefix}/share/zsh-autosuggestions/zsh-autosuggestions.zsh"
[[ -f "${_brew_prefix}/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh" ]] && source "${_brew_prefix}/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh"
unset _brew_prefix

# 7) Prompt 初始化（保留原有，或使用下文 Starship 静态缓存模板）
```

## 2. Starship 可选安装与静态缓存模板

仅当用户缺少现代 Prompt 且同意安装，或从 Oh My Zsh 平滑迁移并选择 Starship 替代原主题时使用。

### 安装命令

- **macOS / Linuxbrew**：`brew install starship`
- **Linux（无 Homebrew）**：优先使用发行版包管理器（如 `pacman -S starship`、`cargo install starship --locked`）或官方安装脚本 `curl -sS https://starship.rs/install.sh | sh`（执行远程安装脚本前先向用户确认）。

### 推荐加载方式（版本感知静态缓存，~5 ms）

将下段置于 `~/.zshrc` 末尾（插件加载之后）：

```zsh
# Starship（静态缓存 + 版本感知刷新）
if (( $+commands[starship] )); then
  if [[ ! -f "$HOME/.starship_init.zsh" || "$(command -v starship)" -nt "$HOME/.starship_init.zsh" ]]; then
    starship init zsh > "$HOME/.starship_init.zsh"
  fi
  source "$HOME/.starship_init.zsh"
fi
```

### 字体与样式提示

- Starship 默认预设包含 Nerd Font 图标；安装后提醒用户在终端模拟器（iTerm2 / Ghostty / WezTerm / Kitty / VS Code Terminal）中选用一款 Nerd Font（如 `JetBrainsMono Nerd Font` 或 `MesloLGS NF`）。
- 若用户暂不想换字体，可一键应用纯 ASCII 预设：`mkdir -p ~/.config && starship preset plain-text-symbols -o ~/.config/starship.toml`。

## 3. 常见坑位与根因

### 坑位 A：`fzf-tab` 与 `carapace` 的 `format` 样式冲突

Carapace 通用示例常给出 `zstyle ':completion:*' format $'\e[2;37mCompleting %d\e[m'`。但 `fzf-tab` 源码（`lib/-ftb-generate-complist`）按 `zstyle ':completion:*:descriptions' format` 启用分组，且明确声明会忽略 `format` 中的颜色/ANSI 转义序列。

- 与 `fzf-tab` 同用时，使用 `zstyle ':completion:*:descriptions' format '[%d]'`。
- 仅在用户明确不使用 `fzf-tab`（裸用 Zsh 原生菜单补全）时，才使用带 ANSI 转义的 `format`。

### 坑位 B：文件末尾被第三方安装器二次调用 `compinit`

许多 CLI 安装器会在 `~/.zshrc` 末尾追加：

```zsh
fpath=(~/.some-tool/completions/zsh $fpath)
autoload -Uz compinit && compinit -C
```

在 `carapace` 和 `fzf-tab` 之后再次运行 `compinit` 会拖慢启动并可能破坏补全绑定。正确处理方式：把 `fpath=(...)` 提至顶部统一 `compinit` 之前，删去末尾的二次 `compinit`（保留其 `PATH` 配置）。

### 坑位 C：未开启 `EXTENDED_GLOB` 导致 `(#qN.m-1)` 报错

`if [[ -n ${ZDOTDIR:-$HOME}/.zcompdump(#qN.m-1) ]]` 依赖 `setopt EXTENDED_GLOB`。若用户 `.zshrc` 未设置 `EXTENDED_GLOB`，先补充 `setopt EXTENDED_GLOB` 或改用普通 `compinit`。

### 坑位 D：非 Homebrew（Linux 发行版）插件路径

在无 Homebrew 的 Linux 环境中，按发行版包管理器检查路径，例如：
- Debian/Ubuntu：`/usr/share/zsh-autosuggestions/zsh-autosuggestions.zsh`、`/usr/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh`
- Arch Linux：`/usr/share/zsh/plugins/zsh-autosuggestions/zsh-autosuggestions.zsh`
- 或用户克隆目录 `~/.zsh/...`

优先检查已有安装路径，再用存在性守卫 `[[ -f ... ]] && source ...` 动态加载。

### 坑位 E：避免重复 fork `brew --prefix`

在已设置 `HOMEBREW_PREFIX`（如由 `~/.zprofile` 的 `brew shellenv` 导出）的环境中，用 `_brew_prefix="${HOMEBREW_PREFIX:-$(brew --prefix)}"` 兼顾动态适配与零多余子进程开销（可节省 ~10 ms 启动时间）。
