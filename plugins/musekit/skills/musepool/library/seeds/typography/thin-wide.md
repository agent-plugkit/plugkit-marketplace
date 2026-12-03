---
id: thin-wide
category: typography
nature: value
name: 细宽字
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [light-field]
conflicts: []
tokens:
  font-display:
    value: Jost
    role: 西文大写小标、年份和大数字：细的几何无衬线
  font-text:
    value: Jost
    role: 西文正文、数字和日期
  font-cjk:
    value: Noto Sans SC
    role: 中文标题和全部中文正文
  weight-display:
    value: 200
    role: 年份和大数字
  weight-display-cjk:
    value: 200
    role: 中文标题：细到笔画像光里的线
  weight-text:
    value: 300
    role: 正文、说明和控件
  weight-strong:
    value: 400
    role: 需要稍重一点的地方：表头之外的短标签、状态文字、按钮；不用更粗的字重
  size-display:
    value: 84px
    role: 首屏或海报的主标题，参照值；标题短时可以更大，但只占画面一小块
  size-headline:
    value: 40px
    role: 章节标题
  size-title:
    value: 21px
    role: 小标题、卡片标题
  size-figure:
    value: 64px
    role: 大数字和日期：西文细字
  size-body:
    value: 16px
    role: 官网正文和内容文字（日程条目、卡片说明）
  size-ui:
    value: 14px
    role: 应用界面的表格、控件和正文；官网只给按钮、选项和回执
  size-meta:
    value: 12px
    role: 大写小标、表头、说明和图注
  leading-display:
    value: 1.18
  leading-headline:
    value: 1.3
  leading-title:
    value: 1.4
  leading-body:
    value: 1.75
  leading-meta:
    value: 1.6
  tracking-display-cjk:
    value: 0.2em
    role: 中文标题的字距：拉开，字与字之间透光
  tracking-display:
    value: 0.06em
    role: 年份和大数字
  tracking-caps:
    value: 0.22em
    role: 西文大写小标
  tracking-body:
    value: 0.02em
---

# 细宽字

## 要点

- 字细、宽、疏。中文标题用 `font-cjk` 的 `weight-display-cjk`，字距 `tracking-display-cjk`；年份和大数字用 `font-display` 的 `weight-display`。正文 `weight-text`，最重只到 `weight-strong`，不用 500 以上的字重：这个风格里没有粗字。
- 标题只占画面一小块：海报和首屏的主标题宽不超过画面的约一半（竖屏放不下时不超过约六成，字号按视口宽封顶），四周留大片照片，用字号和字距撑出分量，不靠加粗、不横跨画面。
- 西文小标全大写，`font-display` 配 `tracking-caps`、`size-meta`，和中文名并排或在它下面一行，读作同一件事的另一种语言，不是装饰词。
- 层级靠字号和字距：标题、章节标题、小标题三档拉开，说明退到 `size-meta` 和 `ink-muted`；同一屏的内容字（标题、导语、正文、说明）不超过四个字号，导航、按钮这类界面字不算在内。应用界面的表格和控件用 `size-ui`。
- 数字用 `font-text` 的 tabular numbers；大数字（日期、计数）用 `size-figure` 的细字，配一行 `size-meta` 的短标签。
- 细字重在小字号上会发虚：12px 以下不用 300 以下的字重，照片上的字不小于 `size-meta`。

## 适用与边界

细字依赖清楚的背景：照片上的字都要落在安静处（见颜色 Seed 的 `photo-quiet`）。网页字体加载失败时回退到系统细体，标题的宽度和换行会变，所以标题行宽留出余量，不卡在一行的边上。
