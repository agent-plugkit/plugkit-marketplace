---
id: raw-primary
category: color
nature: value
name: 奶油底与原色撞色
status: draft
scenes: [graphic, web, slides, data]
affinity: [neo-brutalism]
conflicts: []
tokens:
  paper:
    value: "#FFF8E7"
    role: 奶油色底
  ink:
    value: "#0A0A0A"
    role: 文字、粗边框与硬阴影
  ink-muted:
    value: "#3D3B36"
    role: 次要文字
  accent:
    value: "#FFD23F"
    role: 主色块：主操作、主板、标题底色，也是选中色
  accent-2:
    value: "#FF7AB6"
    role: 第二色块：贴片、标签与分类
  accent-3:
    value: "#3EC5F0"
    role: 第三色块：悬停色，也可以铺辅助的小板；可点的格子不放在这种板上，否则悬停看不出
  on-accent:
    value: "#0A0A0A"
    role: 色块上的文字
interface:
  rule:
    ref: ink
    role: 分隔线用纯黑实线，宽度归形态 Seed 管
  field-border:
    ref: ink
    role: 控件边界用纯黑实线，宽度归形态 Seed 管
  hover:
    ref: accent-3
    role: 可点的格子和表格行悬停时填第三色，和选中的主色分开；悬停的格子上只放墨色字，不放状态文字和状态色。粉色变体里两色去色后几乎一样亮，所以悬停行的行尾一律出一个「→」
  selected:
    ref: accent
    role: 单选格和表格选中行填主色，格内或行首复选框里一个「✓」；选中的格子上只放「✓」和墨色字，不放状态文字和状态色
  focus:
    ref: ink
    role: 焦点框用 `rule-state` 黑线，只加框不填色
  info:
    value: "#2069BE"
    role: 信息标签：实底配 `on-info` 字，或浅底配这个颜色的字
  success:
    value: "#007935"
    role: 完成标记：主色板上的「✓」徽标
  warning:
    value: "#945D00"
    role: 待注意标签
  error:
    value: "#C52B30"
    role: 出错标签：实底配 `on-error` 字，贴在出错字段旁边；字段边框加粗到 `rule-state`
variants:
  yellow:
    accent: "#FFD23F"
  pink:
    accent: "#FF7AB6"
    accent-2: "#FFD23F"
  lime:
    accent: "#B8F25C"
data:
  categorical: ["#1F4FE0", "#E8461E", "#0E8F4F", "#B0389E", "#6B11B0", "#296676"]
  sequential: ["#CFE0FF", "#94B4FF", "#5784FF", "#2456E8", "#0A2FA8"]
  diverging: ["#1F4FE0", "#8FA4E4", "#E6E0D2", "#D898C2", "#B0389E"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [on-accent, accent, body]
  - [ink, accent-2, body]
  - [ink, accent-3, body]
  - [paper, ink, body]
---

# 奶油底与原色撞色

## 要点

- 色块是主角：鲜明的原色平涂在奶油色底上，每块都有黑色粗边框；文字永远是黑色，放在色块里。
- 色块按角色分工：`accent` 给主操作、主板和选中，`accent-2` 给贴片和标签，`accent-3` 给悬停和辅助的小板；一页里三种以内。选中和悬停用两种色块分开，又各带一个符号（选中「✓」、悬停「→」），去色后也分得开。
- 主色和色块永远不做文字色：黄、粉、青放在奶油底上几乎没有对比。状态色是为文字算过对比度的深色，可以做说明文字和图标。

## 适用与边界

适合活动、创意工具、年轻品牌和需要直接、有力、带点挑衅的场合。不适合需要安静和信任感的内容（医疗、金融说明）。数据图的序列不用黄、粉、青三个色块：它们在奶油底上不到 3:1，柱子、线和点都会发虚。改用数据色板里的深原色：蓝、橙红、绿、品红，仪表盘要更多类时再往后取紫和深青；柱和块照样加黑边框，最多 6 类，超出就合并为「其他」或分面。橙红与绿在色盲下只勉强分得开，每个序列还要配直接标注或图案。三个色块仍然可以做图表所在的板和标题底。
