---
id: plate-rules
category: shape
nature: value
name: 印版线
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [mono-print]
conflicts: [soft-rounded]
tokens:
  radius-control:
    value: 0
    role: 全部直角
  rule-width:
    value: 1px
    role: 行线、表格竖格线、按钮和输入框的框、页头下面的细墨线
  control-border:
    value: 1px
  rule-mark:
    value: 1.5px
    role: 登记表上的记号框：复选框、单选圈、分段控件的外框、虚线标签
  rule-state:
    value: 2px
    role: 焦点和出错的描边；章的框；对话框、抽屉的框；导航当前项错开的副版框；停用的点线框
  rule-plate:
    value: 3px
    role: 印版上最重的一级：卡片上沿、文件夹签的顶边、账簿式分组双线、完成章的框
  stamp-gap:
    value: 2px
    role: 双线框两道线之间的空：次按钮、冲突章
  knockout-inset:
    value: 3px
    role: 主按钮的墨底里挖出纸色细线的位置，从框边往里算
  control-height:
    value: 40px
  row-height:
    value: 40px
---

# 印版线

## 要点

- 全部直角，没有阴影；层次由线的粗细、双线和网点表达。
- 线分四级，各有用处：`rule-width` 是行和格，`rule-mark` 是表上的记号框，`rule-state` 是焦点、出错和章，`rule-plate` 是一版里最重的边（卡片上沿、标签页顶边、分组双线、完成章）。
- 双线是章和账簿的语言：次按钮、冲突章是两道线隔 `stamp-gap`；分组行是 `rule-plate` 宽的 `double`。主按钮反过来：墨底里离边 `knockout-inset` 挖出一道纸色细线。
- 停用一律是 `rule-state` 的点线框（圆点，不是虚线）。
- 双线框和挖出的细线用不带模糊的 `box-shadow` 扩展或 `outline` 加 `outline-offset` 画：外面一圈纸色 `stamp-gap`、再一圈墨线是双线框；`inset` 的两圈是主按钮里挖出的纸色线。它们是线，不是阴影。悬停的斜排线用 `repeating-linear-gradient(-45deg, …)` 画：1px 线、5px 间距。

## 适用与边界

套印错位只给导航当前项和大字，不给按钮、卡片做错开的色块：错开的实色块是新粗野的硬投影。焦点框仍然要清楚可见：用 `rule-state` 宽的墨色描边，在双线框外面再留空。
