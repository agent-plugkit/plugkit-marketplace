---
id: frosted-glass
category: depth
nature: value
name: 浮在网格上的磨砂玻璃
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [frosted-grid]
conflicts: [hard-shadow]
tokens:
  elevation-raised:
    value: "0 1px 2px rgba(24, 24, 18, 0.03), 0 18px 48px -18px rgba(24, 24, 18, 0.2), 0 2px 64px rgba(24, 24, 18, 0.035)"
    role: 顶层玻璃面板（Float）
  shadow-low:
    value: "0 1px 2px rgba(24, 24, 18, 0.06)"
    role: 紧凑控件、分段指示器
  shadow-chrome:
    value: "0 1px 2px rgba(24, 24, 18, 0.04), 0 8px 20px -8px rgba(24, 24, 18, 0.12)"
    role: 导航条与右上角的工具方块
  elevation-overlay:
    value: "0 4px 10px rgba(24, 24, 18, 0.05), 0 28px 56px -20px rgba(24, 24, 18, 0.24)"
    role: 覆盖层、弹窗与可交互卡片的悬停
  highlight:
    value: "inset 0 1px 0 rgba(255, 255, 255, 0.66)"
    role: 所有玻璃与输入井的顶边高光
  well-shadow:
    value: "inset 0 1px 1px rgba(24, 24, 18, 0.035)"
    role: 输入井顶边的一道内凹：井是凹下去的，玻璃是浮起来的
  glass-filter:
    value: "blur(16px) saturate(1.2)"
    role: 唯一的模糊值
variants:
  dark:
    elevation-raised: "0 1px 2px rgba(0, 0, 0, 0.2), 0 16px 36px -16px rgba(0, 0, 0, 0.55)"
    shadow-chrome: "0 1px 2px rgba(0, 0, 0, 0.24), 0 8px 20px -8px rgba(0, 0, 0, 0.42)"
    elevation-overlay: "0 4px 10px rgba(0, 0, 0, 0.3), 0 28px 56px -20px rgba(0, 0, 0, 0.62)"
    highlight: "inset 0 1px 0 rgba(255, 255, 255, 0.06)"
    shadow-low: "0 1px 2px rgba(0, 0, 0, 0.28)"
    well-shadow: "inset 0 1px 1px rgba(0, 0, 0, 0.22)"
---

# 浮在网格上的磨砂玻璃

## 要点

- 深度只有三层：网格底面与像素场、磨砂玻璃、玻璃之上的覆盖层。
- 玻璃背后要真有东西：只压着方格的玻璃是一块平灰板，和不透明面分不出来。每一屏至少一块玻璃压着方块团的一角，磨砂才读得出来。
- 玻璃 = `glass` 半透明底 + `glass-filter` + 0.5px `glass-border` + `elevation-raised` + `highlight`；经过玻璃背后的方格和方块团被虚化成纹理，这是风格的签名。网页指针设备（`@media (hover: hover)`）下，玻璃可叠加极轻的跟随指针径向镜面高光（`glass-specular` 配合 `--mx / --my`）；可交互玻璃悬停时边界加深到 `glass-border-hover`、阴影抬升到 `elevation-overlay`。
- 玻璃里不再套玻璃：嵌套分组退化为 hairline 行或更亮的井（`well`），不再模糊。输入框和命令行块是凹下去的井：`field` 底加 `well-shadow`。
- 弹层也是玻璃，但更厚：`glass-overlay` 加同一个 `glass-filter`、`radius-overlay`、`elevation-overlay` 和顶边高光。菜单、下拉和气泡不带遮罩（落在文字密集区时确保足够不透明度或回退实底，避免底字穿透干扰阅读）；对话框和抽屉背后压 `overlay`。
- 阴影是暖中性色、始终向下偏移的柔和阴影；不用硬阴影、彩色阴影或发光。
- 不支持模糊或用户要求减少透明度时，玻璃退为 `surface` 不透明面，层级不变。
- **Backdrop Root 铁律**：网页入场或滚动驱动动画（如 `animation-timeline: view()`）只动 `opacity` 与 `transform`、不动 `filter`、填充用 `backwards`，并且**必须直接挂在 `.glass` 元素自身**（终态为 `opacity: 1; transform: none`）；绝不可在包裹 `.glass` 的父容器上设置 `opacity < 1`、`transform`、`filter`、`will-change: transform`、`mask`、`clip-path`、`mix-blend-mode` 或 `contain: paint`，否则会建立独立 Backdrop Root，直接截断子级玻璃的 `backdrop-filter` 模糊，使底面网格和字形穿透面板。

## 适用与边界

深色变体的阴影更深、顶边高光更弱，style.md 的深色值里已经写好，随 `dark` 变体一起切换。海报是静态位图，磨砂要在导出前由浏览器渲染出来。
