# Carapace 自定义 YAML Spec 参考

## 1. 校验 Schema 与可用宏

Carapace 二进制自身就是权威参考，写 Spec 前可直接查询本地版本支持的能力：

```bash
carapace --schema            # 输出当前版本的 JSON Schema
carapace --macro             # 列出所有可用宏（如 files、directories、bridge.CarapaceBin）
carapace --help              # 查看当前 OS 实际读取的 specs 目录与缓存目录
```

## 2. 跨平台 Specs 目录差异（关键坑位）

Carapace 使用 Go `os.UserConfigDir()` 定位配置根目录：

| 平台 | Carapace 实际加载目录 | 推荐落地策略 |
| --- | --- | --- |
| macOS | `~/Library/Application Support/carapace/specs/` | 主文件存于 `~/.config/carapace/specs/<cli>.yaml`（便于 dotfiles 管理），并软链到 `~/Library/Application Support/carapace/specs/<cli>.yaml` |
| Linux | `${XDG_CONFIG_HOME:-~/.config}/carapace/specs/` | 直接存放于 `${XDG_CONFIG_HOME:-$HOME/.config}/carapace/specs/<cli>.yaml` |

不要为了改 Carapace 路径而全局强设 `XDG_CONFIG_HOME`，以免影响 macOS 上其他遵循 XDG 的工具。

## 3. Spec 语法要点与桥接范式

```yaml
# yaml-language-server: $schema=https://carapace.sh/schemas/command.json
name: example-cli
description: "One-line CLI summary from --help"
persistentflags:
  -h, --help: Print this usage information
  --verbose: Print verbose output
flags:
  -v, --version: Print the current version
commands:
  - name: releases
    description: List releases
    flags:
      -c, --channel=: Filter by channel name   # 带值 flag 在末尾加 `=`；布尔 flag 不加 `=`
    completion:
      flag:
        channel: [stable, beta, dev, all]      # completion.flag 键名为去掉前导 `-` 和尾 `=` 的长名

  - name: config
    description: Set global configuration
    flags:
      --cache-path=: Cache directory
    completion:
      flag:
        cache-path: ["$directories"]           # 内置目录/文件宏："$directories"、"$files"

  # 场景 1：直接代理另一个 Carapace 内置 CLI（如 `fvm flutter ...`）
  - name: flutter
    description: Proxies Flutter commands
    parsing: disabled
    completion:
      positionalany: ["$carapace.bridge.CarapaceBin([flutter])"]

  # 场景 2：先消耗 N 个位置参数，再代理内置 CLI（如 `fvm spawn <version> <flutter-args...>`）
  - name: spawn
    description: Spawns a command on a specific SDK version
    parsing: disabled
    completion:
      positional:
        - [stable, beta, dev]
      positionalany: ["$shift(1)", "$carapace.bridge.CarapaceBin([flutter])"]
```

## 4. 实测验证命令

在写入 Spec（以及 macOS 创建软链）后，用以下 4 条命令逐项验证，绝不凭静态目视认为生效：

```bash
# 1) 精确核对顶层命令键（避免 grep 命中元数据键名如 name/group/bridge）
carapace --list | node -e 'const d = JSON.parse(require("fs").readFileSync(0, "utf8")); console.log(Object.hasOwn(d, process.argv[1]) ? "INDEXED" : "MISSING")' "<cli>"

# 2) 确认被注入 Zsh 初始化脚本的 compdef 命令列表（按独立 token 校验）
carapace _carapace zsh | node -e 'const s = require("fs").readFileSync(0, "utf8"); const line = s.split("\n").find((l) => l.startsWith("compdef _carapace_completer ")) || ""; const tokens = line.trim().split(/\s+/).slice(2); console.log(tokens.includes(process.argv[1]) ? "REGISTERED" : "MISSING")' "<cli>"

# 3) 测试顶级子命令补全（最后一个空字符串代表当前光标待补全词）
carapace <cli> export <cli> ""

# 4) 测试带值 flag 与桥接子命令（如有）
carapace <cli> export <cli> <subcmd> --<flag> ""
carapace <cli> export <cli> <proxy-subcmd> ""
```

若 `export` 返回的 JSON 中 `values` 为空或报错，检查：
1. YAML 缩进与 flag 是否漏写 `=`；
2. 代理命令是否漏加 `parsing: disabled` 或 `$shift(n)`；
3. macOS 软链目标是否指向真实可读文件。
