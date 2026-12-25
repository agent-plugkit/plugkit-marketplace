---
id: laid-paper
category: depth
nature: value
name: 搁在纸上的另一张纸
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [japanese-ma]
conflicts: [frosted-glass, hard-shadow]
tokens:
  elevation-raised:
    value: "0 1px 1px rgba(70, 58, 40, 0.16), 0 10px 20px -13px rgba(70, 58, 40, 0.4)"
    role: 搁在纸上的纸条：提醒、翻亮的折面
  elevation-overlay:
    value: "0 1px 2px rgba(70, 58, 40, 0.18), 0 28px 56px -26px rgba(50, 40, 26, 0.55)"
    role: 盖在页面上的一张纸：对话框、抽屉
variants:
  dark:
    elevation-raised: "0 1px 1px rgba(0, 0, 0, 0.4), 0 10px 20px -13px rgba(0, 0, 0, 0.7)"
    elevation-overlay: "0 1px 2px rgba(0, 0, 0, 0.45), 0 28px 56px -26px rgba(0, 0, 0, 0.8)"
---

# 搁在纸上的另一张纸

## 要点

- 东西只有两种：印在纸上的字，和搁在纸上的另一张纸。只有另一张纸有影子。
- 提醒是纸条（`elevation-raised`），弹层是一张折过的纸（`elevation-overlay`），底色用更白的 `surface`，不加边框。按钮、面板、表格、标签都印在纸上，没有影子。
- 影子是暖灰色，落在下方，紧贴纸边：纸是平放着的，不是浮在空中。

## 适用与边界

海报、演示里搁在纸上的器物也用这层意思，影子怎么画见 imagery。深色变体的影子更深，style.md 的深色值里已经写好。
