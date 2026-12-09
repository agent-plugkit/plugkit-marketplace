---
id: book-rules
category: shape
nature: value
name: 书线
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
    role: 正线：书眉下、页脚上、章节之间的通栏细线；三线表的表头线；输入框的底线；居中短线
  control-border:
    value: 1px
  rule-state:
    value: 2px
    role: 焦点描边；出错的底线；当前项下面的居中短线；选中行的修订竖线
  rule-table:
    value: 2px
    role: 三线表上下的两条粗线
  rule-mark:
    value: 16px
    role: 当前项下面那条居中短线的长度
  rule-gap:
    value: 4px
    role: 焦点描边离控件的距离
  control-height:
    value: 40px
  row-height:
    value: 44px
---

# 书线

## 要点

- 书页上的线很少，每种有固定的用处：
  - **正线**（`rule-width`）：书眉下面、页脚和首屏版权行上面、章节之间各一条通栏细线；居中短线（长 `rule-short`）分开标题组里的各组；三线表的表头线；输入框只有一条底线。
  - **三线表**：表格上下各一条 `rule-table` 粗线，表头下一条正线，行与行之间不画线，也不画竖线。分组写成表格里一行居中的组名，两侧各一小段短线。
  - **状态线**（`rule-state`）：当前项下面一条长 `rule-mark` 的居中短线（标题组短线的缩小版）；出错时输入框的底线；焦点描边；选中的行在版心左边的页边画一条竖线，像校样上标出改动的修订竖线。
- 不画四面框：按钮、提醒、面板、卡片都没有框。弹层是一张压在页面上的纸，只有左右两条正线。
- 全部直角，没有阴影；层次靠位置、留白和线的种类。
- 焦点是离控件 `rule-gap` 的 `rule-state` 墨色描边，不去掉焦点样式。

## 适用与边界

行与行之间不画线是三线表的规矩，行多（超过 12 行）时可以隔五行留一行空，或给悬停行铺 `hover`，不改成逐行细线。图解和数据图里线的分工照 Template 的场景适配。
