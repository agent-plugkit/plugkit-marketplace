---
id: grotesk-cjk
category: typography
nature: value
name: 怪诞体两档
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [neo-swiss, swiss]
conflicts: []
archetype: Helvetica Neue
tokens:
  font-display:
    value: Inter
    role: 西文展示字；打开光学尺寸，大字自动换成收紧的展示字形
  font-text:
    value: Inter
    role: 西文正文、数字、编号
  font-cjk:
    value: Noto Sans SC
    role: 中文全部层级
  weight-display:
    value: 500
  weight-text:
    value: 400
  weight-strong:
    value: 500
  size-display:
    value: 112px
  size-headline:
    value: 56px
  size-title:
    value: 28px
  size-body:
    value: 17px
  size-meta:
    value: 14px
  leading-display:
    value: 1
    role: 西文展示字；多行叠成一块时用它，再小下伸笔画会碰到下一行
  leading-display-cjk:
    value: 1.08
    role: 中文展示字
  leading-headline:
    value: 1.1
  leading-title:
    value: 1.4
  leading-body:
    value: 1.6
  tracking-display:
    value: "-0.045em"
    role: 西文展示字
  tracking-display-cjk:
    value: "-0.015em"
    role: 中文展示字；汉字占满字身，只收一点
  tracking-headline:
    value: "-0.03em"
  tracking-title:
    value: "-0.01em"
---

# 怪诞体两档

## 要点

- 一个家族、两档字重（400 和 500）。层级只靠字号和位置，不加粗到 600 以上：字越大越不需要粗。
- 字号成倍跳：14 · 28 · 56 · 112，正文 17。一张海报通常只用两个字号，大的是小的六倍左右。
- 网页要写 `font-optical-sizing: auto`，字体地址带 `opsz` 轴，32px 以上才会换成展示字形；没有它，大字是放大的正文字形，字怀松、转角钝。
- 标题、英文名、日期可以同一个字号叠成一整块，不分主副；中文行取西文的 0.92 倍，两行看起来才一样大。
- 每行按墨迹对齐左轴，不按字身：汉字左移约 0.04em，圆头的西文字母约 0.05em，数字约 0.025em。放大到 200% 看左缘是不是一条直线。
- 数字不另用等宽字体。要上下对齐的数字（表格列、计数、时间）加 `font-variant-numeric: tabular-nums`；标题、正文和标签里用默认的比例数字：Inter 的等宽数字会把「.」「-」「:」也撑宽，「05.02」看起来像断开。
- 展示字号的日期，「.」和「—」两侧各补约 0.03em，负字距才不会把它们吃掉。

## 适用与边界

原型字体是 Helvetica Neue（版权字体，这里换成 style.md「字体」一节列出的开源字体）。备用镜像里的 Inter 没有光学尺寸轴，换用镜像时把展示字距收到 -0.055em 补偿。印刷导出可把中文换成思源黑体本地版本。
