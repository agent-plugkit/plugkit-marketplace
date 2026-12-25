---
id: recessed-keycap
category: depth
nature: value
name: 一束左上光：窗是凹的，键是凸的
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [tactile-chassis]
conflicts: [frosted-glass, hard-shadow]
tools: [assets/chassis.js, assets/chassis.css]
tokens:
  key-rise:
    value: 9
    role: 键高出面板多少，写在 `data-rise`；大键 13，小键 5
  well-depth:
    value: 24
    role: 读数窗多深，写在 `data-depth`；主窗约 100，输入框 9
  metal-face:
    value: "linear-gradient(135deg, rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0) 45%, rgba(21, 24, 28, 0.08))"
    role: 光从左上铺过面板；`chassis.css` 用
  key-face:
    value: "linear-gradient(160deg, rgba(255, 255, 255, 0.34), rgba(255, 255, 255, 0) 52%, rgba(21, 24, 28, 0.05))"
    role: 光铺过键的顶面；`chassis.css` 用
  elevation-raised:
    value: "inset 0 1.5px 0.5px rgba(255, 255, 255, 0.92), inset 1.5px 0 0.5px rgba(255, 255, 255, 0.5), inset -1.5px -1.5px 1px rgba(21, 24, 28, 0.2), 0 0 0 2px rgba(21, 24, 28, 0.62), 3.5px 4.5px 5px 1px rgba(21, 24, 28, 0.36)"
    role: 凸起的键：左上的倒角亮，右下暗，四周一圈缝，影子落向右下
  key-dark-relief:
    value: "inset 0 1.5px 0.5px rgba(255, 255, 255, 0.3), inset 1.5px 0 0.5px rgba(255, 255, 255, 0.14), inset -1.5px -1.5px 1px rgba(0, 0, 0, 0.4), 0 0 0 2px rgba(21, 24, 28, 0.7), 3.5px 4.5px 5px 1px rgba(21, 24, 28, 0.38)"
    role: 深色和橙色的键
  key-down:
    value: "inset 0 1px 0.5px rgba(255, 255, 255, 0.55), inset -1px -1px 1px rgba(21, 24, 28, 0.16), 0 0 0 2px rgba(21, 24, 28, 0.62), 0.5px 1px 1.5px 1px rgba(21, 24, 28, 0.3)"
    role: 按着的、选中的键：低下去了，影子几乎没有
  well-inset:
    value: "inset 3.5px 4.5px 5px -1px rgba(21, 24, 28, 0.44), inset 0 1.5px 1px rgba(21, 24, 28, 0.4), inset 1px 0 1px rgba(21, 24, 28, 0.24), 0 0 0 1px rgba(21, 24, 28, 0.5), 0 2.5px 0 rgba(255, 255, 255, 0.75), 2px 0 0 rgba(255, 255, 255, 0.4)"
    role: 凹进去的窗和槽：左上的内壁在影子里，右下的边接住光，四周一圈细边让输入框的范围看得清
  engrave-lip:
    value: "0 1px 0 rgba(255, 255, 255, 0.5)"
    role: 刻进面板的字，下缘接住的一点光；只给面板上的字
  elevation-overlay:
    value: "inset 0 2px 0.5px rgba(255, 255, 255, 0.92), inset 2px 0 0.5px rgba(255, 255, 255, 0.5), inset -2px -2px 1px rgba(21, 24, 28, 0.2), 14px 20px 30px -4px rgba(12, 14, 17, 0.5)"
    role: 对话框、菜单：叠在上面的一块板
