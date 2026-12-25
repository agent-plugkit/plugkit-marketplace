---
id: news-serif
category: typography
nature: value
name: 粗宋大字与黑体小字
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [broadsheet]
conflicts: []
tokens:
  font-display:
    value: Noto Serif SC
    role: 标题、刊名、日期、人名和大数：粗宋
  font-text:
    value: Noto Serif SC
    role: 成段的正文：宋体
  font-cjk:
    value: Noto Serif SC
    role: 中文正文和标题
  font-label:
    value: Noto Sans SC
    role: 说明、图注、按钮、表格和表单：黑体
  weight-display:
    value: 700
    role: 所有粗宋；再粗，拉长以后三角太尖
  weight-text:
    value: 400
  weight-strong:
    value: 700
  size-masthead:
    value: 38px
    role: 刊名
  size-display:
    value: 208px
    role: 参照值：头条的字号，六个字撑满 1344px；实际由栏宽和字数定
  size-headline:
    value: 80px
    role: 参照值：次一等的标题撑满栏以后的字号
  size-title:
    value: 32px
    role: 不撑满的小标题、日期、人名
  size-body:
    value: 18px
  size-meta:
    value: 14px
    role: 图注、表头的小字
  leading-display:
    value: 1
  leading-display-cjk:
    value: 1
  leading-headline:
    value: 1.15
  leading-title:
    value: 1.25
  leading-body:
    value: 1.6
  tracking-display:
    value: "0"
  tracking-meta:
    value: "0"
---

# 粗宋大字与黑体小字

## 要点

- 两副字：要人看见的用粗宋（标题、刊名、日期、人名、大数），要人读懂的用黑体（一句说明、事实、按钮、表格、图注）。成段的正文才用常规宋体。
- 粗宋只有一个字重。竖画粗、横画细、收笔有三角，拉长以后横画变结实，仍然认得出是宋体；更粗的字重拉长以后，三角会变成一排尖刺。
- 日期和数量用同一副粗宋写大：`04.12—04.18`、`112 个摊位`，单位跟在后面，同样大。界面里要上下对齐的数字用黑体的等宽数字（`font-variant-numeric: tabular-nums`）。
- 粗宋标题里的逗号、句号收成半个字宽（`font-feature-settings: "halt"`），不然后面空一截，像断成两句。起止之间的「—」在 `lang="zh-CN"` 的页面里会变成一根发丝、加粗也不变粗：在 `body` 上写 `font-feature-settings: "locl" 0`。`font` 简写会把这两项清掉，用了简写就在它后面再写一遍。
- 说明文字粗一档就够醒目（黑体 700，28–36px），不再另加颜色。

## 适用与边界

不用等宽字体、花体和哥特体。宋体小于 16px 横画会断，小字一律黑体。正文长过三行才分栏、两端对齐、段首缩进两字，这是内页的事，海报和首屏没有正文。
