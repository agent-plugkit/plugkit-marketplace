---
id: raw-primary
category: color
nature: value
name: 白底与原色大板
status: draft
scenes: [graphic, web, slides, data]
affinity: [neo-brutalism]
conflicts: []
tokens:
  paper:
    value: "#FFFFFF"
    role: 底，纯白，不带奶油色
  ink:
    value: "#0A0A0A"
    role: 文字、粗边和厚度
  ink-muted:
    value: "#404040"
    role: 次要文字：单位、口径、来源、不用人管的状态
  accent:
    value: "#FFD21F"
    role: 主色：放大字的那块板、主按钮、选中的那一项
  accent-2:
    value: "#FF8CC6"
    role: 第二色：放东西的那块板；界面里只给要人处理的事
  accent-3:
    value: "#7CD0FF"
    role: 第三色：一份作品有好几页时，换着给放东西的那块板用；同一个版面里不和第二色一起铺大板
  on-accent:
    value: "#0A0A0A"
    role: 三种色板上的文字
interface:
  rule:
    ref: ink
    role: 分隔线是纯黑实线，粗细归形态 Seed 管
  field-border:
    ref: ink
    role: 控件边是纯黑实线，粗细归形态 Seed 管
  hover:
    value: "#EDEDED"
    role: 悬停的格子和行垫一层灰，不用彩色：彩色只说「选中」和「要处理」
  selected:
    ref: accent
    role: 选中的格子和行整块涂主色，再加一个「✓」；上面的字都是墨色，状态只用词和小方块说
  focus:
    value: "#1F4FE0"
    role: 焦点框是钴蓝粗线：黑边、黑厚度已经到处都是，黑框看不出来
  info:
    value: "#2069BE"
    role: 说明：一格实底里的「i」
  success:
    value: "#007935"
    role: 后端确认过的结果：一格实底里的「✓」
  warning:
    value: "#AD5200"
    role: 快出问题、还没出：一格实底里的「!」
  error:
    value: "#D0021B"
    role: 出错字段的边和旁边的说明；危险按钮上的字
variants:
  yellow:
    accent: "#FFD21F"
  pink:
    accent: "#FF8CC6"
    accent-2: "#FFD21F"
  lime:
    accent: "#B6F03C"
data:
  categorical: ["#1F4FE0", "#E8461E", "#0E8F4F", "#B0389E", "#6B11B0", "#296676"]
  sequential: ["#CFE0FF", "#94B4FF", "#5784FF", "#2456E8", "#0A2FA8"]
  diverging: ["#1F4FE0", "#8FA4E4", "#E6E6E6", "#D898C2", "#B0389E"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [on-accent, accent, body]
  - [ink, accent-2, body]
  - [ink, accent-3, body]
  - [paper, ink, body]
  - [focus, paper, ui]
  - [focus, accent-2, ui]
---

# 白底与原色大板

## 要点

- 底是纯白，彩色只以整块的大板出现，平涂，四边是黑线。字永远是黑色。
- 一个版面里彩色大板至多两块、两种颜色：放大字的那块用 `accent`，放东西的那块用 `accent-2`。其余都是白的。颜色一多，每块都在喊，读者反而不知道先看哪。
- 界面里颜色有固定的意思：主色是「选中」和「按这里」，第二色是「要人处理」。没有这两个意思的地方是黑白的，所以一眼就能找到该看的地方。
- 主色和第二色都不当文字色：黄、粉、青放在白底上几乎没有对比。状态色是为文字算过对比度的深色。

## 适用与边界

适合活动、创意工具、年轻品牌和需要直接、有力的场合。不适合需要安静和信任感的内容（医疗、金融说明）。数据图里主色只做带黑边的填充，用来标结论说到的那一项；线、点和要分几类的序列用数据色板里的深原色，柱和块照样加黑边，最多 6 类，超出就合并为「其他」或分面。橙红与绿在色盲下只勉强分得开，每个序列还要直接写上名字。
