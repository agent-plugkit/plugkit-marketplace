# Shell API-KEY 密钥分离与加固指南

## 1. 标准分离模式（零外部依赖）

将所有 API Key、Token、Secret 从 `~/.zshrc` 移出，集中存放到独立的 `~/.config/shell/secrets.zsh`：

- **目录与文件权限**：目录 `0700`（`~/.config/shell`），密钥文件严格 `0600`（仅当前用户可读写）。
- **`~/.zshrc` 仅保留一行带存在性守卫的引用**：
  ```zsh
  [[ -f "$HOME/.config/shell/secrets.zsh" ]] && source "$HOME/.config/shell/secrets.zsh"
  ```
- **零回显搬迁**：使用 `node <skill-dir>/scripts/zsh-audit.mjs extract-secrets` 直接在本地磁盘完成搬迁与 `0600` 备份，密钥原文不会出现在终端输出或 Agent 对话上下文中。
- **冲突保护**：若目标 `secrets.zsh` 已存在同名变量，`extract-secrets` 自动跳过并在源文件保留原行，由人工确认后再清理，避免误覆盖新旧密钥。

## 2. Dotfiles 与 Git 仓库隔离

若用户使用 Git / `chezmoi` / GNU `stow` 管理 `~/.config` 或 `$HOME`：

1. 优先将 `secrets.zsh` 排除在 dotfiles 仓库之外，或在仓库 `.gitignore` 中添加：
   ```gitignore
   secrets.zsh
   *.secrets.zsh
   .config/shell/secrets.zsh
   .zshrc.bak.*
   .zprofile.bak.*
   secrets.zsh.bak.*
   ```
   注：`extract-secrets` 在写入前会沿软链解析真实落点检查 Git 状态——若目标已被 Git 跟踪则直接拒绝写入；若源目录位于 Git 仓库且未忽略备份文件，明文备份会自动落盘到自带 `.gitignore` 的私有 `0700` 目录 `${XDG_STATE_HOME:-$HOME/.local/state}/zshkit/backups/`。
2. 若 `zsh-audit.mjs scan` 报 `secrets_git_tracked`：
   - 立即执行 `git rm --cached <path>` 取消跟踪（保留本地文件），再写入 `.gitignore`；
   - 若该提交已推送至远端，**直接轮换已泄露的密钥**（仅改 Git 历史不足以消除泄露风险）。
3. 清理 `extract-secrets` 生成的 `.bak.*` 备份：待验证新终端全部密钥生效后，提醒用户删除旧备份（备份虽已设为 `0600`，但仍含原明文）。

## 3. 进阶方案（替代磁盘明文文件）

当用户需要静态加密（磁盘上不落任何明文密钥）或团队跨机自动同步时，可在 `secrets.zsh` 中改用按需/登录时动态注入（`zsh-audit.mjs scan` 会自动识别 `$(...)` 为非明文，不会误报）：

### macOS Keychain（系统原生，零额外安装）

```bash
# 1) 一次性存入钥匙串
security add-generic-password -a "$USER" -s "OPENAI_API_KEY" -w

# 2) 在 ~/.config/shell/secrets.zsh 中按需读取（或封装为延迟函数避免每次开终端多次调用）
export OPENAI_API_KEY="$(security find-generic-password -a "$USER" -s "OPENAI_API_KEY" -w 2>/dev/null)"
```

### 1Password CLI（跨机自动同步，生物识别解锁）

```bash
# 使用 `op run` 仅向单条命令注入密钥，不污染整个 shell 环境
op run --env-file="$HOME/.config/shell/op.env" -- <your-command>

# 或在 secrets.zsh 中按需注入（op.env 中只存 `op://Vault/Item/field` 引用，可安全提交进 dotfiles）
export OPENAI_API_KEY="$(op read "op://Private/OpenAI/api_key")"
```

提示：若密钥数量较多（> 5 个），每次启动都同步调用多次 `security` 或 `op read` 会明显增加 shell 启动耗时；建议配合延迟包装函数或仅在调用对应 CLI 时通过 `op run` 注入。
