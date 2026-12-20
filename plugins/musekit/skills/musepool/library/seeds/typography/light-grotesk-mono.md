---
id: light-grotesk-mono
category: typography
nature: value
name: 轻声标题与仪器读数
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [frosted-grid]
conflicts: []
tokens:
  font-display:
    value: Manrope
    role: 西文标题与大号数字
  font-text:
    value: Manrope
    role: 西文正文与界面文字
  font-cjk:
    value: Noto Sans SC
    role: 中文全部层级；替代 PingFang SC，PingFang SC 留在回退栈里
  font-mono:
    value: IBM Plex Mono
    role: 一切计量：数量、日期、时长、编号、按键；替代 SF Mono
  weight-display:
    value: 300
    role: 标题与大号数字：细字是这套风格的声音
  weight-text:
    value: 400
    role: 正文
  weight-strong:
    value: 500
    role: 小标题、按钮与标签；全套最重就是 500
  size-display:
    value: 96px
    role: 参照值：每个画面唯一的大标题，实际字号用 fit 按字数推导
  size-figure:
    value: 64px
    role: 大号计数与百分比，与标题同一细声线
  size-headline:
    value: 32px
    role: 次级大字
  size-title:
    value: 20px
    role: 区块、面板与对象标题
  size-body:
    value: 16px
    role: 正文
  size-label:
    value: 14px
    role: 按钮、导航与小控件
  size-ui:
    value: 14px
    role: 应用界面的正文、表格和输入框；官网正文仍用 `size-body`
  size-ui-label:
    value: 13px
    role: 应用界面的按钮、分段、标签和表头
  size-meta:
    value: 12px
    role: 小字：次要计量、表头、图例、注记、来源和声明；数字和西文用等宽字，中文用正文字体
  leading-display:
    value: 1.1
  leading-display-cjk:
    value: 1.08
    role: 中文标题行距，沿用 grotesk-cjk
  leading-headline:
    value: 1.2
  leading-title:
    value: 1.3
  leading-body:
    value: 1.55
  leading-meta:
    value: 1.4
  tracking-display:
    value: "-0.03em"
    role: 西文标题收紧
  tracking-display-cjk:
    value: 0em
    role: 中文标题不收紧，沿用 grotesk-cjk
  tracking-figure:
    value: "-0.035em"
    role: 大号数字，tabular numbers
  tracking-headline:
    value: "-0.02em"
  tracking-title:
    value: "-0.005em"
  tracking-meta:
    value: "0.01em"
    role: 等宽小字，tabular numbers
---

# 轻声标题与仪器读数

## 要点

- 一个大号、轻字重的标题给画面一个安静的声音；其余文字都小，层级靠字号和字重差，不靠颜色、全大写或加宽字距。
- 字重三档：标题和大号数字 300，正文 400，按钮、标签和小标题 500。最重 500，没有 semibold、bold；需要强调时放大字号或留白。300 只给 `size-title` 以上的字，小字用 300 会发虚。
- 凡是计量（数量、日期、时长、编号、按键）一律用 `font-mono` 和 tabular numbers；正文和说明不用等宽。次要的计量用 `size-meta`；读者此行就是来找的计量（首屏的日期地点、日程的时间）是主信息，用 `size-body`，海报上也至少用 `size-body`。字体按值分，不按行分：只由数字、西文和符号组成的值（`2026.12.13`、`T12`、`f/5.6`）用等宽字；含中文的值（「2026 年 12 月 13 日」「单位：册」）整个用正文字体，数字开 tabular numbers。一行里可以并排两种值，各用各的字体；不在一个值里逐字混排。
- 大号数字（统计数、结论数，`size-figure` 和 `size-headline` 的 `+450`、`66%` 这类）用 `font-display`、`weight-display`，与标题同一声线，开 tabular numbers；不用等宽字，等宽字体没有 300。`size-figure` 的再加 `tracking-figure`。日期、编号这类计量放大时（海报上到 `size-headline`）仍是等宽。
- `tracking-headline`、`tracking-title` 是西文的值；中文的各级标题都不收紧，字距用 `tracking-display-cjk`。
- 应用界面（后台、工具、仪表盘）用更密的一档：正文、表格和输入框 `size-ui`，按钮、分段和标签 `size-ui-label`，表头和计量仍是 `size-meta`；页面名和大号数字不变。官网、落地页和海报不用这一档。
- 正文行长不超过约 65–75 个拉丁字符。

## 适用与边界

西文用 Manrope（OFL-1.1），和来源一致，只取 300、400、500 三档。来源的中文和等宽字体是 Apple 系统字体 PingFang SC 和 SF Mono，用户没有授权，这里换成注册表里的 Noto Sans SC 和 IBM Plex Mono；中文标题同样用 300。PingFang SC 仍在 Noto Sans SC 的回退栈里：它在苹果设备上可以免费使用，网页上只在 Noto Sans SC 加载失败时出现；导出海报不依赖它。若站点因极严苛的零外联隐私合规（如 `font-src 'self'`）无法请求在线字体，优先将 Manrope 与 IBM Plex Mono 子集 WOFF2 自托管在站点目录中，或显式回退至系统原生无衬线与等宽栈（此时需在交付里说明细字重渲染差异）。字体加载失败时细字会回退成系统的常规体，标题明显变重，导出前看一眼 `document.fonts` 有没有失败的。
