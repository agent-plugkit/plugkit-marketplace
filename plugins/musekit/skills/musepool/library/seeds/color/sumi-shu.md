---
id: sumi-shu
category: color
nature: value
name: 墨与朱
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [japanese-ma]
conflicts: []
tokens:
  paper:
    value: "#F6F2EA"
    role: 和纸：迎光的折面，也是整页的底
  ink:
    value: "#23201C"
    role: 墨：正文、标题、写下的笔画
  ink-muted:
    value: "#655F55"
    role: 淡墨：注释、元数据、表头、常态的状态词
  accent:
    value: "#B5301F"
    role: 朱：只给人动手的地方，印泥、印章、主按钮、傍点；不写成小字
  on-accent:
    value: "#FFFBF4"
    role: 朱上的反白字
  fold:
    value: "#EAE5DB"
    role: 背光的折面：和纸面一明一暗交替，不表示状态
  crease:
    value: "#CDC6B9"
    role: 折痕，和占住位置的短线
interface:
  surface:
    value: "#FFFDF8"
    role: 浮在纸上的纸条：提醒、弹层、聚焦的字段
  field-border:
    value: "#857D6E"
    role: 空印格、输入框底线：和纸面、背光面都有 3:1
  rule:
    ref: crease
  hover:
    value: "rgba(35, 32, 28, 0.045)"
  selected:
    value: "rgba(181, 48, 31, 0.08)"
    role: 选中行的底：印泥透过纸背的一层淡朱
  overlay:
    value: "rgba(45, 40, 33, 0.36)"
    role: 弹层背后的遮罩：暖灰的影子
  info:
    value: "#456793"
    role: 藍：「提示」和行内说明；藍变体就是强调色
  success:
    value: "#3B6B3E"
    role: 松叶：做成了的结果词（已保存、已预约）
  warning:
    value: "#80560D"
    role: 黄土：「注意」、快满的名额、逾期的天数
  error:
    ref: accent
    role: 朱笔：写成字并加傍点，说哪里不对；印泥是一整块朱，订正是朱色的字，两种形状不会看混
variants:
  shu:
    accent: "#B5301F"
  ai:
    accent: "#2A4674"
    selected: "rgba(42, 70, 116, 0.09)"
    info:
      ref: accent
    error: "#B5301F"
  dark:
    paper: "#1F1C19"
    ink: "#ECE6DA"
    ink-muted: "#A9A193"
    accent: "#C7402B"
    fold: "#171512"
    crease: "#4B453B"
    surface: "#2C2824"
    field-border: "#958D80"
    hover: "rgba(236, 230, 218, 0.06)"
    selected: "rgba(199, 64, 43, 0.17)"
    overlay: "rgba(8, 7, 6, 0.6)"
    info: "#94B4E0"
    success: "#8CC08E"
    warning: "#E2C473"
    error: "#F2836E"
  ai+dark:
    accent: "#4870B4"
    selected: "rgba(72, 112, 180, 0.2)"
    info: "#94B4E0"
data:
  categorical: ["#74726D", "#1E1D1A", "#B83A2E", "#2F4A7A", "#0E470B", "#5D1649"]
  sequential: ["#DAD6CC", "#B4AFA4", "#898478", "#5A564D", "#2F2C27"]
  diverging: ["#B5301F", "#D6968C", "#E4DFD5", "#898478", "#23201C"]
  variants:
    ai:
      categorical: ["#74726D", "#1E1D1A", "#2F4A7A", "#8E7ECF", "#0E470B", "#5D1649"]
      sequential: ["#DAD6CC", "#B4AFA4", "#898478", "#5A564D", "#2F2C27"]
      diverging: ["#2A4674", "#929EB2", "#E4DFD5", "#898478", "#23201C"]
    dark:
      categorical: ["#6D6960", "#ECE6DA", "#EF6E51", "#76B4F5", "#55D997", "#B25CBC"]
      sequential: ["#37332D", "#5A544B", "#827B6F", "#B0A899", "#E2DACB"]
      diverging: ["#F0917B", "#A9513F", "#3A352F", "#8A8376", "#ECE6DA"]
    ai+dark:
      categorical: ["#6C6A64", "#ECE6DA", "#4785DC", "#B4AFF6", "#93D772", "#EC6CA0"]
      sequential: ["#37332D", "#5A544B", "#827B6F", "#B0A899", "#E2DACB"]
      diverging: ["#8FB2EA", "#4A6797", "#3A352F", "#8A8376", "#ECE6DA"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [ink, fold, body]
  - [ink-muted, fold, body]
  - [accent, paper, ui]
  - [on-accent, accent, body]
  - [paper, ink, body]
---

# 墨与朱

## 要点

- 纸是白里带一点灰黄的手工纸，不是米黄；背光的折面（`fold`）只深一点。盖上来的另一张纸（`surface`）比底下的更白，这样才看得出是两张纸。
- 字只有墨和淡墨两档浓淡。
- 朱只落在人动过手、或者要人动手的地方：印章、选中的印泥、主按钮、傍点。它们都是一整块颜色或一小点，不是朱色的字；说明、链接、数字一律用墨。
- 出错也用朱（`error` 就是 `accent`），但形状不同：选中是一块印泥，出错是朱笔写的字加傍点，不会看混。页面上常有报错、又嫌两种朱挨得近时，换 `ai` 变体：印泥是藍的，朱只剩出错。
- 其余状态色是传统染色里的藍、松叶、黄土，只染状态词和提醒左边的一条，不铺底。
- 深色外观是墨染的纸：底是暖黑，折面的明暗反过来做（背光面更深），朱提亮一点。

## 适用与边界

数据图先考虑只画一个序列：墨画数据，朱只标被强调的一项。要靠颜色区分序列时按数据色板依次取，简单的图只用前三类；应用界面的仪表盘最多 6 类，超出就合并为「其他」或分开画。藍变体里朱是出错色，不借来作序列色。顺序色是墨的浓淡，发散色一端是朱（藍），另一端是墨。
