---
id: serif-editorial
category: typography
nature: value
name: 编辑衬线
status: draft
scenes: [graphic, web, slides, data]
affinity: [editorial-serif]
conflicts: []
archetype: Tiempos Text
tokens:
  font-display:
    value: Source Serif 4
    role: 西文标题与展示字
  font-text:
    value: Source Serif 4
    role: 西文正文；导语与引文用斜体
  font-cjk:
    value: Noto Serif SC
    role: 中文全部层级
  font-voice:
    value: Zhuque Fangsong (technical preview)
    role: 中文的「另一种声音」：导语、引文、编者按、旁注、勘误、状态词、作者名，以及界面里伴着控件的说明句（出错说明、结果复述、计数、选项后的说明）；只用常规一个字重
  font-mono:
    value: IBM Plex Mono
    role: 日期、页码与元数据
  weight-display:
    value: 600
  weight-text:
    value: 400
  weight-strong:
    value: 600
  size-display:
    value: 104px
  size-headline:
    value: 52px
  size-title:
    value: 26px
  size-body:
    value: 19px
  size-meta:
    value: 13px
  leading-display:
    value: 1.0
  leading-display-cjk:
    value: 1.15
  leading-headline:
    value: 1.12
  leading-title:
    value: 1.3
  leading-body:
    value: 1.7
  tracking-display:
    value: "-0.015em"
  tracking-meta:
    value: "0.06em"
---

# 编辑衬线

## 要点

- 标题与正文都用衬线体，中文用宋体；层级靠字号、声音和留白，字重只有常规和半粗两档。
- 两种声音：正文是一种声音；伴着正文的文字（导语、引文、编者按、旁注、勘误、状态词、作者名，以及界面里伴着控件的说明句：出错说明、结果复述、计数、选项后的说明）是另一种。标签、篇名、按钮的字仍是正文的声音。西文用 `font-text` 的斜体；中文没有斜体，用 `font-voice` 的仿宋，不把宋体硬倾斜（设 `font-synthesis: none`）。仿宋只有常规一个字重，笔画细，比同级的宋体大 1px，最小用到 14px：正文级的仿宋是 `size-body` 加 1px，仿宋小字是 `size-meta` 加 1px、不小于 14px。
- 导语用 `size-title`：西文斜体，中文仿宋淡墨，行距取 `leading-body`。
- 正文字号比一般网页大一号（`size-body`），行距 1.7，适合长时间阅读。中西混排的正文段落用 `font-text`：栈里西文衬线在前，中文仍落到 `font-cjk` 的宋体；纯中文段落直接用 `font-cjk`。
- 日期、页码和数字用等宽，与衬线正文形成质感对比；栏目名是中文，用正文字体加约 0.4em 字距（见 device「栏目名」）。等宽字体只排西文、数字和符号；含中文或长破折号「—」的值改用正文字体，因为中文落进等宽字体不再等宽，「—」在等宽字体里只占一格，看起来像短横。

## 适用与边界

原型字体是 Tiempos Text（版权字体，这里换成 style.md「字体」一节列出的开源字体）。界面控件较多时，控件文字可以用系统无衬线回退，但页面的标题与正文保持衬线。

仿宋（朱雀仿宋）是技术预览版，常用字里有少数缺字，缺的字落到回退栈里的系统仿宋或宋体。仿宋加载失败、或一段文字里缺字太多时，这一段整段改用 `font-cjk` 宋体加淡墨，不让一句话里混两种字形；字号回到同级宋体的字号，不再加 1px。
