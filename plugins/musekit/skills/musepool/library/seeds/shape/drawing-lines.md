---
id: drawing-lines
category: shape
nature: value
name: 三种线：彩的在量，粗的分块，细的分格
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [datasheet-ledger]
conflicts: [subject-outline, soft-veil]
tokens:
  radius-control:
    value: 0
    role: 全部直角
  rule-width:
    value: 1px
    role: 细线：格子里面，颜色是 `rule`
  rule-main:
    value: 1.5px
    role: 分开大块的线，颜色是 `ink`
  rule-ground:
    value: 2.5px
    role: 东西站着的那根地面线，颜色是 `ink`
  control-border:
    value: 1.5px
    role: 按钮、输入框的边
  rule-state:
    value: 2.5px
    role: 正在量的彩线、选中的两条边、焦点、出错的边
  arrow-length:
    value: 26px
    role: 箭头：又细又长的实心三角，长是宽的 2.7 倍
  control-height:
    value: 48px
  row-height:
    value: 50px
---

# 三种线：彩的在量，粗的分块，细的分格

## 要点

- 线有轻重，像真的图纸：`rule-state` 的彩线在量，`rule-ground` 的墨线是地面，`rule-main` 的墨线分开大块，`rule-width` 的 `rule` 分开格子。四种以外不再加。
- **一处标注由三样东西组成**：从东西边上拉出来的两根线；夹在中间、两头带箭头的一段；写在旁边的数。箭头的尖正好顶在线上，不差一像素。夹不下两个箭头时，箭头挪到外面，从两边往里指，数不压在线上、也不挨着线。
- 箭头又细又长、实心，长 `arrow-length`。不用开口箭头、圆点、斜杠。图解里节点之间的连线用图解工具自带的实心三角，细长的箭头只留给量的那一段。
- 旁边的数用彩色，写它是什么的那几个字用 `ink`。一处有两根线、各有各的意思时（要多高、现在多高），要的那根是彩的，现有的那根是墨的，字跟着自己那根线的颜色。
- 线从东西的边上起头，可以压过东西的细部，不压字。
- 全是直角，没有圆角、影子、渐变和斜线填充。只有轮子、单选、空心圈这类本来就是圆的才画圆。
- 相邻两格共用一根线：后一格不画挨着的那条边，不要靠往回收一个线宽去叠，线宽带小数时会错开成两根。

## 适用与边界

线的粗细跟着画布放大：海报、幻灯片里约是网页的 1.3 倍，见模板的场景覆盖。图标是 1.8–2px 的直线画的，端点是平的。
