---
id: datasheet-ledger
kind: template
name: 规格图册
name_en: Datasheet Ledger
family: datasheet-ledger
status: verified
source: library
scenes: [graphic, web, slides, diagram, data]
mood: [工程, 规格, 账册, 高密度, 理性, 秩序, 工作台, 架构, datasheet, ledger, schematic, blueprint, telemetry, tech, saas, dashboard]
seeds:
  color: vellum-oscilloscope
  typography: datasheet-mono-grotesk
  grid: shared-border-sheet
  spacing: instrument-4
  shape: shared-datasheet-rules
  device: titleblock-caliper-tabs
  iconography: lucide-line
variants:
  default: light
  options: [light, dark]
  notes:
    light: 默认：工程硫酸描图纸底、1px 深炭共边规格框与示波青绿主信号
    dark: 磷光遥测暗场、暗灰青规格线、示波青绿与雾白反色焦点格；网页默认跟随系统深浅切换，遥测终端或暗场技术演示显式指定
overrides:
  graphic:
    canvas-width: 1080px
    canvas-height: 1440px
    margin: 48px
    gutter: 16px
    size-display: 112px
    size-figure: 80px
    size-headline: 42px
    size-title: 24px
    size-body: 19px
    size-label: 15px
    size-meta: 14px
    panel-padding: 24px
    control-height: 44px
    row-height: 38px
  slides:
    canvas-width: 1920px
    canvas-height: 1080px
    margin: 64px
    gutter: 24px
    size-display: 104px
    size-figure: 136px
    size-headline: 52px
    size-title: 36px
    size-body: 28px
    size-label: 22px
    size-meta: 20px
    size-ui: 26px
    size-ui-label: 22px
    panel-padding: 32px
    control-height: 52px
    row-height: 56px
  diagram:
    panel-padding: 16px
  data:
    panel-padding: 16px
  web:
    breakpoints:
      tablet:
        max-width: 1100px
        margin: 32px
        gutter: 16px
        size-display: 60px
      mobile:
        max-width: 767px
        columns: 4
        margin: 16px
        gutter: 12px
        size-display: 40px
        size-figure: 36px
        size-headline: 24px
        size-title: 18px
exemplars: []
---

# 规格图册

## 精神

以 1px 共边闭合的 IC 工程规格书（0px 锐利直角、零投影、外缘坐标标尺、右上角多格图纸铭牌栏、45° 斜线剖面隔离纹）为主骨架（75%），融合勘测与复式账册的点睛装置（25%）——45° 切角阶梯分册耳标、单行游标卡尺刻度轨、3px 会计双细线 `═` 表头/汇总分隔与高对比反色焦点格。让高密度 SaaS 工作台、研发遥测控制台与芯片级系统架构图共属同一套精密图纸语言，不飘浮一张公版圆角卡片。

身份写在原则里，形式可以变：

| 不变的原则 | 默认形式 | 可变的形式 |
| --- | --- | --- |
| 0px 锐利直角、零软阴影、1px 共边闭合封套（`cell-gap: 0px`） | 硫酸描图纸 + 1px 深炭共边规格框 | 深色切为磷光遥测暗场 + 暗灰青规格线 |
| 图纸坐标骨架：外缘 `A–E / 01–04` 刻度带 + 右上多格图纸铭牌栏（Title Block） | 20px 坐标尺带 + 多格 `DOC / REV / SHEET` 铭牌 | 窄屏将坐标尺简化为单行顶尺，铭牌折叠为两格 |
| 结构纹理与双线层级：45° 斜线剖面纹标示停用/空档，3px 双细线 `═` 分隔表头与汇总 | 6px 步距 45° 斜线纹 + `rule-double`（3px `double`） | 图解里斜线纹标示外部隔离域，双细线标示总线汇合边界 |
| 账册导航与焦点装置：45° 切角分册耳标、游标卡尺指针与高对比反色焦点格 | 8px 切角耳标 + 示波青绿主信号 + 赤陶/琥珀单指针 | 反色焦点格在浅色为墨底白字、深色为雾白底黑字 |
| 等宽坐标配技术无衬线：编号引脚用 Space Mono，正文账表用 IBM Plex Sans + Noto Sans SC | 数字全部 `tabular-nums`，表内右对齐或定宽居中 | 平面与演示按画布放大字号阶梯 |

