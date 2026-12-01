---
id: newsprint
category: color
nature: value
name: 报白与报红
status: draft
scenes: [graphic, web, data]
affinity: [broadsheet]
conflicts: []
tokens:
  paper:
    value: "#F7F6F2"
    role: 版面纸色：冷白偏一点暖，不做黄纸
  ink:
    value: "#141413"
    role: 标题、正文、栏线与横线
  ink-muted:
    value: "#57544F"
    role: 引题、图注、报眉和署名
  accent:
    value: "#B8121B"
    role: 报红：每版只用一处，刊名或一个「要闻」标记
  on-accent:
    value: "#F7F6F2"
    role: 报红底上的反白字
interface:
  info:
    value: "#3767A4"
    role: 信息说明和简讯：栏头与图标用这个颜色，正文用墨；蓝变体就是报蓝
  success:
    value: "#2A733F"
    role: 完成的确认：短讯主题前的「✓」和栏头
  warning:
    value: "#8B5D00"
    role: 待注意的说明：一行文字，靠措辞和符号与出错区分
  error:
    ref: accent
    role: 出错说明：框线加粗并换成这个颜色，下方一行文字，前面加「！」；红变体就是报红
variants:
  red:
    accent: "#B8121B"
  blue:
    accent: "#1D4A8A"
    info:
      ref: accent
    error: "#B13E3C"
data:
  categorical: ["#141413", "#B8121B", "#7A7772", "#1D4A8A", "#1A6737", "#7E54B1"]
  sequential: ["#D9D7D1", "#B3B0A9", "#8A8781", "#5F5C57", "#2E2C29"]
  diverging: ["#B8121B", "#DC8A84", "#E4E1DA", "#8A8781", "#141413"]
  variants:
    blue:
      categorical: ["#141413", "#1D4A8A", "#7A7772", "#D56A10", "#1A6737", "#7E54B1"]
      sequential: ["#D9D7D1", "#B3B0A9", "#8A8781", "#5F5C57", "#2E2C29"]
      diverging: ["#1D4A8A", "#8DA2C4", "#E4E1DA", "#8A8781", "#141413"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [accent, paper, body]
  - [on-accent, accent, body]
  - [paper, ink, body]
---

# 报白与报红

## 要点

- 纸与墨承担全部结构：标题、正文、栏线、横线都是墨色，层次靠字号档位和淡墨（引题、图注、报眉）。
- 报红在整件作品里只用一处：刊名，或者一个「要闻」标记，二选一。标题、链接和按钮都用墨色，不用报红；出错说明和危险操作的按钮用 `error`（红变体就是报红），只在出错和确认删除时出现，不计入这一处。数据图里的数据色板也不计入，见适用与边界。
- 纸色是冷白偏一点暖，不做黄纸、不做旧、不加纸纹。
- 两个变体：报红用于活动、公告与社区内容；蓝（blue）更冷静，用于机构、研究和周报。

## 适用与边界

数据图像报上的图表框：纸墨为底。只有一个序列时用墨，报红只标被讨论的那一项。分类色依次是墨、报红（蓝变体是蓝）、淡墨，简单的图只用这三类；应用界面的仪表盘再往后取报纸彩版的蓝（蓝变体是橙：报红在蓝变体里和出错色太近）、绿、紫，最多 6 类，超出就合并成「其他」或分面。数据色板只用在数据图上。顺序色是墨的浓淡，发散色一端是报红（或蓝），另一端是墨。
