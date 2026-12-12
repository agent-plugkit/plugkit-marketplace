---
id: field-light
category: color
nature: value
name: 光场色：墙、照片与一种光色
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [light-field]
conflicts: []
tokens:
  paper:
    value: "#F0EAE1"
    role: 墙色：压在墙面照片上的那层颜色，也是没有照片时的底色
  ink:
    value: "#2F2924"
    role: 墙上的正文、标题和发丝线
  ink-muted:
    value: "#62584D"
    role: 墙上的次要说明、表头和计数的短标签
  accent:
    value: "#7C5726"
    role: 照片里那道光的颜色，落在墙上：一个词、年份或数字、选中项、焦点；暖光时兼作待注意
  action:
    value: "#2F2924"
    role: 墙上主操作的实底；浅色是墨，深色是光色
  on-action:
    value: "#F7F2EA"
    role: 主操作实底上的文字
  on-photo:
    value: "#FFFFFF"
    role: 照片上的字：标题、导语、事实和导航
  glow:
    value: "#F7E8CB"
    role: 照片上那道光的颜色：照片上一个词或年份，以及照片上主操作的实底
  on-glow:
    value: "#2F2924"
    role: 照片上主操作实底上的文字
  photo-quiet:
    value: "#706C66"
    role: 照片上放字的安静处允许的最亮色调，只用来校验对比度
  wall-edge:
    value: "#DFDAD2"
    role: 墙面照片压过之后离墙色最远的色调（浅色最暗、深色最亮），只用来校验对比度
interface:
  surface:
    value: "#F7F2EA"
    role: 弹层、提醒条和回执的底：比墙亮一级的实色
  selected:
    value: "rgba(255, 252, 246, 0.82)"
    role: 选中行：墙上提亮一层，再加一条光色竖线
  hover:
    value: "rgba(255, 255, 255, 0.45)"
    role: 悬停行：墙上轻轻提亮
  overlay:
    value: "rgba(60, 48, 36, 0.32)"
    role: 弹层背后的遮罩：带一点墙的暖色，不压成黑
  focus:
    ref: accent
    role: 焦点：2px 光色描边，离控件 3px
  info:
    value: "#2F5F86"
    role: 信息说明与提示条：圆点或「i」加文字；冷光时就是光色
  success:
    value: "#3B6A35"
    role: 完成：圆点加文字，回执前的短横
  warning:
    ref: accent
    role: 待注意：圆点加文字；暖光时就是光色，冷光时是琥珀
  error:
    value: "#A3321F"
    role: 出错：字段底线换成 `rule-state` 宽的这个颜色，下方写说明
variants:
  warm:
    accent: "#7C5726"
  cool:
    paper: "#E8EAEA"
    ink: "#262A2E"
    ink-muted: "#565E66"
    accent: "#3D5F7E"
    action: "#262A2E"
    on-action: "#F3F5F5"
    glow: "#DCE7F0"
    on-glow: "#262A2E"
    wall-edge: "#D8DBDC"
    surface: "#F3F5F5"
    selected: "rgba(250, 253, 255, 0.82)"
    overlay: "rgba(36, 44, 52, 0.32)"
    info:
      ref: accent
    warning: "#845404"
    error: "#A62A2A"
  dark:
    paper: "#100E0C"
    ink: "#EEE6DA"
    ink-muted: "#A69A8A"
    accent: "#E2B87C"
    action: "#EDCB98"
    on-action: "#1A140E"
    on-photo: "#F3ECE2"
    glow: "#E8BF84"
    on-glow: "#1A140E"
    photo-quiet: "#625E58"
    wall-edge: "#201E1C"
    surface: "#1C1915"
    selected: "rgba(255, 236, 210, 0.11)"
    hover: "rgba(255, 240, 220, 0.07)"
    overlay: "rgba(0, 0, 0, 0.55)"
    info: "#8DB8E0"
    success: "#93C487"
    error: "#F08A7A"
  cool+dark:
    paper: "#0C0E10"
    ink: "#E3E7EB"
    ink-muted: "#96A0AA"
    accent: "#9DBBD9"
    action: "#B4CCE4"
    on-action: "#0C0E10"
    on-photo: "#E8ECF0"
    glow: "#A9C4E6"
    on-glow: "#0C0E10"
    wall-edge: "#1C1F22"
    surface: "#171A1D"
    selected: "rgba(220, 235, 255, 0.11)"
    hover: "rgba(220, 235, 255, 0.07)"
    info:
      ref: accent
    warning: "#E8B85E"
