---
id: editorial-columns
category: grid
nature: rule
name: 封面、目录与内页
status: draft
scenes: [graphic, web, slides, data]
affinity: [editorial-serif, editorial]
conflicts: [orihon-panels, index-and-rule, sticker-label]
tokens:
  canvas-width:
    value: 1440px
    role: 参照画布宽度：网页是参照视口宽，平面是画布宽
  canvas-height:
    value: 900px
    role: 参照画布高度：网页是首屏高度，平面是画布高度
  columns:
    value: 12
  gutter:
    value: 32px
  margin:
    value: 96px
  title-fill:
    value: 0.9
    role: 封面标题最长的一行至少占版心宽的比例
checks:
  roles:
    title: 封面的大标题：海报、官网首屏、演示文稿的封面和结尾；整块标一次
    cover: 封面的版心，也就是去掉左右外边距以后的整块
  rules:
    - kind: fill
      text: title
      box: cover
      min: title-fill
---

# 封面、目录与内页

## 要点

- 一本刊物有三种页面，读法不同，排法也不同。先认清手上这一页是哪一种：
  - **封面**（海报、官网首屏、演示的封面）：标题占满版心，一样实物压在字前面，一句引文，一行刊名和期号，一行时间地点。没有正文。
  - **目录**（后台、列表页、章节索引）：左边窄栏是目录，每项一行，名字和数字之间用点线连着；右边宽栏是正在看的那一项。
  - **内页**（文章、报告、长文）：正文是主角，文字给图让开，旁注写在外侧。
- 全部齐左，左边只有一条线：刊名、标题、引文、按钮、事实都从左外边距开始；页码、期号、日期齐右。标题、正文和按钮不居中。刊名带书名号时把《往外提半个字，让字和标题对齐。
- 封面的标题按字数排：四个字以内的横版排一行，竖版排两行、每行两个字；五到八个字排两行；再长就从标题里取主题词放大，其余写成引文大小的一行。最长的一行不少于版心宽的 `title-fill`。
- 目录页左栏占 3–4 栏，右栏占其余，中间一条 `rule` 色的细竖线，像书的中缝；旁注占右栏最外侧的 2–3 栏。
- 内页正文每行 28–36 个汉字，放在左侧 6–8 栏，外侧留给图和旁注。

## 适用与边界

同一份作品可以从封面走到内页：官网首屏是封面，往下是目录，再往下是节选。海报只有封面，不把内页的排法搬上去。没有实物可拍时，封面只剩标题和引文，标题再放大一级，占到版面高度的一半以上，不放占位图。
