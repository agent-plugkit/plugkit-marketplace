---
id: hard-shadow
category: depth
nature: value
name: 实心厚度
status: draft
scenes: [graphic, web, slides]
affinity: [neo-brutalism]
conflicts: []
tokens:
  elevation-raised:
    value: "1px 1px 0 #0A0A0A, 2px 2px 0 #0A0A0A, 3px 3px 0 #0A0A0A, 4px 4px 0 #0A0A0A, 5px 5px 0 #0A0A0A, 6px 6px 0 #0A0A0A"
    role: 能按的键：往右下实心挤出 6px，和边连成一块
  shadow-hover:
    value: "1px 1px 0 #0A0A0A, 2px 2px 0 #0A0A0A, 3px 3px 0 #0A0A0A, 4px 4px 0 #0A0A0A, 5px 5px 0 #0A0A0A, 6px 6px 0 #0A0A0A, 7px 7px 0 #0A0A0A, 8px 8px 0 #0A0A0A"
    role: 悬停的键：再高 2px，同时往左上移 2px
  shadow-press:
    value: "1px 1px 0 #0A0A0A"
    role: 按下去的键和选中的键：只剩 1px，同时往右下移 5px
  shadow-small:
    value: "1px 1px 0 #0A0A0A, 2px 2px 0 #0A0A0A, 3px 3px 0 #0A0A0A"
    role: 复选框、单选框和小贴纸
  elevation-overlay:
    value: "1px 1px 0 #0A0A0A, 2px 2px 0 #0A0A0A, 3px 3px 0 #0A0A0A, 4px 4px 0 #0A0A0A, 5px 5px 0 #0A0A0A, 6px 6px 0 #0A0A0A, 7px 7px 0 #0A0A0A, 8px 8px 0 #0A0A0A, 9px 9px 0 #0A0A0A, 10px 10px 0 #0A0A0A, 11px 11px 0 #0A0A0A, 12px 12px 0 #0A0A0A"
    role: 弹层、首屏的主按钮
---

# 实心厚度

## 要点

- 厚度不是影子。它从 1px 排到 6px 一层接一层，和右下两条边连成一块，看着像一块切厚了的板；只错开一层的硬投影，中间会露出两个三角形的缝。
- 有厚度的就是能按的：没按的键高出来，悬停再高一点，按下去就陷进版面。选中的那一个一直陷着。
- 键动的时候，占的地方不变：往右下移多少，厚度就少多少。
- 厚度一律朝右下。弹层比键厚一倍，因为它离页面最远。

## 适用与边界

只有键、复选框、弹层和贴纸有厚度。板、表格的行、导航的格子没有：它们是墙的一部分。停用的键没有厚度，按不下去。所有东西都有厚度时，就看不出哪里能按了。
