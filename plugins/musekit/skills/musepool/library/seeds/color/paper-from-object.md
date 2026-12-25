---
id: paper-from-object
category: color
nature: value
name: 纸的颜色从东西身上取，只有一段是彩的
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [datasheet-ledger]
conflicts: []
tokens:
  paper:
    value: "#CFE1EB"
    role: 图版的纸：东西自己的颜色淡到一成；海报、封面、官网整页都是它，后台里是选中的那一行和它展开的图版
  sheet:
    value: "#F9FBFC"
    role: 表的底：后台、长表、弹层、输入框
  ink:
    value: "#0F1A20"
    role: 字、地面线、分开大块的线
  ink-muted:
    value: "#33454F"
    role: 表头、单位、次要说明
  accent:
    value: "#C00047"
    role: 正在量的那一段：两根拉出来的线、中间的箭头和它的数；做成实底时，是这一屏该按的那一个键
  on-accent:
    value: "#FFFFFF"
    role: 彩色键上的字
  accent-press:
    value: "#980038"
    role: 手移到、按下彩色键
  rest:
    value: "#5F7480"
    role: 图里没说到的柱和线
  rule:
    value: "rgba(15, 26, 32, 0.3)"
    role: 格子里面的细线，图里的网格线
interface:
  surface:
    ref: sheet
    role: 弹层、菜单：另一张表
  field:
    ref: sheet
    role: 输入框的底
  field-border:
    value: "#4C606B"
    role: 输入框、复选框的边
  selected:
    value: "#FFFFFF"
    role: 纸上选中的那一格；在表（`sheet`）上选中的行用 `paper`
  hover:
    value: "rgba(15, 26, 32, 0.07)"
    role: 鼠标停着的格子和行
  overlay:
    value: "rgba(15, 26, 32, 0.46)"
    role: 弹层背后
  focus:
    ref: ink
    role: 键盘焦点：离开格子一圈墨线，和选中的彩线分得开
  disabled:
    value: "rgba(15, 26, 32, 0.5)"
    role: 停用的格子里的名字、停用的键；为什么停用另写一句，用 `ink-muted`
  info:
    value: "#17528A"
    role: 说明、新来的
  success:
    value: "#17633A"
    role: 办好了、够用
  warning:
    value: "#675000"
    role: 要留意：等人回复、快满了
  error:
    value: "#933000"
    role: 出错、不够、超出
variants:
  sky:
    paper: "#CFE1EB"
  leaf:
    paper: "#D3E4DC"
    ink: "#0E1C18"
    ink-muted: "#33483F"
    rest: "#5C766B"
  lemon:
    paper: "#EDE8BE"
    ink: "#1C1A0E"
    ink-muted: "#4A4527"
    rest: "#78714A"
  rose:
    paper: "#F2DADA"
    ink: "#201314"
    ink-muted: "#513A3C"
    accent: "#0A3FB8"
    accent-press: "#072D86"
    rest: "#826A6C"
    info: "#5D2C92"
  steel:
    paper: "#DADFE3"
    ink: "#12171B"
    ink-muted: "#3A444C"
    rest: "#66717A"
  dark:
    paper: "#263239"
    sheet: "#0E1316"
    ink: "#E9F0F3"
    ink-muted: "#B3C1C9"
    accent: "#FF6A9B"
    on-accent: "#1A0810"
    accent-press: "#FF93B6"
    rest: "#7F939E"
    rule: "rgba(233, 240, 243, 0.26)"
    field-border: "#8397A2"
    selected: "#404F58"
    hover: "rgba(233, 240, 243, 0.05)"
    overlay: "rgba(4, 7, 9, 0.66)"
    disabled: "rgba(233, 240, 243, 0.5)"
    info: "#74BCF5"
    success: "#62CB90"
    warning: "#D8B93F"
    error: "#FFAD87"
  leaf+dark:
    paper: "#25342E"
    sheet: "#0D1411"
    selected: "#3E5248"
  lemon+dark:
    paper: "#333125"
    sheet: "#14130D"
    selected: "#514E39"
  rose+dark:
    paper: "#3A2C30"
    sheet: "#170F11"
    selected: "#5C484E"
    accent: "#8DB4FF"
    on-accent: "#071226"
    accent-press: "#B0CBFF"
    info: "#E3A3F0"
  steel+dark:
    paper: "#2D3236"
    sheet: "#111315"
    selected: "#484F55"
data:
  categorical: ["#C00047", "#021253", "#395C00", "#4677D4", "#602D9A", "#5C1C00"]
  sequential: ["#AFC6D3", "#87A3B3", "#607F91", "#3C5B6D", "#1B3747"]
  diverging: ["#17528A", "#6F97BD", "#CDD4D8", "#CF7594", "#C00047"]
  variants:
    dark:
      categorical: ["#FF6A9B", "#49C9FF", "#AFF684", "#8675E0", "#7C8628", "#FFE3F8"]
      sequential: ["#3B4E59", "#567080", "#7594A6", "#98B9CC", "#C2DFF0"]
      diverging: ["#74BCF5", "#4A7499", "#39444B", "#9E4B69", "#FF6A9B"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [ink, sheet, body]
  - [ink-muted, sheet, body]
  - [ink-muted, selected, body]
  - [accent, paper, body]
  - [accent, sheet, body]
  - [accent, selected, ui]
  - [on-accent, accent, body]
  - [on-accent, accent-press, body]
  - [rest, paper, ui]
  - [rest, sheet, ui]
  - [info, sheet, body]
  - [success, sheet, body]
  - [warning, sheet, body]
  - [error, sheet, body]
  - [error, selected, body]
---

# 纸的颜色从东西身上取，只有一段是彩的

## 要点

- **先看东西是什么颜色，再定纸。** 东西自己的颜色淡到一成，就是整张纸的颜色：蓝的用 `sky`，绿的用 `leaf`，黄的、木头和黄铜用 `lemon`，红的、粉的用 `rose`，黑白灰和金属用 `steel`。纸和东西是一家，东西不用描边也立得住。换一个题目，纸跟着换；同一件作品里只有一种纸。
- **整屏只有一段是彩的**：`accent` 是正在量的那一段，两根拉出来的线、中间带箭头的一段、它的数。其余的线全是墨。彩色不给标题、图标、标签和链接上色，也不拿来当装饰线。
- 彩色做成实底只有一种情况：**这一屏该按的那一个键**。线把人带到这个键，键和线是同一个颜色。
- 彩色要离东西的颜色远：默认是洋红；东西自己是红的、粉的，`rose` 已经换成蓝。
- **两种底互相当选中**：在纸（`paper`）上，选中的那一格是白的（`selected`）；在表（`sheet`）上，选中的那一行是纸色，和它展开的图版连成一片。
- 四种状态色只给字和记号，跟着一个记号、一个词，不垫底色，不框起来。它们说「结果怎样」，彩线说「看这里」，两回事；换彩色时离 `error` 远一点，免得把要量的看成出错的。
- 深色外观换的是纸：同一种颜色压到很深，东西换一张在暗处拍的照片，彩线变亮。纸仍然看得出是蓝是绿，不是纯黑；表和选中的那一格也跟着这种颜色走。深色里几层底离得近，另配颜色时看两样：悬停和选中的亮度比不小于 1.25，彩线压在选中的底上不小于 3。
- 数据色板只用在要分类的图里；能用墨色加一段彩线说清的，就不上分类色。

## 适用与边界

东西颜色太杂、挑不出一种时用 `steel`。用户给了品牌色时，品牌色当 `accent`，只要离东西的颜色够远；不够远就让它当纸，淡到一成。
