---
id: vellum-oscilloscope
category: color
nature: value
name: 描图纸、磷光暗场与示波双色
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [datasheet-ledger]
conflicts: []
tokens:
  paper:
    value: "#F3F3EE"
    role: 工程硫酸描图纸底面
  surface:
    value: "#E7E7E0"
    role: 图纸铭牌格（Title Block）、外缘坐标标尺带与次级表头底
  cell-focus:
    value: "#14181C"
    role: 高对比反色焦点格与激活分册耳标实底
  on-focus:
    value: "#F3F3EE"
    role: 反色焦点格上的文字
  ink:
    value: "#14181C"
    role: 1px 共边闭合深炭墨线与规格正文
  ink-muted:
    value: "#3D464E"
    role: 规格参数名、铭牌字段标签与辅助说明
  ink-subtle:
    value: "#525D66"
    role: 外缘坐标刻度（A–E / 01–04）、引脚编号与次要注记
  accent:
    value: "#00635B"
    role: 实验室示波青绿：主信号、行内微柱、主操作与激活刻线
  on-accent:
    value: "#F7FAFA"
    role: 示波青绿实底上的文字
  accent-hover:
    value: "#004D47"
    role: 主操作悬停深青绿底
  caliper:
    value: "#B33A09"
    role: 赤陶游标色：仅用于游标卡尺指针与关键阈值刻线
  grid-border:
    value: "#14181C"
    role: 1px 共边闭合规格主框线与双细线
  cell-rule:
    value: "rgba(20, 24, 28, 0.24)"
    role: 账表内部次级共边格线
  hatch-line:
    value: "rgba(20, 24, 28, 0.14)"
    role: 45° 斜线剖面隔离纹（禁用槽位、已结束区间与外部边界）
interface:
  field:
    value: "#F9F9F6"
    role: 规格登记输入格底面
  field-border:
    value: "#14181C"
    role: 1px 共边输入格实线框
  hover:
    value: "rgba(20, 24, 28, 0.05)"
    role: 表格行与分册耳标悬停淡底
  selected:
    value: "rgba(0, 99, 91, 0.10)"
    role: 账表选中行示波淡底
  overlay:
    value: "rgba(16, 20, 24, 0.44)"
    role: 规格修订弹层背后的遮罩
  disabled:
    ref: ink-subtle
    role: 停用格铺 45° 斜线剖面纹，文字用 ink-subtle
  info:
    value: "#1B4E9B"
    role: 信息与校准注记
  success:
    ref: accent
    role: 规格达标与已确认状态（共用示波青绿）
  warning:
    value: "#824F00"
    role: 待确认与容差临界状态
  error:
    value: "#9E1642"
    role: 超出公差、冲突与失败状态
variants:
  light:
    paper: "#F3F3EE"
  dark:
    paper: "#0A0F12"
    surface: "#121A1F"
    cell-focus: "#E4ECEE"
    on-focus: "#0A0F12"
    ink: "#E4ECEE"
    ink-muted: "#A3B4BC"
    ink-subtle: "#8497A1"
    accent: "#2DD4BF"
    on-accent: "#061715"
    accent-hover: "#5EEAD4"
    caliper: "#F59E0B"
    grid-border: "#2D3F48"
    cell-rule: "rgba(228, 236, 238, 0.16)"
    hatch-line: "rgba(228, 236, 238, 0.11)"
    field: "#0E1519"
    field-border: "#688290"
    hover: "rgba(228, 236, 238, 0.05)"
    selected: "rgba(45, 212, 191, 0.11)"
    overlay: "rgba(0, 0, 0, 0.64)"
    info: "#6AB4F5"
    warning: "#F0AE43"
    error: "#F5709E"
data:
  categorical: ["#00635B", "#B33A09", "#124CA9", "#5A1770", "#14181C", "#7A8188"]
  sequential: ["#CBE0DD", "#9BC2BC", "#6BA39B", "#3A837A", "#00635B"]
  diverging: ["#1B4E9B", "#678FB2", "#DEDED7", "#C97D5D", "#B33A09"]
  variants:
    dark:
      categorical: ["#2DD4BF", "#F59E0B", "#1D8EF5", "#169152", "#D9D0FF", "#8F99A8"]
      sequential: ["#133330", "#19544E", "#1F7A70", "#26A697", "#2DD4BF"]
      diverging: ["#73B9F7", "#487AA8", "#242E34", "#B86B35", "#F79A5E"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [ink-subtle, paper, body]
  - [ink, surface, body]
  - [ink-muted, surface, body]
  - [ink-subtle, surface, body]
  - [ink-subtle, field, body]
  - [on-focus, cell-focus, body]
  - [on-accent, accent, body]
  - [on-accent, accent-hover, body]
  - [accent, paper, body]
  - [accent, surface, body]
  - [caliper, paper, body]
  - [caliper, surface, body]
---

# 描图纸、磷光暗场与示波双色

## 要点

- 浅色为工程硫酸描图纸 `paper` 与深炭 1px 共边规格线 `grid-border`；深色为磷光遥测暗场与暗灰青规格线，保持高密度参数表与引脚图长时间阅读的锐利与克制。
- 主信号色取实验室示波青绿 `accent`（同时作为规格达标 `success` 色），用于主触发键、行内微柱、激活耳标线与数据主曲线；游标指针色 `caliper`（浅色赤陶 / 深色琥珀）极度克制，只用于单行游标卡尺指针与关键阈值刻线。
- 选中与激活焦点优先采用高对比反色格 `cell-focus` / `on-focus`（浅色墨底白字、深色雾白底黑字），在去色打印或黑白终端下同样一目了然。
- 禁用区间、未分配槽位与外部隔离边界铺 45° 斜线剖面纹 `hatch-line`，绝不涂成一片糊灰。
- 数据色板是「示波双色」规则的明确例外，仅用于多序列数据图：首两色沿用示波青绿与游标色，浅色与深色各有一套通过红绿色盲模拟校验的 6 色分类色带。

## 适用与边界

成对提供 `light`（默认，硫酸描图纸）与 `dark`（磷光遥测暗场）两个变体。网页默认跟随系统深浅色自动切换，其余场景按展示媒介显式选定其一。
