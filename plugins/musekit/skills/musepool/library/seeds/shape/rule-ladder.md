---
id: rule-ladder
category: shape
nature: value
name: 铰链线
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
    role: 行与行之间的线；没选中的选项左缘的铰链
  rule-group:
    value: 2px
    role: 一节或一组开头的墨线；字段和次按钮左缘的铰链
  rule-hover:
    value: 4px
    role: 悬停时的铰链
  rule-current:
    value: 8px
    role: 当前、选中、出错时的铰链：当前和选中用 `accent`，出错用 `error`
  rule-state:
    value: 3px
    role: 焦点描边
  control-height:
    value: 56px
    role: 官网和表单；密集的工具条可以收到 44px
  row-height:
    value: 56px
    role: 表格行高；密集的列表可以收到 44px
---

# 铰链线

## 要点

- 控件是一块白面，只有左缘一条线，像挂在铰链上；四周不画框。
- 状态就是铰链的宽度：1 · 2 · 4 · 8。没选中 1，静止的字段 2，悬停 4，当前和选中 8。线从左缘往里长，字不动。按钮悬停例外：墨色从铰链那边推满整块。
- 只有宽到 8 的铰链会变色：当前和选中是 `accent`，出错是 `error`，提示按状态色。其余宽度都是墨。
- 横线只做两件事：`rule-width` 分行，`rule-group` 开一节。横线按栏断开，栏距处留空，对应的列一眼分得清。
- 全部直角，没有阴影。

## 适用与边界

焦点是控件外 3px 处一圈 `rule-state` 的墨线，和铰链互不影响，出错的字段得到焦点时两样都在。海报、slides 里没有控件，只用 `rule-group` 开节、`rule-width` 分行。
