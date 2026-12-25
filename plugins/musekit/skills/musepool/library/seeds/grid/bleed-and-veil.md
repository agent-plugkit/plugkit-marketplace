---
id: bleed-and-veil
category: grid
nature: rule
name: 满幅照片，一块拉开一半的纱
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [veiled-frame]
conflicts: []
tokens:
  canvas-width:
    value: 1440px
  canvas-height:
    value: 900px
  columns:
    value: 12
  gutter:
    value: 24px
  margin:
    value: 64px
    role: 字离画面边多远；照片、纱和大字都不受它约束
checks:
  roles:
    bare: 露出来的照片上放白字的那一块（日期、事实、导航），给每一块的外层元素标
  rules:
    - kind: backdrop
      item: bare
      ceiling: photo-ceiling
---

# 满幅照片，一块拉开一半的纱

## 要点

- 照片满幅，纱从画面的一条边或一个角挂进来，盖住四成到六成五，其余露着。只有一块纱，不四面悬空，也不把照片盖严。
- **纱边是全画面最重要的一条线**：大字跨在它上面，三成到七成在纱外。画面变矮、大字变小时，纱边跟着大字挪，这个比例不变。纱边穿过字最粗、最认得出的那几笔，不从两个部件的缝里穿过去；整个字都在纱上，或者都在纱外，都不成立。
- 照片哪边在动、哪边暗，纱就挂在另一边：动的、亮的留在外面看，暗的、安静的那一角放白字，平的、乱的那一边盖上纱放墨字。先看照片再定左右，不预先规定在哪边。
- 字分两处：名称在纱上，日期和事实在露出来的照片上（或者反过来），各贴一个角，左右两处对着画面的两条边。中间让给大字。
- 小字离纱边至少 `margin` 那么远。压在纱边上的小字一半墨一半白，两边都读不清。

## 适用与边界

应用界面、长页面的正文、演示的内容页，要读的多，纱铺满八成左右，只在一侧露出窄窄一条照片，里面放要处理的事或一句话；没有话说就让纱盖满。图解和数据图没有照片时，底就是铺平的纱（`paper`）。
