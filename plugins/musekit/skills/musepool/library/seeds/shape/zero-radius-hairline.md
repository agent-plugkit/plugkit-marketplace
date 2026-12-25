---
id: zero-radius-hairline
category: shape
nature: value
name: 纸边与折痕
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [japanese-ma]
conflicts: [soft-rounded]
tokens:
  rule-width:
    value: 1px
    role: 折痕、空印格的边、输入框的底线、可点的词下面的线
  rule-state:
    value: 2px
    role: 聚焦和出错时输入框的底线；焦点描边
  control-height:
    value: 40px
    role: 按钮、输入框的高度
  row-height:
    value: 34px
    role: 表格行高：行与行贴近，分组靠组间的空
---

# 纸边与折痕

## 要点

- 全部直角，不画四面框。
- 线只有几种，都是 `rule-width`：折痕；空印格的边；输入框的一条底线；可点的词下面的线。表格的行与行、组与组之间不画线，也不画表头线。
- 输入框的底线和空印格的边用 `field-border`，它们是控件唯一的边界，和纸、和背光面都有 3:1；聚焦和出错时底线加粗到 `rule-state`，聚焦用墨，出错用 `error`。
- 盖出来、按出来的东西边缘不齐：主按钮是一块微斜的印泥，四边各差一两像素（用 `clip-path` 的多边形画，不用滤镜，滤镜在普通屏上会把边啃出锯齿）。写出来、折出来的东西边缘是直的。

## 适用与边界

焦点环必须清楚：离控件 3px 的一圈 `rule-state` 墨线，不因为安静就去掉。
