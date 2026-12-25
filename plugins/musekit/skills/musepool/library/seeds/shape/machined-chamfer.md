---
id: machined-chamfer
category: shape
nature: value
name: 窗的形状照里面的东西走
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [tactile-chassis]
conflicts: [zero-radius-hairline, soft-veil]
tokens:
  radius-control:
    value: 9px
    role: 键、输入框：铣刀走得出来的小圆角
  radius-container:
    value: 18px
    role: 读数窗、装键的凹槽
  radius-overlay:
    value: 22px
    role: 对话框、菜单那块板
  radius-badge:
    value: 5px
    role: 复选框、小刻度块
  radius-pill:
    value: 999px
    role: 滑轨、开关、竖长的窗
  rule-width:
    value: 1.5px
    role: 刻度线、平的画法里的边
  control-border:
    value: 1.5px
  rule-state:
    value: 2.5px
    role: 焦点那一圈、出错的边
  control-height:
    value: 46px
  row-height:
    value: 56px
    role: 窗里表格的行高
  key-gap:
    value: 6px
    role: 凹槽里键和键之间的缝；键和凹槽内壁之间同样宽
---

# 窗的形状照里面的东西走

## 要点

- **窗是这台机器唯一有个性的形状，照里面的东西开**：一条路、一次涨落开竖长的跑道形；从这头到那头的程度开扇形，配指针；要对准的一点开圆的；一张表、一段文字开圆角的长方形。换一个题目就换一扇窗，指针也跟着换：直的窗配滑块，扇形的窗配指针。
- 其余的零件都很规矩：键是圆角的长方形，滑块一头尖，旋钮是圆的，滑轨是一条细长的槽。
- 圆角一层套一层时是同心的：凹槽的圆角 = 键的圆角 + 缝。
- 去掉颜色和影子也要分得出凹凸：键四周有一圈缝，凹槽没有；停用的键没有缝、和面板齐平。
- 倒角是一道窄窄的亮边，2–8px，零件越大越宽。不画螺丝、销点、散热孔、接线端子、铭牌：它们不管事。

## 适用与边界

图解、数据图是平的，圆角照用，凹凸换成描边和深浅，见模板那两节。
