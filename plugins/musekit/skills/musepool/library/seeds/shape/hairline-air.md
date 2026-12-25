---
id: hairline-air
category: shape
nature: value
name: 光的形状，和量着光画的线
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [light-field]
conflicts: [soft-rounded]
tokens:
  radius-control:
    value: 0
    role: 按钮、输入框、复选框都是直角：它们是墙上的东西，圆的只有光
  radius-badge:
    value: 0
  radius-pill:
    value: 999px
    role: 只给导航里的那一个细线胶囊
  rule-width:
    value: 1px
    role: 发丝线：分行、控件边线、量着光画的弧
  rule-state:
    value: 2px
    role: 焦点描边、正在填的和出错的底线
  control-height:
    value: 44px
  row-height:
    value: 48px
    role: 表格行高：行距松，只靠发丝线分行
  light-gap:
    value: 14px
    role: 弧线离光的边多远
---

# 光的形状，和量着光画的线

## 要点

- **圆的只有光。** 光从洞口进来，形状照洞口走：圆窗是圆，门洞是拱（上圆下直，一直落到地），横着的缝是两头圆的一条、有一头伸出画面。按内容挑：看一个人、一个数用圆；看一栏用拱；看一行、一组输入用横条。一张画面只有一块。
- 光要够大，或者有一边伸出画面：四边都圈死的一小块读起来是个色块，不是光。
- **发丝线是量着光画的**：比光大一圈（`light-gap`），或者大很多、不同心，沿着光要去的方向走。它不描字、不框内容、不穿过标题。一张画面一条，最多两条。
- 标题下一条短横，约 52px 宽。分行、分组用 `rule`。除了这几种线，不加装饰线、编号、角标。
- 控件都是直角、细边；层次来自光和影子，不来自圆角、卡片和投影。

## 适用与边界

图解里圆角照语法用（见模板的图解一节），不当光的形状。
