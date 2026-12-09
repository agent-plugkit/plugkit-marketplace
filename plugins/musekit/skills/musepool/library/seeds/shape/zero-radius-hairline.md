---
id: zero-radius-hairline
category: shape
nature: value
name: 零圆角，线在最后
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [japanese-ma]
conflicts: [soft-rounded]
tokens:
  rule-width:
    value: 1px
    role: 线只在间隔分不开时出现：表头下一条、输入框的底线、抽屉和对话框贴着页面的那一边
  rule-state:
    value: 2px
    role: 焦点描边；聚焦和出错时输入框的底线
  control-height:
    value: 40px
    role: 按钮、输入框的点击高度；按钮看起来只是一个词，点击区仍有 40px
  row-height:
    value: 32px
    role: 表格行高：行与行贴近，分组靠组间的停顿，不靠加高行
---

# 零圆角，线在最后

## 要点

- 全部直角，没有阴影，不浮起；层次靠间隔、位置和墨的浓淡。
- 线是最后的手段：先用间隔分档（spacing「间隔分档」）把东西分开，间隔不够用的地方才画一条 `rule-width` 的线：
  - 表头下面一条，颜色用界面色 `rule`，把列名和第一行分开；表格的行与行之间、组与组之间不画线，也不画竖线。
  - 输入框只有一条底线、复选格和单选圈的边，颜色用 `field-border`：它们是控件唯一的边界，要和纸有 3:1 的对比；聚焦和出错时底线换成 `rule-state`。
  - 抽屉、对话框贴着页面的那一边一条，其余几边靠遮罩和留白分开。
- 不画四面框：按钮、提醒、面板、卡片、标签都没有框和底色。
- 行高 `row-height` 比一般后台矮：这个风格的「间」在组与组之间，不在行与行之间。

## 适用与边界

焦点环必须清楚可见：用离控件 2px 的 `rule-state` 墨色描边，不去掉焦点样式。图解和数据图里线的分工见 Template 的场景适配。
