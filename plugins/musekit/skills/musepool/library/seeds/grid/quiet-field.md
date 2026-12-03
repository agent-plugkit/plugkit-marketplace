---
id: quiet-field
category: grid
nature: rule
name: 安静处与连续的墙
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
    role: 照片上的字离画面边的距离，也是墙上各节的外边距，两处在同一条线上
  wall-veil:
    value: 0.88
    role: 墙面照片上压的那层 `paper` 的不透明度
checks:
  roles:
    photo: 照片上放了字的每个容器：海报整张、首屏、页顶照片带、带字的照片卡片
  rules:
    - kind: backdrop
      item: photo
      ceiling: photo-quiet
variants:
  dark:
    wall-veil: 0.91
---

# 安静处与连续的墙

## 要点

- 画面先是一张照片，字后放：在照片里找安静处（墙面、天空、地面、暗下去的一侧），标题和说明落在那里，离画面边 `margin`。字块只占画面一小块，四周留大片照片。
- 字块之间用线饰连起来：标题下一条短横，年份上方一条竖线，一两条顺着照片里建筑的线走的发丝线（弧形楼板、拱的边，没有弧时是收向光源的透视线），不穿过字。线是 `rule-width` 粗，颜色和照片上的字同色、半透明；不画框、不画底板。
- 照片上的字底下要暗：检查脚本按「机检」量每行字底下最亮的约 5% 像素，不亮于颜色 Seed 的 `photo-quiet`。不过线时先换裁切或把字移到更暗处；还不行就在放字的一侧轻压暗（从画面边起、到字块外侧消失的渐变），不铺满幅遮罩，不加底板。
- 网页首屏之后是一面连续的墙：一张有光的墙面照片固定在后面，压上 `wall-veil` 的 `paper`，首屏照片的底部渐隐进这面墙；后面各节都叠在墙上，不另铺底色块，节与节之间用一条发丝线和大段留白分开。
- 墙上的内容用 12 栏，外边距 `margin`。正文栏 6 栏，每行不超过 36 个汉字；统计、日程这类并列内容按栏等分，栏与栏之间用竖的发丝线分开，不用卡片。
- 照片卡片本身就是照片：图上只放一个名称和一行说明，按同样的安静处规则放字；卡片之间留 `gutter`，不加边框和投影。

## 适用与边界

找不到安静处的照片不放字：换裁切、换照片，或者把这栏字移到照片外的墙上。墙面照片缺失时墙就是 `paper` 的平底，节与节照样用发丝线分开。
