---
id: halftone-plate
category: texture
nature: rule
name: 看得见的网点
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [mono-print]
conflicts: []
tools: [assets/halftone.js]
tokens:
  halftone-cell:
    value: 24px
    role: 粗点的格距：物版的明暗、墨道的渐变；约是画面短边的 1/40
  halftone-body:
    value: 15px
    role: 物件身上的粗点；东西越大越粗，约是它宽度的 1/32
  halftone-fine:
    value: 5.5px
    role: 细点的格距：字版画物件的细节
  halftone-tile:
    value: 10px
    role: 界面里的网点：CSS 圆点平铺的边长，两层错开半格；16px 见方的小记号用 8px
  halftone-angle:
    value: 45deg
    role: 字版和墨道的网角
  halftone-angle-accent:
    value: 75deg
    role: 物件身上物版的网角；和字版差 30°，不出龟纹
  grain:
    value: 0.02
    role: 大字和大块墨面里漏墨的小白点占多少
---

# 看得见的网点

## 要点

- 网点是主角，不是质感。画面缩到 400px 宽，仍然一眼看得出一片由大到小的点。看不出就加粗，不靠加深。
- 点是墨变少的样子：实地先出现小白孔，再变成棋盘，再变成越来越小的圆点。每个封面至少有一处从实到散的完整过程，占物版的四成以上。
- 粗细分工：物版用粗点（`halftone-cell`、`halftone-body`）管大的明暗，字版用细点（`halftone-fine`）画细节。两版都粗，东西认不出；两版都细，缩小就成一片平色。
- 压住字的地方物版印实，离开字才散成点，散开的一段不经过别的字：第三色要完整，字才读得清。杆、提手、天线这类比一个粗点还窄的地方也印实。
- 用网点模块做图：`split` 分版，`plate` 出点，`print` 上墨。一种墨一块画布，`mix-blend-mode: multiply` 叠在纸上，画布放在 `overflow: hidden` 的容器里，`aria-hidden`。格距是固定的像素，不随图缩放，所以手机上照样看得见点。
- 界面里的网点用 CSS：等大的点用两层 `radial-gradient` 平铺，边长 `halftone-tile`，点的半径约是边长的 0.29；从实到散的一条用模块的 `fade` 生成 SVG，当 `mask` 用。
- 点上不写字。字要么在实地上，要么在纸上。
- 大字和大块墨面有 `grain` 这么多漏墨的小白点（一张 SVG 噪声当 `mask`），16px 以下的字不加。

## 适用与边界

黄纸、折痕、破边、棕褐色调和桌面摆拍都不要：这是刚印好的东西，不是旧东西。网点只有这一套，不和斜线、波纹、噪声底一起用。
