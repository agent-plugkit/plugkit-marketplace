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
    value: 1.5px
    role: 正线：栏线、段与段之间的横线、次按钮上下两条
  rule-hair:
    value: 1px
    role: 表格里行与行之间，用 `rule` 色
  control-border:
    value: 1.5px
    role: 输入框、复选框的框
  rule-state:
    value: 3px
    role: 当前项的下划线、焦点、表头上沿、选中行的上下两条
  rule-double:
    value: 5px
    role: 双细线：两条正线夹一条空，总高这么多
  rule-heavy:
    value: 6px
    role: 文武线里粗的那条
  rule-gap:
    value: 4px
    role: 文武线粗细之间、主按钮和它下面那条线之间的空
  control-height:
    value: 44px
  row-height:
    value: 36px
  meter-height:
    value: 8px
    role: 表头里占比那一条的高
  box-size:
    value: 16px
---

# 报线

## 要点

- 只有四种线，各管一件事：
  - **文武线**：一粗一细，粗在上，隔 `rule-gap`。整版只在最顶上有一组，压住报头。
  - **正线**：`rule-width`。栏线、报头下面那条、段与段之间。
  - **双细线**：两条正线靠在一起。上面是新闻，下面是要抄下来的事实（时间、地点、数）；对话框题目下面也是它。
  - **粗一档的线**：`rule-state`。当前项、焦点、表头的上沿、选中的行。
- 主按钮就是一组放大的文武线：一块墨，下面隔 `rule-gap` 一条正线。次按钮是上下两条正线夹一行字，两边不封口。四面框只给输入框、复选框、对话框和要剪下来的回执。
- 全部直角，没有阴影。

## 适用与边界

线是墨色，不用浅灰线分栏；只有表格的行线用 `rule` 色，免得格子比字还抢眼。1.5px 在普通屏上画成 1px，在高清屏上画成 3 个设备像素，两种都利落。图要缩小用时，按缩小以后还有 1px 算。
