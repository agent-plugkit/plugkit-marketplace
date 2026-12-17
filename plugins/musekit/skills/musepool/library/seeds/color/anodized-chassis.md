---
id: anodized-chassis
category: color
nature: value
name: 阳极机身与信号橙
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [tactile-chassis]
conflicts: []
tokens:
  paper:
    value: "#EAECEF"
    role: 阳极氧化银砂铝机身主板面
  surface:
    value: "#DFE3E8"
    role: 模具分舱面板与按键底座槽
  well:
    value: "#F8F9FB"
    role: 铣削内凹读数屏与数据表内凹窗底
  keycap:
    value: "#F3F5F8"
    role: 凸起机械键帽顶面
  keycap-edge:
    value: "#9AA4B2"
    role: 机械键帽物理键程底边与凹槽暗边
  chassis-seam:
    value: "rgba(18, 23, 31, 0.16)"
    role: 机身模具分缝线
  pin-dot:
    value: "rgba(18, 23, 31, 0.36)"
    role: 模组四角微型定位销点与刻度短划
  bezel-ring:
    value: "rgba(18, 23, 31, 0.45)"
    role: LED 指示孔与接线端子的金属外圈
  ink:
    value: "#13171F"
    role: 机身丝印主字与读数
  ink-muted:
    value: "#3E4654"
    role: 辅助丝印标签与单位
  ink-subtle:
    value: "#505968"
    role: 通道编号、刻度值、表头与占位提示
  accent:
    value: "#BF3B0B"
    role: 工业信号橙：主触发键、激活信号线与关键游标
  on-accent:
    value: "#FFFDFB"
    role: 信号橙触发键上的丝印文字
  accent-hover:
    value: "#A33006"
    role: 信号橙主触发键悬停底色
  accent-edge:
    value: "#7D2303"
    role: 信号橙主触发键的物理键程底边
interface:
  field:
    value: "#F8F9FB"
    role: 内凹输入读数槽底面
  field-border:
    value: "rgba(19, 23, 31, 0.58)"
    role: 输入槽与键帽边界，对相邻面至少 3:1
  hover:
    value: "rgba(19, 23, 31, 0.05)"
    role: 悬停微压底色
  selected:
    value: "rgba(19, 23, 31, 0.09)"
    role: 选中通道与激活行底色
  overlay:
    value: "rgba(14, 18, 24, 0.42)"
    role: 检修盖板弹层背后的压暗遮罩
  disabled:
    ref: ink-subtle
    role: 停用键位退为平齐面板，文字用 ink-subtle
  info:
    value: "#1B5685"
    role: 信息与遥测通道指示
  success:
    value: "#1C663F"
    role: 在线、连通与就绪 LED 指示
  warning:
    value: "#824E00"
    role: 待确认与过载预警 LED 指示
  error:
    value: "#9C1148"
    role: 故障、冲突与断开告警 LED 指示
variants:
  light:
    paper: "#EAECEF"
  dark:
    paper: "#15181E"
    surface: "#1D222A"
    well: "#0E1116"
    keycap: "#252B35"
    keycap-edge: "#080A0D"
    chassis-seam: "rgba(236, 240, 246, 0.14)"
    pin-dot: "rgba(236, 240, 246, 0.34)"
    bezel-ring: "rgba(236, 240, 246, 0.46)"
    ink: "#ECEFF5"
    ink-muted: "#AAB3C2"
    ink-subtle: "#919CAE"
    accent: "#FF6B2C"
    on-accent: "#15110E"
    accent-hover: "#FF844F"
    accent-edge: "#AD3A09"
    field: "#0E1116"
    field-border: "rgba(236, 240, 246, 0.46)"
    hover: "rgba(236, 240, 246, 0.05)"
    selected: "rgba(236, 240, 246, 0.09)"
    overlay: "rgba(0, 0, 0, 0.62)"
    info: "#6AB2F2"
    success: "#58C98B"
    warning: "#ECA93E"
    error: "#F770A1"
data:
  categorical: ["#BF3B0B", "#0A46B9", "#008968", "#7B5F9E", "#13171F", "#004B59"]
  sequential: ["#CFD6E0", "#A6B3C4", "#7D90A8", "#536C8C", "#29476E"]
  diverging: ["#235789", "#698EB5", "#D8DCE2", "#C97D60", "#9E330B"]
  variants:
    dark:
      categorical: ["#FF6B2C", "#3D8FE4", "#5FCB87", "#F1D76C", "#C7B8FF", "#ECEFF5"]
      sequential: ["#232C3B", "#3A4D6B", "#53719E", "#7398CF", "#9EC3FA"]
      diverging: ["#8AC2F7", "#537FA8", "#2B303A", "#C46B45", "#FF8F63"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [ink-subtle, paper, body]
  - [ink, surface, body]
  - [ink-muted, surface, body]
  - [ink-subtle, surface, body]
  - [ink, well, body]
  - [ink-muted, well, body]
  - [ink-subtle, well, body]
  - [ink, keycap, body]
  - [ink-muted, keycap, body]
  - [ink-subtle, keycap, body]
  - [ink-subtle, field, body]
  - [on-accent, accent, body]
  - [on-accent, accent-hover, body]
---

# 阳极机身与信号橙

## 要点

- 90% 的画面由中性金属机身灰阶承载：浅色为阳极氧化银砂铝 `paper`、模具分舱 `surface`、铣削内凹明亮液晶窗 `well` 与凸起机械键帽 `keycap`；深色切换为喷砂黑钛机身与更深邃的内凹暗色 OLED 读数窗 `well`。
- 工业信号橙 `accent` 是唯一的高饱和触发色，严格只留给每块舱位唯一的主触发键、当前激活信号路径或单序列焦点，绝不铺成大面积彩底。
- 四个状态色（`info`、`success`、`warning`、`error`）只通过金属外圈微型 LED 指示孔和状态提示条表达，常态条目不铺彩底；出错色偏向洋红赤色，与信号橙主触发键在色相与色差上清晰分开。
- 数据色板是「只用一种工业信号橙」规则的明确例外，仅用于数据图的多序列区分：浅色与深色各有一组通过色盲模拟检验的 6 色分类色带，首色延续信号橙，其余依次取钴蓝、仪表绿、灰紫与中性墨银。
- 不使用半透明毛玻璃、彩虹渐变或漂浮发光霓虹阴影；机身材质完全不透明，靠明度阶梯与边线厚度建立实感。

## 适用与边界

成对提供 `light`（默认，阳极银砂铝）与 `dark`（喷砂黑钛 OLED）两个变体。网页场景默认跟随系统深浅色切换；平面、演示、图解与数据图按具体展示环境显式取其中一个变体。
