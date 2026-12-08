---
id: halftone-plate
category: texture
nature: rule
name: 网点与套印
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [mono-print]
conflicts: []
tools: [assets/halftone.js]
tokens:
  halftone-cell:
    value: 6px
    role: 网点格距：近看能看见网点，缩略图里主体仍可辨
  halftone-angle:
    value: 45deg
    role: 主印版的网屏角度
  halftone-angle-accent:
    value: 75deg
    role: 副印版的网屏角度；与主版相差 30°，避免龟纹
  ink-drift:
    value: 0.08
    role: 大面积墨色的浓淡起伏幅度，0.08 表示墨量在 ±8% 内起伏；可在 0.06–0.12 之间取值
  dry-break:
    value: 0.02
    role: 网点印版与剪影边缘缺失圆点的比例；可在 0.01–0.04 之间取值
  registration-offset:
    value: 4px
    role: 副印版相对主印版向右下的套印偏移，在 1080px 宽的画面上约相当于印刷品的 1–3mm
---

# 网点与套印

## 要点

- 图像转成单色网点：把明暗映射为固定格距（`halftone-cell`）上的圆点大小；主版网屏转 `halftone-angle`，副版转 `halftone-angle-accent`。副印版只渲染它被指定的那部分。
- 两版用正片叠底（multiply）合成在纸面上；叠印处自然变深。
- 质感只选内容需要的：大面积墨色有 `ink-drift` 的浓淡起伏，网点印版与剪影的边缘有 `dry-break` 的干笔断裂（规整的条、柱、格子不做，否则读成拼接缝），两块大印版之间有 `registration-offset` 的套印偏移（小字从不偏移）。标题、正文等 DOM 文字保持干净，不做断裂。
- 用网点印的字，数字和大写的字高至少约 20 个 `halftone-cell`（6px 格距时约 120px）；更小时字形会散（小数点丢失、细笔画断成点线），副印版改印实色，仍然正片叠底。网点字里细到只有几个格距的笔画（如破折号）压在照片暗部时，叠印色会吞掉它，这一笔下面的主版整块挖掉。
- 不带字的小块网点（选中标记、分段控件的网点条、提醒左端、浅网占位）用 CSS 画：两层 `radial-gradient` 圆点平铺，格距 `halftone-cell`，第二层错开半格，就是 45° 的网角；墨量靠圆点半径调：标记和网点条这类深网，半径约格距的 1/4（6px 格距时 1.5px），浅网占位约 1/8。照片、巨字和大面积仍用网点模块。
- 标题压在网点图上要挖空时，用 `Range.getClientRects()` 取标题每一行的矩形，外扩约 2 个格距，把这几块里的墨量压到 0.08 以下再画；幻灯片放映时按缩放比换算坐标。用 `file://` 打开时画布读不到本地照片的像素，照片要先转成 data URL。
- 网点用插件的网点模块画在画布上（网页上放画布的容器设 `overflow: hidden`：视口变化时画布在重画前会伸出容器），网页用 CSS 的 `mix-blend-mode: multiply` 叠在纸色上，海报按同样顺序合成后导出；不做纸张褶皱、做旧边框和桌面摆拍。

## 适用与边界

当代作品默认干净的纸面和受控的网点，只保留很少的瑕疵。黄纸、棕褐色调和做旧道具不属于这个方向。
