---
id: machined-chamfer
category: shape
nature: value
name: 精密微倒角与物理键程
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [tactile-chassis]
conflicts: [zero-radius-hairline, soft-veil]
tokens:
  radius-control:
    value: 4px
    role: 机械键帽、内凹输入槽与分段按钮的精密微倒角
  radius-container:
    value: 8px
    role: 机身模组舱位的外倒角
  radius-overlay:
    value: 10px
    role: 检修盖板对话框与浮动仪器舱外倒角
  radius-badge:
    value: 3px
    role: 金属铭牌状态标与通道标签微倒角
  rule-width:
    value: 1px
    role: 机身模具分缝、读数屏行线与金属圈线宽
  control-border:
    value: 1px
    role: 键帽三面边线与内凹槽边线粗细
  rule-state:
    value: 2px
    role: 焦点描边、内凹顶沿台阶线与激活指示条厚度
  keycap-travel:
    value: 3px
    role: 凸起机械键帽底边的物理键程厚度
  control-height:
    value: 34px
    role: 应用工作台机械键帽与内凹输入槽高度
  row-height:
    value: 36px
    role: 内凹读数屏表格行高
---

# 精密微倒角与物理键程

## 要点

- 倒角严格克制在工业 CNC 微倒角刻度：徽标 3px / 控件与键帽 4px / 模组舱位 8px / 检修弹层 10px；绝不使用药丸全圆角按钮或大圆角软卡片（完整圆形仅用于 LED 指示孔、定位销点、单选旋钮与接线端子孔）。
- 物理触感层级由边线厚度结构性表达，不单靠阴影：凸起机械键帽底边加粗至 `keycap-travel`（3px）；铣削内凹读数槽顶边加粗至 `rule-state`（2px），去色去阴影后依然一眼分出凹凸。
- 停用键帽收起底边键程退回 `control-border`（1px）虚线平齐态，按下或选中态压平键程并点亮顶部 `rule-state` 指示条。
- 焦点采用离控件 2px 的 `rule-state` 高对比外框（输入框贴边），出错状态改用 `error` 边框并点亮金属圈告警 LED 孔。
