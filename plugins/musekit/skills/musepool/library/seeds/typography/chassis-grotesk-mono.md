---
id: chassis-grotesk-mono
category: typography
nature: value
name: 工业丝印黑体与仪表等宽读数
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [tactile-chassis]
conflicts: []
tokens:
  font-display:
    value: IBM Plex Sans
    role: 西文型号大字、机身丝印主标题与关键读数
  font-text:
    value: IBM Plex Sans
    role: 西文正文与精密界面丝印标签
  font-cjk:
    value: Noto Sans SC
    role: 中文全部层级
  font-mono:
    value: IBM Plex Mono
    role: 通道编号、日期时间、端口代号、按键键标与等宽数值
  weight-display:
    value: 600
    role: 标题与大号数字：紧实工业丝印分量
  weight-text:
    value: 400
    role: 正文与常规表行
  weight-strong:
    value: 600
    role: 键帽丝印、分舱抬头与强调读数
  size-display:
    value: 88px
    role: 参照值：主标题用 fit 按字数推导
  size-figure:
    value: 56px
    role: 内凹读数屏里的大号关键计量
  size-headline:
    value: 32px
    role: 页面级与章节级仪器标题
  size-title:
    value: 20px
    role: 模组舱位标题
  size-body:
    value: 16px
    role: 官网与说明正文
  size-label:
    value: 14px
    role: 官网按键与表单标签
  size-ui:
    value: 14px
    role: 应用工作台正文、表行与输入读数
  size-ui-label:
    value: 13px
    role: 应用工作台机械键帽、分段与表头
  size-meta:
    value: 12px
    role: 舱位代号（BAY-01）、通道编号、刻度值与时间戳
  leading-display:
    value: 1.04
  leading-display-cjk:
    value: 1.1
    role: 中文展示标题行距
  leading-headline:
    value: 1.18
  leading-title:
    value: 1.3
  leading-body:
    value: 1.55
  leading-meta:
    value: 1.4
  tracking-display:
    value: "-0.025em"
    role: 西文展示标题略收紧
  tracking-display-cjk:
    value: 0em
    role: 中文展示标题不收紧
  tracking-figure:
    value: "-0.03em"
    role: 大号读数，tabular numbers
  tracking-meta:
    value: "0.03em"
    role: 西文丝印代号与等宽编号字距；中文小字保持 0
---

# 工业丝印黑体与仪表等宽读数

## 要点

- 全部西文由方正硬朗的 `IBM Plex Sans` 承担，中文配 `Noto Sans SC`，一切通道编号、日期、时长、端口代号与快捷键标使用 `IBM Plex Mono` 并开启 `tabular-nums`。
- 字重严格控制在两档（常规 400、丝印强调 600），不混用 300 细体与 800 超黑，确保在银砂铝浅底与黑钛暗底上都像清晰丝印。
- 按值选字体：纯数字、日期、西文代号（如 `CH-01`、`05.04`、`5/6`、`ESC`）用 `font-mono`；含中文或长破折号的值用 `font-text`，数字仍开 `tabular-nums`。
- 西文丝印舱位代号（如 `BAY-01 // ACTUATOR`）可用大写加 `tracking-meta`；中文标签不拉宽字距。
- 高密度应用工作台使用 `size-ui`（14px）与 `size-ui-label`（13px），官网与说明页使用 `size-body`（16px）与 `size-label`（14px）。
