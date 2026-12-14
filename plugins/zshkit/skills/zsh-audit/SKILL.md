---
name: zsh-audit
description: "审计并安全重构 ~/.zshrc 与 ~/.zprofile（扫描重复 compinit、失效补全、无守卫 source、PATH 漂移、Homebrew LLVM 全局污染与启动耗时），并用零回显本地脚本将明文 API-KEY 抽离至 0600 权限的 secrets.zsh。用于体检 Zsh 配置、优化终端启动速度、整理混乱 PATH 或安全隔离明文环境变量密钥。"
---

# zsh-audit

对现有 `~/.zshrc` 与 `~/.zprofile` 做确定性健康体检、安全重构、启动耗时验证，以及明文 API-KEY 的零回显抽离与权限加固。

按分支查阅随附参考：
- 发现结构性坏味道、准备重构或排查启动慢 → 读 [`references/audit-checklist.md`](references/audit-checklist.md)。
- 涉及明文 API-KEY 抽离、权限加固、dotfiles 隔离或 Keychain/1Password 进阶迁移 → 读 [`references/secrets-hardening.md`](references/secrets-hardening.md)。

## 密钥安全红线

- 将明文密钥留在本机磁盘脚本 I/O 中处理，**禁止**在对话回复、工具 stdout/stderr、diff 或日志中输出任何明文密钥值。
- 扫描与搬迁均通过同级脚本 [`scripts/zsh-audit.mjs`](scripts/zsh-audit.mjs) 执行（Node.js 20+ 零外部依赖）；该脚本只输出变量名、行号与权限状态，并在写入前自动生成 `0600` 权限备份。

---

## 步骤 1：只读体检与基线快照

1. 运行诊断脚本获取结构化问题清单（与本 Skill 同目录的 `scripts/zsh-audit.mjs`）：
   ```bash
   node <skill-dir>/scripts/zsh-audit.mjs scan --format json
   ```
2. 记录基线启动耗时与关键命令解析快照（确保重构后不意外改变用户依赖的工具路径）：
   ```bash
   for i in 1 2 3; do TERM=xterm-256color /usr/bin/time -p zsh -i -l -c exit 2>&1 | grep real; done
   ```
3. 按严重度（`error` > `warning` > `info`）向用户汇报体检发现，并标注任何会改变默认行为的优化项（尤其是隔离全局 Homebrew LLVM `LDFLAGS`/`CPPFLAGS`、以及调整 `PATH` 优先级可能影响的同名命令）。

完成判据：已取得 `scan` JSON、基线耗时，且若仅需体检已完整汇报；需要修改时已明确改动范围。

---

## 步骤 2：明文 API-KEY 零回显抽离（若检出明文密钥或用户要求）

1. 按步骤 1 `scan` 输出的 `plaintextSecrets[].file` 列表，**对每个含明文密钥的源文件分别执行**（如 `~/.zshrc` 与 `~/.zprofile` 分别传 `--source`）。先执行干跑预览，确认拟抽离的变量名、行号及 `skippedUnsafe` / `skippedConflicts`（绝不展示值）：
   ```bash
   node <skill-dir>/scripts/zsh-audit.mjs extract-secrets --source ~/.zshrc --dry-run --format text
   # 推荐在确认行号后显式限定 --lines（精确按行零回显搬迁）：
   node <skill-dir>/scripts/zsh-audit.mjs extract-secrets --source ~/.zshrc --lines 12,15 --dry-run --format text
   # 若 ~/.zprofile 也检出明文密钥，单独预览：
   node <skill-dir>/scripts/zsh-audit.mjs extract-secrets --source ~/.zprofile --dry-run --format text
   ```
   也可配合 `--include VAR1,VAR2` / `--exclude VAR1,VAR2` 按变量名过滤；复杂多行、复合语句或条件块内的密钥会自动保留在 `skippedUnsafe` 由人工确认处理。
