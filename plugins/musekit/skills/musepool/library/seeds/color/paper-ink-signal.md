---
id: paper-ink-signal
category: color
nature: value
name: 灰纸单强调
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [neo-swiss, swiss]
conflicts: []
tokens:
  paper:
    value: "#EFEFEF"
    role: 纸面：中性浅灰，比白退后一档，白才亮得起来；深色下翻成墨黑
  ink:
    value: "#111111"
    role: 正文、标题、组线和铰链线
  ink-muted:
    value: "#5A5A5A"
    role: 次要信息、单位、没选中的选项
  accent:
    value: "#E8210F"
    role: 唯一的彩色，只表示「打开」：构成图形里要读者看的那部分、主操作、当前那一项的铰链；从不表示出错
  on-accent:
    value: "#FFFFFF"
    role: 强调色上的文字
  figure:
    value: "#111111"
    role: 构成图形的实面：门扇、弧、阶、板；深色下翻成浅灰
  on-figure:
    value: "#FFFFFF"
    role: 图形实面上的文字
  opening:
    value: "#FFFFFF"
    role: 图形打开后露出的中性口子：还有余量，或者在等人处理；口子外缘加一圈 1px 的 `ink`
  seam:
    value: "#5A5A5A"
    role: 关着的单元之间那条细缝：让人数得清有几个，又不抢打开的那几个
interface:
  surface:
    value: "#FFFFFF"
    role: 能操作的面：输入框、分段控件、次按钮、弹层；不能操作的内容直接放在纸上
  field:
    value: "#FFFFFF"
  field-border:
    ref: ink
    role: 字段左缘的铰链线
  hover:
    value: "#FFFFFF"
    role: 悬停行的底：这一行从纸面变成能操作的面
  selected:
    value: "#FFFFFF"
    role: 选中行的底：和悬停同色，区别在左缘的铰链宽度
  info:
    value: "#2458A6"
    role: 信息说明
  success:
    value: "#0A6B32"
    role: 做成了的反馈
  warning:
    value: "#7E5300"
    role: 要留意的说明
  error:
    value: "#A0143C"
    role: 出错：和强调色并排也分得开（信号红配偏冷的酒红，钴蓝配正红）
variants:
  signal-red:
    accent: "#E8210F"
  cobalt:
    accent: "#2B54F2"
    info: "#0E6680"
    error: "#B3261E"
  dark:
    paper: "#111111"
    ink: "#EFEFEF"
    ink-muted: "#A0A0A0"
    figure: "#D9D9D9"
    on-figure: "#111111"
    opening: "#212121"
    seam: "#808080"
    surface: "#212121"
    field: "#212121"
    hover: "#212121"
    selected: "#212121"
    info: "#8DBFFF"
    success: "#7ED497"
    warning: "#EDB252"
    error: "#FF7F92"
  cobalt+dark:
    accent: "#4168F8"
    error: "#FF7466"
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
  - [accent, surface, ui]
  - [accent, figure, ui]
  - [opening, figure, ui]
  - [on-accent, accent, body]
  - [on-figure, figure, body]
  - [paper, ink, body]
---

# 灰纸单强调

## 要点

- 灰、白、墨三层各管一件事：灰纸放内容，白面表示能操作（或者打开的口子），墨是字、线和图形的实面。层次靠这三层分开，不用阴影，也不给区块加框。
- 只有一个彩色色相，只表示「打开」：构成图形里要读者看的那部分、主操作、当前那一项的铰链。一个版面里除了主视觉，其余地方的强调色都很小。
- 强调色从不表示状态。做成、留意、出错交给四种状态色；信号红变体的 `error` 是偏冷的酒红，并排时看得出不是同一个红。
- 小字不染强调色：它对纸面只够大字（24px 以上，或 18.7px 以上的粗体）。`on-accent` 在强调色上、`on-figure` 在图形实面上，任意字号都可以。
- 图形的口子有三种：主视觉和当前选中的露 `accent`；还有余量、在等人处理的露 `opening`，外缘加一圈 1px 的 `ink`，不然白口子在灰纸上看不见；出了错的露 `error`。
- 关着的门要安静：主视觉里关着的那一扇和别的一样用 `figure`；列表、表格和总览里，办好了、坐满了、不能选的整扇退成 `rule` 的灰，字用 `ink-muted`，深浅两种外观都不和开着的抢。
- 次要信息用 `ink-muted` 退后，不加第二种彩色。

## 深色

深色是浅色的底片，和两种强调色都能叠：纸变近黑，字和图形实面翻成浅灰，口子翻成深面，上面的字也跟着换（`on-figure`）。门扇不用深灰：深灰门贴在黑纸上看不出轮廓，黑红的对撞也没了。钴蓝在深色下提亮一档，对深色面仍过 3:1。出错的红也提亮，信号红变体偏冷、钴蓝变体偏正，大块用时不发粉。

## 选用其他色相

库内只收信号红和钴蓝两个变体；用户要别的色相时，在作品目录里写一份用户颜色 Seed（见字段约定），按下面挑值：

- 对纸面、对图形实面都至少 3:1，深色外观下也一样。
- `on-accent` 对强调色过 4.5。
- 和 `error` 分得开：强调色是红或洋红时，`error` 往酒红或砖褐偏；是蓝时可以用正红。

## 适用与边界

适合需要秩序感和单一焦点的内容。数据图要区分多个序列时用数据色板的分类色（蓝、橙、绿、紫、绛红、深青），强调色不在其中，只留给被比较的那一项。
