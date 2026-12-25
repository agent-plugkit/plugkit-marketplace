---
id: cell-steps
category: spacing
nature: value
name: 半格一档
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [frosted-grid]
conflicts: []
tokens:
  space-unit:
    value: 4px
  space-scale:
    value: [4, 8, 12, 16, 20, 24, 40, 48, 60, 80, 90, 120]
    role: 像素值。20 以上是整格：20px 的格取 20、40、60、80、120，海报取 24、48，手机取 16，演示取 60、90、120
  panel-padding:
    value: 40px
    role: 玻璃的边到字，2 格
---

# 半格一档

## 要点

- 20 以下只在组件里用：图标和词、标签和框。20 以上按格走：同组 1 格，组和组 2 格，段和段 4–6 格。
- 字离玻璃的边至少 `panel-padding`；玻璃的弧越大让得越多，字的方框不切到弧上。
- 两块玻璃之间至少留 3 格，再近看着像要粘到一起。

## 适用与边界

表格里格子挨着格子，中间只隔方格那条线，不另加间距。
