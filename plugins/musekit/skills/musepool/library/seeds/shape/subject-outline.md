---
id: subject-outline
category: shape
nature: value
name: 玻璃的形状从题材来
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [frosted-grid]
conflicts: [zero-radius-hairline, thick-border]
tokens:
  radius-pane:
    value: 80px
    role: 放字的那一大块玻璃，4 格
  radius-container:
    value: 28px
    role: 应用界面里的玻璃
  radius-overlay:
    value: 28px
    role: 弹层
  radius-control:
    value: 28px
    role: 按钮、导航、分段：半个高度，两头是圆的
  radius-field:
    value: 16px
    role: 输入框、下拉框
  radius-badge:
    value: 0px
    role: 状态前面的小方块，和底下的方块同一种
  radius-tile:
    value: 0px
    role: 方块：直角
  radius-box:
    value: 6px
    role: 复选框
  rule-width:
    value: 1px
  rule-state:
    value: 2px
    role: 焦点、出错的边
  control-border:
    value: 1px
  control-height:
    value: 44px
    role: 官网的主按钮 56px
  row-height:
    value: 40px
    role: 2 格
  meter-height:
    value: 8px
    role: 占了多少的那一条
---

# 玻璃的形状从题材来

## 要点

- 压在照片上的大块玻璃不画成圆角矩形。先看那件东西，再定玻璃：
  - **顺着它的姿态**：几个圆和一块圆角的托盘沿着东西的身体排开，融成一条流下来的形（翠鸟的背 → 一条往下淌、到底摊开的玻璃）。
  - **取和它有关的一个形**：伞配雨滴，镜头配圆。一个形就说得清时不再加第二个。
- 网页和应用里，放字的地方要方正：一块圆角的托盘，加一块看东西的圆头，融成一整块。托盘让字排得齐，圆头让它不像卡片。
- 融合处是一道顺滑的内弧，深 3–9 格；不出现细脖子（最窄的地方不小于圆头直径的六成），不出现尖角，除非那个形本来就有尖（雨滴）。
- 放照片的画面，一张一块玻璃，玻璃上要有字；没有要读的字，就让那件东西自己待着。可以再有一两块很小的同一种形陪着（一颗小雨点），离大的至少 3 格，不然会粘上。
- 圆和方分得清楚：玻璃和能按的东西是圆的，方块是直角的。没有介于两者之间的「小圆角」。

## 适用与边界

异形只用在底下真有一件东西的玻璃上：形状从那件东西来。底下没有东西、只放一段话的玻璃（图解的节点、面板、菜单）用现成的圆和圆角矩形，不为了「异形」去鼓一块、缺一角。

轮廓用 `assets/frosted-grid.js` 的几个基本形写，不手画曲线。正多边形、星形、对话气泡这类硬轮廓试过，像贴纸，不像玻璃。菜单、结果条这些小件就是圆头的长条，不另造形。
