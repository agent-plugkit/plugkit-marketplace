---
id: soft-veil
category: shape
nature: value
name: 圆头的一小片，软角的开口
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [veiled-frame]
conflicts: []
tokens:
  radius-control:
    value: 28px
    role: 按钮、输入框、分段：两头是圆的
  radius-container:
    value: 14px
    role: 掀开的一大块（照片、面板）
  radius-overlay:
    value: 20px
    role: 弹窗、抽屉朝里的角
  radius-badge:
    value: 6px
    role: 表里掀开的一格、复选框
  control-height:
    value: 42px
  row-height:
    value: 44px
  rule-width:
    value: 1px
  rule-state:
    value: 2px
    role: 焦点、当前项的线
---

# 圆头的一小片，软角的开口

## 要点

- 三种形状，各管一件事：**圆头长条**是能按、能填的（按钮、输入框、分段）；**软角的方口**是掀开的地方（要处理的一格、照片、选中的勾）；**没有形状的**是读的（表格、正文直接在纱上，只用细线分）。
- 大块的纱的边是弯的，由纱自己来；控件不学它，不给按钮和输入框画波浪边。
- 分组靠距离和一条 `rule`，不靠框和卡片。
- 焦点是离控件 3px 的一圈 `rule-state` 描边，角跟着控件走；在掀开的深色处换成 `on-photo` 的描边。

## 适用与边界

海报和演示里没有控件，只用到 `radius-container`（照片的开口）和 `radius-badge`。
