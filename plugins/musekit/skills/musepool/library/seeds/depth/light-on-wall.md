---
id: light-on-wall
category: depth
nature: value
name: 墙、影子、影子上的一个洞
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [light-field]
conflicts: [hard-shadow, frosted-glass]
tools: [assets/light.js, assets/light-wall.jpg, assets/light-wall-plain.jpg, assets/light-leaf.jpg]
tokens:
  light-gain:
    value: 5.2
    role: 打在照片上的光有多强。给 `assets/light.js` 用
  light-leaf:
    value: 0.5
    role: 光里的树影有多深。给 `assets/light.js` 用
  light-spill:
    value: "0 0 110px 30px rgba(217, 222, 226, 0.82)"
    role: 不用工具、只用 CSS 画光时，旁边的影子被映亮的那一圈；颜色是 `shade-near`
  elevation-overlay:
    value: "0 40px 90px -30px rgba(29, 35, 39, 0.4)"
    role: 弹层下一道很淡、很大的影：光被挡住了
variants:
  warm:
    light-spill: "0 0 110px 30px rgba(224, 221, 216, 0.82)"
    elevation-overlay: "0 40px 90px -30px rgba(37, 34, 30, 0.4)"
  dark:
    light-gain: 3.4
    light-leaf: 0.8
    light-spill: "0 0 110px 30px rgba(53, 59, 67, 0.82)"
    elevation-overlay: "0 40px 90px -30px rgba(0, 0, 0, 0.8)"
  warm+dark:
    light-gain: 3.4
    light-leaf: 0.8
    light-spill: "0 0 110px 30px rgba(59, 49, 42, 0.82)"
    elevation-overlay: "0 40px 90px -30px rgba(0, 0, 0, 0.8)"
---

# 墙、影子、影子上的一个洞

## 要点

- 底下是一面照亮的混凝土墙，有细的木模纹；上面盖一层影子；光是影子上的一个洞。所以光里和影子里是同一面墙，纹理接得上。不是在灰底上放一块白色的形状。
- 光有四样，缺了就成了色块：**边是清楚的弧，近处利、远处化开一点；旁边的影子被映亮，越远越暗；光里有墙的纹理；疏疏几枝树影**。夜里和炉火的光本来就不亮，要让右上那一头更亮、往里慢慢暗下去，不然就是一块平涂的颜色；字排得密的界面除外，那里光要匀（`--light-bloom: 0`）。
- 用 `assets/light.js` 画：墙是 `light-wall.jpg`；很长的页面、有表格和很多行线的地方换 `light-wall-plain.jpg`（同一面墙，没有横缝，竖着重复也看不出接头），树影是 `light-leaf.jpg`。网页里它让光走起来；海报、演示、样张用同一个工具画一张静的，截成图放进去，字仍是真的字。
- 照片也由它打光：给一张没有直射光的照片，光照到哪，照片在哪里亮起来；光从墙上折到地面、地面映出光，都由工具算。
- **有要读的字的地方不落树影**，光的边也不压在字上。密的地方（表格、表单）把树影关掉。
- 叠起来的只有弹层：`surface` 的实底加 `elevation-overlay`。其余的都贴在墙上。

## 适用与边界

没有 WebGL2、没有脚本时，墙是 `paper` 平底，照到的那一处是 `sunlit`，内容和主次不变。图解、数据图要导出，底用 `paper`，光用 `sunlit` 的实色，不用纹理和模糊。
