---
id: veil-tones
category: color
nature: value
name: 纱上一种墨，照片上一种白
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [veiled-frame]
conflicts: []
tokens:
  paper:
    value: "#E6E9EA"
    role: 纱铺平以后的面：没有照片的地方、长文段落、不支持模糊时纱退成的颜色；中性，不偏黄也不偏蓝
  ink:
    value: "#111112"
    role: 纱上的字：标题、正文、操作，大字隔着纱的那一半也是它
  ink-muted:
    value: "#3F4345"
    role: 纱上的次要说明、表头、标签
  on-photo:
    value: "#F7F7F5"
    role: 露出来的照片上的字：大字在纱外的那一半、日期和事实。照片上只有这一种白，没有次要档
  accent:
    value: "#15181A"
    role: 掀开的一小块：主按钮、选中的复选框、打开的开关、要处理的那一格。没有彩色的强调色
  on-accent:
    value: "#F7F7F5"
    role: 掀开处的字和勾
  accent-hover:
    value: "#33393C"
    role: 主按钮悬停时的底
  veil:
    value: "rgba(255, 255, 255, 0.46)"
    role: 叠在纱上的又一层薄纱：输入框、次按钮、分段的轨道，配 `veil-filter`
  veil-strong:
    value: "rgba(255, 255, 255, 0.82)"
    role: 厚一层的纱：分段里的当前段、弹层、操作结果
  veil-edge:
    value: "rgba(255, 255, 255, 0.95)"
    role: 纱边那道细亮线
  veil-floor:
    value: "#A3A7A8"
    role: 放小字的那一片纱最暗能到哪；纱的工具按它提亮，也用来校验对比度
  photo-ceiling:
    value: "#5B5F61"
    role: 放白字的那一片照片最亮能到哪；纱的工具按它压暗，也用来校验对比度
  photo-rule:
    value: "rgba(247, 247, 245, 0.34)"
    role: 掀开的照片上，几件事之间的细线
  rest:
    value: "#798185"
    role: 图里没说到的那几根柱、那几条
  photo-light:
    value: "#8FA0A8"
    role: 只在组件样张里代替照片的亮处；作品里用真照片
  photo-deep:
    value: "#12181A"
    role: 只在组件样张里代替照片的暗处；作品里用真照片
  lit-info:
    value: "#9CC8FF"
    role: 掀开处的信息光点
  lit-success:
    value: "#7ADBA6"
    role: 掀开处的完成光点
  lit-warning:
    value: "#F2C661"
    role: 掀开处的待注意光点
  lit-error:
    value: "#FF7B6E"
    role: 掀开处的出错光点：要改的那一格、要处理的那几件
interface:
  surface:
    value: "#F3F5F5"
    role: 弹层和吸顶条的实底
  field:
    value: "rgba(255, 255, 255, 0.46)"
    role: 输入框的底
  field-border:
    value: "rgba(17, 17, 18, 0.52)"
    role: 输入框、复选框的边
  rule:
    value: "rgba(17, 17, 18, 0.2)"
    role: 分行、分组的细线
  hover:
    value: "rgba(255, 255, 255, 0.3)"
    role: 悬停：再叠一层薄纱
  selected:
    value: "rgba(255, 255, 255, 0.78)"
    role: 选中行：厚一层的纱
  overlay:
    value: "rgba(230, 233, 234, 0.72)"
    role: 弹窗背后：纱落下来盖住整页，变白，不压黑
  focus:
    value: "#111112"
    role: 焦点的描边
  disabled:
    value: "rgba(17, 17, 18, 0.42)"
    role: 停用的字和边
  info:
    value: "#1F5C99"
    role: 信息：行内说明
  success:
    value: "#1E6B47"
    role: 完成：已保存、已确认
  warning:
    value: "#7C5200"
    role: 待注意：还没确认、快满了
  error:
    value: "#B12A2A"
    role: 出错：字段的边、说明文字；整格要改时用掀开的一格加 `lit-error` 的光点
