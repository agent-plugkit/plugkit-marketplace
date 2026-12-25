---
id: clear-fog
category: color
nature: value
name: 雾白与一种墨
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [frosted-grid]
conflicts: []
tokens:
  paper:
    value: "#F3F4F4"
    role: 底面：中性的浅灰白，不偏黄，照片的颜色才干净
  ink:
    value: "#17191A"
    role: 标题、正文、读数
  ink-muted:
    value: "#4B5052"
    role: 说明、出处、次要的计量
  accent:
    value: "#17191A"
    role: 墨：主按钮、选中、占了多少的条。没有彩色的强调色，颜色都来自那件东西
  on-accent:
    value: "#FFFFFF"
    role: 墨底上的字
  accent-hover:
    value: "#3A4144"
    role: 主按钮悬停时的底
  surface:
    value: "#FBFCFD"
    role: 玻璃的白：字底下盖的就是它，也是不支持模糊时玻璃的实底
  glass:
    value: "rgba(255, 255, 255, 0.52)"
    role: CSS 玻璃的面，配 `glass-filter`；画布画的玻璃不用它
  glass-edge:
    value: "rgba(23, 28, 32, 0.2)"
    role: 玻璃外圈的一道细边
  glass-rim:
    value: "rgba(255, 255, 255, 0.95)"
    role: 玻璃边里面那道光，左上最亮；裁成异形的玻璃用它描内边
  well:
    value: "rgba(23, 28, 32, 0.075)"
    role: 玻璃上凹下去的一层：导航的当前项、分段的轨道、还没占到的条
  rule:
    value: "rgba(23, 28, 32, 0.18)"
    role: 事实之间的细线、表格的行线
  grid-line:
    value: "rgba(23, 28, 32, 0.09)"
    role: 底面方格的线
  rest:
    value: "#878E93"
    role: 图里没说到的那几根柱、那几条
  tile-blue:
    value: "#8FB8F6"
    role: 一格一个的第一类。五种格色只做方块的底，上面的字用 `on-tile`
  tile-orange:
    value: "#FFB169"
    role: 第二类
  tile-lime:
    value: "#CFDF62"
    role: 第三类
  tile-violet:
    value: "#C3AEF2"
    role: 第四类
  tile-teal:
    value: "#74CFC4"
    role: 第五类
  on-tile:
    value: "#17191A"
    role: 五种格色上的字，深浅变体里都是深的
  tile-alert:
    value: "#C22721"
    role: 要人处理的那一格：整格填它，小红方块也用它。两个变体里都是深红，才和五种格色拉得开
  on-tile-alert:
    value: "#FFFFFF"
    role: 红格上的字和叉
interface:
  field:
    value: "#FFFFFF"
    role: 输入框的底
  field-border:
    value: "rgba(23, 28, 32, 0.52)"
    role: 输入框、复选框的边
  selected:
    value: "rgba(23, 28, 32, 0.075)"
    role: 选中行的底
  hover:
    value: "rgba(23, 28, 32, 0.04)"
    role: 悬停的底
  overlay:
    value: "rgba(243, 244, 244, 0.62)"
    role: 对话框背后：起一层雾，不压暗
  info:
    value: "#1F5AA6"
    role: 行内说明
  success:
    value: "#1E6B3C"
    role: 办成了的那个词
  warning:
    value: "#7A5200"
    role: 快要出事的那个词
  error:
    value: "#C22721"
    role: 出错的字和边、危险按钮；整格的底用 `tile-alert`
  on-error:
    value: "#FFFFFF"
    role: 填了 `error` 的底上的字
variants:
  light:
    paper: "#F3F4F4"
  dark:
    paper: "#101315"
    ink: "#F0F3F4"
    ink-muted: "#B3BBBE"
    accent: "#F0F3F4"
    on-accent: "#101315"
    accent-hover: "#C9D0D3"
    surface: "#171B1D"
    glass: "rgba(36, 42, 46, 0.55)"
    glass-edge: "rgba(255, 255, 255, 0.24)"
    glass-rim: "rgba(255, 255, 255, 0.3)"
    well: "rgba(255, 255, 255, 0.11)"
    rule: "rgba(255, 255, 255, 0.2)"
    grid-line: "rgba(255, 255, 255, 0.06)"
    rest: "#747D82"
    tile-blue: "#7FA8E6"
    tile-orange: "#E79C57"
    tile-lime: "#B9C953"
    tile-violet: "#AE98E0"
    tile-teal: "#62BBB1"
    tile-alert: "#C8362E"
    field: "#0C0F10"
    field-border: "rgba(255, 255, 255, 0.46)"
    selected: "rgba(255, 255, 255, 0.11)"
    hover: "rgba(255, 255, 255, 0.06)"
    overlay: "rgba(16, 19, 21, 0.62)"
    info: "#9CC2F5"
    success: "#83CF9C"
    warning: "#E3BC6A"
    error: "#FF9088"
    on-error: "#2A0705"
data:
  categorical: ["#165FD3", "#C9764A", "#269B8C", "#5C1298", "#726A00", "#3E4952"]
  sequential: ["#C5D9F7", "#94B8EE", "#5C92E6", "#165FD3", "#0D3D8C"]
  diverging: ["#184A98", "#8DB3EC", "#DFE3E4", "#EFB07A", "#9C4700"]
  variants:
    dark:
      categorical: ["#88B2FF", "#DC7C27", "#069787", "#7B5EBA", "#B1D24F", "#E7F0F7"]
      sequential: ["#22364F", "#35547F", "#5078B2", "#74A0DF", "#A9C9F7"]
      diverging: ["#A9C9F7", "#5E86BF", "#33393C", "#B9763A", "#F5BE86"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [ink, surface, body]
  - [ink-muted, surface, body]
  - [on-accent, accent, body]
  - [on-accent, accent-hover, body]
  - [on-tile, tile-blue, body]
  - [on-tile, tile-orange, body]
  - [on-tile, tile-lime, body]
  - [on-tile, tile-violet, body]
  - [on-tile, tile-teal, body]
  - [on-tile-alert, tile-alert, body]
---

# 雾白与一种墨

## 要点

- 界面本身没有颜色：底是中性的浅灰白，字、按钮、条都是一种墨。画面里的颜色全来自那件东西的照片，所以一张画面换一件东西，就换一套颜色。
- 不另设品牌色、渐变和染色的底。照片的淡光会透过玻璃，那是这个风格仅有的渐变。
- 五种 `tile-*` 只给「一格一个」的方块分类用，深浅接近，谁也不比谁抢眼；一块里只写一个短词，用 `on-tile`。
- 整格填红只有一种意思：这一格要人处理。底是 `tile-alert`，角上一个叉，字用 `on-tile-alert`；没有要处理的事，表里就没有红格。出错的字、边和危险按钮用 `error`；快要出事、还不用停下来的用 `warning`，小方块里是一个「!」。深色里 `error` 是给字用的浅红，亮度和格色差不多，不能拿去填整格。
- 深色变体是夜里的同一张桌子：底近黑，墨变近白，字底下盖的是 `surface` 的深灰。两个变体都不压暗那件东西。

## 适用与边界

数据图里说到的那一项用分类色第一色，其余用灰；要分几类时按顺序取。分类色由五种格色加深而来，对底面都够 3:1，格色本身太浅，不拿去画线。
