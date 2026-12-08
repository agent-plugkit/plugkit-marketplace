---
id: news-rules
category: shape
nature: value
name: 报线
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [broadsheet]
conflicts: [soft-rounded]
tokens:
  radius-control:
    value: 0
    role: 全部直角
  rule-width:
    value: 1px
    role: 栏线、稿件之间的横线、表格行线、输入框的框、次按钮上下的线
  control-border:
    value: 1px
  rule-state:
    value: 2px
    role: 焦点、出错的描边；当前项的下划线；框住选中行的框；抽屉左边的线
  rule-double:
    value: 3px
    role: 双细线（CSS `double`，两条 1px 线夹 1px 空）：数据框、启事、对话框标题下、批量操作条下面
  rule-heavy:
    value: 6px
    role: 文武线的粗线：报头上下各一组，主按钮的墨块就是它的放大
  rule-gap:
    value: 4px
    role: 文武线粗线和细线之间的空；主按钮墨块和下面那条细线之间的空
  control-height:
    value: 40px
  row-height:
    value: 40px
---

# 报线

## 要点

- 报纸只有几种线，每种有固定的用处，不混用：
  - **正线**（`rule-width`）：栏线、稿件之间的横线、表格行线、输入框的框。
  - **文武线**：一条 `rule-heavy` 粗线加一条 `rule-width` 细线，隔 `rule-gap`，粗线在外侧。只框报头，一个版面只有这一组。
  - **双细线**（`rule-double` 的 `double`）：夹住一块要单独看的东西——数据框、启事、引文；对话框标题下面、批量操作条下面也用它。不画成四面框。
  - **状态线**（`rule-state`）：当前项的下划线、焦点、出错、框住选中的行。
- 全部直角，没有阴影；层次靠线的种类和位置，不靠浮起。
- 主按钮是文武线的放大：一块墨（粗）下面隔 `rule-gap` 一条 `rule-width` 细线。次按钮是上下两条正线夹住的一行字，像报眉。都不画四面框（四面框留给输入框）。
- 焦点是离控件 `rule-gap` 的 `rule-state` 墨色描边，不去掉焦点样式。

## 适用与边界

细线在 1 倍屏上不要用小于 1px 的值；双细线小于 3px 时看不出是两条。图会缩小显示时，按显示出来的尺寸算。图解和数据图里线的分工照 Template 的场景适配。
