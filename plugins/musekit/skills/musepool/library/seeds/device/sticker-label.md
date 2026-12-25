---
id: sticker-label
category: device
nature: rule
name: 压缝的东西和一张贴纸
status: draft
scenes: [graphic, web, slides]
affinity: [neo-brutalism]
conflicts: []
tokens:
  sticker-tilt:
    value: 6deg
    role: 贴纸歪多少；4 到 8 度之间
checks:
  roles:
    thing: 压在两块大板接缝上的那一件东西
  rules:
    - kind: covers
      item: thing
      over: panel
      count: 2
---

# 压缝的东西和一张贴纸

## 要点

- 封面上只有一件东西，立在两块大板的接缝上：顶上伸进放字的板一点点，不碰字的笔画，其余在下面那块板里。它把两块板钉在一起，也是标题字以外唯一抢眼的。
- 内容里有好几件时，挑一件最认得出、轮廓最简单的；别的留到要人挑的那一屏，排成一样大的格子。
- 至多再加一张贴纸：白底、粗黑边、有厚度，歪 `sticker-tilt`，写一件会变的事（「报名中」「今天开幕」）。它放在东西旁边的空处，是整个版面里唯一歪的。没有这样的事就不贴。
- 界面里的小贴纸（「剩 1 个名额」）不歪：白底黑边，词前可以有一个状态小方块。

## 适用与边界

贴纸写的必须是真的，不编「火爆」「仅剩」。箭头、星爆、手绘圈、跑马灯条带都不用：主角已经有了，再加就乱。
