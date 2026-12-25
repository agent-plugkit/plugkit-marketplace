---
id: frosted-glass
category: depth
nature: value
name: 看得清底下的雾面玻璃
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [frosted-grid]
conflicts: [hard-shadow]
tools: [assets/frosted-grid.js]
tokens:
  elevation-raised:
    value: "0 24px 48px -8px rgba(23, 28, 32, 0.18), 0 2px 6px rgba(23, 28, 32, 0.07)"
    role: 浮着的玻璃：导航、结果条、面板
  elevation-overlay:
    value: "0 32px 64px -8px rgba(23, 28, 32, 0.26), 0 2px 8px rgba(23, 28, 32, 0.09)"
    role: 弹层
  shadow-low:
    value: "0 1px 3px rgba(23, 28, 32, 0.2)"
    role: 分段里浮起来的当前项
  highlight:
    value: "inset 1.5px 1.5px 1px rgba(255, 255, 255, 0.95), inset -1px -1px 1px rgba(255, 255, 255, 0.5)"
    role: 玻璃边上的光：左上最亮，右下回一点
  glass-filter:
    value: "blur(13px) saturate(1.5) brightness(1.05)"
    role: CSS 玻璃的模糊
  glass-blur:
    value: 7px
    role: 画布玻璃里那张照片虚化多少
variants:
  dark:
    elevation-raised: "0 24px 48px -8px rgba(0, 0, 0, 0.6), 0 2px 6px rgba(0, 0, 0, 0.4)"
    elevation-overlay: "0 32px 64px -8px rgba(0, 0, 0, 0.7), 0 2px 8px rgba(0, 0, 0, 0.45)"
    shadow-low: "0 1px 3px rgba(0, 0, 0, 0.5)"
    highlight: "inset 1.5px 1.5px 1px rgba(255, 255, 255, 0.34), inset -1px -1px 1px rgba(255, 255, 255, 0.12)"
    glass-filter: "blur(13px) saturate(1.4) brightness(0.9)"
---

# 看得清底下的雾面玻璃

## 要点

- 玻璃底下要看得清是什么：玻璃外是方块，玻璃里是同一张照片，只虚化 `glass-blur`，约是东西宽的 0.5%–1%，轮廓、眼睛、把手都认得出。虚成一团色晕就等于没有玻璃。
- 圆头里要有这件东西的一段外轮廓，或者最认得出的那一处（鸟的头和翅、花心、伞面的一条棱）。整个落在身子里，只看见一片颜色，摆位就错了，挪圆头或换一边。
- 四样东西让它像玻璃：边上一圈折光，把底下的东西往里弯；左上迎光的边亮、右下回一点光；表面有细颗粒；落在下面一片软影。
- **字底下单独盖白**：在放字的那一片盖一块软边的 `surface`，浓度 70%–95%，边软 3–11 格，往东西那边化开。字底下还看得见花茎、尾巴、色块的边，就再盖浓一档。盖白不跟着玻璃的形状走，也不把整块玻璃盖白。字要压在盖白的地方，对比度按 `surface` 算。
- 只有两层：底面（方格、方块）和玻璃。玻璃上不再叠玻璃，玻璃里用细线和凹下去的 `well` 分组。
- 大块的异形玻璃用 `assets/frosted-grid.js` 画在画布上。应用界面里的小玻璃用 CSS：`glass` 的面加 `glass-filter`，放字的那一片再垫八成的 `surface`，底下的颜色才不会在字后面成一摊；1px 的 `glass-edge`、`highlight`、阴影；轮廓不是长条时用模块的 `outline()` 算出路径，`clip-path: path()` 裁。
- 裁出来的玻璃，阴影另画一层，挖掉玻璃里面那一块；不挖的话，阴影会被玻璃自己糊进去，整块发灰。

## 适用与边界

没有 WebGL 时模块自动改用二维画布，少了折光，其余一样。没有脚本、或者用户要求减少透明度时，玻璃退成 `surface` 的实底，照片原样放在旁边。

`backdrop-filter` 会被带 `opacity`、`filter`、`transform`、`mask` 的父级截断，入场动画只加在玻璃自己身上。
