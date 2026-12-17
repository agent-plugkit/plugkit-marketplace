---
id: tactile-chassis
kind: template
name: 精密机身
name_en: Tactile Chassis
family: tactile-chassis
status: verified
source: library
scenes: [graphic, web, slides, diagram, data]
mood: [精密, 工业, 仪器感, 触感, 硬件, 工作台, 任务导向, 可信, tactile, chassis, hardware, industrial, console, instrument, saas, workspace]
seeds:
  color: anodized-chassis
  typography: chassis-grotesk-mono
  grid: chassis-bays
  spacing: instrument-4
  shape: machined-chamfer
  depth: recessed-keycap
  device: led-port-and-pin
  iconography: lucide-line
  motion: quiet-feedback
variants:
  default: light
  options: [light, dark]
  notes:
    light: 默认：阳极氧化银砂铝机身、明亮内凹液晶窗与信号橙触发键
    dark: 喷砂黑钛机身、内凹暗色 OLED 读数窗与背光信号橙键；网页默认跟随系统深浅切换，暗场发布页或运维大屏显式指定
overrides:
  graphic:
    canvas-width: 1080px
    canvas-height: 1440px
    margin: 64px
    gutter: 16px
    size-display: 120px
    size-figure: 84px
    size-headline: 44px
    size-title: 26px
    size-body: 20px
    size-label: 16px
    size-meta: 14px
    panel-padding: 24px
    control-height: 48px
    row-height: 40px
  slides:
    canvas-width: 1920px
    canvas-height: 1080px
    margin: 96px
    gutter: 24px
    size-display: 112px
    size-figure: 144px
    size-headline: 56px
    size-title: 38px
    size-body: 28px
    size-label: 24px
    size-meta: 20px
    size-ui: 28px
    size-ui-label: 24px
    panel-padding: 32px
    control-height: 56px
    row-height: 60px
  diagram:
    panel-padding: 16px
  data:
    panel-padding: 20px
  web:
    breakpoints:
      tablet:
        max-width: 1100px
        margin: 32px
        gutter: 16px
        size-display: 64px
      mobile:
        max-width: 767px
        columns: 4
        margin: 20px
        gutter: 12px
        size-display: 44px
        size-figure: 40px
        size-headline: 26px
        size-title: 18px
exemplars: []
---

# 精密机身

## 精神

把高密度软件工作台、技术架构图和产品发布页做成一块一体成型的工业精密仪器机身。不飘浮圆角卡片、不用半透明毛玻璃，完全依靠「向下铣削的内凹读数窗（recessed well）」与「向上凸起、带物理键程底边的机械键帽（tactile keycap）」建立触感层级。机身 90% 由中性金属灰阶承载，四角打着微型定位销点，状态通过金属外圈微型 LED 孔安静指示；唯一一抹高可见度的工业信号橙，只留给每块舱位的主触发键与当前激活信号线。

身份写在原则里，形式可以变：

| 不变的原则 | 默认形式 | 可变的形式 |
| --- | --- | --- |
| 机身不透明、物理凹凸分明：内凹读数窗承接数据与输入，凸起键帽承接动作 | 阳极银砂铝机身 + 明亮液晶内凹窗 + 3px 键程底边 | 深色切换为喷砂黑钛机身 + 深邃暗色 OLED 读数窗 |
| 90% 中性机身灰阶 + 单一工业信号橙触发点，绝不铺成彩底后台 | 浅色 `#BF3B0B` / 深色 `#FF6B2C` 信号橙触发键 | 数据图多序列作为明确例外，取 6 色数据色板 |
| 结构装置先于光影：四角定位销点、金属圈 LED 孔、接线端子孔与键程底边 | 5px 四角空心销点、10px 金属圈 LED、3px 键程边 | 平面与演示放大刻度；窄屏简化销点但保留键程与 LED 孔 |
| 工业丝印排印：方正无衬线配等宽通道读数，字重克制在 400 / 600 两档 | IBM Plex Sans + Noto Sans SC + IBM Plex Mono | 应用工作台切到更密的 `size-ui` / `size-ui-label` 档 |
| 一个分舱一个模组：舱位之间留规整模具分缝，舱内不套多层圆角卡片 | 12 栏不对称分舱、`gutter` 16px、`radius-container` 8px | 平板收窄外边距，手机退为 4 栏上下分舱 |