variants:
  bright:
    paper: "#E6E9EA"
  dusk:
    paper: "#1B2023"
    ink: "#F3F4F3"
    ink-muted: "#BFC5C7"
    accent: "#F1F3F3"
    on-accent: "#14181A"
    accent-hover: "#CFD5D7"
    veil: "rgba(255, 255, 255, 0.09)"
    veil-strong: "rgba(255, 255, 255, 0.17)"
    veil-edge: "rgba(255, 255, 255, 0.34)"
    veil-floor: "#3A4043"
    rest: "#7B858A"
    photo-light: "#39444A"
    photo-deep: "#0B0F11"
    lit-info: "#1F5C99"
    lit-success: "#1E6B47"
    lit-warning: "#7C5200"
    lit-error: "#B12A2A"
    surface: "#262C2F"
    field: "rgba(255, 255, 255, 0.07)"
    field-border: "rgba(255, 255, 255, 0.5)"
    rule: "rgba(255, 255, 255, 0.2)"
    hover: "rgba(255, 255, 255, 0.05)"
    selected: "rgba(255, 255, 255, 0.13)"
    overlay: "rgba(27, 32, 35, 0.74)"
    focus: "#F3F4F3"
    disabled: "rgba(243, 244, 243, 0.42)"
    info: "#A5CCFF"
    success: "#8ADBB0"
    warning: "#EBC76E"
    error: "#FF9E95"
data:
  categorical: ["#4585B1", "#9D7A3E", "#346E50", "#763819", "#764E85", "#1C404A"]
  sequential: ["#C3D1DB", "#9BB1C2", "#7191A8", "#4B718C", "#29516D"]
  diverging: ["#2E5A78", "#62859E", "#D5D7D7", "#9D7665", "#764834"]
  variants:
    dusk:
      categorical: ["#6B90C1", "#E0C178", "#70B488", "#B6775E", "#CFA0CA", "#92DCE7"]
      sequential: ["#2A3741", "#41586A", "#5A7C95", "#7AA1BD", "#A2C6E2"]
      diverging: ["#8FBEE0", "#658BA7", "#35393A", "#A57B68", "#DEAA93"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [ink, veil-floor, body]
  - [ink-muted, veil-floor, large]
  - [on-photo, photo-ceiling, body]
  - [on-accent, accent, body]
  - [on-accent, accent-hover, body]
---

# 纱上一种墨，照片上一种白

## 要点

- 一条规则管住所有的字：**压在纱上的是 `ink`，露出来的照片上的是 `on-photo`**。大字也照它走，跨过纱边的地方正好从白变成影子。
- 颜色只来自照片：纱是白的，透出底下照片的明暗和一点色；版面不另设品牌色、强调色和染色的底。照片换一张，整件作品就换一套颜色。示例照片的光默认是中性的，不总用晨光和黄昏。
- **掀开的一小块**（`accent`）是这套界面里最深的颜色，等于从纱上开个口，看见底下的暗处：主按钮、选中的勾、打开的开关、要处理的那一格。它只给「现在要动手的」和「已经选了的」，不拿去铺装饰的色块。
- 放小字的那一片纱不暗于 `veil-floor`，放白字的那一片照片不亮于 `photo-ceiling`。`assets/veil.js` 会按这两个值把字底下提亮、压暗；提亮、压暗以后还是一团花，说明照片在那里太碎，挪字或者换照片。
- `ink-muted` 用在铺平的纱（`paper`）和界面里；直接压在带褶的纱上时只用 `ink`。照片上没有次要的白，要分主次就分大小。
- 四种状态色每样都要有，和一个光点、一个词一起出现。掀开处是深的，光点改用 `lit-*` 那一组。

## 适用与边界

`bright` 和 `dusk` 按照片和场合选，不跟随系统深浅色。`dusk` 是夜里的同一块纱：纱是暗的，字是近白的，隔着纱的大字变成一团淡光，掀开的一小块反过来是亮的。数据色板按 `paper` 校验，只用在图里。
