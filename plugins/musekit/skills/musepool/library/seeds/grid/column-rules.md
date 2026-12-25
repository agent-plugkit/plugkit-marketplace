---
id: column-rules
category: grid
nature: rule
name: 栏与栏线
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [broadsheet]
conflicts: [orihon-panels, ma-interval, editorial-columns, panel-wall]
tokens:
  canvas-width:
    value: 1440px
    role: 参照画布宽度：网页是参照视口宽，平面是画布宽
  canvas-height:
    value: 900px
    role: 参照画布高度：网页是首屏高度，平面是画布高度
  columns:
    value: 6
  gutter:
    value: 24px
  margin:
    value: 48px
---

# 栏与栏线

## 要点

- 版心分成 `columns` 栏，每条内容占整数栏。头条占满，照片占大半，说明占剩下的。
- 栏线画在两栏中间：栏距正中一条 `rule-width` 的墨线，和两边的内容一样高，碰到横线就停。左右都有东西才画，边上不画，框起来更不画。
- 上半版是头版，只有头条、照片和一栏说明。往下才是内页，一段一条横线，段里照样分栏。
- 同一排的几栏顶边对齐、底边也对齐。对不齐时改每栏放什么、照片裁多高，不拉开字距，不留一截空。
- 左右两边永远对得整整齐齐：标题撑到两头，照片裁到两头，线画到两头。报纸的利落全在这两条边上。

## 适用与边界

窄屏退成一栏，栏线换成横线，次序是头条、照片、说明。放不满就少分几栏，不为填栏编内容。