去掉颜色和阴影后靠什么认出：外缘带 `A–E / 01–04` 坐标刻度与多格图纸铭牌栏的 1px 共边 0px 闭合线框、贴在封套顶沿的 45° 右上切角阶梯分册耳标、表头与汇总行处的 3px 会计双细线 `═`、禁用槽与未分配空档里的 45° 斜线剖面纹、细密毫米刻度的单行游标卡尺轨，以及黑白反色的选中焦点格。

## 文法

- **网格**：全页由 1px 闭合规格封套统摄，外缘附 `ruler-band`（20px）坐标标尺带，封套内相邻区块严格共边（`cell-gap: 0px`），靠边框折叠共用一条 `grid-border` 线。顶行右侧固定为多格图纸铭牌栏，下方按 8 + 4 或 7 + 5 排布左侧主账表/参数矩阵与右侧引脚架构图或指标游标区。
- **对齐**：所有区块四边严格对齐 1px 共边格线；账表文字齐左、等宽数字与配额右对齐（或定宽居中）；铭牌栏每格左上放 `size-meta` 字段名、下方放等宽值。
- **层级**：零圆角、零投影前提下，靠三档线型（1px `cell-rule` 内部格线 / 1px `grid-border` 主封套线 / 3px `rule-double` 会计双细线）、`cell-focus` 高对比反色格以及 400/600/700 字重阶梯拉开密度层级。
- **留白**：留白只存在于规格书外框封套四周（`margin` 48px）与单元格内部内距（`panel-padding` 16px），格与格之间不留松散缝隙，确保首屏高信息密度。
- **色彩**：浅色为工程硫酸描图纸 `paper` + 铭牌标尺底 `surface` + 深炭共边线 `grid-border`；深色为磷光遥测暗场 `paper` + 暗灰青规格线 `grid-border`。主信号与达标状态取实验室示波青绿 `accent`；游标色 `caliper`（赤陶 / 琥珀）极度克制，只给游标卡尺指针与关键阈值刻线。数据色板是明确例外，仅用于数据图。
- **装置**：多格图纸铭牌栏（Title Block）、外缘坐标标尺（`A–E / 01–04`）、45° 斜线剖面隔离纹、45° 切角阶梯分册耳标（`01 // ...`）、单行游标卡尺刻度轨、3px 会计双细线 `═`、高对比反色焦点格（`cell-focus`）与 `P01–P12` 引脚架构方框。
- **图像**：优先放高对比技术示意、IC 封装引脚图、示波曲线或清晰界面截图，嵌进 1px 闭合图纸格并加坐标编号；空缺时铺 45° 斜线剖面纹加 `NO DATA` 注记，不画装饰插画。
- **状态**：选中与激活优先用高对比反色焦点格（`cell-focus` + `on-focus`）或 `selected` 示波淡底配左侧 2px 实线；悬停铺 `hover` 淡底或切出内双框；焦点用 `rule-state`（2px）高对比外/内实线框；禁用态一律铺 45° 斜线剖面纹（`hatch-line`）加 `disabled` 字；状态色（`info`、`success`、`warning`、`error`）用 0px 直角规格印记（左侧 2px 状态条 + 1px 边框 + 等宽状态码与中文词）表达，不单靠颜色区分。

## 组件

官网与应用工作台共用同一套共边规格组件。应用工作台采用高密度规格档（正文与账表 `size-ui` 14px，铭牌、按钮、耳标与表头 `size-ui-label` 12px，坐标与引脚 `size-meta` 12px，控件高 `control-height` 32px，行高 `row-height` 32px）。全组件严格 0px 直角、零投影。