去掉颜色和阴影后靠什么认出：四角带微型定位销点与等宽舱位代号（`BAY-01`）的模组外壳、底边加粗成 3px 物理键程的机械键帽、顶边带 2px 内凹台阶的读数槽与矩阵表、金属外圈套内芯的 LED 状态指示孔，以及带防滑直纹拨块的物理开关与圆形接线端子孔。

## 文法

- **网格**：整页是一块金属机身 `paper`，按 12 栏划分为规整模组舱位 `surface`，舱位间留 `gutter`（16px）模具分缝，不做随意悬浮的卡片栅格。主读数区占 7–12 栏，控制键列与参数区占 3–5 栏。
- **对齐**：模组舱位四角落在栏线与水平分缝线上；舱内抬头齐左，左侧写等宽舱位代号（`BAY-01 // ...`），右侧放状态 LED 孔或通道计数；表内计量列等宽对齐。
- **层级**：依靠字号、400/600 两档字重以及「丝印机壳 vs 内凹读数屏」的材质反差建立层级。大标题用 `weight-display`（600），数值读数用 `size-figure` 配 `tabular-nums`，编号和刻度用 `size-meta` 等宽字。
- **留白**：舱内紧凑（4–16px），舱间分缝固定（16–24px），机身外边距与大章节停顿取 48–96px；不靠巨额软阴影制造虚假空间。
- **色彩**：浅色为阳极氧化银砂铝 `paper` + 模具分舱 `surface` + 明亮液晶内凹窗 `well`；深色为喷砂黑钛 `paper` + 深炭黑钛舱 `surface` + 更深邃的暗色 OLED 窗 `well`。工业信号橙 `accent` 每块舱位最多出现一次（主触发键或主信号线）。数据色板是明确例外，仅用于数据图。
- **装置**：四角 5px 定位销点、3px `keycap-travel` 物理键程键帽、2px 顶沿台阶内凹读数槽、金属外圈微型 LED 状态孔、防滑直纹拨块开关、分段 LED 电平条与架构图双圈接线端子孔。
- **图像**：优先放真实设备界面截图、硬件工业摄影或高对比线稿图纸，嵌进内凹读数窗（`well` + `well-inset`）内裁切对齐；无真实素材时不画装饰插画。
- **状态**：选中与激活通过压平键程、点亮顶部 `rule-state` 信号条或左侧竖条加 `selected` 底色表达；悬停仅微调键帽亮度或铺 `hover`，不剧烈位移；焦点用离控件 2px 的 `rule-state` 墨色/近白外框（输入框贴边）；禁用键位收起 3px 键程退为虚线平齐态；状态色（`info`、`success`、`warning`、`error`）始终通过金属外圈 LED 孔并配合状态词与形状表达，常态不铺满彩底。

## 组件

官网与应用工作台共用同一套工业硬件组件。应用工作台用密档（正文与表行 `size-ui` 14px，键帽与表头 `size-ui-label` 13px，代号与刻度 `size-meta` 12px，控件高 `control-height` 34px，行高 `row-height` 36px）；官网主触发键加高至 40px。所有状态均不单靠颜色区分。

