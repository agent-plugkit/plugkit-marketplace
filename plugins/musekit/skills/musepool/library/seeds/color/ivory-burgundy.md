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
    role: 图注、署名、点线、表头和常态的状态词
  accent:
    value: "#8C1D18"
    role: 书签带、红笔的勾、打开的开关、主按钮，以及文章开头下沉的首字
  on-accent:
    value: "#FBF8F3"
    role: 主按钮上的字
interface:
  overlay:
    value: "rgba(251, 248, 243, 0.86)"
    role: 弹层背后的遮罩：纸色 86%，把底下的页面盖淡，像翻过去的上一页；书页没有暗色
  info:
    value: "#42699B"
    role: 提示：勘误里「提示」二字，以及行内说明
  success:
    value: "#347445"
    role: 完成：操作结果里的「已保存」
  warning:
    value: "#8A5F18"
    role: 注意：勘误里「注意」二字和快满的名额，靠措辞与出错区分
  error:
    value: "#C42C1E"
    role: 出错和冲突：字下的波浪线、脚注号、加粗的底线和仿宋说明。比酒红亮、偏正红，和强调色分开读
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

- 暖白纸面和近黑墨色承担全部阅读。强调色沉而深，同一屏里只有两种用处：告诉读者现在在哪（书签带），告诉读者这里可以动手（主按钮、打了勾的方格）。文章开头的首字下沉是第三处，一篇一次。除了这个首字，强调色不染字：酒红和 `error` 都是红，隔开一行就分不清，所以红色的字只留给出错和会移走、删掉东西的动作。
- 封面上，强调色从实物里来：船夫的毛衣、收音机的皮壳、一把伞。照片里有这个颜色，字就都用墨色，不再另外点红。一份作品里带这个颜色的实物只有一两样，其余照片按内容拍，不往每张图里塞一件红的。
- 出错另用 `error`，比酒红亮的正红，写成波浪线、脚注号和一句话，不做色块。

## 适用与边界

适合文学、文化机构、出版和研究报告。数据图沿用纸墨作底色和坐标轴，强调色给被讨论的那一项。要靠颜色区分序列时按顺序取数据色板的分类色：蓝、橙、青绿、梅紫、藤紫、橄榄；它们只在图里用。
