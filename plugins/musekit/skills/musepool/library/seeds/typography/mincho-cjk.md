---
id: mincho-cjk
category: typography
nature: value
name: 宋体为主、细黑做界面的疏朗排印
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
    value: 600
    role: 很少用：只给正文里的小标题；界面里不用
  size-display:
    value: 88px
  size-headline:
    value: 40px
  size-title:
    value: 24px
  size-body:
    value: 17px
  size-meta:
    value: 13px
  leading-display:
    value: 1.3
  leading-display-cjk:
    value: 1.3
  leading-headline:
    value: 1.45
  leading-title:
    value: 1.6
  leading-body:
    value: 1.95
  tracking-display:
    value: "0.12em"
    role: 展示字拉开字距，让每个字单独被看见
  tracking-meta:
    value: "0.2em"
    role: 元数据与注释的字距，中文同样加
---

# 宋体为主、细黑做界面的疏朗排印

## 要点

- 宋体（明朝体）承担标题和正文。展示字用细一档的 300，靠尺寸和字距显得从容，而不是加粗；正文 400。
- 网页和应用界面里的控件、表格、数字、状态词和界面小字用细黑 `font-label`（Noto Sans SC 400），这是屏幕上明朝体排版的常规做法：标题宋、干活的地方黑。海报、幻灯片和正文段落不用黑体。
- 字重只用两档：细（300，只给 `size-title` 及以上的大字）和常规（400）。淡墨的小字一律 400，300 的细笔画在 16px 以下发虚。`weight-strong` 几乎不用。
- 展示字拉开字距（约 0.12em），正文行距放到接近 2，让每一行之间留出呼吸。正文和导语不加字距。
- 元数据和注释用小字号，加大字距，颜色退到淡墨；界面文字（导航、按钮、表单、表格）用黑体，只加 0.06em 的字距，不用元数据的大字距。
- 竖排是一种可选的声音，不是必须：纸面上的标题、栏目名、目录可以竖排（`writing-mode: vertical-rl`）；屏幕上只给两到四个字的短名。竖排时数字保留原样，两位数字用 `text-combine-upright` 横排在一格里，较长的日期整体改为横排，嵌在竖排短语里的四位年份保持默认的横躺方向，不拆成单字；不把阿拉伯数字改写成汉字。

## 适用与边界

长篇正文在屏幕上可以继续用宋体，但字号不要小于 16px。表格、表单里的数字配 `font-variant-numeric: tabular-nums` 对齐；这个风格没有等宽字体。
