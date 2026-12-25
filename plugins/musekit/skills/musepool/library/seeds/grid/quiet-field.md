---
id: quiet-field
category: grid
nature: rule
name: 人在光里，字在暗处
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [light-field]
conflicts: []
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
    value: 24px
  margin:
    value: 64px
    role: 字离画面边的距离，照片上和墙上是同一条线
checks:
  roles:
    photo: 照片上放了字的每个容器：海报整张、首屏的字块和导航、演示的照片页
  rules:
    - kind: backdrop
      item: photo
      ceiling: photo-quiet
---

# 人在光里，字在暗处

## 要点

- 画面先分成光和影子：光占一处，人和事在里面；字写在影子里，离画面边 `margin`。光里只留一两样要看的东西，字不挤进去。
- 字块放哪一侧由光定：光在右，字在左，靠外缘对齐；光在左就反过来。左右没有默认。导航不跟着换边：品牌在左，链接在右。
- 字分两处就够：标题、名称在上，日期、地点、去做什么在下。两处都靠同一条边。
- 墙从头到尾是一面：网页各节、演示的内容页都在同一面墙上，节和节之间只有距离和光的位置在变，不换底色、不铺色带。
- 墙上的内容用 12 栏：左边三栏是这一节的标题，右边九栏是内容。并列的几样排成一行或一列，**现在在看的那一样占得大，其余收窄**，用发丝线和距离分开，不用卡片。

## 适用与边界

照片里找不到暗处放字，就换裁切、换照片，或者把字移到照片外的墙上。应用界面从影子里的墙开始，没有照片。
