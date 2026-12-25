---
id: ma-tiers
category: spacing
nature: value
name: 间隔分档
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [japanese-ma]
conflicts: []
tokens:
  space-unit:
    value: 8px
  space-scale:
    value: [4, 8, 12, 16, 24, 40, 56, 80, 112, 160]
    role: 像素值；从 16 起后一档约是前一档的 1.4 到 1.7 倍
  space-beat:
    value: 12px
    role: 拍：没有分组的长列表每五行多出的一小段空
  space-pause:
    value: 24px
    role: 顿：同一面纸上组与组之间
  space-interval:
    value: 56px
    role: 间：两块内容之间，和字离折痕的距离一样
---

# 间隔分档

## 要点

- 距离只有几档，读者靠距离分组：
  - **贴**（4–8）：记号和字、上下两行说明。
  - **并**（12–16）：同一组里相邻的东西，例如空印格和它的词、一组输入框之间。
  - **顿**（`space-pause`）：组与组之间，例如表格的分组、一行里的几个控件。它比行距大得多，所以组与组之间不画线、不铺底色、不做标题栏。
  - **间**（`space-interval`）：两块内容之间，例如表格和右栏、标题和说明。它也是字离折痕、离纸边的距离，全篇一致。
- **拍**（`space-beat`）：没有分组的长列表每五行多出一小段空，读者能按五行一拍数下去；有分组时不用。短墨线超过十道时也是五道一拍。
- 真正的留白不在阶梯里：它是空出来的一整面纸（见 grid「折面网格」），不是把每个间隔都放大。

## 适用与边界

行与行贴着排，不为了「留白」把行拉高、把控件隔开，那只是稀。
