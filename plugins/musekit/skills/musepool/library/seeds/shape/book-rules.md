---
id: book-rules
category: shape
nature: value
name: 书线与点线
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [editorial-serif]
conflicts: [soft-rounded]
tokens:
  radius-control:
    value: 0
    role: 全部直角
  rule-width:
    value: 1px
    role: 正线：表头下、输入框底、次按钮的字下、目录和正文之间的中缝
  control-border:
    value: 1px
  rule-state:
    value: 2px
    role: 焦点描边；聚焦和出错的底线；筛选当前项的字下线；红笔的勾
  rule-table:
    value: 2px
    role: 三线表和勘误上下的粗线
  rule-leader:
    value: 2px
    role: 目录里连着名字和数字的点线，点的直径
  rule-gap:
    value: 4px
    role: 焦点描边离控件的距离
  box-size:
    value: 16px
    role: 复选框和单选圈
  control-height:
    value: 44px
  row-height:
    value: 40px
---

# 书线与点线

## 要点

- 书页上的线很少，每种只有一个用处：
  - **三线表**：上下各一条 `rule-table` 粗线，表头下一条正线。行与行之间不画线；分组时，每组第一行上面一条 `rule` 色细线。没有竖线。
  - **点线**：目录里一行的名字和右端的数字之间连一条点线（`rule-leader` 的圆点，`ink-muted`），让眼睛顺着走过去。名字和数字离得近（不到 48px）时不画。
  - **数量线**：排了多少画成一条 5px 的粗线，压在一条 `field-border` 色的细线上，细线的全长是名额，淡到看不见就读不出还缺多少；十二以内改成一个个圆点，实心是已有的，空心是还空着的。
  - **状态线**（`rule-state`）：焦点描边、聚焦和出错的底线、筛选当前项字下的线。
- 不画四面框，没有卡片。只有两样东西有框：复选框和禁用的主按钮；禁用时框都是点线。
- 全部直角，没有阴影和渐变；层次靠字号、声音和留白。

## 适用与边界

行多于 12 行又不分组时，隔五行多空半行，不改成逐行细线。封面不画线：标题和实物之间、引文和事实之间都靠留白分开。图解和数据图里线的分工照 Template 的场景适配。
