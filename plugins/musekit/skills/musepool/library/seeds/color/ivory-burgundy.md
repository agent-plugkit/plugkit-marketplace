---
id: ivory-burgundy
category: color
nature: value
name: 象牙与酒红
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [editorial-serif, japanese-ma]
conflicts: []
tokens:
  paper:
    value: "#FBF8F3"
    role: 象牙色纸面
  ink:
    value: "#1B1916"
    role: 正文与标题
  ink-muted:
    value: "#65615C"
    role: 图注、署名、页眉页码
  accent:
    value: "#8C1D18"
    role: 编辑位置：刊名或站名、目录和筛选的当前项、首字下沉、引文标记、主按钮的字
  on-accent:
    value: "#FBF8F3"
    role: 强调色块上的文字
interface:
  overlay:
    value: "rgba(251, 248, 243, 0.86)"
    role: 弹层背后的遮罩：纸色 86%，把底下的页面盖淡，像压在上面的一张书签条；书页没有暗色
  info:
    value: "#42699B"
    role: 提示：勘误和旁注里开头的「提示」二字，以及行内说明
  success:
    value: "#347445"
    role: 完成：操作结果里的〔已保存〕
  warning:
    value: "#8A5F18"
    role: 注意：勘误和旁注里开头的「注意」二字，靠措辞与出错区分
  error:
    value: "#C42C1E"
    role: 出错和冲突：底线加粗并换成这个颜色，下方一行仿宋说明；状态词「冲突」。比酒红亮、偏正红，和强调色分开读
variants:
  burgundy:
    accent: "#8C1D18"
  forest:
    accent: "#22553D"
    error: "#AF4442"
data:
  categorical: ["#30609F", "#B8621C", "#0A846A", "#842A64", "#8B87D8", "#645500"]
  sequential: ["#D2DFF1", "#9BB5D8", "#658BBE", "#3262A1", "#083B77"]
  diverging: ["#1C4C8A", "#7E96B8", "#E8E2D8", "#B68A6D", "#823000"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [accent, paper, body]
  - [on-accent, accent, body]
  - [paper, ink, body]
---

# 象牙与酒红

## 要点

- 暖白纸面与近黑墨色承担全部阅读；强调色是一种深而沉的颜色，可以用在正文大小的文字上（栏目名、链接、首字下沉）。
- 强调色在一页里出现在几个固定的「编辑位置」上，而不是随意点缀：刊名或站名、目录和筛选的当前项、首字下沉、引文标记、主按钮的字。出错另用 `error`（比酒红亮的正红），不和强调色共用。
- 变体按内容选：文学、文化、艺术用酒红；自然、城市、研究用森林绿；两边都沾或拿不准时用酒红。

## 适用与边界

适合长篇阅读、出版、文化机构和研究报告。数据图沿用纸墨作为底色与坐标轴，强调色给被讨论的那一项。要靠颜色区分序列时按顺序取数据色板的分类色：蓝、橙、青绿、梅紫、藤紫、橄榄；它们只在图里，不计入强调色的编辑位置。
