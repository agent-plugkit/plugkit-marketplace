---
id: newsprint
category: color
nature: value
name: 新闻纸与一处报红
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [broadsheet]
conflicts: []
tokens:
  paper:
    value: "#E9E9E5"
    role: 新闻纸：带一点灰，照片最亮的地方就是它
  ink:
    value: "#151514"
    role: 标题、正文、照片、线，全是这一种墨
  ink-muted:
    value: "#4E4E4B"
    role: 图注、说明、不用读的「有空」
  accent:
    value: "#C4161C"
    role: 报红：只给刊名；应用界面里只给出事的那几条
  on-accent:
    value: "#E9E9E5"
    role: 报红底上的字
interface:
  rule:
    value: "#B9B9B4"
    role: 行与行之间的细线
  field-border:
    ref: ink
    role: 输入框、复选框的框
  selected:
    value: "rgba(21, 21, 20, 0.045)"
    role: 选中行的淡底，配上粗起来的上下两条线
  hover:
    value: "rgba(21, 21, 20, 0.03)"
    role: 悬停行的淡底
  overlay:
    value: "rgba(233, 233, 229, 0.86)"
    role: 弹层背后：盖一层纸，把底下的版面盖淡
  info:
    value: "#28548F"
    role: 行内说明
  success:
    value: "#1F6434"
    role: 办成了的那个词
  warning:
    value: "#784F00"
    role: 快要出事的那个词
  error:
    ref: accent
    role: 冲突和出错：字和波浪线
variants:
  red:
    accent: "#C4161C"
  blue:
    accent: "#1D4A8A"
    info:
      ref: accent
    error: "#B3261E"
data:
  categorical: ["#151514", "#C4161C", "#7D7D7A", "#1D4A8A", "#1D6F3A", "#7E54B1"]
  sequential: ["#CDCDC9", "#A9A9A5", "#81817E", "#585856", "#2A2A28"]
  diverging: ["#C4161C", "#D9837F", "#D6D6D2", "#81817E", "#151514"]
  variants:
    blue:
      categorical: ["#151514", "#1D4A8A", "#7D7D7A", "#C25A08", "#0E5229", "#7E54B1"]
      sequential: ["#CDCDC9", "#A9A9A5", "#81817E", "#585856", "#2A2A28"]
      diverging: ["#1D4A8A", "#859BC0", "#D6D6D2", "#81817E", "#151514"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [accent, paper, body]
  - [on-accent, accent, body]
  - [paper, ink, body]
---

# 新闻纸与一处报红

## 要点

- 一种纸、一种墨。标题、照片、线、按钮都是墨；层次靠字的高矮，不靠深浅。`ink-muted` 只写图注、说明和「有空」这类不急着读的字。
- 纸是新闻纸的灰白，不是纯白，也不偏黄。照片正片叠底印在纸上，最亮的地方就是纸，不会比纸更白。
- 报红只有一处：刊名。它比头条小得多，靠颜色认出来，头条靠个头。头条、按钮、链接、日期都不用红。
- 应用界面里换一处：刊名改用墨，红只给冲突和出错——一个词、一条波浪线、一行说明。没有冲突的那一天，满屏没有红。
- 状态色只染字和线，不铺底。

## 适用与边界

不做黄纸、折痕、破边、咖啡渍，这是今天早上刚送到的报纸。不把头条染红，也不拿红铺一大块：红字头条比什么都响，照片和事实就没人看了。

数据图：一种墨画全部，报红只给结论说到的那一项。分类色依次是墨、报红（蓝变体是蓝）、灰，简单的图只用这三类；类别再多才往后取蓝、绿、紫，最多六类。顺序色是墨的浓淡，发散色一头是报红（或蓝），一头是墨。