- **按钮**：0px 直角共边规格触发格，高 `control-height`，字 `size-ui-label` `weight-strong`。主按钮为 `accent` 示波青绿实底、`on-accent` 字，左端以 1px 竖线隔出一格等宽序号（如 `01`），悬停换 `accent-hover`；次按钮为 `paper` 底、`grid-border` 1px 闭合框，右上角附微型斜角定位符，悬停铺 `hover`；危险按钮左侧加粗 `rule-state`（2px）`error` 竖条、文字与边线用 `error`。焦点为离边框 2px 的 `rule-state` 实线外框；禁用按钮填 45° 斜线剖面纹（`hatch-line`），文字退为 `disabled`。
- **输入框**：1px 共边规格参数登记格（`field` 底、`field-border` 1px 闭合框），顶沿或左端以 1px `cell-rule` 隔出参数标签与等宽坐标码（如 `F-01`），下方排输入值，下拉格右端设独立 1px 共边箭头格（`▾`）。聚焦时坐标码格反色为 `cell-focus` / `on-focus` 并贴边画 `rule-state` 焦点框；出错时边框换 `error`，附加 `[ERR]` 规格码与一行 `error` 恢复说明；禁用格整格铺 45° 斜线剖面纹，文字用 `disabled`。
- **选择控件**：复选框为 16px 0px 直角方格（`field-border` 1px 边），选中时反色填 `cell-focus` 或 `accent` 并居中画精密十字叉/勾，禁用时铺 45° 斜线剖面纹；单选为 16px 直角瞄准框，选中时中心填实心方块核；开关不做圆角药丸，做成 1px 共边两格二进制寄存器（`[ 0 | 1 ]`），激活格高对比反色（`cell-focus` / `accent`）。焦点画 `rule-state` 外框。
- **分段控件与标签页**：分段控件是一条 1px 共边闭合的规格格条（格间 1px 共享竖线），每格带等宽计数，选中格直接反色为 `cell-focus` / `on-focus`，悬停铺 `hover`。局部标签页采用 45° 右上切角阶梯分册耳标（`chamfer-size` 8px，`01 // 05.02`），贴在 1px 水平基线上；当前激活耳标填 `cell-focus` 反色或与下方图纸打通，焦点画 `rule-state` 外框。
- **导航**：规格书顶部整宽封套头，由左侧 45° 切角分册耳标导航组与右侧多格「图纸铭牌栏（Title Block：`DOC` / `REV` / `SHEET`）」共边拼接而成。当前分册耳标高对比反色（`cell-focus`）并带示波青绿底线，悬停铺 `hover`，通知计数嵌在独立 1px 方框内。
- **表格行**：1px 共边闭合工程账表，左首增设等宽行坐标列（`01`、`02`、`03`、`04`），内部列间用 1px `cell-rule` 完整分格。表头下沿与底部 `TOTALS` 汇总行上沿各画一条 **3px 会计双细线 `═`**（`rule-double` `double` `grid-border`），一眼拉开密度层级。未分配槽位（`—`）整格铺 45° 斜线剖面纹，让已排班与空档如 IC 引脚矩阵般清晰；悬停行铺 `hover`，选中行行坐标格反色为 `cell-focus` 且整行铺 `selected` 示波淡底。
- **徽标与状态标签**：0px 直角规格印记（1px 边框 + 左侧 `rule-state` 状态实条 + 等宽状态码与中文词：`[OK] 已确认`、`[WAIT] 待确认`、`[ERR] 冲突`），常态不铺重色；配额与计数用一条单行 **游标卡尺刻度轨**（细密垂直毫米刻线 + `caliper` 游标三角指针 + 等宽读数 `5/6`、`剩 1 个名额`）表达。
- **提示**：1px 共边工程公差/修订通知条，左端独立一格等宽状态码（`WARN // 01`）配 `rule-double` 双竖线或状态实条，中间写 `ink` 正文，右端共边接一格可点操作格（`去调整 →`）；行内说明为单行 `size-meta` `ink-muted` 带 `[INFO]` 坐标前缀。
- **弹层**：对话框是一张 0px 直角、零投影、1px 实线封套的「规格修订单」（`paper` 底 + `grid-border` 外框），顶沿配迷你图纸铭牌抬头（`FORM-04` + 标题 + 1px 共边 `[×]` 关闭格）并用 3px 双细线 `═` 与表单区隔开，背后压 `overlay` 遮罩；抽屉为贴右停靠的 0px 共边检视单，内部以 1px `cell-rule` 分行排布键值对。
- **面板与卡片**：1px 共边无缝拼接的多格遥测规格矩阵（`cell-gap: 0px`，绝不拆成带间距的圆角小卡），每格顶部为 `surface` 铭牌条（`SPEC-A // 05.02`），中部为 `size-figure` 大号等宽读数（`已排 5 / 6`），底部横跨一条带 `caliper` 游标指针的单行游标卡尺刻度轨。
- **加载与空状态**：共边双格排布。加载格画成带等宽进度刻度的示波/游标标尺条加一行规格状态语（`正在载入名单`）；空状态格内部嵌一块 45° 斜线剖面隔离区，居中标出等宽 `NULL // 00` 印记、说明文字（`没有符合条件的志愿者`）与 1px 共边操作按钮（`清除筛选`）。
- **操作结果**：账册审计日志行，顶沿以 3px 会计双细线 `═` 收口，每行按 1px 共边切分为左端状态码格（`[PASS]` 用 `success`、`[FAIL]` 用 `error`）、中间审计结论格与右端等宽时间戳格，完全落在规格表体系内，不漂浮气泡。

