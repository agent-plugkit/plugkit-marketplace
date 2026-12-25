---
id: headline-tiers
category: technique
nature: rule
name: 标题撑满栏，越高越要紧
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [broadsheet]
conflicts: [scale-contrast]
tools: [assets/block-type.js]
tokens:
  ratio-adjacent:
    value: 1.8
    role: 相邻两等标题的最小字号比
  ratio-display:
    value: 5
    role: 头条和正文的最小字号比
  stretch-min:
    value: 0.72
    role: 字最多压到多扁
  stretch-max:
    value: 1.9
    role: 字最多拉到多长
checks:
  roles:
    lead: 头条
    masthead: 刊名
  rules:
    - kind: max-size
      item: masthead
      than: lead
---

# 标题撑满栏，越高越要紧

## 要点

- 标题的左右两头正好顶到栏的两边，一个字也不多、一点空也不剩。几个字的标题就宽，十几个字的标题就窄，这是报社排头条的老办法：拉长、压扁，直到齐栏。
- 事情有多大，看字有多高。头条最高；次要的占的栏少，字也矮，约是头条的一半；再次一等用 `size-title`，不撑满。同一等的标题一样高。一版只有一条头条。
- 用 `assets/block-type.js` 撑：给标题一个写明宽高的框，标题上写 `data-fill="0"` 和 `data-stretch`，它按墨迹量，宽靠字号、高靠拉伸，字仍然是真的字。拉伸收在 `stretch-min` 到 `stretch-max` 之间；它报 `data-short` 时改框的高矮，或者改标题的字数，不硬拉。固定画布把算好的样式写死在元素上；写死以后再看一遍成品图，没写进去的标题会掉成两行。
- 标题只排一行。放不下就写短：头条 4–12 个字，是一句有动词的话（「老摊主回来了」「3 人排到了来不了的日子」），不是名词短语。
- 标题之间不贴着放。头条下面空 `gutter` 左右，再接照片或说明。

## 适用与边界

标题只有两三个字时少占几栏，不把两个字拉满通栏。西文标题全大写也按这个办法撑。窄屏上头条仍是一行撑满，字小了就靠拉长补高；拉到头还不到屏宽的四分之一高（大约超过七个字），就在词界上断成两行，各撑一行。次要的标题字少、撑满会比头条还高时，字高守住，宽按字数收窄。小于 48px 的标题不拉伸，直接按字号排。
