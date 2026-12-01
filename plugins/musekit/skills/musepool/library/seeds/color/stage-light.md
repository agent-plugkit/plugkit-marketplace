---
id: stage-light
category: color
nature: value
name: 暗场与一种光色
status: draft
scenes: [graphic, web]
affinity: [dark-stage]
conflicts: []
tokens:
  paper:
    value: "#0D0C0B"
    role: 暗场的底色，也是平底段落、吸顶条和暗角渐变的颜色；近黑，不用纯黑
  ink:
    value: "#EFE9E1"
    role: 字标和所有文字；跟着光的冷暖，暖光时偏暖白
  ink-muted:
    value: "#9A938B"
    role: 只在平底段落里给次要说明；不上画框
  accent:
    value: "#F2924C"
    role: 光的颜色，整页唯一的强调色：底栏短标签、当前导航项、主操作、焦点，以及可点小字的悬停和表单选中项
  on-accent:
    value: "#0D0C0B"
    role: 光色底按钮上的文字
  edge-floor:
    value: "#383430"
    role: 画框边上小字底下允许的最亮色调（暗角压过之后），只用来校验对比度
interface:
  focus:
    ref: accent
    role: 焦点：2px 光色描边
  info:
    value: "#8AB5E2"
    role: 信息说明与提示条；`moon` 变体就是光色
  success:
    value: "#7FC08C"
    role: 完成：确认文字前的「✓」
  warning:
    value: "#EBD56A"
    role: 待注意的说明：亮黄，不借用光色
  error:
    value: "#FB91A6"
    role: 出错说明：字段下方的文字，前面加「✕」
variants:
  ember:
    paper: "#0D0C0B"
  moon:
    paper: "#0B0C0F"
    ink: "#E7EAEF"
    ink-muted: "#939AA4"
    accent: "#A9C4E6"
    on-accent: "#0B0C0F"
    edge-floor: "#33363C"
    info:
      ref: accent
data:
  categorical: ["#F2924C", "#3E91D3", "#DD6799", "#74C18D", "#E6D481", "#B5A2E3"]
  sequential: ["#472C19", "#774827", "#AC6735", "#DF894C", "#FFB98A"]
  diverging: ["#87C4FA", "#4F8CBF", "#312D2A", "#B57549", "#F0AC7F"]
  variants:
    moon:
      categorical: ["#A9C4E6", "#F2924C", "#DD6799", "#61C890", "#E7D47C", "#A78BEE"]
      sequential: ["#253447", "#3E5776", "#5D7DA3", "#84A4CD", "#B0CDF2"]
      diverging: ["#A5C7F1", "#6A8FBC", "#2C2E31", "#B27F5D", "#E9B999"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [accent, paper, body]
  - [ink, edge-floor, body]
  - [accent, edge-floor, body]
  - [on-accent, accent, body]
  - [accent, selected, body]
  - [accent, hover, body]
---

# 暗场与一种光色

## 要点

- 画面大部分是暗部，版面只有一种彩色：画面里那处光的颜色。`ember` 用于火、烛、灯这类暖光，`moon` 用于月光、冷的屏幕光这类冷光。照片往往在取风格之后才生成，所以写 Brief 时先定下场景和它的光源，按光选变体，再把这种光写进生图提示词，生成后核对；同一页、同一组作品只用一个变体。
- `accent` 用得很少：底栏的短标签、当前导航项、主操作按钮和焦点描边，以及可点小字悬停时的文字色和表单选中项的描边。大面积的光留给照片，不在版面上铺光色的面。
- 画框边上的小字只用 `ink` 和 `accent`，画框里的「示例」小标和虚构示例声明也用 `ink`。暗角压过之后，最亮的照片色调是 `edge-floor`，这两种颜色对它仍有 4.5:1；`ink-muted` 在这里不够清楚，只用在平底段落。检查脚本按「机检」把画框里的文字设成透明再截图，量每行文字底下最亮的约 5% 像素；亮于 `edge-floor` 时调整裁切，或把文字移到更暗处。
- 平底段落、吸顶条和暗角渐变都用 `paper`，让照片的暗部和版面的底连成一片。
- 应用界面另有四种状态色，只表达信息、成功、待注意和出错：`warning` 用亮黄，不借用光色；`moon` 变体的 `info` 就是光色。
- 数据图另有数据色板，是例外，只用在数据图上，版面上仍只有一种光色。分类色的第一色就是光色，其余是同一路的灯光色纸：`ember` 依次是钢蓝、玫红、苔绿、麦黄、淡紫，`moon` 依次是琥珀、玫红、苔绿、麦黄、淡紫。顺序色从暗场里的暗光走到亮光，发散色一端冷光、一端暖光，中点是接近底色的暗灰。

## 适用与边界

`ember` 和 `moon` 是按光选的两种色温，都是深色，不是跟随系统的浅色和深色；网页不跟随系统深浅色切换。照片里有两种以上互相竞争的光色（暖灯加蓝色霓虹）时，换照片或把次要的光压暗，不在版面上同时用两种光色。
