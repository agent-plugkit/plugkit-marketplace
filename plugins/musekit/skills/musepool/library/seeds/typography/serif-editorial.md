---
id: serif-editorial
category: typography
nature: value
name: 编辑衬线
status: draft
scenes: [graphic, web, slides, data]
affinity: [editorial-serif]
conflicts: []
archetype: Tiempos Text
tokens:
  font-display:
    value: Source Serif 4
    role: 西文标题与展示字
  font-text:
    value: Source Serif 4
    role: 西文正文；导语与引文用斜体
  font-cjk:
    value: Noto Serif SC
    role: 中文全部层级
  font-voice:
    value: Zhuque Fangsong (technical preview)
    role: 中文的「另一种声音」：引文、导语、作者名、旁注、勘误、图注、要处理的状态词和出错说明；只用常规一个字重
  font-mono:
    value: IBM Plex Mono
    role: 编号、代码和文件名；日期、页码和统计数用西文衬线
  weight-display:
    value: 600
  weight-figure:
    value: 300
    role: 大数：西文衬线的细体，和半粗的宋体标题配成一对
  weight-text:
    value: 400
  weight-strong:
    value: 600
  size-display:
    value: 240px
    role: 大标题的参照值；标题总是占满版心，用 fit 推导
  size-headline:
    value: 60px
  size-title:
    value: 28px
  size-body:
    value: 19px
  size-meta:
    value: 15px
  leading-display:
    value: 1.0
  leading-display-cjk:
    value: 1.04
  leading-headline:
    value: 1.2
  leading-title:
    value: 1.3
  leading-body:
    value: 1.7
  tracking-display:
    value: "-0.015em"
  tracking-meta:
    value: "0"
---

# 编辑衬线

## 要点

- 一处极大，其余都小：封面标题占满版心（`size-display` 只是参照值），紧接着就落到 `size-title` 和 `size-body`，中间不摆次大的标题。宋体半粗放大以后，横细竖粗和三角形的收笔本身就好看，不加描边、阴影和渐变。
- 两种声音：标题、正文、标签、按钮用宋体；引文、导语、作者名、旁注、勘误、图注和要处理的状态词用 `font-voice` 的仿宋，西文用 `font-text` 的斜体。中文不做斜体（`font-synthesis: none`）。仿宋笔画细，比同级的宋体大 1px，最小 16px。
- 仿宋里的「1」像字母 I：仿宋句子里的数字和西文先走西文衬线，写成 `font-family: "Source Serif 4", var(--font-voice)`。
- 大数用 `font-display` 的 `weight-figure`，等高数字，字号约是旁边标题的三到四倍；目录的页码、表格里的数、日期用常规体，加 `font-variant-numeric: lining-nums tabular-nums`。等宽字体只写编号、代码和文件名；含中文或长破折号「—」的值改用正文字体。
- 正文 `size-body`，行距 1.7；字重只有常规、半粗和大数的细体三档，状态不靠加粗。

## 适用与边界

原型字体是 Tiempos Text（版权字体，这里换成 style.md「字体」一节列出的开源字体）。仿宋（朱雀仿宋）是技术预览版，常用字里有少数缺字；加载失败或一段里缺字多时，整段改用宋体淡墨，不让一句话里混两种字形。
