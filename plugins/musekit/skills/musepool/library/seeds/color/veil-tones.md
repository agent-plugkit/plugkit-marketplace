---
id: veil-tones
category: color
nature: value
name: 带照片色的纱与一种墨
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [veiled-frame]
conflicts: []
tokens:
  paper:
    value: "#E9EAE8"
    role: 没有照片时的底：长文段落、浏览器不支持模糊时纱退成的颜色；中性，颜色只来自照片
  ink:
    value: "#111111"
    role: 唯一的墨：巨字、标题、正文和操作都用它
  ink-muted:
    value: "#4A4B4A"
    role: 次要说明、表单标签、占位字；放在 paper、影像场上的纱，或实测够亮（不暗于 haze-floor）的那一段画框纱上
  accent:
    value: "#2A2A2A"
    role: 烟色厚纱：主按钮、选中的复选框、打开的开关，画成 84% 不透明的纱，透出一点底下的色；没有彩色强调
  on-accent:
    value: "#F4F4F3"
    role: 烟色厚纱上的字和勾
  veil:
    value: "rgba(255, 255, 255, 0.5)"
    role: 纱：配合 veil-filter 使用，透出底下照片的明暗和色相
  veil-strong:
    value: "rgba(255, 255, 255, 0.66)"
    role: 厚一层的纱：悬停、聚焦、当前项、弹层，以及控件纱的上端
  veil-edge:
    value: "rgba(255, 255, 255, 0.8)"
    role: 纱的发丝亮边：控件、弹层一圈，贴边的大纱只在朝向照片的那一侧
  glow:
    value: "#FFFFFF"
    role: 光：焦点外的一圈光、选中那一天的竖纱、加载时扫过的光、开关的旋钮；取照片里光的颜色，库里的默认是中性白光
  photo-light:
    value: "#C9D4D9"
    role: 只在组件样张里代替照片的亮处（化开的光、照片卡片的天）；作品里用真照片
  photo-deep:
    value: "#34443B"
    role: 只在组件样张里代替照片的暗处；作品里用真照片
  veil-floor:
    value: "#808080"
    role: 最暗的照片垫在纱下时的等效色，只用来校验对比度
  haze-floor:
    value: "#BDBDBB"
    role: 影像场上的纱在最坏情况下的等效色，只用来校验对比度；影像场压过 haze-wash 后不比约 6E6E6E 暗时成立
  haze-wash:
    value: "rgba(233, 234, 232, 0.45)"
    role: 压在化开的照片上的一层 paper
interface:
  rule:
    value: "rgba(255, 255, 255, 0.62)"
    role: 分行、分节的线是光，不是墨
  field-border:
    value: "rgba(17, 17, 17, 0.5)"
    role: 复选框、单选、开关的边和输入框的底线：浅底上靠它认出控件
  hover:
    value: "rgba(255, 255, 255, 0.24)"
    role: 悬停是一层更淡的光
  selected:
    value: "rgba(255, 255, 255, 0.6)"
    role: 选中行是一条更亮的纱带
  overlay:
    value: "rgba(17, 17, 17, 0.18)"
    role: 弹窗的遮罩：配合模糊和竖褶，像隔上一层纱，不压成黑
  focus:
    value: "#111111"
    role: 焦点的细描边，外面再加一圈光
  disabled:
    value: "rgba(17, 17, 17, 0.38)"
    role: 禁用的字和虚线边
  info:
    value: "#3F618B"
    role: 信息：行内说明的斜体 Note 和正文
  success:
    value: "#276A51"
    role: 完成：结果条和状态前的那粒光点
  warning:
    value: "#755C00"
    role: 待注意：提示和状态前的那粒光点
  error:
    value: "#9B424D"
    role: 出错：字段的边、说明文字和状态前的那粒光点
