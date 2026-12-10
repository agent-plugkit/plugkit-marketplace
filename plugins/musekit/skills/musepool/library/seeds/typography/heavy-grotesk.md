---
id: heavy-grotesk
category: typography
nature: value
name: 超粗怪诞体
status: draft
scenes: [graphic, web, slides]
affinity: [neo-brutalism]
conflicts: []
tokens:
  font-display:
    value: Archivo
    role: 超粗西文展示字
  font-text:
    value: Archivo
    role: 西文正文与按钮
  font-cjk:
    value: Noto Sans SC
    role: 中文全部层级
  weight-display:
    value: 900
  weight-text:
    value: 400
  weight-strong:
    value: 800
  size-display:
    value: 144px
  size-headline:
    value: 64px
  size-title:
    value: 30px
  size-body:
    value: 18px
  size-meta:
    value: 14px
  leading-display:
    value: 0.9
  leading-display-cjk:
    value: 1.05
  leading-headline:
    value: 0.98
  leading-title:
    value: 1.15
  leading-body:
    value: 1.5
  tracking-display:
    value: "-0.04em"
  tracking-meta:
    value: "0.02em"
    role: 西文标签的字距；中文小字字距为 0
---

# 超粗怪诞体

## 要点

- 展示字用最粗的字重，紧字距、压行距，像一块实心的砖；中文同样用最粗字重。
- 正文常规字重，按钮和标签用加粗。不另用等宽字体：编号、日期、时间、尾号这些数字用 Archivo 的等宽数字（`font-variant-numeric: tabular-nums`），上下对齐；大号编号（章节号、要点号）用 Archivo 900，和标题同一块砖。中文为主、夹着日期和邮箱的正文用 `font-text`（Archivo 在前，中文回退 Noto Sans SC），数字和西文落到 Archivo。
- 允许全大写的西文标签，中文不做大小写处理。

## 适用与边界

超粗字只用在标题和按钮上；长段正文保持常规字重和舒适行距，否则整页会糊成一片。