- **按钮**：机械键帽形态，`radius-control`（4px），高 `control-height`，字 `size-ui-label` `weight-strong`。普通次键帽为 `keycap` 顶面、`field-border` 三面细边、`keycap-travel`（3px）`keycap-edge` 物理键程底边与 `keycap-bevel` 高光，右上角可刻微型键标（`ENT`、`ESC`）；悬停略加深边线，按下时压平底边键程至 `control-border`。主触发键为 `accent` 工业信号橙实底、`on-accent` 丝印字、`accent-edge` 键程底边，悬停换 `accent-hover`，每块模组舱最多一个。危险键帽带左侧 `error` 警戒竖条与 `error` 边线字，不滥铺红底。焦点为离键帽 2px 的 `rule-state` 外框；禁用键帽收起物理键程，退回透明底、`control-border` 虚线边与 `disabled` 字。
- **输入框**：铣削内凹读数槽，`well` 底面、`field-border` 边线、顶边加粗至 `rule-state`（2px）台阶并叠加 `well-inset` 内倒角影，高 `control-height`。左侧用 `rule-width` 竖线隔出一格等宽通道代号（如 `CH.1`、`SLOT`），下拉槽右端设独立步进箭头键格（`▴/▾`）。标签在槽上（`size-ui-label` `ink-muted`），占位字用 `ink-subtle`。聚焦时槽边贴合 `rule-state` 焦点环；出错时槽边换 `error`、外加淡 `error` 环并在槽下附带金属圈告警 LED 孔与一行 `error` 恢复说明；禁用槽去掉内凹与通道高亮，边线退为虚线 `chassis-seam`，文字用 `disabled`。
- **选择控件**：复选框是 18px 方形自锁微动键（`radius-badge`、`keycap-travel` 底边），未选时顶部是一条暗置指示缝，选中时压平键程、填 `accent` 并亮出 `on-accent` 勾号；单选是 18px 旋钮刻度环（圆形 `field-border` 边 + 顶部 12 点刻度短划），选中时中心亮出实心轴点；开关是内凹滑槽配带防滑直纹（`|||`）的机械拨块，槽内丝印 `OFF / ON`，开启时滑块移至右端并点亮 `accent` 指示面。焦点为离控件 2px 的 `rule-state` 环；禁用态退为虚线边与 `disabled` 字。
- **分段控件与标签页**：分段控件是一条内凹通道槽（`well` 底 + `well-inset`），内置互锁机械键组：未选键带 `keycap-travel` 底边呈抬起态，选中键压平键程、顶边亮出 `rule-state` 实线指示条并填 `keycap` 或反差底，附等宽计数；悬停微铺 `hover`。局部标签页沿模组顶边排成硬件档位签，当前档位顶边亮出 `rule-state` 信号橙/墨色横条、底边打通接入下方舱体，焦点画 `rule-state` 外框。
- **导航**：通栏控制台顶甲板（`surface` 机身舱条，四角带定位销点），左端丝印型号铭牌（品牌名 + 等宽年份/版本号），中间嵌一条内凹模式键槽，当前模式键呈压平选中态并点亮一枚信号橙 LED 指示点，悬停铺 `hover`；右端放等宽遥测读数与通道计数徽标。
- **表格行**：整张表嵌在一块带四角定位销点的模组舱内凹读数屏（`well`）里。表头为 `surface` 蚀刻标尺条，带等宽列编号与 1px 底分线；行高 `row-height`，行间用 `chassis-seam` 分隔，无斑马纹、无逐行卡片。排期等离散取值列画成内凹 LED 矩阵插孔（金属圈 + 实心点亮态 / 空圈短点 / `error` 故障交叉孔，并配读屏 `aria-label` 与底部图例）；悬停铺 `hover`，选中行左侧亮出 `rule-state` 信号竖条并铺 `selected` 底；行尾配细线箭头进检视抽屉。
- **徽标与状态标签**：精密金属铭牌芯片（`radius-badge` 3px、`chassis-seam` 边、`keycap` 底），左端嵌一枚 10px 金属外圈 LED 状态孔（`bezel-ring` 外圈 + 内芯）：常态已确认用稳重 `success` 实芯配词，待处理用 `warning` 浅底与半满芯，冲突用 `error` 浅底与警示芯；计数用等宽读数配分段 LED 电平条（`|||||· 5/6`），快捷键以 3px 键程微型键帽（`ESC`）呈现。
- **提示**：舱内顶置状态读数条，贴在模组内凹屏上方，左端带金属外圈 `warning` LED 孔与等宽告警代号，正文用 `ink`，右侧跟一枚紧凑机械微键帽（`去调整`）；行内说明为单行 `size-meta` `ink-muted`，前导 `info` LED 孔。不漂浮在机身外。
- **弹层**：对话框画成带四角定位销点与顶边丝印铭牌的「螺栓检修盖板」（`surface` 底、`field-border` 边、`keycap-travel` 底边、`radius-overlay` 10px、`elevation-overlay` 影），背后压一层 `overlay` 遮罩；右上角放 28px 方形机械 `[×]` 键帽，底部右端为次键帽取消与工业信号橙主触发键帽保存。检视抽屉贴右停靠如插入式检视卡带（cassette drawer），内部用 `chassis-seam` 分行排布参数。
- **面板与卡片**：一块带四角定位销点的双舱仪器面板（`surface`），内部以 1px 模具分缝分成并排通道；每通道含丝印抬头、内凹读数窗（`well` + `well-inset`）里的大号等宽数字（`已排 5 / 6`）以及一条多段式 LED 电平条。不在舱内再套小圆角卡片。
- **加载与空状态**：均留在内凹读数屏内。加载态画成多行静态分段 LED 校准刻度条加一行等宽状态语（`正在载入名单`），不画转圈或闪烁波浪；空状态显示内凹待机读数（`STANDBY // 00`）、居中齐左说明语与一枚机械复位键帽（`清除筛选`），不配装饰插画。
- **操作结果**：内凹遥测日志带（`well`）里的逐行记录，每行左端带金属外圈 LED 状态孔（`success` 绿孔 / `error` 红孔）、中间为清晰操作结论，右端排等宽时间戳；多行间以 1px `chassis-seam` 分隔，不漂浮气泡 toast。

