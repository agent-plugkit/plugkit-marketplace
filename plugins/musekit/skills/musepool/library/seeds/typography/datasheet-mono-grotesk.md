---
id: datasheet-mono-grotesk
category: typography
nature: value
name: 规格书等宽编号与技术无衬线
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [datasheet-ledger]
conflicts: []
tokens:
  font-display:
    value: IBM Plex Sans
    role: 规格书主标题、型号大字与关键统计读数
  font-text:
    value: IBM Plex Sans
    role: 西文参数说明、账表文字与界面标签
  font-cjk:
    value: Noto Sans SC
    role: 中文全部层级
  font-mono:
    value: Space Mono
    role: 坐标标尺（A–E / 01–04）、图纸铭牌编号、IC 引脚号（P01–P12）、切角耳标序号与等宽数值
  weight-display:
    value: 700
    role: 规格书大字与关键型号：锐利工业印刷分量
  weight-text:
    value: 400
    role: 常规账表行与规格说明
  weight-strong:
    value: 600
    role: 汇总行、表头、反色焦点格与激活分册耳标
  size-display:
    value: 84px
    role: 参照值：主标题用 fit 按字数推导
  size-figure:
    value: 52px
    role: 规格书主指标大数字，tabular numbers
  size-headline:
    value: 30px
    role: 分册主抬头与章节规格名
  size-title:
    value: 19px
    role: 区块抬头与修订弹层标题
  size-body:
    value: 16px
    role: 官网与技术文档正文
  size-label:
    value: 13px
    role: 官网表单标签与次级操作
  size-ui:
    value: 14px
    role: 高密度账表正文、参数值与输入框
  size-ui-label:
    value: 12px
    role: 铭牌字段、按钮、切角耳标与高密度表头
  size-meta:
    value: 12px
    role: 坐标刻度、引脚号、时间戳与规格编号
  leading-display:
    value: 1.0
  leading-display-cjk:
    value: 1.08
    role: 中文展示标题行距
  leading-headline:
    value: 1.15
  leading-title:
    value: 1.28
  leading-body:
    value: 1.5
  leading-meta:
    value: 1.35
  tracking-display:
    value: "-0.02em"
    role: 西文展示字略收紧
  tracking-display-cjk:
    value: 0em
    role: 中文展示字保持 0
  tracking-figure:
    value: "-0.03em"
    role: 统计大数字，tabular numbers
  tracking-meta:
    value: "0.04em"
    role: 西文规格代号、铭牌字段与等宽坐标字距；中文小字保持 0
---

# 规格书等宽编号与技术无衬线

## 要点

- 几何感鲜明的 `Space Mono` 专职承担一切坐标刻度（`A–E`、`01–04`）、图纸铭牌编号（`REV.04`、`DOC-2027`）、引脚号（`P01–P12`）、分册序号（`01 //`）与等宽数字；正文、账表与中文文字由 `IBM Plex Sans` 配 `Noto Sans SC` 排布，兼顾工程锐度与长表可读性。
- 账表中的全部数值、配额与日期统一开启 `tabular-nums` 且右对齐（或定宽列居中对齐），便于纵向扫描与 `TOTALS` 汇总核对。
- 不将长段中文正文排进等宽字体，也不对中文小字施加全大写或放宽字距；仅西文/数字代号使用 `tracking-meta`。
- 展示层级用 `700`，强调与反色焦点格用 `600`，正文与明细行用 `400`，依靠字号、双细线与反色对比建立清晰层级。
