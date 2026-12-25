---
id: asymmetric-modular
category: grid
nature: rule
name: 铰链网格
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [neo-swiss, swiss]
conflicts: [centered-symmetric]
tokens:
  canvas-width:
    value: 1440px
    role: 参照画布宽度：网页是参照视口宽，平面是画布宽
  canvas-height:
    value: 900px
    role: 参照画布高度：网页是首屏高度，平面是画布高度
  columns:
    value: 12
  gutter:
    value: 24px
  margin:
    value: 64px
---

# 铰链网格

## 要点

- 每一栏的左缘是一条铰链线，相邻两条相距一栏加一个栏距。文字、控件和图形都挂在这批线上，整版只有这一套起点。
- 图形的单元从铰链线到铰链线，中间不留栏距，十二个单元连成一整块；最后一个单元越过右边距，出血到画布右缘。左缘停在左边距上。
- 文字齐左不齐右，起点选少数几条线：网页常用第 1、8、10 栏，海报的三栏说明用第 1、5、9 栏。图形里第几个单元，下面对应的文字就从第几条线起。
- 主体占 7–9 栏，说明落在剩下的窄栏；不居中，不镜像。
- 空着的栏就是留白，有明确的起止；不靠放大四周边距来留白。

## 适用与边界

栏线自己不画出来，图形和字的左缘会把它显出来。单元数由内容定：十二座建筑就是十二个，七天就是七个，这时把画布宽平均分成七份，文字仍挂在同一批线上。
