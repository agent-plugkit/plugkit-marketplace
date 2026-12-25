---
id: plate-rules
category: shape
nature: value
name: 实线与点线
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [mono-print]
conflicts: [soft-rounded]
tokens:
  radius-control:
    value: 0
    role: 全部直角
  rule-width:
    value: 1.5px
    role: 分组的实线、按钮和输入框的边、点线里每个点的直径
  dot-step:
    value: 5px
    role: 点线里两个点的间隔
  control-border:
    value: 1.5px
  rule-state:
    value: 3px
    role: 焦点框
  focus-offset:
    value: 3px
    role: 焦点框离控件边多远；有错位的键从错位的边往外算
  bar-height:
    value: 20px
    role: 表格里字版长条和物版色块的高
  meter-height:
    value: 16px
    role: 数量条的高
  box-size:
    value: 18px
    role: 复选框的边长，状态小方块小 2px
  control-height:
    value: 44px
  row-height:
    value: 40px
---

# 实线与点线

## 要点

- 全部直角，没有阴影，没有厚度。
- 线只有一种粗细，分实和点：实线是定下来的、分组的，点线是行与行之间、还没定的、停用的。点线用圆点画（`linear-gradient` 或 `radial-gradient` 平铺），不用虚线。
- 选中一行，就是它上下的点线变成实线。停用一个控件，就是它的实线框变成点线框。
- 焦点框是 `rule-state` 的实线，离控件 `focus-offset`；相接的格子改成往里收。

## 适用与边界

不画竖线：列靠对齐。不给每一块内容都加框：能围的只有输入框、次要的按钮和弹层。
