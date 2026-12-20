---
id: hairline-grid
category: texture
nature: value
name: 发丝方格底面
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [frosted-grid]
conflicts: []
tokens:
  grid-size:
    value: 10px
    role: 方格单元，也是像素场和数据方块的单位
---

# 发丝方格底面

## 要点

- 静态底面铺满 `grid-size`（10px）发丝方格，线宽 1px，线色 `grid-line`（浅色约 4.5% 墨，深色约 4% 白）：`linear-gradient` 横竖各一层，叠在 `paper` 上。
- 网页启用全视口交互画布（`density-field.js` 的 `mount()` 模式）时，推荐把交互方格放大到 16px，并可在每 5 × 5 格交点叠加极轻的建筑十字刻度（增强仪器图纸秩序感，同时减少高帧率像素重绘量）；首帧前或无脚本环境下用同格距 CSS 发丝方格无缝回退。
- 静态方格上可零散留几段静止短划，像方块团漂过留下的痕迹；数量少，不成图案。
- 方格只出现在底面，不进入按钮、输入框或文字背景；玻璃面板会把它虚化。