## 场景适配

### graphic

单页平面（工程发布海报、技术峰会主视觉、架构规格卡），覆盖值按 1080 × 1440px 竖版画布给出。

- 整张海报被 1px 闭合坐标封套包住（外边距 48px，四边附 `A–E / 01–06` 坐标刻度带），右上角固定为多格图纸铭牌栏，顶沿可贴 1–2 枚 45° 切角分册耳标写主题分类。
- 画面主格排大号丝印主标题（`muse.py fit` 按字数推导，跨 8–12 栏，`weight-display` 700），下方用 3px 双细线 `═` 隔出共边参数矩阵与一块带 `P01–P12` 引脚号的主示意格或大号数字格（`size-figure`）。
- 留空或次要隔离格铺 45° 斜线剖面纹，全图只用一处游标色 `caliper` 指针与示波青绿主信号，零圆角、零阴影。

### web

技术文档站、研发工具官网、高密度 SaaS 工作台与数据遥测控制台。参照视口 1440 × 900px，默认跟随系统深浅色在硫酸描图纸（`light`）与磷光遥测暗场（`dark`）间自动切换。

- 外壳：整页收进带外边距（48px）的 1px 共边规格封套，顶部左为 45° 切角分册耳标导航、右为多格图纸铭牌栏（Title Block）。
- 首屏：左 7–8 栏放主标题、规格摘要、一条游标卡尺指标条与共边主/次按钮；右 4–5 栏共边拼接一块 `P01–P12` 系统引脚架构示意或实时参数表。不做漂浮渐变 hero。
- 章节：每章是一段完整共边规格表或分册区，章节边界以 3px 会计双细线 `═` 切分，不靠大量圆角卡片堆叠。
- 响应式：平板（1100px 以下）外边距 32px，右栏下移并继续 1px 共边衔接；手机（767px 以下）退为 4 栏单列共边封套，坐标尺简化为顶部单行刻度，触控操作格不低于 40px，输入框字号不小于 16px。
- **应用界面**：高密度 SaaS 工作台、日志遥测台与财务/排班账表弃用营销首屏，外边距收紧至 24–32px，全宽铺开 1px 共边图纸封套。顶部紧贴 45° 切角多视图分册耳标与精简图纸铭牌；下方用 3px 双细线 `═` 依次衔接单行游标卡尺时间/区间筛选轨、共边批量操作条与带行坐标（`01–N`）、45° 斜线空档和底部 `TOTALS` 双线汇总的高密度主账表；右侧可共边挂接引脚拓扑或详情检视单。全部控件严格遵循 `## 组件` 密档（`size-ui` 14px、`size-ui-label` 12px、`control-height` 32px、`row-height` 32px）。

### slides

演示文稿（1920 × 1080），按会场环境显式取 `light`（技术白皮书汇报）或 `dark`（暗场架构评审 / 发布会）。

- 每页自带 1px 闭合坐标封套（外边距 64px，四边轻量坐标刻度）与右下/右上紧凑图纸铭牌栏（标示页码 `03/12` 与议题代号）。
- 封面与章节页：顶部贴 45° 切角章节耳标，主格排 `size-display` 粗体主标题，下方用 3px 双细线 `═` 隔出讲者、日期与议程参数格。
- 要点页：共边编号表格（左列等宽 `01–05`，右列 `size-body` 论点），不画圆点列表或独立卡片。
- 数字页：3px 双细线顶底封口的共边大数字栏（`size-figure` 136px），底部各配一条带 `caliper` 指针的游标刻度轨。
- 对比与表格页：标准 3px 双细线表头/汇总账表，缺失或不支持项铺 45° 斜线剖面纹，推荐方案列用反色格标出表头。
- 引文与结尾页：引文占大格配坐标来源格；结尾页以图纸签核铭牌（Title Block）收尾，列出行动项与联系坐标。

