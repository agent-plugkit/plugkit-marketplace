---
id: veil-blur
category: depth
nature: value
name: 透出照片色的纱
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [veiled-frame]
conflicts: [hard-shadow, frosted-glass]
tokens:
  veil-filter:
    value: "blur(40px) saturate(2) brightness(1.1)"
    role: 纱唯一的滤镜：重模糊加饱和，纱才透出照片的色相，不是一块中性的灰
  haze-filter:
    value: "blur(72px) saturate(1.3)"
    role: 影像场：同一张照片化开成一片光，看不出物体，只剩光和色
variants:
  dusk:
    veil-filter: "blur(40px) saturate(2) brightness(0.8)"
    haze-filter: "blur(72px) saturate(1.4) brightness(0.7)"
---

# 透出照片色的纱

## 要点

- 层次只有三层：**照片**（清楚的画框，或化开成光的影像场）→ **纱**（画框里的纱、贴边的竖纱、抽屉、表格面板，以及临时浮起的弹窗和操作结果）→ **控件纱**（纱上或影像场上的按钮、输入框、复选框、状态标签）。
- 贴边的纱和照片在同一平面：不投影，边是一条干净的直线，最多在朝向页面的那一侧有一条 `veil-edge` 发丝亮边；表格面板贴边，有亮边和一道柔影。弹窗和操作结果浮起，用 `elevation-overlay`。控件纱抬起一点：一圈 `veil-edge`、顶边一道内侧高光、下面一道柔影（形态 Seed 的 `elevation-raised`）。
- 纱用 `veil-filter`：重模糊加饱和，纱透出照片的色相（绿叶上是灰绿，蓝调照片上是冷灰蓝，晚霞上是米粉色），近单色照片上纱就是灰的，这是对的。不要把纱写成带色的 token。
- 影像场用 `haze-filter` 把页面的同一张照片化开（放大、取光和色最好的一块），再压 `haze-wash`；它是应用界面和长页面的底，让纱在任何位置下面都有照片。
- 纱里不再套纱或卡片；控件纱里不再套控件纱（输入框里不放按钮纱，状态标签不叠在按钮上）。
- 不支持 `backdrop-filter` 或用户要求减少透明度时，纱退为不透明的 `paper`（dusk 是深色 `paper`），控件纱退为 `paper` 加 `veil-edge` 改成 `field-border` 的边，位置和文字不变。

## 适用与边界

海报是静态位图，纱要在导出前由浏览器渲染出来；导出后放大检查纱的边缘是否干净。模糊对大面积纱在低端手机上耗电：一屏只有一块画框大小的大纱，控件纱面积小，可以并排；影像场是一张预先模糊好的图也可以（导出一张低分辨率的模糊图当背景），不必实时滤镜。
