---
id: led-port-and-pin
category: device
nature: rule
name: 金属圈 LED 孔、定位销点与接线端子
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [tactile-chassis]
conflicts: []
---

# 金属圈 LED 孔、定位销点与接线端子

## 要点

- **四角微型定位销点**：顶层模组舱位和检修盖板的四个内角各打一枚 5px 空心微圆销点（1px `pin-dot` 描边），确立精密仪器外壳的工业装配身份；嵌套子槽与小控件不重复打点。
- **金属外圈 LED 状态孔**：一切状态指示均以 10px 金属外圈（`bezel-ring`）内嵌 5px 指示灯芯表达：就绪/在线为实心芯配文字，待处理为半环/警示符号，故障为高对比 `error` 实芯配交叉符号，常态未触发通道为暗孔不亮彩灯。
- **物理键程机械键帽**：交互按钮做成可按压键帽，带 `keycap-travel`（3px）底边和可选右上角等宽键标（`ENT`、`ESC`、`/`）；分段键与开关采用带防滑直纹（`|||`）的物理拨块与互锁键组。
- **圆形接线端子孔（Port Terminal）**：架构图解与信号流面板的节点边缘放置 7–8px 双圈圆形端子孔，连线必须从端子孔中心进出，激活主链路端子与走线用工业信号橙 `accent` 标出。
