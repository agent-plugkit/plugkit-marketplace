---
id: titleblock-caliper-tabs
category: device
nature: rule
name: 图纸铭牌、切角分册耳标与游标卡尺
status: draft
scenes: [graphic, web, slides, diagram, data]
affinity: [datasheet-ledger]
conflicts: []
---

# 图纸铭牌、切角分册耳标与游标卡尺

## 要点

- **图纸铭牌栏（Title Block）**：规格书顶右以 1px 共边细分为多格铭牌，按等宽小字标注文档代号（`DOC`）、修订号（`REV`）、比例/状态与页码（`SHEET 1/1`），奠定 75% IC 工程规格书主骨架。
- **外缘坐标标尺与 45° 斜线剖面纹**：规格书外缘附 `ruler-band`（20px）坐标刻度带（`A / B / C / D` 与 `01 / 02 / 03`）；禁用控件、已结束区间、空态占位及架构图外部边界铺纯 CSS 45° 斜线剖面纹（`repeating-linear-gradient(-45deg, var(--color-hatch-line) 0 1px, transparent 1px var(--hatch-step))`）。
- **45° 切角阶梯分册耳标**：多视图切换与局部标签页做成贴在规格书顶沿的 45° 右上切角耳标（`01 // TELEMETRY`），当前激活耳标反色（`cell-focus`）或底边断开与下方图纸连为一体。
- **单行游标卡尺刻度轨与会计双细线 `═`**：配额、进度与时间区间用细密毫米刻度轨加单枚 `caliper` 三角游标指针表达；高密度账表的表头下沿与底部 `TOTALS` 汇总行上沿用 `rule-double`（3px `double`）会计双细线分隔，选中单元格/序号格使用高对比反色 `cell-focus`。
- **引脚编号架构方块（`P01–P12`）**：图解与拓扑节点按 IC 封装画成 0px 闭合规格块，左右两侧伸出带等宽引脚号（`P01`、`P02`）的短针脚接驳正交总线。