## 场景适配

### graphic

单页平面（产品发布海报、技术活动主视觉、社媒图），覆盖值按 1080 × 1440px 竖版画布给出。

- 整张海报是一块带 64px 外边距和四角定位销点的完整机身面板（`paper`），上方排丝印主标题（`muse.py fit` 按字数推导，跨 8–12 栏，`weight-display` 600）与等宽型号副标。
- 主体分为 1–2 个不对称模组舱位（`surface`），内嵌一块大面积内凹读数屏（`well`）承载核心事实、日期地点或大号计量数字（`size-figure`），画面里只放一枚工业信号橙主触发键帽形状或激活信号标。
- 机身边缘可印简洁刻度尺与等宽编号（`MODEL-2027`、`REV.01`）；不放导航条或多余交互控件。

### web

官网、技术产品落地页与高密度 SaaS 工作台。参照视口 1440 × 900px，默认跟随系统深浅色自动在阳极银砂铝（`light`）与喷砂黑钛 OLED（`dark`）之间切换。

- 外壳：顶部通栏控制台导航甲板对齐外边距（48px），左端型号铭牌、中间内凹模式键槽、右端实时状态或入口键帽。
- 首屏：左 7–8 栏放丝印主标题与一句说明，下方配唯一信号橙主触发键帽与一枚次键帽；右 4–5 栏是一块带四角定位销点的内凹仪器读数舱，放真实产品界面截图、实时参数表或端口架构示意。不做居中发光渐变 hero。
- 章节：每章是一组 12 栏不对称模组舱位（`8 + 4`、`4 + 4 + 4`），舱间留 16px 模具分缝，章节间留 64–96px 机身主板面。
- 响应式：平板（1100px 以下）外边距 32px，三栏退两栏；手机（767px 以下）4 栏单列上下分舱，触控键帽高度保证 40px，输入框字号不小于 16px。
- **应用界面**：后台、运维控制台与 AI 工具工作台弃用营销首屏与大章节停顿，直接全宽进入 12 栏仪器机身布局。顶部导航甲板紧贴顶沿（高 48–52px）；上方一排紧凑指标通道舱（内凹读数窗 + LED 电平条），主体将页顶状态读数条、分段筛选槽、批量机械键帽与内凹矩阵数据表收进同一块大模组舱内，按 `chassis-seam` 分区；长列表时批量键帽条独立吸顶。全部控件严格采用 `## 组件` 的密档刻度（`size-ui` 14px、`control-height` 34px、`row-height` 36px）。

### slides

演示文稿（1920 × 1080），按会场明暗显式选定 `light`（明亮会议室）或 `dark`（暗场发布会 / 技术演讲），整份演示保持单一变体。

