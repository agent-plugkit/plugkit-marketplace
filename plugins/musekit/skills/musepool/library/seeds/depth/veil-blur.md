---
id: veil-blur
category: depth
nature: value
name: 一块真的纱
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [veiled-frame]
conflicts: [hard-shadow, frosted-glass]
tools: [assets/veil.js, assets/veil-drawn.webp, assets/veil-side.webp, assets/veil-wide.webp, assets/veil-page.webp]
tokens:
  veil-filter:
    value: "blur(22px) saturate(1.35) brightness(1.06)"
    role: 叠在纱上的小块（输入框、弹层、吸顶条）用的模糊；大块的纱由工具画
  elevation-raised:
    value: "0 1px 0 rgba(255, 255, 255, 0.9), 0 10px 22px -14px rgba(18, 26, 30, 0.42)"
    role: 叠上去的一小块纱：下缘一道亮边，一点软影
  elevation-overlay:
    value: "0 1px 0 rgba(255, 255, 255, 0.95), 0 40px 90px -30px rgba(18, 26, 30, 0.55)"
    role: 弹窗、抽屉、操作结果
  opening:
    value: "inset 0 2px 7px rgba(0, 0, 0, 0.7), inset 0 0 0 1px rgba(0, 0, 0, 0.35), 0 1px 0 rgba(255, 255, 255, 0.85)"
    role: 掀开的一小块：上缘是纱投下的影，下缘是翻起来的一道亮边
  glow-dot:
    value: "0 0 10px 1px currentColor"
    role: 状态光点的光晕，取光点自己的颜色
variants:
  dusk:
    veil-filter: "blur(22px) saturate(1.3) brightness(0.92)"
    elevation-raised: "0 1px 0 rgba(255, 255, 255, 0.14), 0 12px 24px -14px rgba(0, 0, 0, 0.7)"
    elevation-overlay: "0 1px 0 rgba(255, 255, 255, 0.18), 0 40px 90px -26px rgba(0, 0, 0, 0.8)"
    opening: "inset 0 1px 3px rgba(0, 0, 0, 0.25), 0 0 18px -2px rgba(241, 243, 243, 0.4)"
---

# 一块真的纱

## 要点

- 纱是一块布，不是一块磨砂玻璃：有褶，有厚薄，有一条弯的边。褶上亮、褶间暗，边上一道细亮线，外面一点影子。四边直的半透明矩形不是这个风格。
- 大块的纱用 `assets/veil.js` 画：给一张照片、一张纱、一个字，它把三样叠好。插件带四张纱：`veil-drawn.webp` 从左上拉开，斜着露出右下（竖画面）；`veil-side.webp` 从右边垂下来（竖画面）；`veil-wide.webp` 从左边垂下来，右下角翘起（横画面）；`veil-page.webp` 铺满左边一大片，右缘有波纹（应用界面、演示的内容页）。都能左右翻、放大、挪出画面。
- 纱底下三样东西都要看得见：照片化开的明暗和颜色、大字的影子、褶。只剩一片白，就等于没有照片；看得清每根枝条，就等于没有纱。
- 层次只有三层：**照片** → **纱** → **叠在纱上的小块**（输入框、分段、弹层）。小块不再叠小块。往下一层是**掀开**：在纱上开个口，看见底下的暗处，用 `opening` 的内影。
- 没有褶可看的小块（输入框、弹层）就是平的，`veil` 或 `veil-strong` 加 `veil-filter`、`veil-edge` 的边，不给它们画褶。

## 适用与边界

工具在没有 WebGL 时自动改用二维画布，少了折光和飘动。没有脚本时，页面用同一张照片加一层斜切的 `paper` 垫着，字照样读得到。要求减少透明度时，叠上去的小块退成 `surface` 的实底。

`dusk` 用同样四张纱，工具看见 `paper` 比 `ink` 暗就画成暗纱。
