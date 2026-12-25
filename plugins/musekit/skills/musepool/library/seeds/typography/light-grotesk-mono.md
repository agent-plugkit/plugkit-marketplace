---
id: light-grotesk-mono
category: typography
nature: value
name: 细笔画大字与等宽读数
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [frosted-grid]
conflicts: []
tokens:
  font-display:
    value: Manrope
    role: 大号的西文和数字；中文标题用 `font-cjk` 的同一个字重
  font-text:
    value: Manrope
    role: 西文正文与界面文字
  font-cjk:
    value: Noto Sans SC
    role: 中文全部层级
  font-mono:
    value: IBM Plex Mono
    role: 计量：日期、时刻、光圈、几分之几；也是方块里的字形
  weight-display:
    value: 200
    role: 标题和大数，40px 以上才用
  weight-lead:
    value: 300
    role: 标题下面的一句说明，24–40px
  weight-text:
    value: 400
  weight-strong:
    value: 500
    role: 按钮、当前项、方块里的词；全套最重就是它
  size-display:
    value: 214px
    role: 参照值：三个字的标题，实际按字数和玻璃的宽推
  size-figure:
    value: 76px
    role: 大读数
  size-headline:
    value: 84px
    role: 往下几屏的标题
  size-title:
    value: 34px
    role: 一句说明、玻璃里的小标题
  size-body:
    value: 18px
  size-label:
    value: 17px
    role: 按钮、导航、字段名
  size-ui:
    value: 15px
    role: 应用界面的正文和方块里的词
  size-meta:
    value: 15px
    role: 出处、说明、次要的计量
  leading-display:
    value: 1
  leading-display-cjk:
    value: 1
  leading-headline:
    value: 1.1
  leading-title:
    value: 1.45
  leading-body:
    value: 1.6
  leading-meta:
    value: 1.5
  tracking-display:
    value: "0"
  tracking-figure:
    value: "-0.04em"
    role: 大号的 Manrope 数字
  tracking-mono:
    value: "-0.04em"
    role: 24px 以上的等宽字；再小就不收
---

# 细笔画大字与等宽读数

## 要点

- 标题是一行很大很细的字，粗细全程一样，像用一根铁丝弯出来的。它靠大站住，不靠粗；所以 200 只给 40px 以上，一句说明用 300，再小一律 400。
- 计量用等宽字：日期、时刻、`f/8`、`1/125`、`19 / 28`。一个值里有汉字时，数字用等宽，汉字用正文字体，汉字小一号跟在后面。
- 最要紧的那一个数用 Manrope 200 写大（EV 13、日期里的「2」），单位在左下角写小。一块玻璃里只有一个。
- 层级靠字号差：标题是一句说明的五六倍，一句说明是正文的两倍。不靠加粗、颜色和全大写。

## 适用与边界

细字要压在干净的底上：玻璃上盖白的地方，或者空的方格。方块、照片上面不压细字。字体没加载时细字会变成常规体，标题明显发重，导出前看一眼 `document.fonts`。投影和小屏上，200 的字小于 60px 会断，换成 300。
