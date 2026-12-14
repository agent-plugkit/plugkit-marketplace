# Zsh 配置健康审计与重构清单

## 1. 高发坏味道与根因修复

| 问题码（`zsh-audit.mjs scan`） | 根因与实际危害 | 推荐修复方式 |
| --- | --- | --- |
| `duplicate_compinit` | 第三方安装器常在 `.zshrc` 底部追加 `compinit`，在 `carapace`/`fzf-tab` 之后再次初始化补全并拖慢启动 | 将其 `fpath` 提至唯一 `compinit` 之前，删除末尾二次 `compinit` |
| `early_completion` | 在 `compinit` 之前加载补全脚本（内含 `if type compdef` 守卫），因 `compdef` 尚未定义而静默跳过 | 移至 `compinit` 之后；若与 Carapace 覆盖同一 CLI，放在 `carapace _carapace` 之前 |
| `plugin_order_violation` | 插件顺序错位导致 `fzf-tab` 失效或语法高亮破坏补全/建议回调 | 严格保持：`compinit` → 第三方补全 → `carapace` → `fzf-tab` → `zsh-autosuggestions` → 语法高亮 |
| `omz_plugin_order_conflict` | Oh My Zsh `plugins=()` 中的 `zsh-autosuggestions` / 语法高亮加载早于 `fzf-tab`，或语法高亮排在 `autosuggestions` 之前 | 将两者移出 `plugins=()` 放到 `oh-my-zsh.sh` 与 `fzf-tab` 之后按序加载（或将 `fzf-tab` 放入 OMZ 插件并排在两者之前） |
| `fzf_tab_format_conflict` | `zstyle ':completion:*' format` 含 ANSI 转义会被 `fzf-tab` 忽略 | 改为 `zstyle ':completion:*:descriptions' format '[%d]'` |
| `unguarded_source` | 裸 `source`/`.` 在工具卸载或跨机时直接导致每次开终端报错 | 改为 `[[ -f "<path>" ]] && source "<path>"`；若仅重复添加 `$HOME/.local/bin` 则直接删去 |
| `global_llvm_pollution` | 在 macOS 全局导出 Homebrew LLVM 的 `LDFLAGS`/`CPPFLAGS` 与前置 `PATH` 会覆盖系统 Apple Clang，引发 gem/Python C 扩展/CocoaPods 链接异常 | 仅全局保留 `LIBCLANG_PATH`（若 `ffigen`/`bindgen` 需要），其余收入幂等函数 `use-llvm()` 按需启用 |
| `path_tail_sprawl` / `duplicate_local_bin` | 尾部多处安装器追加 `export PATH=...:$PATH` 会反插至 `PATH` 最前，导致同名二进制（如多 CLI 同名命令）优先级漂移 | 收口至前半段单个分层 `path=(...)` 数组（配合 `typeset -U path PATH`） |
| `missing_static_path` | 临时测试残留（如 `/tmp/...` 下的过期路径）、已卸载工具的钩子（如旧 CodeWhisperer 目录）或不存在的 `gnubin` | 核实确已废弃后删除，保持配置干净 |
| `obsolete_setting` | 如 `GO111MODULE=on`（Go 1.16+ 已默认） | 删除冗余语句 |

## 2. 推荐的分层结构模板

将 `~/.zshrc` 组织为 5 个清晰段位，降低心智负担与跨机迁移成本：

1. **基础配置**：`HISTFILE`/`HISTSIZE`/`SAVEHIST`、`setopt SHARE_HISTORY EXTENDED_GLOB`、`LANG`/`LC_ALL`、`typeset -U path PATH fpath FPATH`。
2. **环境变量 & 集中化 `PATH`**：
   - Homebrew 仅在非登录 shell 兜底：`if [[ -z "${HOMEBREW_PREFIX:-}" && -d /opt/homebrew ]]; then ... fi`（避免与 `~/.zprofile` 的 `brew shellenv` 重复）。
   - 工具链环境变量集中声明；LLVM 使用幂等 `use-llvm()` 按需函数：
     ```zsh
     if [[ -d /opt/homebrew/opt/llvm ]]; then
       export LIBCLANG_PATH="/opt/homebrew/opt/llvm/lib"
       use-llvm() {
         [[ " ${LDFLAGS:-} " == *" -L/opt/homebrew/opt/llvm/lib "* ]] || export LDFLAGS="-L/opt/homebrew/opt/llvm/lib${LDFLAGS:+ $LDFLAGS}"
         [[ " ${CPPFLAGS:-} " == *" -I/opt/homebrew/opt/llvm/include "* ]] || export CPPFLAGS="-I/opt/homebrew/opt/llvm/include${CPPFLAGS:+ $CPPFLAGS}"
         path=(/opt/homebrew/opt/llvm/bin $path)
         echo "已启用 Homebrew LLVM: $(command -v clang)"
       }
     fi
     ```
   - 单个 `path=(...)` 数组按明确优先级从高到低排列（个人工具 → 语言版本管理 shims → Homebrew → 系统路径）。
   - 版本管理器延迟加载（`rbenv`/`pyenv`）与 `fnm`，以及 `secrets.zsh` 安全加载。
3. **Alias & 按键绑定**。
4. **补全系统**：`fpath` → 单次条件 `compinit` → 第三方补全 → `carapace`。
5. **插件 & Prompt 初始化**：`fzf-tab` → `zsh-autosuggestions` → 语法高亮（复用 `${HOMEBREW_PREFIX:-$(brew --prefix)}`）→ Prompt（如 Starship 版本感知静态缓存）。

## 3. 分段耗时定位方法

当 `zsh -i -l -c exit` 超过 150 ms 时，用 Zsh 内置 `zsh/datetime` 定位真实热点（避免盲目优化）：

```zsh
TERM=xterm-256color zsh -c '
  zmodload zsh/datetime
  measure() {
    local name=$1; shift
    local t0=$EPOCHREALTIME
    eval "$*"
    printf "%-28s %6.1f ms\n" "$name" $(( (EPOCHREALTIME - t0) * 1000 ))
  }
  measure "brew --prefix"       "x=\$(brew --prefix)"
  measure "compinit -C"         "autoload -Uz compinit && compinit -C"
  measure "carapace _carapace"  "source <(carapace _carapace)"
  measure "fzf-tab"             "source ~/.zsh/fzf-tab/fzf-tab.plugin.zsh"
  measure "starship init"       "eval \"\$(starship init zsh)\""
'
```
