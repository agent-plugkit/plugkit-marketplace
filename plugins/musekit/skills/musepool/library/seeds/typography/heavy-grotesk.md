---
id: heavy-grotesk
category: typography
nature: value
name: 撑满板的粗黑字
status: draft
scenes: [graphic, web, slides]
affinity: [neo-brutalism]
conflicts: []
tools: [assets/block-type.js]
tokens:
  font-display:
    value: Archivo
    role: 西文和数字的大字
  font-text:
    value: Archivo
    role: 西文正文与按钮
  font-cjk:
    value: Noto Sans SC
    role: 中文全部层级
  weight-display:
    value: 900
  weight-text:
    value: 500
  weight-strong:
    value: 900
    role: 按钮、选中的项、要处理的词
  size-display:
    value: 340px
    role: 参照值：四个字一行撑满 1440px 宽的板；实际字号由板的宽和字数定
  size-headline:
    value: 88px
  size-title:
    value: 30px
  size-body:
    value: 18px
  size-meta:
    value: 15px
  leading-display:
    value: 0.9
  leading-display-cjk:
    value: 1.05
  leading-headline:
    value: 1.1
  leading-title:
    value: 1.25
  leading-body:
    value: 1.5
  tracking-display:
    value: "-0.04em"
    role: 不撑满的大字和大数；撑满板的字用 0
  tracking-meta:
    value: "0"
---

# 撑满板的粗黑字

## 要点

- 大字不是放在板上，是把板占满：一行字的墨迹左右到边、上下也到边，四周留一样宽的一圈。宽靠字号到位，高靠上下拉伸到位。用 `assets/block-type.js` 量墨迹再撑，不靠眼睛对。
- 拉伸在 0.72 到 1.4 倍之间：四个字排一行约 1 倍，两个字排一行约 0.75 倍，看着是一块砖。超出就改板的高矮，或者换几个字一行，不硬拉。
- 每个版面只有一块撑满的字。其余标题用 `size-headline` 的 900，齐左，不拉伸。
- 只有两档粗细：该先看的、能按的、选中的是 900，其余是 500。灰度里也分得开。
- 数字用 Archivo，成列时配 `font-variant-numeric: tabular-nums`；大数用 900、`tracking-display`。

## 适用与边界

撑满的字只给两到六个字的名字、一个数。句子不撑：超过八个字时，字缩得太小，板就空了。正文、表格、说明一律常规字重。
