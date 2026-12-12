---
id: rule-ladder
category: shape
nature: value
name: 三级线
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [neo-swiss]
conflicts: [soft-rounded]
tokens:
  radius-control:
    value: 0
    role: 全部直角
  rule-width:
    value: 1px
    role: 第一级：行与行之间、表格行线、元数据表上沿；控件的框
  rule-group:
    value: 2px
    role: 第二级：一组的开头（表格分组、侧栏区块、组件之间的分界）
  rule-current:
    value: 6px
    role: 第三级：当前位置（当前导航项、当前分段、当前标签页）压在上沿；墨色时是弹层贴着进来的那条边和选中的卡片
  rule-state:
    value: 2px
    role: 焦点框、出错字段的底线、选中行的上下线
  control-height:
    value: 44px
  row-height:
    value: 44px
    role: 表格行高：行只靠一条细线分开，不用斑马纹
---

# 三级线

## 要点

- 层次靠线的粗细，不靠框：只有按钮、输入框、分段控件、复选框这些要点的控件有一圈 `rule-width` 的框；面板、卡片、表格、提醒都不加框，只在上沿压一条线。
- 线分三级，每级只有一个意思：
  - `rule-width` 是行，淡（`rule`）或墨色都可以；场景没有取界面色、没有 `rule` 时，淡线用 `ink-muted`；
  - `rule-group` 是组的开头，墨色；
  - `rule-current` 是「你在这里」，压在当前那一项的上沿，颜色是 `accent`（见颜色 Seed 的三种职责）。同一级的墨线标「被拿出来的那一块」：弹层贴着进来的那条边、选中的卡片；它们不用强调色。
- 选中不是当前：选中行用 `rule-state` 的墨线压在上下两边，加 `selected` 底；当前位置的那条粗线留给导航、分段控件和标签页。
- 全部直角，没有阴影，层次由位置、线和尺度表达。

## 适用与边界

海报、slides 和图解里没有控件，只用三级线做结构：细线分行和承托元数据，组线分区，粗线最多给一处（一个章节的开头或当前那一页的页码）。焦点框仍然要清楚可见：用 `rule-state` 宽的墨色描边，不去掉焦点样式。
