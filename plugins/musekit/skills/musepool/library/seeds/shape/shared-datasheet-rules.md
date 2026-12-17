---
id: shared-datasheet-rules
category: shape
nature: value
name: 零圆角共边线、会计双细线与切角耳标
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [datasheet-ledger]
conflicts: [rounded-hairline, soft-veil]
tokens:
  radius-control:
    value: 0
    role: 全部按钮、输入框与二进制开关均保持 0px 锐利直角
  radius-container:
    value: 0
    role: 规格书封套、铭牌栏与面板一律 0px 直角
  radius-overlay:
    value: 0
    role: 修订对话框与检视抽屉同样 0px 直角，无圆角
  radius-badge:
    value: 0
    role: 规格状态印记与坐标码一律直角矩形
  rule-width:
    value: 1px
    role: 1px 精细共边规格框线与内部格线
  control-border:
    value: 1px
    role: 控件共边线宽
  rule-state:
    value: 2px
    role: 焦点描边、激活状态左侧粗条与告警框线
  rule-double:
    value: 3px
    role: "会计双细线（border-style: double），分隔表头与汇总行"
  chamfer-size:
    value: 8px
    role: 45° 切角阶梯分册耳标的右上斜切尺寸
  hatch-step:
    value: 6px
    role: 45° 斜线剖面隔离纹的平行线步距
  ruler-band:
    value: 20px
    role: 外缘 A–E / 01–04 坐标标尺带宽度
  control-height:
    value: 32px
    role: 高密度规格栏、操作键与分段格高度
  row-height:
    value: 32px
    role: 高密度规格账表行高
---

# 零圆角共边线、会计双细线与切角耳标

## 要点

- 全站严格 0px 锐利直角、零软投影（`elevation-raised` 与 `elevation-overlay` 均推导为 `none`），靠 1px 精细共边线、3px 会计双细线与 45° 切角建立工业级精密秩序。
- 线条分三级语义：1px `cell-rule` 分隔普通数据格；1px `grid-border` 闭合外封套与铭牌格；`rule-double`（3px `double`）专用于表头下沿与 `TOTALS` 汇总行上沿，一眼拉开纯 1px 网格的结构层级。
- 45° 斜切角（`chamfer-size: 8px`）只给分册耳标右上角和主规格印记，不滥用到每个小按钮上；45° 斜线剖面纹（步距 `hatch-step: 6px`）只给禁用槽位、未分配空档（`—`）与隔离区。
- 焦点采用 `rule-state`（2px）实线描边或反色格高对比高亮，去色后依然边界锐利、层次分明。