- 每页一块带四角定位销点的金属机身画布，外边距 96px，左下角排等宽页码与短标题（`size-meta`），右上角排等宽章节代号（`CH.01`）。
- 封面与章节页：大号丝印标题（`size-display` 经 `fit` 推导）配一条工业信号橙激活横标与简洁内凹事实舱。
- 要点页：一块模组舱内嵌内凹读数屏，3–5 条横向分缝行，左端等宽序号或 LED 孔，右端 `size-body` 结论句。
- 数字页：2–3 个并排内凹数字舱，大号 `size-figure`（144px）等宽数字配 LED 电平进度条。
- 对比与表格页：单一内凹矩阵窗，表头铺 `surface` 标尺条，关键差异行亮出信号橙指示点。
- 引文与结尾页：引文直接丝印在主板面配左侧信号橙竖标；结尾页放核心行动句、联系信息与最多一枚信号橙触发键形状。

### diagram

技术架构、信号链路与模块化系统图解。

- 整张图落在一块阳极机身主板面（`paper`）上，分组区域画成带四角定位销点、圆角 `radius-container`（8px）的模组舱（`surface`），左上角印等宽舱位代号（`MOD-A // INGEST`）。
- 节点四档形态逐级加重：L0 为无底虚线槽；L1 为内凹读数窗（`well` + 1px `chassis-seam`）；L2 为带 `keycap-travel`（3px）底边的凸起模块键（`keycap` + `field-border`）；L3 为唯一核心节点，取信号橙 `accent` 实底配 `on-accent` 字。
- 所有模块边缘在接线处画 7–8px 双圈圆形接线端子孔（Port Terminal），连线严格正交并从端子孔中心进出；主数据流链路用 `rule-state`（2px）工业信号橙实线配实心箭头（`"arrowHead": "solid"`），次链路用 1px `ink-subtle` 实线，回调/异常链路用虚线（`"dash": "4 4"`）。连线标签放在 20px 高微型铭牌格内，不直接压线。

### data

文章配图、监控报告与工程结果图，使用 `anodized-chassis` 的 6 色数据色板（`light` / `dark` 各自对应）。

- 默认配图自带机身外框与内凹图表屏（`well` 底 + `chassis-seam` 边），图题丝印在左上（`size-headline` `weight-display`），下方一行等宽口径与单位（`size-meta`），来源与注记齐左排在底沿。期刊或无底面要求时退为直角无框内凹底，靠等宽刻度与单一信号橙焦点维持辨识。
- 单序列聚焦时用工业信号橙 `accent` 突出唯一目标，其余序列退回 `ink-subtle` / 中性灰阶；多序列按数据色板顺序取色，数值、轴标与图例始终用 `ink` / `ink-muted`。
- 网格线克制使用 1px `chassis-seam`，基线用 1px `field-border`；柱状图与区间条保持微倒角或直角，去色后依靠内凹图表窗、等宽刻度与明度阶梯一眼认出机身风格。

## 常见误用

- 把机械键帽做成普通圆角扁平按钮（去掉了 `keycap-travel` 3px 底边），把内凹读数窗画成带大扩散阴影的漂浮白卡片——这会立刻退化成通用公版后台。
- 在每个面板、导航栏和标签上乱涂工业信号橙，稀释单一触发点的仪器权威感。
- 滥用高光金属渐变、拟物皮革或 3D 立体阴影，偏离 Braun / Teenage Engineering 的克制工业机能主义。
- 在深色黑钛模式下把内凹读数窗 `well` 画得比机身 `paper` 更亮，颠倒「内凹 OLED 屏更深邃、凸起键帽更亮」的物理关系。

## 来源与替换说明

- 灵感来源：Dieter Rams / Braun 精密计算器与音频仪器（ET66 / T3）的 90% 中性机身灰阶与单色信号橙触发文法，以及 Teenage Engineering 硬件手册的内凹读数窗、机械键帽与端子孔语言。仅借结构方法，未复制任何商业品牌元素或图像。
- 字体：全部选用字体注册表已登记的开源字体（`IBM Plex Sans`、`Noto Sans SC`、`IBM Plex Mono`），无版权替换差异。
