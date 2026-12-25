---
id: plate-grotesk
category: typography
nature: value
name: 油墨圆头字
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [mono-print]
conflicts: []
tokens:
  font-display:
    value: WDXL Lubrifont SC
    role: 大标题：窄，笔画圆头，转角鼓起来，像油墨在纸上洇开；只用在 48px 以上的字
  font-number:
    value: Archivo
    role: 大数字、日期：窄体、粗
  font-text:
    value: Archivo
    role: 正文和界面里的西文、数字
  font-cjk:
    value: Noto Sans SC
    role: 大标题以外的中文
  weight-display:
    value: 400
    role: 滑油字只有一个字重，本身就粗
  weight-number:
    value: 800
  weight-text:
    value: 500
    role: 印在纸上的小字略粗一点才稳
  weight-strong:
    value: 700
  width-number:
    value: 66%
    role: 大数字的 font-stretch
  size-display:
    value: 340px
  size-headline:
    value: 56px
  size-title:
    value: 26px
  size-body:
    value: 18px
  size-meta:
    value: 16px
  leading-display:
    value: 1.0
  leading-headline:
    value: 1.0
  leading-title:
    value: 1.3
  leading-body:
    value: 1.6
  tracking-display:
    value: "0"
    role: 滑油字自带字距，不再收
  tracking-number:
    value: "-0.01em"
---

# 油墨圆头字

## 要点

- 三种字各做一件事：滑油字印大标题，窄而粗的数字写日期和数量，其余一律是正文字体。
- 滑油字的字宽约 0.73em，比黑体窄四分之一，同样宽的地方能放大一号。竖排、压扁、倾斜都不用，它的样子已经够了。
- 滑油字只写中文。数字和西文一律换成窄体的 `font-number`，夹在大标题里也换：它的「7」是一竖带个小帽，「2027」会读成「2021」。
- 滑油字只用在 48px 以上。小字里「入」「处」「市」这类字的写法偏老，读者要停一下；站名、栏目名、按钮都用正文字体。唯一的例外是后台左上角的站名，30px，字数少、天天见。
- 大数字是 `font-number`，`font-stretch` 取 `width-number`，字重 `weight-number`。Google Fonts 的地址要带 `wdth` 轴，窄体才生效。
- 正文只有两档粗细：`weight-text` 和 `weight-strong`。没有浅色字，主次靠字号和粗细分。

## 适用与边界

滑油字是 OFL 开源字体，简体常用字齐全。用到生僻的人名、地名先查有没有，缺一个字整行都会换字体，这时标题改用 Noto Sans SC 的 900。整行英文的标题用 Archivo 窄体。上下两行大字的行高取 1.02 以上，笔画之间要空出一个笔画的粗细。
