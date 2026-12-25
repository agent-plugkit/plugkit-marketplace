---
id: panel-wall
category: grid
nature: rule
name: 两块大板
status: draft
scenes: [graphic, web, slides]
affinity: [neo-brutalism]
conflicts: [orihon-panels, ma-interval, zero-radius-hairline]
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
    value: 48px
    role: 靠边的字离画布边多远；撑满的字四周也留这么宽
  panel-gap:
    value: 0px
    role: 相邻两块板的间隙：直接相接，共用一条 rule-width 的线
  dominant-ratio:
    value: 1.1
    role: 放大字的板至少是第二大的板的多少倍
  fill-ratio:
    value: 0.9
    role: 撑满的字，墨迹宽度占板内宽的最小比例
checks:
  roles:
    wall: 封面那一面：海报、官网首屏、演示的封面和结尾页；内页和后台不标
    panel: 这一面里的每块大板
    main: 放大字的那块板，同时标 panel
    title: 撑满那块板的字；分两行撑时，两行各标一次
  rules:
    - kind: seams
      group: wall
      item: panel
      max: rule-width
    - kind: dominant
      group: wall
      item: panel
      main: main
      min: dominant-ratio
    - kind: fill
      text: title
      box: panel
      min: fill-ratio
---

# 两块大板

## 要点

- 封面（海报、官网首屏、演示的封面和结尾页）只有两块满宽的大板，上下相接，中间一条 `rule-width` 的黑线：一块放字，一块放东西和事实。放字的那块大一些，占四成半到六成高。两块板都出血到画布的边，外面不再套框。
- 放字的板里只有字。放东西的板里，东西靠一侧，事实和按钮收在另一侧，齐左或齐右排成一组。
- 内页、后台和表格是同一面墙拆成的格子：格与格共用一条线，不留缝，不各自带框。粗线（`rule-width`）分开不同的事，细线（`rule-fine`）分开同一件事里的几行。
- 几天、几类并排时，正在看的那一格放大、涂主色，其余等大、留白：一眼看得出现在在哪。
- 要人从好几件东西里挑时，排成一样大的格子，每格一件东西一个名字，底线对齐。

## 适用与边界

它不是卡片网格：板之间一留缝、各自带厚度，就成了一排卡片。也不是拼色墙：四五块不同颜色的板拼在一起，谁都在抢。板里的正文离黑线至少 16px，靠画布边的一侧留 `margin`。