variants:
  light:
    key-rise: 9
  dark:
    metal-face: "linear-gradient(135deg, rgba(238, 241, 244, 0.04), rgba(238, 241, 244, 0) 45%, rgba(0, 0, 0, 0.2))"
    key-face: "linear-gradient(160deg, rgba(238, 241, 244, 0.1), rgba(238, 241, 244, 0) 52%, rgba(0, 0, 0, 0.1))"
    elevation-raised: "inset 0 1.5px 0.5px rgba(238, 241, 244, 0.26), inset 1.5px 0 0.5px rgba(238, 241, 244, 0.12), inset -1.5px -1.5px 1px rgba(0, 0, 0, 0.4), 0 0 0 2px rgba(0, 0, 0, 0.82), 3.5px 4.5px 6px 1px rgba(0, 0, 0, 0.55)"
    key-dark-relief: "inset 0 1.5px 0.5px rgba(255, 255, 255, 0.36), inset 1.5px 0 0.5px rgba(255, 255, 255, 0.16), inset -1.5px -1.5px 1px rgba(0, 0, 0, 0.4), 0 0 0 2px rgba(0, 0, 0, 0.82), 3.5px 4.5px 6px 1px rgba(0, 0, 0, 0.55)"
    key-down: "inset 0 1px 0.5px rgba(238, 241, 244, 0.14), inset -1px -1px 1px rgba(0, 0, 0, 0.3), 0 0 0 2px rgba(0, 0, 0, 0.82), 0.5px 1px 1.5px 1px rgba(0, 0, 0, 0.5)"
    well-inset: "inset 3.5px 4.5px 6px -1px rgba(0, 0, 0, 0.72), inset 0 1.5px 1px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(0, 0, 0, 0.6), 0 2.5px 0 rgba(238, 241, 244, 0.34), 2px 0 0 rgba(238, 241, 244, 0.18)"
    engrave-lip: "0 -1px 0 rgba(0, 0, 0, 0.7)"
    elevation-overlay: "inset 0 2px 0.5px rgba(238, 241, 244, 0.26), inset 2px 0 0.5px rgba(238, 241, 244, 0.12), inset -2px -2px 1px rgba(0, 0, 0, 0.4), 14px 20px 34px -4px rgba(0, 0, 0, 0.8)"
---

# 一束左上光：窗是凹的，键是凸的

## 要点

- 整页只有一束光，从左上来。每个零件都按真的高低画：朝着光的倒角亮，背着光的暗，影子一律落向右下，越高的影子越长、越软。方向不一致，立刻就假了。
- 深浅只有四档，一眼分得开：主窗约 100（看得见内壁），读数窗 9–24，装键的槽 9–14，键高 5–13，都从它所在的那一层算起。指针比键高，影子落在刻度上。
- 用 `assets/chassis.js` 画：在真的元素上写 `data-part`、`data-rise`、`data-depth`，工具按元素的位置画倒角、内壁、影子和喷砂的颗粒，字仍是真的字。凹窗的内壁随滚动露出来的一侧会变，这是认得出「凹」的关键。
- 同一份标记在没有 WebGL 时由 `assets/chassis.css` 画：几层实的内外影，加一道光的渐变。高低、按下、选中都在，只是没有内壁透视和颗粒。小工具、邮件、组件样张可以只用这一份。
- 海报、演示、样张用同一个工具画，截成图放进去，字和照片都在图里；要可选中的字，就把真的字叠在上面。
- 金属的颗粒要细，缩小后看不出来，放大才有；不画拉丝的横纹，也不画反光的弧。旋钮的圆面例外：它是车出来的，有同心的细纹和随光的亮面，一屏最多一个。
- **没有动作的东西不凸起，不装东西的地方不凹下**。一段说明、一个标题、一组数字直接刻在面板上。只有一个例外：代表一段数据的块（一队人占的时间、一个排上的名额）可以落在槽里，但沉在槽口以下，四周没有缝，也不会亮，一看就不是按键；能拖、能按的那一块才高出槽口。
- **按键的四种高低和明暗**：平常高着；手移上去更亮（`key-hover`）、影子长一点；按下去低到几乎和面板齐平；选中的停在低处、暗一档（`key-chosen`）。浅色深色方向一样，不能只靠字的粗细分。

## 适用与边界

图解、数据图要导出和缩小，不画高低，用 `well`、`tray`、`key` 的平色加一圈 `ink-muted` 的细边。导出 PDF 时不用带模糊的 CSS 影子，先画成图。
