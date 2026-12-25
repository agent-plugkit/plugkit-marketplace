---
id: anodized-chassis
category: color
nature: value
name: 机身色：一块金属，一个橙色零件
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [tactile-chassis]
conflicts: []
tokens:
  paper:
    value: "#CCCFD3"
    role: 机身的面板：喷砂铝，平的一色时就是它；左上角亮一点，右下角暗一点
  metal-edge:
    value: "#A6ABB1"
    role: 背着光的倒角和内壁
  key:
    value: "#D6D9DC"
    role: 凸起的键：离光近一点，比面板亮一点
  key-hover:
    value: "#ECEEF0"
    role: 手移到键上：键面明显亮一档，影子也长一点
  key-chosen:
    value: "#C3C7CC"
    role: 选中、按下去停住的键：低一截，也暗一档；深色外观里同样是变暗
  key-dark:
    value: "#36383C"
    role: 深色的键：一屏里最该按的那一个（橙色不在这一屏的按钮上时），导航里的入口
  on-key-dark:
    value: "#F1F3F5"
    role: 深色键上的字
  well:
    value: "#E5E8EA"
    role: 读数窗的底：表格、输入框、结果都在里面
  tray:
    value: "#C4C8CC"
    role: 面板上装键的凹槽
  slot:
    value: "#C2C6CB"
    role: 读数窗里再挖的凹槽，代表一段范围；深色外观里比窗底亮，不然看不出槽到哪为止
  table:
    value: "#6E747B"
    role: 机器放着的台面，看得见机身外沿时才有
  ink:
    value: "#15181C"
    role: 刻进金属里的字，填的是墨
  ink-muted:
    value: "#363C44"
    role: 次要说明、表头、单位
  accent:
    value: "#FF5A1A"
    role: 会动的那一个零件，或者下一步要按的那一个键；整屏只有一件，不给字上色，不铺成一片
  on-accent:
    value: "#17110D"
    role: 橙色键上的字
  rest:
    value: "#7F868E"
    role: 图里没说到的那几根柱、那几条线
  rule:
    value: "rgba(21, 24, 28, 0.16)"
    role: 分行的细线，图里的网格线
interface:
  surface:
    value: "#D6D9DC"
    role: 弹层、菜单：叠在面板上的另一块金属
  field:
    ref: well
    role: 输入框是一扇读数窗
  field-border:
    value: "#5F656C"
    role: 画不出凹凸时，输入框和键的边
  selected:
    ref: tray
    role: 选中的行：在窗里又往下刻一层
  hover:
    value: "rgba(21, 24, 28, 0.06)"
    role: 悬停的行；键悬停时是自己亮一点
  overlay:
    value: "rgba(40, 45, 51, 0.5)"
    role: 弹层背后：整台机器暗下去
  focus:
    ref: ink
    role: 键盘焦点，离开控件一圈
  disabled:
    value: "rgba(21, 24, 28, 0.46)"
    role: 停用的键：和面板齐平，字变淡
  info:
    value: "#104C7D"
    role: 说明、还有余地
  success:
    value: "#0C5430"
    role: 办好了
  warning:
    value: "#6B4000"
    role: 要留意：等人回复、快没名额
  error:
    value: "#970A23"
    role: 出错、来不及、来不了
variants:
  light:
    paper: "#CCCFD3"
  dark:
    paper: "#26282B"
    metal-edge: "#141517"
    key: "#34373B"
    key-hover: "#484C52"
    key-chosen: "#212326"
    key-dark: "#5B5F65"
    on-key-dark: "#F6F8FA"
    well: "#121416"
    tray: "#1B1D20"
    slot: "#2B2E32"
    table: "#0C0D0F"
    ink: "#EEF1F4"
    ink-muted: "#B9C0C8"
    accent: "#FF5A1A"
    rest: "#7C838B"
    rule: "rgba(238, 241, 244, 0.16)"
    surface: "#34373B"
    field-border: "#949BA2"
    hover: "rgba(238, 241, 244, 0.07)"
    selected: "#2C2F34"
    overlay: "rgba(4, 5, 6, 0.66)"
    disabled: "rgba(238, 241, 244, 0.46)"
    info: "#7DBDF5"
    success: "#63D193"
    warning: "#F0B24A"
    error: "#FF96A2"
data:
  categorical: ["#C24400", "#163091", "#28806D", "#8540BB", "#0E410C", "#0D1029"]
  sequential: ["#B3BAC2", "#919CA8", "#6E7C8B", "#4B5A6A", "#2A3644"]
  diverging: ["#163091", "#7286B5", "#C9CCD1", "#D08A62", "#C24400"]
  variants:
    dark:
      categorical: ["#FF5A1A", "#5A97F8", "#E9B565", "#789C64", "#BC6DA7", "#83EEFD"]
      sequential: ["#3A424B", "#566371", "#77889A", "#9DB1C6", "#CADCEE"]
      diverging: ["#5A97F8", "#41608F", "#33363A", "#9A4A2A", "#FF5A1A"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [ink, key, body]
  - [ink-muted, key, body]
  - [ink, well, body]
  - [ink-muted, well, body]
  - [ink, tray, body]
  - [ink-muted, tray, body]
  - [ink, key-hover, body]
  - [ink, key-chosen, body]
  - [error, key-chosen, body]
  - [ink, slot, body]
  - [on-key-dark, key-dark, body]
  - [on-accent, accent, body]
  - [info, well, body]
  - [info, paper, body]
  - [success, well, body]
  - [success, paper, body]
  - [warning, well, body]
  - [warning, paper, body]
  - [error, well, body]
  - [error, key, body]
  - [error, paper, body]
---

# 机身色：一块金属，一个橙色零件

## 要点

- 整件作品是一块金属：浅色是喷砂铝，深色是喷砂黑钛。同一种金属靠光分出面板、键、凹槽，**不靠描边和染色**：亮的一头朝左上，倒角接住光，凹槽的左上内壁最暗。平的画法（图解、数据图）没有凹凸，才用一圈 `ink-muted` 的细边。
- **橙色是一个零件，不是一种颜色**。整屏只有一件 `accent`：指针、滑块，或者那一个键。它在哪，下一步就动哪。它不给字上色，不铺成一片底，不做标签、图标、链接和线条；对面板只有 2:1，靠倒角、影子和旁边的墨字认出来，所以橙色旁边一定有字说它指着什么。
- 橙色在指针上时，这一屏最该按的键用 `key-dark`；橙色到了键上，就不再有深色键抢它。
- 四种状态色只给字和记号，每样都跟着一个记号、一个词，不垫底色。它们不是「信号色只有一点」的例外，是另一回事：橙色说「动这里」，状态色说「结果怎样」。`error` 是偏冷的深红，和橙色并排也分得开。
- **窗里的东西是自己的颜色**：照片、画面照原样，不调成灰的，也不蒙橙。金属是灰的，真东西的颜色才跳得出来。
- 深浅换的是机身，不是时间：深色外观换成黑钛，窗里还是同一张照片。题材本身在夜里，才换夜里的照片。
- 灰要偏冷一点，不往米色靠。
- 数据色板只用在要分类的图里；能用墨色加一个指针说清的，就不上分类色。

## 适用与边界

题材自己的主色就是橙色、并且要大面积出现时，换一个窗里没有的亮色当那件零件，规则不变：只有一件，不给字上色、不铺成一片。