2. 确认无误后，**严格复用同一条预览命令并仅移除 `--dry-run`** 执行实际抽离（确保 `--source`/`--target`/`--lines`/`--include`/`--exclude` 与预览完全一致）：
   ```bash
   node <skill-dir>/scripts/zsh-audit.mjs extract-secrets --source ~/.zshrc --lines 12,15 --format json
   ```
   脚本会：阻止写入已被 Git 跟踪或 Git 状态不可验证的目标文件 → 暂存目标与源文件并强制通过 `zsh -n` 语法校验 → 独占创建 `0600` 备份（Git 仓库内自动隔离至私有 `0700` 备份目录）→ 以 `0600` 原子替换 `~/.config/shell/secrets.zsh`（保留软链，同名冲突与不安全语句自动跳过）→ 移除已搬迁行并在首个搬迁位插入带 `-f` 守卫的 `source` 钩子。
3. 若 `scan` 报告 `insecure_secrets_permissions`，执行 `chmod 600 ~/.config/shell/secrets.zsh`；若报告 `secrets_git_tracked` / `secrets_git_unignored`，按 [`references/secrets-hardening.md`](references/secrets-hardening.md) 引导移出版本控制或加入 `.gitignore`。

完成判据：复跑 `scan` 确认 `secretsFile.mode` 为 `0600`；若抽离自 `.zshrc` 确认 `secretsFile.sourcedInZshrc` 为 `true`，若抽离自 `.zprofile` 确认 `secretsFile.sourcedInZprofile` 为 `true`；无同名冲突或 `skippedUnsafe` 时 `summary.plaintextSecretCount` 为 `0`（若存在保留项，已明确向用户说明待人工确认的变量与行号）。

---

## 步骤 3：安全重构 `~/.zshrc` 与 `~/.zprofile`（用户要求重构时）

1. 修改前在 `umask 077` 下创建 `0600` 备份：`(umask 077 && cp ~/.zshrc ~/.zshrc.bak.$(date +%Y%m%d%H%M%S))`（修改 `~/.zprofile` 时同样备份；软链文件保留软链指向）。
2. 按 [`references/audit-checklist.md`](references/audit-checklist.md) 逐项修复：
   - 消除重复 `compinit`，把早于 `compinit` 的补全脚本移到 `compinit` 之后；
   - 为裸 `source`/`.` 补齐 `[[ -f ... ]]` 守卫，清理已失效的静态路径与测试残留；
   - 将散落在尾部的 `export PATH=` 收口为分层清晰的 `path=(...)` 数组，配合 `typeset -U path PATH fpath FPATH`；
   - 隔离全局 Homebrew LLVM 编译变量（保留 `LIBCLANG_PATH` 并提供幂等 `use-llvm` 辅助函数）；
   - 复用 `${HOMEBREW_PREFIX:-$(brew --prefix)}` 避免多余子进程 fork，消除 `.zprofile` 与 `.zshrc` 的重复初始化。

完成判据：重构后文件结构清晰且所有原有有效工具链、Prompt 与补全功能均已保留。

---

## 步骤 4：纯净环境回归验证

1. 语法与静态复检：
   ```bash
   zsh -n ~/.zshrc && zsh -n ~/.zprofile
   node <skill-dir>/scripts/zsh-audit.mjs scan --format text
   ```
2. 在纯净登录环境与非登录交互环境下分别验证加载零报错、补全生效、命令路径与 `use-llvm` 幂等性（如适用）：
   ```bash
   env -i HOME="$HOME" USER="$USER" TERM=xterm-256color PATH="/usr/bin:/bin:/usr/sbin:/sbin" \
     zsh -i -l -c 'echo "OK TAB=$(bindkey "^I") PRECMD=${precmd_functions[*]}"'
   env -i HOME="$HOME" USER="$USER" TERM=xterm-256color PATH="/usr/bin:/bin:/usr/sbin:/sbin" \
     zsh -i -c 'echo "NON_LOGIN_OK BREW=${HOMEBREW_PREFIX:-UNSET}"'
   ```
3. 复测 `zsh -i -l -c exit` 启动耗时并与基线对比。
4. 向用户汇报：备份位置、核心改动摘要、前后启动耗时与检查结果；若涉及移除原导出的全局环境变量（如 `LDFLAGS`/`CPPFLAGS`），提醒新开终端窗口或执行 `unset LDFLAGS CPPFLAGS && exec zsh -l` 彻底生效。
