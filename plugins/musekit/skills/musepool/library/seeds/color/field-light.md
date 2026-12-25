---
id: field-light
category: color
nature: value
name: 光场色：照亮的墙、影子里的墙、一种光
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [light-field]
conflicts: []
tokens:
  paper:
    value: "#C5CDD3"
    role: 影子里的墙，平的一色：没有纹理和光的地方、吸顶条、导出时的底
  sunlit:
    value: "#FBFBF9"
    role: 照亮的墙：光落在哪，哪里就是它
  shade-near:
    value: "#CBD3D8"
    role: 光旁边的影子，被光映亮一点
  shade:
    value: "#B9C1C8"
    role: 离光远的影子
  beam:
    value: "#FFFFFF"
    role: 量着光画的发丝线
  ink:
    value: "#1D2327"
    role: 墙上的字，光里、影子里都是它
  ink-muted:
    value: "#343C43"
    role: 墙上的次要说明、表头、短标签
  accent:
    value: "#2A5270"
    role: 光的颜色压深一档：选中的勾、单选的点、焦点；不铺色块
  action:
    value: "#1D2327"
    role: 墙上主操作的实底；深色外观里是光的颜色
  on-action:
    value: "#F8F8F6"
    role: 主操作实底上的字
  on-photo:
    value: "#FFFFFF"
    role: 照片暗处的字
  glow:
    value: "#FFF8EA"
    role: 照片里那道光的颜色：照片上的主操作、短横
  on-glow:
    value: "#1D2327"
    role: 照片上主操作实底上的字
  photo-quiet:
    value: "#6E7276"
    role: 照片上放字的暗处最亮能到哪，用来校验对比度
  photo-ambient:
    value: "#FFFFFF"
    role: 没照到的照片乘这个颜色；白天不变，入夜压暗。给 `assets/light.js` 用
  photo-sun:
    value: "#FFFDF6"
    role: 打在照片上的光。给 `assets/light.js` 用
  rest:
    value: "#7C868E"
    role: 图里没说到的那几根柱、那几条线
  rule:
    value: "rgba(29, 35, 39, 0.16)"
    role: 分行、分组的细线，图里的网格线
interface:
  surface:
    value: "#F4F6F6"
    role: 弹层、菜单、操作结果的实底：一块照亮的墙
  selected:
    value: "rgba(251, 251, 249, 0.9)"
    role: 选中的行、当前的分段：照亮的一块
  hover:
    value: "rgba(255, 255, 255, 0.4)"
    role: 悬停：亮一点，还没照到
  overlay:
    value: "rgba(150, 160, 168, 0.72)"
    role: 弹层背后：整面墙暗一档
  focus:
    ref: accent
    role: 焦点描边
  info:
    ref: accent
    role: 信息说明；冷光时和光色是同一个
  success:
    value: "#18552A"
    role: 完成
  warning:
    value: "#6C3F07"
    role: 待注意：快满了、还没确认
  error:
    value: "#8B1119"
    role: 出错：字段的底线、来不了的人
variants:
  cool:
    accent: "#2A5270"
  warm:
    paper: "#CDC9C3"
    sunlit: "#FFFAF0"
    shade-near: "#D3CFC9"
    shade: "#C2BEB8"
    beam: "#FFFDF7"
    ink: "#25221E"
    ink-muted: "#3F3A34"
    accent: "#6F420D"
    action: "#25221E"
    on-action: "#FBF7EF"
    glow: "#FFF1D8"
    on-glow: "#25221E"
    photo-sun: "#FFF3DC"
    rest: "#8B857C"
    rule: "rgba(37, 34, 30, 0.16)"
    surface: "#F8F5EF"
    selected: "rgba(255, 250, 240, 0.9)"
    overlay: "rgba(164, 158, 150, 0.72)"
    info: "#1B4587"
    success: "#195417"
    warning:
      ref: accent
    error: "#930F2C"
  dark:
    paper: "#20242A"
    sunlit: "#4B5765"
    shade-near: "#353B43"
    shade: "#171A1E"
    beam: "#DBE6F2"
    ink: "#EDF1F4"
    ink-muted: "#D8E1E8"
    accent: "#B4D0EC"
    action: "#DBE6F2"
    on-action: "#0C1014"
    on-photo: "#EDF1F4"
    glow: "#DBE6F2"
    on-glow: "#0C1014"
    photo-quiet: "#5C6166"
    photo-ambient: "#3A424D"
    photo-sun: "#C4D3E4"
    rest: "#6E7A87"
    rule: "rgba(237, 241, 244, 0.16)"
    surface: "#39424D"
    selected: "rgba(75, 87, 101, 0.9)"
    hover: "rgba(226, 236, 244, 0.08)"
    overlay: "rgba(8, 10, 13, 0.72)"
    info:
      ref: accent
    success: "#7FE3B4"
    warning: "#F3CF5E"
    error: "#FFBDB8"
  warm+dark:
    paper: "#241E19"
    sunlit: "#7B4D20"
    shade-near: "#3B312A"
    shade: "#17130F"
    beam: "#FFE0B0"
    ink: "#F6EDE1"
    ink-muted: "#E8DCCB"
    accent: "#FFCB78"
    action: "#F3D2A0"
    on-action: "#1A120A"
    on-photo: "#F6EDE1"
    glow: "#FFD9A0"
    on-glow: "#1A120A"
    photo-ambient: "#463A2E"
    photo-sun: "#FFC27A"
    rest: "#8A7866"
    rule: "rgba(246, 237, 225, 0.16)"
    surface: "#4A3828"
    selected: "rgba(123, 77, 32, 0.9)"
    hover: "rgba(255, 236, 210, 0.08)"
    overlay: "rgba(12, 9, 6, 0.72)"
    info: "#A6D6F8"
    success: "#A9E89A"
    warning:
      ref: accent
    error: "#FFBDC1"
