---
id: two-plate
category: color
nature: value
name: 两版透明墨
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [mono-print]
conflicts: []
tokens:
  paper:
    value: "#FAFAF7"
    role: 纸：不是墨，露出来的纸占一半以上
  ink:
    value: "#093D2C"
    role: 第三色：字版和物版叠出来的颜色，数值就是两版相乘；小字、数字、线、主按钮都用它
  plate:
    value: "#09806F"
    role: 字版：大标题、物件的细节、界面里打底的长条
  accent:
    value: "#FF7A66"
    role: 物版：那一件东西、盖上去的记号、要处理的那一块；它浅，不当文字色，也不单独画细线
  on-accent:
    value: "#093D2C"
    role: 物版实地上的字：就是第三色
interface:
  rule:
    ref: ink
    role: 分隔线：分组用实线，行与行之间用同色的点线
  field-border:
    ref: ink
    role: 控件的边
  hover:
    ref: paper
    role: 悬停不铺底色，靠行首的一条点和控件的错位说明
  selected:
    ref: paper
    role: 选中不铺底色，靠点线变实线、方框填满说明
  focus:
    ref: ink
    role: 焦点框
  overlay:
    ref: plate
    role: 弹层背后的遮罩：一层字版的网点，不是半透明的平色
  disabled:
    ref: plate
    role: 停用控件的字和点线框：没有浅字，换成字版的颜色，框换成点
  info:
    ref: plate
    role: 说明
  success:
    ref: ink
    role: 办成了：两版对上了，就是第三色
  warning:
    value: "#8A5A00"
    role: 快出问题、还没出
  error:
    value: "#B3261E"
    role: 出错字段的边和旁边的说明；危险按钮上的字
  info-surface:
    ref: paper
    role: 说明不垫底色
  success-surface:
    ref: paper
    role: 办成了用第三色的实地，不用浅底
  warning-surface:
    ref: paper
    role: 提醒不垫浅色，要垫就用物版的实地
  error-surface:
    ref: paper
    role: 出错的提示是纸底加出错色的框
variants:
  pine:
    ink: "#093D2C"
    plate: "#09806F"
    accent: "#FF7A66"
    on-accent: "#093D2C"
  leaf:
    ink: "#245617"
    plate: "#2468E0"
    accent: "#FFD21A"
    on-accent: "#245617"
  indigo:
    ink: "#263D8C"
    plate: "#2670C8"
    accent: "#FF8CB2"
    on-accent: "#263D8C"
  wine:
    ink: "#702E28"
    plate: "#CF3A2A"
    accent: "#8ACBF2"
    on-accent: "#702E28"
    info: "#306BB4"
    error:
      ref: plate
data:
  categorical: ["#09806F", "#093D2C", "#C84B15", "#36113E", "#873599", "#4483EB"]
  sequential: ["#CAE2DC", "#8EC3BA", "#4CA295", "#09806F", "#093D2C"]
  diverging: ["#09806F", "#82BDB3", "#E9E7E3", "#E1A286", "#C84B15"]
  variants:
    leaf:
      categorical: ["#2468E0", "#245617", "#998700", "#381B10", "#B74898", "#3B2F9D"]
      sequential: ["#CFDDF2", "#9AB8ED", "#6091E6", "#2468E0", "#245617"]
      diverging: ["#2468E0", "#8FB1EC", "#E9E7E3", "#CAC07C", "#998700"]
    indigo:
      categorical: ["#2670C8", "#263D8C", "#A54769", "#440922", "#7C9128", "#135600"]
      sequential: ["#D0DEEE", "#9BBCE2", "#6197D5", "#2670C8", "#263D8C"]
      diverging: ["#2670C8", "#90B5E0", "#E9E7E3", "#D0A0B0", "#A54769"]
    wine:
      categorical: ["#CF3A2A", "#702E28", "#6B8BA2", "#2A2403", "#873599", "#280D80"]
      sequential: ["#F1D4CE", "#E7A49B", "#DB7063", "#CF3A2A", "#702E28"]
      diverging: ["#CF3A2A", "#E49A90", "#E9E7E3", "#B2C2CC", "#6B8BA2"]
pairs:
  - [ink, paper, body]
  - [ink, accent, body]
  - [paper, ink, body]
  - [plate, paper, body]
  - [paper, plate, body]
  - [on-accent, accent, body]
---

# 两版透明墨

## 要点

- 只有两种墨，都浅、都透明：字版印字，物版印东西。两版叠到一起，用正片叠底（`mix-blend-mode: multiply`）出第三色。第三色不是另调的，`ink` 的数值就是 `plate` 乘 `accent`；换墨时三个值一起换，保证叠出来的和写下来的是同一个颜色。
- 小字、数字、线和主按钮都用第三色。它是画面里最深的颜色，不用再加黑。字版只给大字，物版不写字。
- 没有浅色。要变浅，只能让点变小：不调浅、不用半透明、不加渐变色。图里、界面里凡是「淡一点」的地方都是网点。
- 一处颜色只有一个来历：字版是本来就有的，物版是盖上去的，叠出来的是定下来的。界面里照这个意思用：能来的日子印字版，排了班盖物版，两版叠上就是排好了，还等人确认的盖网点，物版单独露出来就是没对上，还缺的空着、用点线框出来。

## 适用与边界

变体是四组墨，每组都按「叠出来看得见，又够深」挑过：第三色对纸 8:1 以上，对物版 4.5:1 以上。自己配墨时先算这两个数；两种墨都深，叠出来就近黑，看不出叠过。红蓝那组（wine）的字版就是出错色，状态多的后台不选它。

状态不靠颜色一个人说：旁边总有一个词。物版对纸的对比只有 1.4–2.4，它单独露出来的地方要够大（16px 见方以上），并且写上字。

数据图先用两版墨和第三色，再不够就让它们各出一种网点，这样有六种样子；多少、高低用点的大小画。确实要六种实色，或者热力图这样一格一个色阶时，才用数据色板：前三色来自两版墨，后三色和各档深浅是补的，只用在图里，不带回版面。
