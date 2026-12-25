---
id: flat-cutout
category: imagery
nature: rule
name: 抠出来的真东西
status: draft
scenes: [graphic, web, slides]
affinity: [neo-brutalism]
conflicts: []
tools: [assets/cutout.mjs]
tokens:
  cut-rim:
    value: 8px
    role: 沿轮廓的黑边，按成品里的大小算
  cut-thick:
    value: 14px
    role: 往右下挤出的厚度，按成品里的大小算
---

# 抠出来的真东西

## 要点

- 东西来自内容：做手工的集市就放一把真的手工壶，修理站就放那台修好的收音机。它是照片，不是插画，也不是图标。
- 拍法统一：白底、硬闪光、边缘清楚、几乎没有影子，一次只拍一件，四周留够空。
- 抠下来，沿轮廓描一圈 `cut-rim` 的黑边，再往右下挤出 `cut-thick`，和键的厚度是同一个方向。用 `assets/cutout.mjs` 的 `--border` 和 `--thick` 一次做好；边和厚度跟着成品里的大小走，不在页面里放大缩小。
- 镂空的地方（壶把、椅子腿之间、提手里）也要抠穿，透出后面的板。抠完放到纯洋红底上放大看，漏抠和抠穿都藏不住。
- 同一件东西换一个角度，可以接着出现在下一页，前后是同一个故事。

## 适用与边界

没有真东西可拍、可抠时，就只放字：放字的板占满，另一块板只写事实。不用占位插画、emoji 和线形图标凑一个主角。照片要放大看细节时，才整张铺满一块板，不描边。
