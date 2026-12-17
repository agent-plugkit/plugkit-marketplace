---
id: instrument-4
category: spacing
nature: value
name: 精密 4 阶梯
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [tactile-chassis, datasheet-ledger]
conflicts: []
tokens:
  space-unit:
    value: 4px
    role: 最小仪器与规格表间距步进
  space-scale:
    value: [4, 8, 12, 16, 20, 24, 32, 48, 64, 96, 128]
    role: 像素阶梯；margin 与 gutter 必须取自本阶梯
  panel-padding:
    value: 16px
    role: 模组舱位与规格区块默认内距
---

# 精密 4 阶梯

## 要点

- 高密度工作台与工程规格表的内部元素间距取 4–20px：图标与读数 4–8px，同组参数行 8–12px，模组舱位或规格格内距取 `panel-padding`（16px）。
- 机身模组舱位之间的分缝取 16–24px；共边闭合规格表内部单元格间隙为 `0px`，依靠 1px 共边线与内距拉开层次。
- 48px 及以上只用于外画布边距与大章节停顿，不平均撒在密集控件或表行之间。
- 所有场景及断点的 `margin`、`gutter` 均从 `space-scale` 取值，保证横向标尺与纵向节奏一致。

## 适用与边界

4px 步进兼顾高密度 SaaS 控制台、工程规格表（4 / 8 / 12 / 16 / 20 / 24）与平面/演示画布的宏观留白（32 / 48 / 64 / 96 / 128）。
