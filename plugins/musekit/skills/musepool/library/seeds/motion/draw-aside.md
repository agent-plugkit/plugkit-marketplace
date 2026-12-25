---
id: draw-aside
category: motion
nature: value
name: 纱被拉到一边
status: draft
scenes: [web]
affinity: [veiled-frame]
conflicts: []
tokens:
  motion-state:
    value: "180ms cubic-bezier(0.2, 0, 0, 1)"
    role: 悬停、选中、弹层出现
  motion-reveal:
    value: "420ms cubic-bezier(0.2, 0, 0, 1)"
    role: 载入完的字从影子里清楚起来
  motion-veil:
    value: "700ms cubic-bezier(0.3, 0, 0.1, 1)"
    role: 手机上纱自己落完；都处理完时纱盖满
  motion-settle:
    value: 4000ms
    role: 碰过的纱多久静下来
---

# 纱被拉到一边

## 要点

- 会动的只有纱。首屏往下滚，纱跟着滚动往挂着的那一边收，大字一笔一笔露出来；往回滚，纱再盖上。滚动停在哪，纱就停在哪，不自己播放。全部露出来以后再往下，纱落回来盖满整页，正文在它上面；大字的影子不马上消失，跟着首屏一起滚走，画面不会空下来。
- 小屏放不下「停在半路」：纱边会斜着切过小字。手机上一开始滚，纱就用 `motion-veil` 一次落完，往回滚到顶再一次拉开；一下跳出半屏以外，就直接盖满，不补放。
- 指针划过或者滚动时，纱轻轻飘一下，`motion-settle` 之内静下来。没人碰它就不动，所以不需要暂停键，也不耗电。
- 小字和按钮不跟着纱飘。
- 载入时，字先是纱上一条条化开的影子，内容到了，用 `motion-reveal` 变清楚。
- 应用界面里只有 `motion-state`：弹层淡入，掀开的小口在新的一格出现。

## 适用与边界

`prefers-reduced-motion` 时纱不飘；首屏不做滚动拉纱，直接停在最好看的那一刻。不加滚动视差、逐字飞入和循环的风。
