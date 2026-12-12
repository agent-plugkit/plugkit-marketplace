---
id: slow-parallax
category: motion
nature: value
name: 慢于内容的照片
status: draft
scenes: [web]
affinity: [light-field]
conflicts: []
tokens:
  motion-parallax:
    value: 0.28
    role: 首屏照片相对滚动的位移比例：内容走 1，照片走 0.28
  motion-state:
    value: "200ms cubic-bezier(0.22, 1, 0.36, 1)"
    role: 状态过渡：颜色、底色、描边
  motion-enter:
    value: "600ms cubic-bezier(0.22, 1, 0.36, 1)"
    role: 内容进入视口：opacity 0 和 12px 上移，只发生一次
---

# 慢于内容的照片

## 要点

- 页面只有一种持续的运动：滚动时首屏照片比内容慢，位移是滚动距离乘 `motion-parallax`，只动 `transform`，滚出首屏就停。照片底部的渐隐写在不动的画框上，只平移里面的照片，否则渐隐带会跟着照片移出裁切、底边变硬。后面的墙固定不动，各节在墙上滑过。
- 章节可以在进入视口时淡入，用 `motion-enter`，只发生一次；状态切换用 `motion-state`，只过渡颜色、底色和描边。
- 不加循环动画（加载占位也是静止的）、不做镜头推进、不让照片缩放。应用界面没有视差和章节淡入，只有状态过渡。
- `prefers-reduced-motion` 时去掉视差和淡入，状态过渡压到 1ms；照片固定在首屏原位。
