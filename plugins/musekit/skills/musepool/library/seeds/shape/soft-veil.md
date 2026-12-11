---
id: soft-veil
category: shape
nature: value
name: 柔边的纱与光
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [veiled-frame]
conflicts: []
tokens:
  radius-control:
    value: 8px
    role: 按钮、输入框、分段控件里的当前段：纱是软的，角也是软的
  radius-container:
    value: 14px
    role: 表格面板、照片卡片、空状态；贴边的面板只圆朝里的那个角
  radius-overlay:
    value: 18px
    role: 弹窗
  radius-badge:
    value: 6px
    role: 状态标签和复选框
  control-height:
    value: 42px
  row-height:
    value: 50px
    role: 表格行高：行距松，分行只靠一条光线
  elevation-raised:
    value: "inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 12px 28px -14px rgba(40, 30, 20, 0.36)"
    role: 控件纱：顶边一道内侧高光，下面一道柔影，像纱被托起一点
  elevation-overlay:
    value: "inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 36px 80px -24px rgba(30, 22, 14, 0.5)"
    role: 弹窗和操作结果：临时浮起的一层，影子大而淡
  elevation-glow:
    value: "0 0 0 4px rgba(255, 255, 255, 0.6), 0 0 22px 2px rgba(255, 255, 255, 0.75)"
    role: 光晕：焦点、主按钮悬停、开关的旋钮外的一圈光
  elevation-dot:
    value: "0 0 8px 1px currentColor"
    role: 状态光点的光晕，取光点自己的颜色
variants:
  dusk:
    elevation-raised: "inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 14px 30px -14px rgba(0, 0, 0, 0.6)"
    elevation-overlay: "inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 40px 90px -20px rgba(0, 0, 0, 0.75)"
    elevation-glow: "0 0 0 4px rgba(237, 238, 238, 0.16), 0 0 24px 2px rgba(237, 238, 238, 0.35)"
---

# 柔边的纱与光

## 要点

- 纱是软的：控件、面板、弹窗都是小圆角，角的大小随层级变大（控件 `radius-control`，面板 `radius-container`，弹窗 `radius-overlay`）。贴边的面板（表格面板贴右边和下边、竖纱贴左边、抽屉贴右边）只圆朝向页面中间的那个角，贴边的角是直的，读得出它是从画面边伸进来的。
- 控件纱有亮边、顶边高光和柔影（`elevation-raised`）；大纱贴在照片上，不投影。临时浮起的弹窗和操作结果用 `elevation-overlay`。
- 状态靠光说话：焦点是一条细描边外面再加一圈 `elevation-glow`；状态标签、提示、操作结果前面是一粒带 `elevation-dot` 光晕的点。光晕不能代替描边：去掉阴影后，焦点仍有那条细描边。
- 分行的线、控件的边都是 `rule-width`；焦点描边、选中行行首那道墨线用 `rule-state`。

## 适用与边界

海报和 slides 里没有控件，只用到 `radius-container`（照片卡片）和 `elevation-dot`（状态光点）。演示导出 PDF 时，带模糊的阴影（面板的柔影、光点的光晕）要换一种画法，见 slides 适配。`elevation-glow` 的颜色跟着颜色 Seed 的 `glow`：默认是中性白光，`glow` 按照片改色时，这里一起改。
