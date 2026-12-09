---
id: sumi-shu
category: color
nature: value
name: 墨与朱
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [japanese-ma]
conflicts: []
tokens:
  paper:
    value: "#F4F1EA"
    role: 和纸般的暖白底
  ink:
    value: "#1E1D1A"
    role: 墨色：正文与标题
  ink-muted:
    value: "#686660"
    role: 淡墨：注释、元数据、表头、常态的状态词；和纸一样暖，不另加暖
  accent:
    value: "#B83A2E"
    role: 朱色：每屏只用在一个小记号上：纸面的一枚印章、一个朱点或一处关键词；不标当前、选中和可点的东西
  on-accent:
    value: "#F4F1EA"
    role: 朱色印章上的反白字
interface:
  selected:
    ref: paper
    role: 选中不铺底色，靠复选格填成的墨色小方块表示
  overlay:
    value: "rgba(244, 241, 234, 0.88)"
    role: 弹层背后的遮罩：纸色 88%，把底下的页面盖淡，不压暗
  info:
    value: "#456793"
    role: 藍：「提示」这个状态词和行内说明；藍变体就是强调色
  success:
    value: "#3F7042"
    role: 松叶：做成了的结果词（已保存、已预约）
  warning:
    value: "#895B16"
    role: 黄土：「注意」这个状态词和逾期的天数
  error:
    ref: accent
    role: 朱：出错说明，字段下一行文字（朱笔即订正）；朱不标当前和选中，所以不会和出错混读；藍变体照样用朱
variants:
  shu:
    accent: "#B83A2E"
  ai:
    accent: "#2F4A7A"
    info:
      ref: accent
    error: "#B83A2E"
data:
  categorical: ["#74726D", "#1E1D1A", "#B83A2E", "#2F4A7A", "#0E470B", "#5D1649"]
  sequential: ["#DAD8D1", "#B4B1AC", "#898782", "#5A5854", "#2F2E2B"]
  diverging: ["#B83A2E", "#D6968C", "#E2DED6", "#898782", "#1E1D1A"]
  variants:
    ai:
      categorical: ["#74726D", "#1E1D1A", "#2F4A7A", "#8E7ECF", "#0E470B", "#5D1649"]
      sequential: ["#DAD8D1", "#B4B1AC", "#898782", "#5A5854", "#2F2E2B"]
      diverging: ["#2F4A7A", "#929EB2", "#E2DED6", "#898782", "#1E1D1A"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [accent, paper, body]
  - [on-accent, accent, body]
  - [paper, ink, body]
---

# 墨与朱

## 要点

- 纸与墨占据几乎全部画面；朱色每屏只用在一个小记号上，面积小而准确，像一枚印章或一处圈点。当前、选中、主操作这些界面记号都用墨，不用朱。
- 层次靠墨的浓淡（`ink` 与 `ink-muted`）建立，不引入第二种彩色；应用界面的状态色（藍、松叶、黄土与朱）只表达状态，不进版面。数据图的数据色板也是例外，只用在数据图上。
- 两个变体：朱色温暖、有节庆与手作感；藍（ai）更冷静，适合机构与学术内容。

## 适用与边界

适合安静、内省、手工与文化类内容。数据图先考虑只画一个序列：淡墨画数据，朱色只标被强调的一项。要靠颜色区分序列时，分类色依次是淡墨、墨、朱（藍变体是藍），简单的图只用这三类；两个序列时只用两种墨，朱色仍留给被强调的一项。应用界面的仪表盘再往后取藍（藍变体是藤紫：朱在藍变体里是出错色，不再借来作序列色）、常磐、葡萄，都是传统染色里的颜色，最多 6 类，超出就合并为「其他」或分面。顺序色是墨的浓淡，发散色一端是朱（藍），另一端是墨。