variants:
  bright:
    paper: "#E9EAE8"
  dusk:
    paper: "#1C1D1E"
    ink: "#F2F2F0"
    ink-muted: "#BDBEBC"
    accent: "#F2F2F0"
    on-accent: "#1C1D1E"
    veil: "rgba(255, 255, 255, 0.1)"
    veil-strong: "rgba(255, 255, 255, 0.18)"
    veil-edge: "rgba(255, 255, 255, 0.24)"
    glow: "#EDEEEE"
    photo-light: "#3A4249"
    photo-deep: "#0F1518"
    veil-floor: "#6B6C6D"
    haze-floor: "#464646"
    haze-wash: "rgba(28, 29, 30, 0.55)"
    rule: "rgba(255, 255, 255, 0.14)"
    field-border: "rgba(255, 255, 255, 0.5)"
    hover: "rgba(255, 255, 255, 0.06)"
    selected: "rgba(255, 255, 255, 0.14)"
    overlay: "rgba(0, 0, 0, 0.32)"
    focus: "#F2F2F0"
    disabled: "rgba(242, 242, 240, 0.38)"
    info: "#A7CDFE"
    success: "#95D8BA"
    warning: "#E4C87C"
    error: "#FFB8BC"
data:
  categorical: ["#4585B1", "#9D7A3E", "#346E50", "#763819", "#764E85", "#1C404A"]
  sequential: ["#C6D3DD", "#9BB1C2", "#7191A8", "#4B718C", "#29516D"]
  diverging: ["#2E5A78", "#62859E", "#D8D7D5", "#9D7665", "#764834"]
  variants:
    dusk:
      categorical: ["#6B90C1", "#E0C178", "#70B488", "#B6775E", "#CFA0CA", "#92DCE7"]
      sequential: ["#2A3741", "#41586A", "#5A7C95", "#7AA1BD", "#A2C6E2"]
      diverging: ["#8FBEE0", "#658BA7", "#333331", "#A57B68", "#DEAA93"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [ink, veil-floor, body]
  - [ink, haze-floor, body]
  - [ink-muted, haze-floor, body]
  - [on-accent, accent, body]
---

# 带照片色的纱与一种墨

## 要点

- 颜色只来自照片：纱是白的，透过 `veil-filter` 透出底下照片的明暗和色相；版面上只有一种墨，没有彩色强调。应用界面的四种状态另用低彩度的状态色，仍配光点和文字；数据图另用数据色板，也是例外，只用在图里。
- 纱分两种用法，同一组 token：
  - **画框里的纱**：压在清楚的照片上（海报、首屏、章节、照片卡片、应用界面页顶那一段竖纱）。最暗的照片垫在下面时，`ink` 对 `veil-floor` 仍有 4.5:1。`ink-muted` 只放在实测够亮的那一段：截图量纱的等效色，不暗于 `haze-floor` 才用，暗了改用 `ink`。
  - **影像场上的纱**：应用界面和长页面的底是同一张照片化开的光（重模糊）再压一层 `haze-wash`，控件、表格、竖纱都是这层光上的纱，字不直接落在影像场上。影像场最暗处不低于约 `#6E6E6E`（`dusk` 最亮处不高于约 `#404040`）时，纱的等效色不差于 `haze-floor`，`ink` 和 `ink-muted` 都够 4.5:1。制作时截图量一次影像场；超出时加厚 `haze-wash` 或换取化开的那一块，不换墨。
- 控件的纱从 `veil-strong` 渐变到更淡的 `veil`，一圈 `veil-edge`。复选框、单选、开关的边和输入框的底线用 `field-border`，浅底上靠它认出是控件（对影像场 3:1）。
- 主按钮、选中的复选框、打开的开关是 `accent` 的烟色厚纱（84% 不透明，透出一点底下的色），字和勾是 `on-accent`。`dusk` 里反过来是奶色厚纱、深色字。
- `glow` 是照片里光源的颜色，只给光：焦点外的一圈、选中那一天的竖纱、加载时扫过的光、开关的旋钮。它不是强调色，不铺按钮、不给字。值按照片取：晴天正午近白，阴天偏冷灰，灯光和晚霞偏暖。库里的默认是中性白光，不替照片选色温。
- 分行、分节的 `rule` 是半透明的白：线是光，不是墨。

## 适用与边界

`bright` 和 `dusk` 按照片选，不是跟随系统的浅色和深色：照片不会随系统设置变化，网页不跟随系统切换。`dusk` 的纱比暗处浅一点（白 0.1，滤镜压暗），透出夜色的色相；它跨到亮处（灯、亮窗）的那一段，近白的墨压不住，所以小字只放在纱压住暗处的那一段，跨过边界的那一段只留空或放巨字，`veil-floor` 按小字所在区的最亮处实测。照片整体又亮又杂、找不到能压纱的安静区时换一张照片，不靠加厚纱硬撑。数据图画在 `paper` 或影像场的纱上：数据色板按 `paper` 校验。
