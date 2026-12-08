---
id: newsprint
category: color
nature: value
name: 报白与报红
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [broadsheet]
conflicts: []
tokens:
  paper:
    value: "#F4F4F2"
    role: 版面纸色：中性的新闻纸灰白，不是纯白，不做奶油和黄纸
  ink:
    value: "#141413"
    role: 标题、正文、栏线与横线
  ink-muted:
    value: "#555553"
    role: 引题、图注、报眉和署名
  accent:
    value: "#B8121B"
    role: 报红：每版只用一处，刊名或一个「要闻」标记
  on-accent:
    value: "#F4F4F2"
    role: 报红底上的反白字
interface:
  selected:
    value: "rgba(20, 20, 19, 0.06)"
    role: 选中行的淡底：选中靠框住它的 `rule-state` 框认出，淡底只是辅助，淡到状态色的字在上面仍过 4.5
  overlay:
    value: "rgba(244, 244, 242, 0.8)"
    role: 弹层背后的遮罩：纸色 80%，把底下的版面盖淡，报纸没有暗色
  info:
    value: "#3767A4"
    role: 行内说明和「提示」两个字：正文用墨；蓝变体就是报蓝
  success:
    value: "#2A733F"
    role: 完成的回执：快讯里「已保存」这类词
  warning:
    value: "#8B5D00"
    role: 快讯里的「注意」两个字，和逾期的天数
  error:
    ref: accent
    role: 出错和冲突：框线加粗换成这个颜色，下方一行说明，前面加「！」；状态词「！冲突」；红变体就是报红
variants:
  red:
    accent: "#B8121B"
  blue:
    accent: "#1D4A8A"
    info:
      ref: accent
    error: "#B13E3C"
data:
  categorical: ["#141413", "#B8121B", "#797977", "#1D4A8A", "#1A6737", "#7E54B1"]
  sequential: ["#D8D8D5", "#B2B2AF", "#898987", "#5E5E5C", "#2D2D2B"]
  diverging: ["#B8121B", "#DC8A84", "#E2E2DF", "#898987", "#141413"]
  variants:
    blue:
      categorical: ["#141413", "#1D4A8A", "#797977", "#D56A10", "#1A6737", "#7E54B1"]
      sequential: ["#D8D8D5", "#B2B2AF", "#898987", "#5E5E5C", "#2D2D2B"]
      diverging: ["#1D4A8A", "#8DA2C4", "#E2E2DF", "#898987", "#141413"]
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
- 纸色是中性的新闻纸灰白：不是纯白（和双色印版、新瑞士的白纸分开），也不偏暖；不做奶油色和黄纸、不做旧、不加纸纹。
- 状态和强调靠词和字重，不靠色块：反白（墨底纸字）只给栏目名这种分类，不标当前、选中和状态；状态色只染字和线（「注意」「已保存」「！冲突」、出错的框线），不铺底。
- 照片默认转灰度（见 imagery「新闻照片」），报红才显得出那一处。
- 遮罩是纸色 80%，不是墨色：弹层把底下的版面盖淡。
- 两个变体：报红用于活动、公告与社区内容；蓝（blue）更冷静，用于机构、研究和周报。

## 适用与边界

数据图像报上的图表框：纸墨为底。只有一个序列时用墨，报红只标被讨论的那一项。分类色依次是墨、报红（蓝变体是蓝）、淡墨，简单的图只用这三类；应用界面的仪表盘再往后取报纸彩版的蓝（蓝变体是橙：报红在蓝变体里和出错色太近）、绿、紫，最多 6 类，超出就合并成「其他」或分面。数据色板只用在数据图上。顺序色是墨的浓淡，发散色一端是报红（或蓝），另一端是墨。
