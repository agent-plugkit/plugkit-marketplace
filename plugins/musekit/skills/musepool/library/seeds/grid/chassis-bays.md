---
id: chassis-bays
category: grid
nature: rule
name: 一体机身与模组舱位网格
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [tactile-chassis]
conflicts: [off-center-void]
tokens:
  canvas-width:
    value: 1440px
    role: 参照画布宽：网页是参照视口宽，平面与演示由场景覆盖给出
  canvas-height:
    value: 900px
    role: 参照画布高：网页是首屏参照高
  columns:
    value: 12
  gutter:
    value: 16px
    role: 模组舱位之间的精密加工分缝宽
  margin:
    value: 48px
    role: 机身外壳四周留边
---

# 一体机身与模组舱位网格

## 要点

- 整页视作一块一体成型的金属机身面板（`paper`），内部按 12 栏划分为若干模组舱位（`surface`），相邻舱位之间留 `gutter`（16px）的规整模具分缝，不做随意悬浮的卡片瀑布流。
- 舱位按信息权重作不对称分舱（如 8 + 4、7 + 5 或顶排控制条 + 下排全宽内凹读数屏），主读数屏跨 7–12 栏，辅助参数与控制键列占 3–5 栏。
- 所有模组舱位共享四角对齐的纵横分缝线；同一舱位内可嵌一块铣削内凹读数窗（`well`）和一排凸起机械键帽（`keycap`），不在舱位里套多层小卡片。
- 顶部控制台导航条与机身主体对齐同一套外边距，不居中漂浮在留白上，也不把机身四周塞满无呼吸的边缘。

## 适用与边界

平板（1100px 以下）外边距收窄到 32px，保持 12 栏分舱；手机（767px 以下）退为 4 栏单列堆叠，分舱改为上下排布并保持 `gutter` 12px 分缝。
