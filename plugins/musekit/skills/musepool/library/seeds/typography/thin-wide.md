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
    value: Montserrat
    role: 日期、时刻、年份和大数字：宽的几何无衬线，细到像一根线
  font-text:
    value: Montserrat
    role: 西文正文、数字、品牌名
  font-cjk:
    value: Noto Sans SC
    role: 中文标题和全部中文正文
  weight-display:
    value: 100
    role: 80px 以上的数字
  weight-display-cjk:
    value: 100
    role: 80px 以上的中文标题：笔画和发丝线一样细
  weight-headline:
    value: 200
    role: 20–80px 的标题、日期、数字
  weight-text:
    value: 300
    role: 正文、说明和控件
  weight-strong:
    value: 400
    role: 当前项、按钮、状态文字；不用更粗的字重
  size-display:
    value: 176px
    role: 首屏的主标题：两三个字；字多就按宽度缩小，不换行堆成一块
  size-headline:
    value: 44px
    role: 章节标题
  size-title:
    value: 22px
    role: 条目、卡片、弹层的标题
  size-figure:
    value: 84px
    role: 当主角的一个日期或数字
  size-date:
    value: 44px
    role: 并列的日期、时刻
  size-body:
    value: 16px
  size-ui:
    value: 15px
    role: 表格、控件
  size-meta:
    value: 14px
    role: 表头、说明、图注；再小细字就发虚
  leading-display:
    value: 1.16
  leading-headline:
    value: 1.45
  leading-title:
    value: 1.4
  leading-body:
    value: 1.75
  leading-meta:
    value: 1.6
  tracking-display-cjk:
    value: 0.14em
    role: 中文大标题的字距
  tracking-headline:
    value: 0.12em
    role: 章节标题、小标题
  tracking-display:
    value: 0.02em
    role: 数字
  tracking-caps:
    value: 0.3em
    role: 西文大写的品牌名
  tracking-body:
    value: 0.04em
---

# 细宽字

## 要点

- 字细、宽、疏，和发丝线是一种粗细：越大越细，80px 以上用 100，20–80px 用 200，正文 300，最重只到 400。分量来自大小和周围的空，不来自笔画。
- **标题挑最短的那一个说法**：两三个字，海报上约画面宽的一半，官网首屏约三成。活动全名、副题退成下面一行小字。大字只有一处。
- 数字当主角：日期、时刻、计数用 `font-display`，比旁边的中文大一到两档；同一页里当主角的数只有一个是 `size-figure`，其余 `size-date`。对齐的数用 tabular numbers。
- 中文大字的字距拉开，字与字之间透得过光；正文不拉。
- 西文只在本来就有西文的地方出现（品牌名、专名）。不给每个标题配一句英文小标。
- 细字靠大小和对比撑：14px 以下不用；14–16px 不用 200 以下的字重；照片上的字不小于 18px，一行说明也不用 200 以下。

## 适用与边界

细字要有安静的底：影子里或者照亮的墙上都行，不压在光的边上，也不压在树影上。字体加载失败会退回系统细体，标题行宽留余量，不卡在一行的边上。
