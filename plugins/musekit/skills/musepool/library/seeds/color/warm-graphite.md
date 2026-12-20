---
id: warm-graphite
category: color
nature: value
name: 暖石墨与墨色行动
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [frosted-grid]
conflicts: []
tokens:
  paper:
    value: "#f6f6f3"
    role: 底面（地），上面铺 10px 发丝方格
  ink:
    value: "#1b1c19"
    role: 正文与标题
  ink-muted:
    value: "#4e4f4a"
    role: 辅助说明、导读
  ink-subtle:
    value: "#5f605a"
    role: 只给 metadata、placeholder、低强调图标，以及图解和数据图的细线与基线；必要说明不用它
  accent:
    value: "#1d1e1b"
    role: 墨：唯一的行动色，同时承担选中与焦点；没有彩色强调
  on-accent:
    value: "#f7f7f3"
    role: 墨底按钮上的文字
  accent-hover:
    value: "#3a3b36"
    role: 墨色主按钮悬停时的底：比墨浅一级，不换色相
  surface:
    value: "#ebebe6"
    role: 玻璃的不透明等效面；对比度在这里校验，也是不支持模糊时的回退面
  glass:
    value: "rgba(228, 228, 222, 0.62)"
    role: 半透明玻璃面板
  glass-border:
    value: "rgba(28, 29, 26, 0.1)"
    role: 玻璃边缘的 hairline
  glass-border-hover:
    value: "rgba(28, 29, 26, 0.22)"
    role: 可交互玻璃面板悬停时的加深 hairline
  glass-specular:
    value: "rgba(255, 255, 255, 0.52)"
    role: "网页指针设备上玻璃表面的极轻跟随镜面高光（仅 @media (hover: hover)）"
  glass-overlay:
    value: "rgba(240, 240, 235, 0.86)"
    role: 弹层的厚玻璃：对话框、抽屉、菜单、下拉和气泡。比面板的玻璃厚，压在变暗的页面上不发灰
  well:
    value: "rgba(255, 255, 255, 0.44)"
    role: 玻璃里更亮的井：chip、键帽、表头、次按钮和分段里浮起的那一项
  well-ring:
    value: "rgba(28, 29, 26, 0.26)"
    role: 井和图解里最轻一档节点的发丝环：压在玻璃上时靠它认出边界
  rule:
    value: "rgba(28, 29, 26, 0.07)"
    role: 玻璃内分组行之间的细线
  grid-line:
    value: "rgba(28, 29, 26, 0.045)"
    role: 底面发丝方格的线色
  tone-slate:
    value: "#3f5277"
    role: 石板色相上可以排文字的墨（徽标、状态文字）
  tone-lavender:
    value: "#5a5085"
    role: 灰紫色相上可以排文字的墨
  tile-sage:
    value: "#8aa286"
    role: 方块填充：只给阶段与像素场，不承载文字
  tile-lavender:
    value: "#a39cc4"
    role: 方块填充
  tile-slate:
    value: "#8597b5"
    role: 方块填充
  tile-ochre:
    value: "#bf9a6a"
    role: 方块填充；方块团默认的团心色
  tile-clay:
    value: "#c9948b"
    role: 方块填充
  tile-ash:
    value: "#a9a8a1"
    role: 方块填充；方块团的外围用灰阶
interface:
  field:
    value: "#f6f6f2"
    role: 输入框的井
  field-border:
    value: "rgba(28, 29, 26, 0.55)"
    role: 输入框边界，对相邻面至少 3:1
  overlay:
    value: "rgba(28, 29, 26, 0.22)"
    role: 对话框和抽屉背后的遮罩：只压暗一点，弹层的厚玻璃才不发灰
  disabled:
    ref: ink-subtle
    role: 禁用时退为淡墨洗底，文字用 `ink-subtle`，不画成灰色实心块
  info:
    ref: tone-slate
    role: 信息与提示，配文字或图标
  success:
    value: "#3d6a3b"
    role: 成功与正确，配文字或图标
  warning:
    value: "#7f580e"
    role: 风险与待注意，配文字或图标
  error:
    value: "#a3392d"
    role: 破坏与失败，配文字或图标
