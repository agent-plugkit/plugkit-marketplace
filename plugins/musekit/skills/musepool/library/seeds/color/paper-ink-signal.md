---
id: paper-ink-signal
category: color
nature: value
name: 纸墨单强调
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [neo-swiss, swiss, editorial]
conflicts: []
tokens:
  paper:
    value: "#F2F0EB"
    role: 纸面与背景
  ink:
    value: "#111111"
    role: 正文、标题与细线
  ink-muted:
    value: "#5A5A57"
    role: 元数据、图注与次要信息
  accent:
    value: "#E1251B"
    role: 唯一的强调：一块大色面，或一处关键信息
  on-accent:
    value: "#F2F0EB"
    role: 强调色面上的文字
interface:
  info:
    value: "#2763AB"
    role: 信息说明与提示条
  success:
    value: "#0A7234"
    role: 完成的确认
  warning:
    value: "#875900"
    role: 待注意的说明：文字加符号
  error:
    value: "#A4424E"
    role: 出错说明：`rule-state` 线宽加一行这个颜色的文字；不借用信号色
variants:
  signal-red:
    accent: "#E1251B"
  cobalt:
    accent: "#2F62E8"
    info: "#106992"
    error: "#B13636"
  dark:
    paper: "#141413"
    ink: "#ECEAE4"
    ink-muted: "#A3A19B"
    info: "#8DBFFF"
    success: "#76CF8A"
    warning: "#EEB054"
    error: "#FFA49D"
data:
  categorical: ["#2A6BC4", "#C9581A", "#13906A", "#70318A", "#97182B", "#375D61"]
  sequential: ["#CEDFF8", "#93B5E5", "#598AD0", "#1D5FB7", "#00368B"]
  diverging: ["#00489E", "#7393C0", "#DEDBD3", "#BA8168", "#8E1E00"]
  variants:
    dark:
      categorical: ["#3273CD", "#C97400", "#79E3B9", "#E7B4FF", "#BE4262", "#3AACA8"]
      sequential: ["#293342", "#435673", "#5E7CA7", "#7AA3DE", "#AACDFF"]
      diverging: ["#9FC6FF", "#608DCE", "#2C2E30", "#C37552", "#FBAF8E"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [accent, paper, large]
  - [ink, accent, large]
  - [paper, ink, body]
  - [on-accent, accent, large]
---

# 纸墨单强调

## 要点

- 纸、墨两色承担全部结构与正文；强调色只出现在一处：一整块色面，或一个必须先被看到的词或数字。
- 强调色同时与纸色、墨色满足大字对比，所以标题可以跨过色面与纸面的交界。色面上的文字只用大字号（不小于 24px，或 18.7px 粗体）；按钮、标签等小字不放在强调色上。
- 次要信息用 `ink-muted` 退后，不用第二种彩色区分层级；层级交给字号与位置。数据图的数据色板是例外，只用来区分序列，不进版面。
- 两种变体只换强调色：信号红更热、更像活动与宣言；钴蓝更冷、更像机构与档案。深色是另一条轴，和两种强调色都能叠：近黑的纸、暖白的墨，强调色不变（两种都对深色纸和浅色墨过大字对比），状态色和数据色板换成深色纸面上的一组。克莱因蓝（#002FA7）与墨色的对比只有 1.8:1，标题无法跨过交界，所以没有收为变体。

## 适用与边界

适合需要秩序感和单一焦点的内容。数据图保留纸墨作为底与轴；需要区分多个序列时用数据色板的分类色（蓝、橙、绿、紫、绛红、深青），信号色不在其中，只留给被比较的那一项。
