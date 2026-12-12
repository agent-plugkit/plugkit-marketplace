---
id: hairline-air
category: shape
nature: value
name: 发丝线与直角
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [light-field]
conflicts: [soft-rounded]
tokens:
  radius-control:
    value: 0
    role: 按钮、输入框和选择控件都是直角
  radius-badge:
    value: 0
    role: 状态不做成色块徽标，复选框是直角
  rule-width:
    value: 1px
    role: 发丝线：分行、分节、控件边线和输入框的底线
  rule-state:
    value: 2px
    role: 焦点描边、出错的底线、选中行的光色竖线
  control-height:
    value: 40px
  row-height:
    value: 46px
    role: 表格行高：行距松，只靠发丝线分行
  elevation-overlay:
    value: "0 40px 90px -30px rgba(60, 44, 28, 0.35)"
    role: 弹层下一道很淡、范围很大的阴影，像光被挡住，不是硬投影
  radius-pill:
    value: 999px
    role: 只给导航里的报名按钮：一个细线胶囊，照片上和滚出照片后的吸顶条里都是它；墙上的其他控件不用
variants:
  cool:
    elevation-overlay: "0 40px 90px -30px rgba(36, 44, 52, 0.35)"
  dark:
    elevation-overlay: "0 40px 90px -30px rgba(0, 0, 0, 0.8)"
---

# 发丝线与直角

## 要点

- 控件、面板和弹层都是直角；层次靠发丝线和留白，不靠圆角、卡片和投影。
- 发丝线用 `rule-width`：分行、分节、次按钮的边框、输入框只画一条底线。状态线（焦点、出错的底线、选中行左边的光色竖线）用 `rule-state`。
- 只有弹层有阴影，用 `elevation-overlay`：很淡、范围很大，读作光被挡住；面板和按钮不抬起。
- 唯一的圆角是导航里的报名胶囊（`radius-pill`），它属于导航那一行细线字，滚出照片换成吸顶条时也保留；墙上的其他控件都是直角。

## 适用与边界

焦点不能省：`rule-state` 宽的光色描边，离控件留出空隙，和选中行的竖线分开。
