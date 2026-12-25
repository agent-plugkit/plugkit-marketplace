---
id: drafting-fangsong
category: typography
nature: value
name: 图纸上的长仿宋，斜着写的数
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [datasheet-ledger]
conflicts: []
tools: [assets/block-type.js]
tokens:
  font-display:
    value: Zhuque Fangsong (technical preview)
    role: 标题：制图字，压窄
  font-figure:
    value: Barlow Semi Condensed
    role: 量出来的数、日期、表里的数，一律斜体
  font-text:
    value: Barlow Semi Condensed
    role: 西文正文、混在中文里的数字，正体
  font-cjk:
    value: Noto Sans SC
    role: 中文正文、表格、按钮
  weight-display:
    value: 400
    role: 仿宋只有这一个字重
  weight-figure:
    value: 300
    role: 60px 以上的数
  weight-date:
    value: 400
    role: 日期、表里的数
  weight-text:
    value: 400
  weight-strong:
    value: 500
    role: 键上的字、选中的格、品牌名
  narrow-display:
    value: 0.7
    role: 大标题横向压到几成：`scaleX(0.7)`
  narrow-title:
    value: 0.78
    role: 80px 以下的标题压到几成
  size-display:
    value: 320px
    role: 首屏的标题：两三个字，正好卡在两根线之间
  size-headline:
    value: 76px
    role: 章节标题
  size-title:
    value: 40px
    role: 小标题、弹层标题
  size-figure:
    value: 150px
    role: 正在量的那个数，一屏一个
  size-date:
    value: 52px
    role: 日期、并列的几个数
  size-row:
    value: 30px
    role: 可以点的那一行数
  size-body:
    value: 18px
  size-ui:
    value: 16px
  size-meta:
    value: 14px
    role: 表头、图注、声明
  leading-display:
    value: 1
  leading-headline:
    value: 1.1
  leading-title:
    value: 1.2
  leading-body:
    value: 1.6
  leading-meta:
    value: 1.45
  tracking-display:
    value: 0
  tracking-body:
    value: 0
---

# 图纸上的长仿宋，斜着写的数

## 要点

- 标题是**长仿宋**：工程图纸上写字的那种字，朱雀仿宋横向压到七成（`narrow-display`），笔画细、站得直，一眼就是图纸。不加粗、不描边，也不换成黑体。80px 以下压到 `narrow-title`，再小就不用仿宋，用正文字体。
- 压窄的写法：`transform: scaleX(var(--narrow-title))`，`transform-origin: 0 50%`，再把让出来的宽收回去：`margin-right: calc(字数 * (var(--narrow-title) - 1) * 1em)`。
- **大标题卡在两根线之间**：字的墨迹左右各离线一样远，约是字宽的二十分之一。用 `assets/block-type.js`：把标题放进那一格，写 `data-fill="22" data-stretch="1.43 1.43"`，宽由线定，高跟着定。
- 标题两到四个字，挑和「量」有关、又说得出这件事的话。
- **数是斜的**：量出来的数、日期、表里的数用 `font-figure` 的斜体，和图纸上标的尺寸一样；大的用 300，小的用 400。单位跟在后面，约三分之一大。混在正文句子里的数字是正体；仿宋标题里的数字也换成 `font-figure` 的斜体，仿宋自带的数字又圆又软，和旁边量出来的数不像一家。表里的数右对齐、等宽（`tabular-nums`），小数点上下对齐，位数写齐。
- 标题里有数时，数用 `font-figure`，汉字用仿宋，一行里基线对齐，数比汉字小一成。
- 一屏最多三样字：一个仿宋标题、一个大数、其余都是 `size-body` 和更小的字。
- 只写读的人用得上的字：不加英文代号、编号、版本号、图号，标题不配英文。

## 适用与边界

朱雀仿宋是技术预览版，少数字没有，会落到系统的仿宋；标题定下来先看一遍字形。没有仿宋可用时宁可用细宋体压窄，不换成黑体。
