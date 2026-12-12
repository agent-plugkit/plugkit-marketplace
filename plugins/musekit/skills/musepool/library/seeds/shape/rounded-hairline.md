---
id: rounded-hairline
category: shape
nature: value
name: 网格上的圆角矩形
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [frosted-grid]
conflicts: [zero-radius-hairline, thick-border]
tokens:
  radius-control:
    value: 6px
    role: 按钮、输入框、tooltip
  radius-container:
    value: 14px
    role: 顶层玻璃面板
  radius-overlay:
    value: 18px
    role: 弹窗
  radius-badge:
    value: 5px
    role: chip
  radius-md:
    value: 10px
    role: 导航条、分段轨道、二级分组
  rule-width:
    value: 0.5px
    role: Retina hairline：玻璃边、分组行、字段边界
  rule-state:
    value: 1.5px
    role: 焦点与出错时的墨色 ring
  radius-key:
    value: 4px
    role: 键帽
  radius-tile:
    value: 2px
    role: 数据方块；像素进度的小格取它的一半
  control-height:
    value: 32px
    role: 应用界面的按钮与输入框；小号 28px，官网和落地页的主操作 40px
  row-height:
    value: 36px
    role: 应用界面的表格行；表头矮一级，32px
---

# 网格上的圆角矩形

## 要点

- 圆角只有四档：6（按钮、字段）/ 10（导航条、分组）/ 14（顶层玻璃）/ 18（弹窗）；不在作品里另造圆角。
- 网格语汇里的方块更方：数据方块 `radius-tile`（热力格可以到 3px），键帽 `radius-key`，chip `radius-badge`。
- 控件三档高：28 / 32 / 40px。应用界面默认 32px（`control-height`），工具行里的小按钮 28px，官网和落地页的主操作 40px；表格行 `row-height`，表头 32px。
- 完整圆形只给状态圆点，不用于按钮、chip 或进度条。
- 边界默认 0.5px hairline；焦点是 `rule-state` 的墨色 ring：按钮、选择控件和标签页离开 2px，输入框贴着井的边，表格行画在行内。出错是 `error` 边界加一圈两倍 `rule-state` 宽的淡 `error` 外环（16%），并配文字。

## 适用与边界

海报按 1 倍导出时 0.5px 会被栅格化成很淡的线，改用 1px；印刷或 2 倍导出时保持 0.5px。
