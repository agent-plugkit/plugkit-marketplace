---
id: recessed-keycap
category: depth
nature: value
name: 内凹读数槽与凸起机械键帽
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [tactile-chassis]
conflicts: [frosted-glass, hard-shadow]
tokens:
  elevation-raised:
    value: "inset 0 1px 0 rgba(255, 255, 255, 0.8), 0 1px 2px rgba(15, 19, 26, 0.12)"
    role: 模组舱位与微凸面板的顶边金属反光与贴地细影
  elevation-overlay:
    value: "inset 0 1px 0 rgba(255, 255, 255, 0.82), 0 14px 32px -12px rgba(15, 19, 26, 0.28)"
    role: 检修盖板对话框与浮起检视抽屉的实体落影
  well-inset:
    value: "inset 0 2px 3px rgba(15, 19, 26, 0.12), inset 0 -1px 0 rgba(255, 255, 255, 0.72)"
    role: 铣削内凹读数屏与输入槽的上暗下亮内倒角影
  keycap-bevel:
    value: "inset 0 1px 0 rgba(255, 255, 255, 0.88), 0 1px 2px rgba(15, 19, 26, 0.14)"
    role: 凸起机械键帽顶面高光与底座贴合影
variants:
  dark:
    elevation-raised: "inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 1px 2px rgba(0, 0, 0, 0.45)"
    elevation-overlay: "inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 18px 40px -12px rgba(0, 0, 0, 0.72)"
    well-inset: "inset 0 2px 4px rgba(0, 0, 0, 0.62), inset 0 -1px 0 rgba(255, 255, 255, 0.06)"
    keycap-bevel: "inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 1px 2px rgba(0, 0, 0, 0.52)"
---

# 内凹读数槽与凸起机械键帽

## 要点

- 机身深度只有三层物理关系：一体机身主板（基准面）、向下铣削的内凹读数窗与输入槽（`well-inset`）、向上凸起的机械键帽与检修盖板（`keycap-bevel`、`elevation-overlay`）。
- 不做大扩散软阴影把卡片吹离地面：除弹层外，一切面板和键帽都紧贴机身，只用 1px 顶边倒角高光与 1–2px 贴地影配合结构边线表达触感。
- 阴影永远只是结构边线的物理增强，不是唯一辨识依据：即使去掉全部阴影，键帽的 `keycap-travel` 底边和读数槽的 `rule-state` 顶沿台阶仍清晰可读。
- 深色黑钛机身下自动切换到 `variants.dark`，收弱顶边高光并加深内凹 OLED 槽影，避免暗色界面出现发白脏边。