### diagram

系统架构图、IC 数据总线图、协议时序图与状态机图解。

- 整张图画在带外缘 `A–E / 01–04` 坐标标尺与右上图纸铭牌栏的 1px 共边封套内；外部分区或不可信/隔离边界铺 45° 斜线剖面纹（`hatch-line`）并配直角分区抬头（`ZONE-B // EXTERNAL`）。
- 节点严格 0px 直角，按 IC 封装四档逐级加重：L0 为虚线规格框；L1 为 `paper` 底 + 1px `grid-border`；L2 为 `surface` 底 + 顶部 3px 双细线标题栏；L3 为核心主控模块，取反色 `cell-focus`（`on-focus` 字）或 `accent` 实底加粗框。
- 关键架构模块左右两侧标注等宽引脚编号（`P01`、`P02`…`P12`），连线采用严格正交折线从引脚引出；主总线用 `rule-state`（2px）示波青绿实线配实心箭头（`"arrowHead": "solid"`），常规控制线用 1px `ink` 实线，异步/异常回路用虚线（`"dash": "4 4"`），关键阈值或告警链路可用单条 `caliper` 线。连线标签放进 0px 1px 共边微型坐标框内。

### data

工程测试曲线、财务/遥测报表图表与学术出版结果图，使用 `vellum-oscilloscope` 的 6 色数据色板（`light` / `dark` 各自对应）。

- 默认配图带 1px 闭合规格外框、左上等宽图号与图题（`FIG.01` + `size-headline`）、右上简化铭牌（口径/单位），图区内部用极细 1px `cell-rule` 正交标尺网格与底沿 3px 双细线基线；期刊去框要求下保留直角坐标系、游标阈值线与等宽数字标注。
- 单序列聚焦时主曲线/柱条用示波青绿 `accent`，关键阈值参考线用单根 `caliper` 虚线加三角游标；多序列按 6 色数据色板顺序取色，图例、刻度与数值一律用 `ink` / `ink-muted`。
- 缺失数据区间或置信隔离带用 45° 斜线剖面纹标示，去色后靠 1px 闭合外框、3px 双细线基线、等宽刻度与斜线剖面一眼认出规格图册身份。

## 常见误用

- 给任何按钮、面板、弹层或状态印记加上圆角（哪怕 4px）或柔光投影，破坏 0px 锐利工程图纸的 2D 正交刚性。
- 把共边规格格拆成带 16px 缝隙的独立白卡片，或者在相邻两格间叠加出 2px 粗丑黑线而非 1px 共边折叠。
- 把游标色 `caliper`（赤陶/琥珀）滥用成大面积按钮或横幅底色——它只能像精密游标卡尺上的红色指针一样点睛出现。
- 把所有单元格都铺满 45° 斜线剖面纹或反色黑底，导致真正需要聚焦的单元格和空档失去对比层级。

## 来源与替换说明

- 灵感来源：75% 主骨架源自 U.S. Graphics Company（TX-02 IC Datasheet）与高密度遥测终端的 1px 共边图纸、铭牌栏、坐标标尺与 45° 斜线剖面纹；25% 点睛装置融合复式会计账册（3px 双细线 `═` 汇总、高对比反色焦点格）与测绘图册（45° 切角阶梯分册耳标、游标卡尺刻度轨）。仅借结构文法，未带入任何商业品牌或素材。
- 字体：全部使用注册表已登记开源字体（`IBM Plex Sans`、`Noto Sans SC`、`Space Mono`），无版权替换差异。
- 未声明 `depth` 与 `motion` Seed 的理由：规格图册是纯 2D 正交平面图纸，按默认推导 `elevation-raised` 与 `elevation-overlay` 均为 `none`（绝不画投影），状态切换采用安静瞬时反馈即可。
