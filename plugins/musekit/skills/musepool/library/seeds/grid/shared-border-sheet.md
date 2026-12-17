---
id: shared-border-sheet
category: grid
nature: rule
name: 共边闭合图纸与坐标封套
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [datasheet-ledger]
conflicts: [off-center-void, ma-interval]
tokens:
  canvas-width:
    value: 1440px
    role: 参照画布宽：网页是参照视口宽，平面与演示由场景覆盖给出
  canvas-height:
    value: 900px
    role: 参照画布高：网页是首屏参照高
  columns:
    value: 12
  gutter:
    value: 16px
    role: 12 栏定位参照间隙；图纸内部相邻格直接共边相接（cell-gap 为 0）
  margin:
    value: 48px
    role: 规格书外框封套四周留白
  cell-gap:
    value: 0px
    role: 共边规格单元格间隙：相邻区块共用一条 1px 框线，不留缝隙
---

# 共边闭合图纸与坐标封套

## 要点

- 整张画面由一道 1px 闭合外框线（`grid-border`）统摄，外缘贴附等宽坐标标尺带（横向 `A–E`，纵向 `01–04`），形成标准 IC 工程规格书的封套骨架。
- 封套内部一切区块遵循「共边闭合（`cell-gap: 0px`）」原则：相邻单元格共用同一条 1px 框线（通过边框折叠或负 1px 合并），绝不出现双线叠粗或漂浮圆角卡片间隙。
- 顶行右侧固定为多格「图纸铭牌栏（Title Block）」，依次登记文档编号、版本号、比例尺与页码；下方按 8 + 4 或 7 + 5 划分为左侧主账表/参数矩阵与右侧引脚拓扑图或游标检视区。
- 切换多视图或分册时，在规格书封套顶沿贴接 45° 切角阶梯分册耳标（`01 // ...`），让标签页长在规格书本体上而非漂浮在空白处。

## 适用与边界

平板（1100px 以下）外边距收窄到 32px，右侧引脚图或检视区改排在主账表下方并继续共边衔接；手机（767px 以下）退为 4 栏单列共边封套，外缘坐标尺简化为顶部单行刻度，保留 1px 共边线与双细线表头。
