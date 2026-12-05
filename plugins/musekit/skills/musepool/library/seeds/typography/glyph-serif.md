---
id: glyph-serif
category: typography
nature: value
name: 一个衬线巨字与斜体小字
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [veiled-frame]
conflicts: []
tokens:
  font-display:
    value: Noto Serif SC
    role: 巨字，只排一到三个汉字；也给标题和数字面板的大数字
  font-text:
    value: Source Serif 4
    role: 西文、数字和正文；它的斜体是唯一的中间档（副标题、日期、小标签里的西文）；中文落到 font-cjk
  font-cjk:
    value: Noto Serif SC
    role: 巨字以外的全部中文
  weight-display:
    value: 700
    role: 巨字和标题
  weight-text:
    value: 400
  weight-strong:
    value: 600
    role: 少用：弹层和面板的标题以外不加粗
  size-display:
    value: 240px
    role: 巨字的参照字号；实际按纱的内宽或高度推导
  size-figure:
    value: 72px
    role: 一个关键数字（价格、日期、待处理的人数）
  size-subtitle:
    value: 22px
    role: 斜体副标题、表头和标签页的日期
  size-title:
    value: 20px
    role: 标题、署名、弹层标题
  size-body:
    value: 16px
    role: 短句、正文、控件
  size-meta:
    value: 13px
    role: 标签、说明、声明；小大写的西文小标用 11px 起
  leading-display:
    value: 1
  leading-figure:
    value: 1
  leading-title:
    value: 1.3
  leading-body:
    value: 1.65
  leading-meta:
    value: 1.45
  tracking-body:
    value: "0.03em"
    role: 衬线中文小字略拉开，读起来松
  tracking-caps:
    value: "0.28em"
    role: 西文小大写的小标（No. 05、NAME、Edit shift）
  tracking-figure:
    value: "-0.02em"
checks:
  roles:
    glyph: 纱上的巨字
    title: 纱上组的标题或署名（size-title）
    figure: 纱下组的关键数字（size-figure）；没有就不标
  rules:
    - kind: scale
      group: veil
      item: glyph
      than: title
      min: 6
    - kind: scale
      group: veil
      item: glyph
      than: figure
      min: 2
      optional: true
---

# 一个衬线巨字与斜体小字

## 要点

- 每个画框只有一个巨字（或两三个字的极短词），默认是 `Noto Serif SC` 700。其余文字都很小；巨字和小字之间最多一档斜体：`font-text` 的斜体给系列编号后的副标题（`No. 05` 加一行斜体）、日期、表头和标签页，`size-subtitle`。
- 小标签写成「中文 · 斜体西文」（`搜索志愿者 Search`、`05.04 岗位 Post`），西文斜体比中文淡一级。西文小大写（编号、`NAME`、`Edit shift`）用 `tracking-caps`，只作小标，不作标题。
- 巨字的字号按纱推：竖条和角块里，整词的墨迹宽等于纱的内宽（字号 = 内宽 ÷ 字数，再按浏览器实测的墨迹宽微调）；横带里巨字和其余文字左右分开，字号按高度推：横带最高是 `veil-max` 乘画框高，巨字取 `size-display` 和「这个高度减去上下 `veil-padding` 和上组其余行」的较小值。纱出血到画框边，不用 `muse.py fit`（它按版心扣掉外边距）。
- 网页上纱的宽度随视口变：字体加载后用 canvas 量一次墨迹宽和左右、上下留白与字号之比，写成 CSS 变量；纱设 `container-type: inline-size`，巨字写成 `calc(100cqw / var(--ink))`，右侧留白用负 `margin-right` 抵消。巨字按墨迹对齐 `veil-padding`，不按 em 框：各字的左侧和顶部留白不同，用 `measureText` 的 `actualBoundingBoxLeft`、`actualBoundingBoxAscent` 量出后用负外边距对齐。
- 巨字可以一部分伸出纱，压到照片的安静处或亮处；小字只放在纱上。
- 推出字号后检查倍数：巨字至少是 `size-title` 的六倍；画框里有关键数字时，还要至少是 `size-figure` 的两倍。不够时依次：把巨字减到一个字、加宽纱、去掉关键数字；不降低倍数，也不放大标题。
- 数字用 `font-text` 的 tabular numbers；日期和计数可以用斜体。
- **无衬线可选**：照片是建筑、城市、霓虹这类硬朗的画面，或用户要现代、利落时，巨字换 `Noto Sans SC` 900，中文小字 `Noto Sans SC` 400 和 700，西文和数字 `Inter`，斜体一档换成 `Inter` 的常规体加 `tracking-caps` 的小大写；其余规则不变。整件作品只用一套，不混用。

## 适用与边界

巨字由用户给出时照原样用；用户没给时它是你创作的内容，按底线里「由你创作」的规则处理。不用等宽字体。