data:
  categorical: ["#7C5726", "#385D86", "#449053", "#907DA2", "#003B3C", "#5E1500"]
  sequential: ["#E3D3B8", "#CBB087", "#AE8D5C", "#8A6A3E", "#5C4528"]
  diverging: ["#2F5F86", "#91ABBF", "#E3DDD3", "#C2A272", "#7C5726"]
  variants:
    cool:
      categorical: ["#3D5F7E", "#6A3F00", "#577821", "#9D6F76", "#442279", "#003B3C"]
      sequential: ["#D2DAE0", "#A7B8C6", "#7A93A8", "#55728C", "#334E66"]
      diverging: ["#3D5F7E", "#8EA5B8", "#DEE1E2", "#BFA37A", "#7E5E22"]
    dark:
      categorical: ["#E2B87C", "#4381D2", "#7A8750", "#B08FAE", "#BED6FC", "#00BDFD"]
      sequential: ["#2E251B", "#54432D", "#806641", "#B08D5C", "#E5C08A"]
      diverging: ["#9DBBD9", "#5D7A96", "#2A2622", "#9A7A4E", "#E2B87C"]
    cool+dark:
      categorical: ["#9DBBD9", "#AD9A60", "#C55863", "#767EA4", "#FFC6A5", "#00F3E7"]
      sequential: ["#1E2631", "#33445A", "#4F6884", "#7593B4", "#A9C4E6"]
      diverging: ["#9DBBD9", "#5D7A96", "#24272B", "#9A7A4E", "#E2B87C"]
pairs:
  - [ink, paper, body]
  - [ink-muted, paper, body]
  - [accent, paper, body]
  - [ink, wall-edge, body]
  - [ink-muted, wall-edge, body]
  - [accent, wall-edge, body]
  - [success, wall-edge, body]
  - [warning, wall-edge, body]
  - [error, wall-edge, body]
  - [info, wall-edge, body]
  - [accent, selected, body]
  - [on-action, action, body]
  - [on-photo, photo-quiet, body]
  - [glow, photo-quiet, large]
  - [on-glow, glow, body]
---

# 光场色：墙、照片与一种光色

## 要点

- 颜色分两处用：照片上和墙上。照片上的字只用 `on-photo` 和 `glow`；墙上的字用 `ink`、`ink-muted` 和 `accent`。两处的字不混用：浅色外观里照片上是白字，墙上是深墨。
- 光色只有一种，取自照片里那道光：照片上用 `glow`，墙上用 `accent`（同一种光，墙上压深一档才读得清）。只给一个词、年份或数字、选中项、焦点和主操作；不铺色块，不做渐变。`warm` 用于晨光、灯光这类暖光，`cool` 用于阴天、北窗、月光这类冷光；照片往往在取风格之后才生成，所以写 Brief 时先定下空间和它的光，按光选变体，再把这种光写进生图提示词。同一页、同一组作品只用一个变体。
- 深浅是同一个空间的两个时刻：浅色是晨光里的墙，深色是黄昏或夜里的墙，光色跟着变暖变亮。网页不传 `--scheme` 时跟随系统。
- 照片上放字的地方要安静：每行字底下最亮的约 5% 像素不亮于 `photo-quiet`，`on-photo` 对它有 4.5:1，`glow` 只够大字。检查脚本按「机检」把字设成透明再截图量；亮了先换裁切、把字移到更暗处，再考虑在放字的一侧轻压暗，不铺满幅遮罩。
- 墙是一张有光的墙面照片压上一层 `paper`（压多少见网格 Seed 的 `wall-veil`）。墙面照片压过之后离墙色最远的色调是 `wall-edge`，墙上的字和状态色对它都有 4.5:1；`check` 只保证配对，墙面照片要自己量：把墙面照片按 `wall-veil` 压上 `paper`（在 sRGB 里混合），算每个像素的相对亮度，浅色外观第 0.5 百分位不低于 `wall-edge` 的相对亮度，深色外观第 99.5 百分位不高于它。
- 主操作在墙上用 `action` 实底：浅色外观是墨，深色外观是光色；在照片上用 `glow` 实底。一屏最多一个。
- 应用界面另有四种状态色：暖光时光色本身就是待注意（`warning` 指向 `accent`），冷光时光色本身就是信息（`info` 指向 `accent`），待注意改用琥珀。所以表格行里要人处理的状态用不是光色的那一种（暖光用 `info`，冷光用 `warning`），不和选中、焦点同色。状态都配圆点或符号加文字，不只靠颜色。
- 数据图另有数据色板，是例外，只用在数据图上：分类色的第一色就是光色，其余五色按可辨性取，用来区分序列，不进版面；顺序色从墙色走到光色最深处，发散色一端冷光、一端暖光，中点是墙色。

## 适用与边界

`warm` 和 `cool` 是按光选的两种色温，`light` 和 `dark` 是同一个空间的两个时刻，两条轴可以任意组合。照片里有两种互相竞争的光色（暖灯加蓝色霓虹）时，换照片或把次要的光压暗，不在版面上同时用两种光色。没有照片时墙就是 `paper` 的平底，颜色规则照旧。
