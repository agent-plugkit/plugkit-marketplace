---
id: hard-shadow
category: depth
nature: value
name: 硬阴影
status: draft
scenes: [graphic, web, slides]
affinity: [neo-brutalism]
conflicts: []
tokens:
  elevation-raised:
    value: "6px 6px 0 0 #0A0A0A"
    role: 按钮、贴片、下拉菜单的实心错位阴影
  shadow-hover:
    value: "8px 8px 0 0 #0A0A0A"
    role: 悬停时加长的阴影
  elevation-overlay:
    value: "10px 10px 0 0 #0A0A0A"
    role: 对话框和浮在页面上的抽屉：比按钮浮得更高
  shadow-press:
    value: "2px 2px 0 0 #0A0A0A"
    role: 按下时的阴影：元素同时向右下移动 4px
---

# 硬阴影

## 要点

- 阴影是不模糊的黑色实心块，向右下错开，让按钮和贴片像贴纸一样浮起来。
- 交互时用阴影表达状态：悬停时加长到 `shadow-hover`，按下时缩短到 `shadow-press`，元素朝阴影方向移动同样的距离。
- 同一页里所有阴影方向一致；距离分三档：按下 `shadow-press`、静止的按钮和贴片 `elevation-raised`、弹层 `elevation-overlay`。
- 停用的按钮没有阴影：它按不下去，也就不浮起。

## 适用与边界

阴影只给能按的东西（按钮、下拉菜单）和会出现又消失的东西（贴片、对话框、浮起的抽屉）。表格行、导航和筛选的格子是墙的一部分，悬停、选中时只换填色，不浮起。拼板墙里相接的板不带阴影，否则接缝会变成一排浮起的卡片；海报可以给整面墙的外缘加一道阴影。所有东西都有阴影时，就没有东西浮起来了。
