---
id: sticker-label
category: device
nature: rule
name: 压缝贴片与箭头
status: draft
scenes: [graphic, web, slides]
affinity: [neo-brutalism]
conflicts: []
tokens:
  sticker-tilt:
    value: 6deg
    role: 压缝贴片的旋转角度；可在 4–8° 之间取值，同一版面统一，方向可以相反
checks:
  roles:
    sticker: 压在接缝上的贴片
  rules:
    - kind: covers
      item: sticker
      over: panel
      count: 2
      avoid: ink
---

# 压缝贴片与箭头

## 要点

- 每面墙（海报的一页、网页的每面墙）有一张贴片压在两块板的接缝上，海报最多两张：贴片同时盖住两块板，旋转 `sticker-tilt`，带 `rule-width` 边框、色块填充和硬阴影。它写的是最想让人记住的一件事，比如日期、「报名中」或「免费」。
- 贴片只压接缝和板的空白处，不盖住标题字形、正文和操作；在缩略图里也要看得出它是斜的。
- 贴片可以换一种外形：爆炸形（12–16 个尖角的星爆），只写一个短词或一个数（「免费」「5/2」）。它仍然压缝、仍然算那一张，不另加；边框用两层叠出来（墨色的外形，里面缩进 `rule-width` 的色块形），阴影用 `filter: drop-shadow` 的不模糊错位。字放在星爆内切圆里，不碰尖角。
- 分类、状态之类的小标签用同样的做法，但不旋转、不压缝，放在板内的角上：`rule-width` 黑边，色块填充，正文字体加粗。
- 粗线箭头、手绘感的圈和下划线用来指向一个关键信息，一个版面最多一处。
- 编号用 Archivo 900 的大号数字放在板的角上，像票据编号；数字配 `tabular-nums`，一列编号上下对齐。

## 适用与边界

贴片写的必须是真实状态（日期、名额、分类），不为热闹编造「火爆」「仅剩」之类的促销话术。贴片不压在墨底板上，贴片和它的阴影离墨底板至少 12px：墨色阴影在墨底上看不见，贴得太近也会显得没贴上去。窄屏上贴片缩小但保留旋转，整体留在视口内，不产生横向滚动。
