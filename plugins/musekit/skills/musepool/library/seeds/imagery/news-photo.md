---
id: news-photo
category: imagery
nature: rule
name: 印在新闻纸上的照片
status: draft
scenes: [graphic, web, slides]
affinity: [broadsheet]
conflicts: [halftone-photo, lit-space-photo]
tools: [assets/newsprint.mjs]
---

# 印在新闻纸上的照片

## 要点

- 一版一张照片，占大半个版面。它要能独自说明头条：头条说「老摊主回来了」，照片就是摊主抱着菜笑着走进来。人在做事、有表情、有动作，不是空场子、不是摆拍的合影。
- 照片是黑白的，印在这张纸上。用 `assets/newsprint.mjs` 印：细网点格距约 3.7px，凑近看得见点，退后是一张清楚的照片；页面里 `mix-blend-mode: multiply`，白的地方就是纸。
- 网点是背景里的事，脸要清楚。点粗到吃掉眼睛、嘴角，就换小一档或把 `--dots` 调低。
- 照片直角、不加框，左右裁到栏的两边，上下和旁边那一栏一样高。裁的时候先留人脸和手里的东西，主体放在版面需要的那一边。
- 印好的图不缩放。每一档版面宽度各印一张（`<picture>`），中间的宽度用 `object-fit: none` 裁两边。
- 正下方一行图注，见 device「报头与图注」。

## 适用与边界

照片里不能有读得出的招牌字和别人的商标。颜色本身就是信息的图（地图、作品、食物）保留彩色，不印网点。没有照片时，头条下面直接是事实和表格，不拿图标、色块、占位图来填。生成照片时，提示词写明：新闻照片、自然光、正在发生的一刻、没有文字；人物不取真实的人。
