---
id: routed-round
category: typography
nature: value
name: 铣刀刻出来的圆头字
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [tactile-chassis]
conflicts: []
tokens:
  font-display:
    value: National Park
    role: 大数字、钟点、日期：路牌上铣刀刻的那种圆头字
  font-text:
    value: National Park
    role: 西文正文、刻度上的数字
  font-cjk:
    value: Noto Sans SC
    role: 全部中文；大标题由工具把笔画的头磨圆
  weight-display:
    value: 400
    role: 80px 以上：笔画约一把铣刀粗，不是粗黑字
  weight-headline:
    value: 300
    role: 32–80px 的标题、日期
  weight-text:
    value: 400
  weight-strong:
    value: 600
    role: 键上的字、当前项、品牌名
  size-display:
    value: 272px
    role: 首屏的标题：两三个字，刻进面板
  size-headline:
    value: 64px
    role: 章节标题
  size-title:
    value: 32px
    role: 小标题、弹层标题
  size-figure:
    value: 120px
    role: 指针指着的那个数
  size-date:
    value: 52px
    role: 键上的日期、并列的几个数
  size-body:
    value: 18px
  size-ui:
    value: 16px
    role: 键、输入框、表格
  size-meta:
    value: 15px
    role: 表头、刻度、图注
  leading-display:
    value: 1.06
  leading-headline:
    value: 1.25
  leading-title:
    value: 1.35
  leading-body:
    value: 1.7
  leading-meta:
    value: 1.5
  tracking-display:
    value: -0.01em
    role: 大数字
  tracking-body:
    value: 0
---

# 铣刀刻出来的圆头字

## 要点

- 字是刻出来的：笔画一样粗，头是圆的，填了漆。西文和数字用 National Park，它本来就是照铣刀刻的路牌画的；中文用 Noto Sans SC，字重 300–400，大标题交给 `assets/chassis.js` 把笔画头和内角磨圆（`data-engrave="2"`）。**不用粗黑字**：再粗的笔画铣刀走不出来，也压住窗里的东西。
- 大字挑最短的说法，两到四个字，一行。海报上约占画面宽的一半，字更多时铺满一行。
- 指针指着的那个数是第二个大字：`size-figure`，和指针在同一条水平线上，上面一行小字说它是什么。同一屏只有一个。
- 刻在面板上的字有深浅（左上暗、右下亮）；窗里的字、键上的字是印的，平的。正文、表格、小于 20px 的字都不刻。
- 刻度上的数、表格、钟点用等宽数字（`font-variant-numeric: tabular-nums`）。
- 只写读的人用得上的字。不加英文代号、编号、型号、铭牌，也不给标题配一句英文。

## 适用与边界

没有工具时大标题就是原来的字形，头是方的，也成立；不为了圆头换成圆体字库，圆体的字怀大、显得软。
