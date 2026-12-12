---
id: keycap-and-halo
category: device
nature: rule
name: 键帽与地色光晕
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [frosted-grid]
conflicts: []
---

# 键帽与地色光晕

## 要点

- 按键和短代码写成等宽键帽：11px 等宽字、`radius-key`、`field` 底、`well-ring` 发丝边，底边加粗到 `rule-state`，后接一句说明，例如 `esc 关闭`；按钮有快捷键时键帽跟在按钮的字后面。作品里没有按键时不用键帽。
- 直接压在方格或像素场上的小字（标题、副标题、导读）带一圈 `paper` 色光晕：`text-shadow: 0 0 1px, 0 0 4px, 0 0 10px` 都取 `paper`。玻璃上的文字不加光晕。演示要导出 PDF 时，光晕改成垫在字后面的一块模糊的 `paper` 色（带模糊的 `text-shadow` 在一部分 PDF 渲染里会画成实心的色块），见 slides 适配。
- chip、导航条这些组件的画法写在 Template 的「组件」一节。
