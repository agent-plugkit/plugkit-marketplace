---
id: hairline-grid
category: texture
nature: value
name: 方格底面
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [frosted-grid]
conflicts: []
tokens:
  grid-size:
    value: 20px
    role: 一格的边长，也是方块的边长
---

# 方格底面

## 要点

- 整张底面铺满 `grid-size` 的方格，1px 的 `grid-line`，横竖各一层 `linear-gradient`，从左上角铺起，铺到画面的边。
- 格子大到缩小以后还看得见：海报缩到 400px 宽，仍然看得出是一格一格的。
- 方格只在底面。玻璃里面没有方格，方块盖住它占的格，只在块与块之间露出那条线。

## 适用与边界

不加粗线、十字刻度、坐标数字，它不是图纸。格距取整像素，不用百分比，不然线会发虚。
