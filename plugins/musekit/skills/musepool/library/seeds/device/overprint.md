---
id: overprint
category: device
nature: rule
name: 套印错位
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [mono-print]
conflicts: []
tokens:
  registration-offset:
    value: 3px
    role: 两版错开多少：字版往左上、物版往右下各移这么多
  mark-height:
    value: 6px
    role: 当前项下面两条墨的高
---

# 套印错位

## 要点

- 两版没有完全对准，边上各露出一条：左上是字版，右下是物版，中间叠成第三色。这条边是这个风格的签名，只给三种东西：主按钮、当前项下面的两条墨、物件的轮廓。
- 错位会动，而且有意思：悬停时两版再错开一点，按下去两版对准，边消失。对准就是办成了。
- 当前项（导航、筛选）下面是两条 `mark-height` 高的墨，字版在上，物版往右下错 `registration-offset`，叠住的部分是第三色。
- 强调就是再盖一版：柱状图里说到的那一根、流程图里的落点，都是在字版上再盖一层物版，变成第三色，不另找颜色。

## 适用与边界

错位在两边各露一条细边，不是往一个方向甩出去的一块影子：单边、超过 6px，就成了新粗野的硬阴影。小字、线和表格里的字永远对准，不错开。套准十字、色标条、齿孔、橡皮章这些印刷零件都不画，画了就成了道具。
