---
id: whole-cells
category: grid
nature: rule
name: 一切落在格上
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [frosted-grid]
conflicts: []
tokens:
  canvas-width:
    value: 1440px
    role: 72 格：网页是参照视口宽
  canvas-height:
    value: 900px
    role: 45 格：网页是参照视口高
  columns:
    value: 6
    role: 每栏 9 格
  gutter:
    value: 40px
    role: 2 格
  margin:
    value: 80px
    role: 4 格
---

# 一切落在格上

## 要点

- 底面的方格就是尺：东西的方块、玻璃的直边、表格的行和列、条的两头，都落在整格上。文字的左边线也取一条方格线，再往里让 2 格左右的内距。
- 一张画面分两半：一半放字，一半放东西。东西大约占画面的一半，从玻璃底下穿过去，露在外面的不少于三分之一，脸、嘴、把手这类认得出它的地方留在外面。
- 玻璃从放字的那一半伸到东西上面。东西朝哪边看，就把空的那边留给字。
- 东西和标题的笔画不相交。东西可以出画，被画面的边切掉的部分不超过四分之一。
- 画布的宽高取整格；视口不是整格时从左上角铺起，余下的留在右边和底边。

## 适用与边界

窄屏上下排：玻璃在上放字，东西在下，玻璃的圆头往下伸。宽过 1600px 时整个版心居中，往左对到最近的方格线，方块和表格才不会骑在线上。