data:
  categorical: ["#2A5270", "#637123", "#8A2D38", "#8C56A6", "#412F07", "#45145A"]
  sequential: ["#B4C2CD", "#90A5B5", "#6B879C", "#486A83", "#2A5270"]
  diverging: ["#2A5270", "#7D97AA", "#C9D0D5", "#B08A5E", "#7A4C12"]
  variants:
    warm:
      categorical: ["#6F420D", "#3672B3", "#4A781B", "#553487", "#A2527A", "#043943"]
      sequential: ["#CDBB9E", "#B49C76", "#9A7D50", "#83602E", "#6F420D"]
      diverging: ["#24517A", "#7F9BB2", "#D2CEC8", "#AF8C5C", "#6F420D"]
    dark:
      categorical: ["#B4D0EC", "#D0BF49", "#5D9039", "#FB8DA7", "#7D91D6", "#B25388"]
      sequential: ["#33404F", "#48607A", "#6482A2", "#88A8C8", "#B4D0EC"]
      diverging: ["#B4D0EC", "#6A8AA8", "#30363E", "#A5835A", "#F0CC84"]
    warm+dark:
      categorical: ["#FFCB78", "#3A8EDA", "#BD64A5", "#41BFA0", "#CACCF7", "#AD8732"]
      sequential: ["#4A3828", "#6B5136", "#927048", "#C09A66", "#FFCB78"]
      diverging: ["#BCD9F4", "#6A8AA8", "#38302A", "#A5835A", "#FFCB78"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [ink, sunlit, body]
  - [ink-muted, sunlit, body]
  - [ink, shade, body]
  - [ink-muted, shade, body]
  - [accent, sunlit, body]
  - [accent, shade, body]
  - [accent, selected, body]
  - [info, sunlit, body]
  - [success, sunlit, body]
  - [success, shade, body]
  - [warning, sunlit, body]
  - [warning, shade, body]
  - [error, sunlit, body]
  - [error, shade, body]
  - [on-action, action, body]
  - [on-photo, photo-quiet, body]
  - [on-glow, glow, body]
---

# 光场色：照亮的墙、影子里的墙、一种光

## 要点

- 整件作品只有一面墙和一束光：照亮的地方是 `sunlit`，影子是 `shade-near` 到 `shade`，离光越远越暗。**光和紧挨着它的影子至少差 1.4:1**，再近就只剩一块发白的地方，认不出哪里是光；差得不够时压深影子，不把光再调亮。颜色由光分出来，不另设品牌色、强调色和染色的底。
- 字不跟着光换颜色：墙上永远是 `ink`、`ink-muted`，两种字在光里和影子里都有 4.5:1，光从字上走过去，字一直读得清。夜里和炉火的光有一头更亮，墙的纹理又会再亮一点，14px 上下的小字压在那一头时用 `ink`。照片暗处的字是 `on-photo`。
- `accent` 是光的颜色压深一档，只给选中的勾、单选的点和焦点。主操作在墙上是 `action`，在照片上是 `glow`，一屏一个。
- **光的冷暖由题材定，默认是中性的天光**（`cool`）：白天的光、月光。炉火、灯下、傍晚这些题材本身是暖的，才用 `warm`。不因为想要「温馨」就把墙染成米色。照片先定光再生成，变体跟着照片走，同一页、同一组作品只用一种。照片里的光和墙上的光也要像同一束：色相一样，夜里墙上那块也有明暗过渡，不能照片里是明亮的杏色、到墙上成了一块发闷的棕。
- 深浅是同一处的两个时刻：白天和月夜，或者午后和炉火。网页不传 `--scheme` 时跟随系统。
- 照片上每行字底下不亮于 `photo-quiet`（机检 `backdrop`）。亮了先挪字、换裁切，再在放字的一侧从画面边起压暗一点，到字块外侧消失；不铺满幅遮罩，不加底板。
- 四种状态色每样都要有，和一个记号、一个词一起出现，光里、影子里都读得清。冷光时 `info` 就是光色，暖光时 `warning` 就是光色，要人处理的状态用另一种，免得和选中混在一起。
- 数据色板只用在图里：分类色第一色是光色；说到的一段用光照亮时，其余用 `rest`，不必上分类色。

## 适用与边界

照片里有两种互相争的光（暖灯加蓝霓虹）时换照片，或者把次要的压暗。没有照片时，墙、影子和光照样成立：应用界面、图解、数据图都没有照片。
