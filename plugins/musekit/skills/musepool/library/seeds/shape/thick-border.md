---
id: thick-border
category: shape
nature: value
name: 粗黑边
status: draft
scenes: [graphic, web, slides]
affinity: [neo-brutalism]
conflicts: []
tokens:
  rule-width:
    value: 4px
    role: 板与板之间的线、键和弹层的边
  rule-fine:
    value: 2px
    role: 同一组里行与行之间的线，小方块和小格子的边
  rule-state:
    value: 4px
    role: 焦点框的粗细
  rule-current:
    value: 8px
    role: 导航里当前那一格底下的黑条
  focus-offset:
    value: 3px
    role: 焦点框离控件边多远
  box-size:
    value: 26px
    role: 复选框、单选框的边长
  unit-size:
    value: 14px
    role: 一人一个的小方块；中间隔 5px
  bar-height:
    value: 18px
    role: 数量条的高，连黑边
  control-height:
    value: 48px
  row-height:
    value: 50px
---

# 粗黑边

## 要点

- 全部直角。线只有两种粗细：`rule-width` 分开不同的事，`rule-fine` 分开同一件事里的几行。粗细一混，就看不出哪几行是一组。
- 相接的两格只画一条线，不叠成双线；出血到画布边的那一侧不画。
- 焦点框是 `focus` 色，离控件 `focus-offset`；相接的格子里外扩会被邻居盖住，改成往里收。

## 适用与边界

线围的是一件事，不给每一行字、每个词都加框。表格不画竖线：列靠对齐，行靠细线。
