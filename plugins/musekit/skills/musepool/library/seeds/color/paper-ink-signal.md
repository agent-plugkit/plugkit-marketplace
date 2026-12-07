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
    value: "#FFFFFF"
    role: 纸面与背景：纯白，不选色温
  ink:
    value: "#111111"
    role: 正文、标题与细线
  ink-muted:
    value: "#5A5A5A"
    role: 元数据、图注与次要信息
  accent:
    value: "#E1251B"
    role: 唯一的彩色：当前位置、主操作、收进关键数字的一块色面；从不表示状态
  on-accent:
    value: "#FFFFFF"
    role: 强调色底上的文字：主按钮的字、色面里的大字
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
    paper: "#141414"
    ink: "#EBEBEB"
    ink-muted: "#A3A3A3"
    info: "#8DBFFF"
    success: "#76CF8A"
    warning: "#EEB054"
    error: "#FFA49D"
data:
  categorical: ["#2A6BC4", "#C9581A", "#13906A", "#70318A", "#97182B", "#375D61"]
  sequential: ["#CEDFF8", "#93B5E5", "#598AD0", "#1D5FB7", "#00368B"]
  diverging: ["#00489E", "#7393C0", "#DCDCDC", "#BA8168", "#8E1E00"]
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
  - [on-accent, accent, body]
---

# 纸墨单强调

## 要点

- 纸、墨两色承担全部结构与正文。纸是纯白：浅色外观不选暖纸或冷纸，深色外观是中性近黑。
- 只有一个彩色色相。在有控件的界面（网页、应用界面）里，它承担固定的三种职责，别处不用：
  - **当前位置**：导航、分段控件、标签页里当前那一项的粗线，以及放大的当前编号。
  - **主操作**：主按钮的底，`on-accent` 字。
  - **一块色面**：一整块强调色，收进页面上那一个关键数字或标题；它就是这一版最大的东西。
- 海报、slides、图解和数据图没有控件，强调色仍只给一处：一块色面、一个大字或数字、主路径的线、结论指向的那一个序列（见模板各场景）。
- 强调色从不表示状态：完成、待确认、冲突交给状态色和符号。选中、悬停、焦点用墨。
- 强调色不做正文和小字（12–15px）：在纸上只做线、色面和大字（不小于 24px，或 18.7px 粗体）。`on-accent` 在强调色底上过正文对比，所以主按钮的字可以放在色面上。
- 次要信息用 `ink-muted` 退后，不用第二种彩色区分层级；层级交给字号与位置。数据图的数据色板是例外，只用来区分序列，不进版面。
- 两种变体只换强调色：信号红更热、更像活动与宣言；钴蓝更冷、更像机构与档案。深色是另一条轴，和两种强调色都能叠：中性近黑的纸、中性浅灰的墨，强调色不变（两种都对深色纸和浅色墨过大字对比），状态色和数据色板换成深色纸面上的一组。克莱因蓝（#002FA7）与墨色的对比只有 1.8:1，标题无法跨过交界，所以没有收为变体。

## 选用其他色相

洋红、橙等色相也成立。库内只收信号红和钴蓝两个变体；用户要别的色相时，在作品目录里写一份用户颜色 Seed（见字段约定），按下面挑值：

- 对纸至少 3:1（粗线和放大的编号是非正文的图形），深色外观下对深色纸也一样。橙要取偏深的值（如 #EB5A00，对白 3.5），#FF5B00 只有 2.8。
- `on-accent` 取白或近黑里对强调色过 4.5 的那一个：蓝、红、洋红用白，橙、黄用近黑（#EB5A00 上白只有 3.5，近黑 5.4）。
- 强调色是红或洋红时，危险操作只用 `error` 的细线框加「×」，不填色，免得和强调色底的主按钮读成同一种按钮。强调色不能和 `error` 同色。

## 适用与边界

适合需要秩序感和单一焦点的内容。数据图保留纸墨作为底与轴；需要区分多个序列时用数据色板的分类色（蓝、橙、绿、紫、绛红、深青），信号色不在其中，只留给被比较的那一项。
