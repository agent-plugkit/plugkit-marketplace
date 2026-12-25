---
id: glyph-serif
category: typography
nature: value
name: 一个跨过纱边的大字
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [veiled-frame]
conflicts: []
tokens:
  font-display:
    value: Noto Serif SC
    role: 大字，只写一个汉字
  font-text:
    value: Source Serif 4
    role: 西文和数字；日期、西文名用它的斜体
  font-cjk:
    value: Noto Serif SC
    role: 其余中文
  weight-display:
    value: 700
    role: 大字
  weight-strong:
    value: 600
    role: 名称、标题、当前项
  weight-text:
    value: 400
  weight-figure:
    value: 300
    role: 大的斜体数字
  size-display:
    value: 650px
    role: 大字，约画面高的七成；按画面挑，跨得过纱边才算数
  glyph-lean:
    value: -0.13
    role: 大字往右上切斜多少（竖笔）
  glyph-rise:
    value: -0.09
    role: 横笔往右抬多少
  glyph-narrow:
    value: 0.92
    role: 大字收窄到多少
  glyph-tall:
    value: 1.1
    role: 大字拉长到多少
  size-headline:
    value: 44px
    role: 活动名、页名、每一屏的标题
  size-figure:
    value: 72px
    role: 一个要紧的数，细的斜体数字
  size-date:
    value: 38px
    role: 日期，斜体
  size-subtitle:
    value: 24px
    role: 标题下面的西文名，斜体
  size-title:
    value: 22px
    role: 小标题、人名、弹窗标题
  size-body:
    value: 17px
  size-ui:
    value: 16px
    role: 控件和表格里的字
  size-meta:
    value: 14px
    role: 表头、说明
  leading-headline:
    value: 1.3
  leading-title:
    value: 1.4
  leading-body:
    value: 1.7
  leading-meta:
    value: 1.5
  tracking-headline:
    value: "0.04em"
  tracking-body:
    value: "0.03em"
    role: 衬线中文小字略拉开
---

# 一个跨过纱边的大字

## 要点

- 一张画面只有**一个大字**，是名称或主题里最要紧的那个汉字（春季开放日的「春」、修理站的「修」）。它是图形，不是标题：全名另写一行真的字，两处不重复念。
- 大字切斜、收窄、拉长（`glyph-lean`、`glyph-rise`、`glyph-narrow`、`glyph-tall`），像被同一阵风带着往右上走。照片里的东西往左动，就把切斜反过来。其余的字不切斜。
- 笔画粗、部件少的字好看，也断得清楚；笔画太多（二十画以上）的换一个字。跨过纱边以后，盖住一半仍然要认得出来。
- 往下只有两种声音：**中文正着写**（`font-cjk`，标题 600，其余 400），**西文和数字斜着写**（`font-text` 的斜体：日期、西文名、当主角的大数）。中文不套斜体，浏览器会硬扭；切斜的只有那一个当图形用的大字（空状态的「空」也算）。
- 标题不和大字抢：海报上全名约是大字的二十分之一，日期比全名大一点。中间不再插别的字号。
- 数字单独做主时（占比、人数）用 `weight-figure` 的细斜体，尺寸给足，周围空着。
- 界面里的计数、名额、时刻用正体的 tabular numbers，同一列对得齐。

## 适用与边界

英文作品没有合适的汉字时，用一个首字母（大写，`Source Serif 4` 700），规则不变。大字由用户指定时照用。应用界面、图解、数据图、演示的内容页不放大字。
