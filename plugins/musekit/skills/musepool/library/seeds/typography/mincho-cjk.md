---
id: mincho-cjk
category: typography
nature: value
name: 宋体写字，黑体做事
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [japanese-ma]
conflicts: []
tokens:
  font-display:
    value: Noto Serif SC
    role: 标题与展示字
  font-text:
    value: Noto Serif SC
    role: 正文
  font-cjk:
    value: Noto Serif SC
    role: 中文标题与正文
  font-label:
    value: Noto Sans SC
    role: 网页和应用界面的控件、表格、数字、状态词和界面小字；海报、幻灯片和正文段落不用
  weight-display:
    value: 300
    role: 展示字和页面名用细一档的宋体
  weight-text:
    value: 400
  weight-strong:
    value: 500
    role: 只给界面里的主按钮、状态词和站名；标题不加粗
  size-display:
    value: 200px
  size-headline:
    value: 40px
  size-title:
    value: 24px
  size-body:
    value: 17px
  size-meta:
    value: 13px
  leading-display:
    value: 1.12
  leading-display-cjk:
    value: 1.12
  leading-headline:
    value: 1.4
  leading-title:
    value: 1.6
  leading-body:
    value: 1.9
  tracking-display:
    value: "0.04em"
    role: 横排的大字略微拉开
  tracking-meta:
    value: "0.02em"
    role: 注释和元数据的字距
  tracking-vertical:
    value: "0.12em"
    role: 竖排的字距
---

# 宋体写字，黑体做事

## 要点

- 标题、折面的名字、导语和正文用宋体。大字用 300，靠大和细站住：笔画的粗细差、横末的三角都看得清，纸才有字的味道。正文 400。
- 控件、表格、数字、状态词和界面小字用细黑 `font-label`（Noto Sans SC 400），主按钮和状态词用 500。海报、幻灯片和正文段落里不出现黑体。
- 一张里只有一处 `size-display`，其余都接近正文大小，中间不铺太多级。
- 竖排大标题的行高就是列宽，用 `leading-display`；大字竖排不加字距，`size-headline` 和更小的竖排字加 `tracking-vertical`。竖排副题贴在大标题左边，字距放宽到两列一样长。
- 正文行高接近 1.9，一行 24 到 34 个字，不加字距。
- 300 的宋体不小于 20px，再小就发虚，改用 400。

## 适用与边界

大标题不超过四个字时最好；更长的标题竖排两列，或者横排在两面之内。表格、表单里的数字配 `font-variant-numeric: tabular-nums`；这个风格没有等宽字体。