variants:
  light:
    paper: "#f6f6f3"
  dark:
    paper: "#121311"
    ink: "#ecebe5"
    ink-muted: "#b3b4ad"
    ink-subtle: "#90918a"
    accent: "#e9e8e1"
    on-accent: "#161714"
    surface: "#1c1d1a"
    field: "#191a17"
    glass: "rgba(34, 35, 31, 0.64)"
    glass-border: "rgba(255, 255, 255, 0.08)"
    glass-border-hover: "rgba(255, 255, 255, 0.2)"
    glass-specular: "rgba(255, 255, 255, 0.08)"
    glass-overlay: "rgba(30, 31, 28, 0.86)"
    well: "rgba(255, 255, 255, 0.035)"
    well-ring: "rgba(255, 255, 255, 0.3)"
    accent-hover: "#ffffff"
    overlay: "rgba(0, 0, 0, 0.5)"
    rule: "rgba(255, 255, 255, 0.06)"
    field-border: "rgba(255, 255, 255, 0.36)"
    grid-line: "rgba(255, 255, 255, 0.04)"
    error: "#e48a7d"
    warning: "#d8b066"
    success: "#8fbb94"
    tone-slate: "#a3b4d6"
    tone-lavender: "#bab1e0"
    tile-sage: "#5f7a5b"
    tile-lavender: "#6f6894"
    tile-slate: "#5a6c8a"
    tile-ochre: "#8c6f45"
    tile-clay: "#8f5f57"
    tile-ash: "#55554f"
data:
  categorical: ["#1E468F", "#A96500", "#438F62", "#642213", "#7B5BAA", "#5C5B52"]
  sequential: ["#D0D8E5", "#A3B2CB", "#778DB1", "#4E6997", "#2A4778"]
  diverging: ["#375587", "#6881AA", "#DFDEDA", "#A67068", "#804037"]
  variants:
    dark:
      categorical: ["#6894BD", "#B98A00", "#73BF8E", "#B16369", "#C4A2EF", "#D4D1C6"]
      sequential: ["#252E3D", "#40506C", "#5D759E", "#7F9CCD", "#AAC5F2"]
      diverging: ["#A0BFF2", "#718AB4", "#2E2E2B", "#B07970", "#EDABA0"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [ink-subtle, paper, body]
  - [ink-subtle, surface, body]
  - [ink-subtle, field, body]
  - [ink, surface, body]
  - [ink-muted, surface, body]
  - [ink, well, body]
  - [ink-muted, well, body]
  - [ink-subtle, well, body]
  - [on-accent, accent, body]
  - [on-accent, accent-hover, body]
  - [tone-slate, surface, body]
  - [tone-lavender, surface, body]
---

# 暖石墨与墨色行动

## 要点

- 暖石墨中性色承担全部结构：底面 `paper`，玻璃 `glass`（不透明等效 `surface`），文字 `ink` / `ink-muted` / `ink-subtle` 三档。
- 墨（`accent`）是唯一的行动色，同时承担选中和焦点；一个任务区只有一个墨色主行动。色相从不承担「下一步」。
- 方块色 `tile-*` 只出现在阶段和方块团里，对纸面不足 3:1，不承载文字；需要在这些色相上排字时用 `tone-slate`、`tone-lavender`。
- 方块团的团心默认用 `tile-ochre`；题材有理由时从六个方块色里另取一个，一件作品只取一个，外围始终是 `tile-ash` 的灰阶。中性色几乎不带色相，团心是画面里唯一看得出的颜色，所以不同时用两个。
- 玻璃有两种厚度：面板用 `glass`，弹层用更厚的 `glass-overlay`。带遮罩的弹层背后只压 `overlay`（浅色约两成墨）：压得再暗，磨砂会把背后化成一片灰。
- 玻璃里的井用 `well`（一层半透明的白，深色时只提亮一点），边界是 `well-ring` 的发丝环；输入框的井是不透明的 `field`。
- 数据图的序列用数据色板的分类色，是例外，只用在数据图上：它们由方块色的色相加深而来（深色变体提亮），对纸面都过 3:1，依次是石板、赭、鼠尾草、陶土、灰紫、灰。同一张图不混用分类色和方块色。
- 网页和应用界面里，状态色 `info`、`success`、`warning`、`error` 只表达信息、成功、待注意、失败，并且总与文字、图标或形态一起出现。
- 不用渐变底、渐变字、单一色相主题或不透明白卡片堆叠。
- 深色变体不是反色：同一语义层级换成炭黑底、近白墨，墨色按钮变成近白底、炭黑字。

## 适用与边界

两个变体：`light`（默认）与 `dark`。网页跟随系统深浅色切换，海报每件只取一个。两个变体各有一组数据色板，网页跟随系统时深色块一并改写 `--data-*`。
