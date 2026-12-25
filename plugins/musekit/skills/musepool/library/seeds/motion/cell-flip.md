---
id: cell-flip
category: motion
nature: value
name: 方块一格一格翻过去
status: draft
scenes: [web]
affinity: [frosted-grid]
conflicts: []
tokens:
  motion-state:
    value: "180ms cubic-bezier(0.2, 0, 0, 1)"
    role: 悬停、选中、弹层出现
  motion-flip:
    value: 1000ms
    role: 换一件东西，方块从玻璃的圆头往外一圈圈翻
  motion-hold:
    value: 4000ms
    role: 自动轮换时每件停多久，含翻的那一秒
---

# 方块一格一格翻过去

## 要点

- 动的都在玻璃底下，玻璃上的字和按钮不动。
- 换一件东西时，方块先缩小、再以新的颜色长回来，从玻璃的圆头往外一圈圈传开；玻璃里的照片同时化成下一张。翻到一半时，玻璃上的读数换成新的。
- 停着的时候东西轻轻晃，不到半格；玻璃的圆头跟着呼吸，也往鼠标那边偏，最多一格。
- 自动轮换要有一个看得见的暂停键，按了连轻晃一起停。人点过一件以后不再自动换。
- 应用界面里只有 `motion-state`：弹层淡入，方块换位置时在新的一格长出来。

## 适用与边界

`prefers-reduced-motion` 时什么都不自己动，点了直接换。看不见的时候停下（模块已经做了）。不加滚动视差、入场飞入、文字动画。
