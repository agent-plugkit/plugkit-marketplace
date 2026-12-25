# 字段约定

Seed 和 Template 都是 Markdown 文件：frontmatter 放结构化字段，正文放规则与说明。frontmatter 使用 YAML 的一个子集：块映射、块列表、带引号或不带引号的标量，以及只含标量的行内列表 `[a, b]`。以 `#` 开头的值（例如颜色）必须加引号。`muse.py check` 会校验下面的全部约定。

场景只有五个：`graphic`（单页平面）、`web`（网站与界面）、`slides`（演示文稿）、`diagram`（关系图解）、`data`（数据图）。状态只有 `draft` 和 `verified`。

## Seed

文件位于 `library/seeds/<类别>/<id>.md`。

| 字段 | 说明 |
| --- | --- |
| `id` | 与文件名一致，小写短横线 |
| `category` | 13 个类别之一：`color`、`typography`、`grid`、`spacing`、`shape`、`depth`、`texture`、`imagery`、`iconography`、`motion`、`data-encoding`、`device`、`technique` |
| `nature` | `value`（给出可直接使用的值）或 `rule`（给出做法） |
| `name`、`status`、`scenes` | 中文名、状态、适用场景 |
| `affinity` | 与之相配的风格族，例如 `neo-swiss` |
| `conflicts` | 不能同时使用的 Seed id 或风格族 |
| `tokens` | 每个 token 是一个映射：`value` 必填，`role` 说明用途 |
| `variants` | 可选。按变体名改写本 Seed 的部分 token，只能改已有的 token。变体名来自颜色 Seed，其他类别的 Seed 用同一个名字跟着变，例如深度 Seed 在 `dark` 下换一组阴影 |
| `tools` | 可选。这个 Seed 要用到的共享制作工具，是路径列表，路径相对插件根，例如 `[assets/halftone.js]`。文件必须在插件的 `assets/` 里。`resolve` 会在这个 Seed 的要点之后写明工具的位置 |
| `checks` | 可选。要点里能量化的版式规则，交给检查脚本测量，见下方「机检规则」 |

制作工具放在哪一层：

- 风格库只描述做法，不放可执行代码。
- 只有一个 Workflow 用的工具放在那个 Workflow 里，例如 diagram-design 的运行时。
- 两个以上 Workflow 共用的工具放在插件级的 `assets/`，由 Seed 用 `tools` 声明。
- 共享工具都是单文件，不访问网络，不需要构建。制作时把工具复制进作品目录，成品不引用插件路径。
- 页面里运行的工具（`.js`）没有依赖，能在浏览器里直接运行，`file://` 下也能用；要求单文件交付时可以把工具全文内联，所以这类工具文件里不能出现 `</script>` 字样。
- 制作前在本机运行、产出素材的工具（`.mjs`，如 `cutout.mjs`）和检查脚本一样，在能解析 Playwright 的目录里用 Node 运行；它不进成品，成品只用它产出的文件。

检查脚本和制作工具不是一类：它不进成品，只在制作方的机器上运行，检查渲染出来的作品。

- 两个以上 Workflow 共用的检查脚本放在插件级的 `scripts/`，例如平面、演示文稿、网页和数据图共用的 `inspect_page.mjs`；由 Workflow 的 SKILL.md 引用，不由 Seed 声明，也不复制进作品目录。
- 只有一个 Workflow 用的检查脚本放在那个 Workflow 里，例如 diagram-design 的 `inspect_diagram.mjs`。
- 检查脚本可以依赖 Node.js 和 Playwright。Playwright 优先从当前工作目录解析，未安装时自动回退至用户共享缓存（`${XDG_CACHE_HOME:-$HOME/.cache}/musekit`）；缺失时给出一次性安装命令，并说明作品本身不受影响。脚本里不写机器路径。
- 报告只列程序能量出的发现，不替目视评审下结论。

类别专属字段：

- `color`：颜色分成基础色（`tokens`）、界面色（`interface`）和数据色板（`data`）三组，见下方「颜色组」：
  - **基础色与变体**：必须定义 `paper`（背景）、`ink`（正文）、`accent`（强调）；`variants` 按变体名改写基础色与界面色，Template 可选变体即来自颜色 Seed 的变体。
  - **对比配对（`pairs`）**：每项写成 `[前景, 背景, body|large|ui]`（`body` ≥ 4.5:1、`large` ≥ 3:1 仅大字、`ui` ≥ 3:1 控件边界/焦点）。界面色清单的必配配对由脚本自动补上；所有变体均须达标。
  - **数据色板（`data`）**：库内颜色 Seed 与声明了 `data` 场景的 Template 必填（用户 Seed 可选），含三套色带：`categorical`（库内正好 6 色、用户 3–6 色；对纸面 ≥ 3:1，任意两色 OKLab ΔE×100 ≥ 15，红/绿色盲模拟 ≥ 8）、`sequential`（3–9 色，从纸面往外单调远离，末色对纸面 ≥ 3:1）、`diverging`（奇数 ≥ 5 色，中点中性，两臂远离纸面且两端 ≥ 3:1）。颜色不够时按「已有色浓淡/叠印 → 状态色色相 → 新色相」延伸（见 [ADR 0005](../../../docs/adr/0005-every-style-has-a-data-palette.md)），补色离 `error` 至少 ΔE 10；风格原有色与 `error` 相近时不换，由 `resolve` 自动标注（同页含出错状态时唯一允许跳号）。变体需独立色板时写入 `data.variants.<变体名>`。
- `typography`：必须有 `font-display`、`font-text`、`font-cjk`、`size-body`。字体值必须是注册表里的开源字体，`font-cjk` 必须覆盖汉字。可选的 `archetype` 记录风格原型字体（可以是版权字体，但必须已登记）。

正文必须有 `## 要点`：每条一个短句，说明怎样用、用多少。可以再加 `## 适用与边界`，写限制条件与缺少素材时的退路。两节都会原样进入 `style.md`。

token 名在一个 Template 内不能重复。通用名称：颜色用角色名（`paper`、`ink`、`ink-muted`、`accent`、`on-accent`）；字体用 `font-*`、`weight-*`、`size-*`（展示层级依次为 `display`、`headline`、`title`，文字层级为 `body`、`meta`）、`leading-*`、`tracking-*`（中文与西文不同时，加 `-cjk` 后缀给中文单独的值，如 `leading-display-cjk`）；网格用 `canvas-width`、`canvas-height`、`columns`、`gutter`、`margin`；间距用 `space-unit`、`space-scale`；形态用下方「形态角色」清单里的名字，清单之外的形态 token（如 `rule-heavy`、悬停阴影）由 Seed 自己命名。颜色 token 和界面色的角色导出为 `--color-<名>`，`space-scale` 导出为 `--space-1…n`，其余导出为 `--<名>`。数据色板在取了数据色板组时导出，依次为 `--data-cat-<n>`、`--data-seq-<n>`、`--data-div-<n>`。

## 颜色组

颜色 Seed 的颜色分成三组，每件作品按需要取组：

| 颜色组 | 字段 | 内容 |
| --- | --- | --- |
| 基础色 `base` | `tokens` | 风格在任何场景都可能用到的颜色：纸、墨、强调色，以及版面离不开的其他颜色 |
| 界面色 `interface` | `interface` | 交互界面才用到的颜色，角色名取自下方的界面色清单 |
| 数据色板 `data` | `data` | 数据图用的分类、顺序、发散三套颜色 |

场景只给默认组合：`graphic`、`slides`、`diagram` 取基础色，`web` 取基础色和界面色，`data` 取基础色和数据色板。作品还要别的组时由 Brief 写明，`resolve` 用 `--with interface` 或 `--with data` 在默认组合上加组，可以重复，例如仪表盘用 `--scene web --with data`，画了应用界面的演示文稿用 `--scene slides --with interface`。一次解析仍然只出一份 `style.md`，frontmatter 的 `color-groups` 写明取了哪几组。库内风格都有数据色板；用户的颜色 Seed 没写色板时，`--with data` 直接报错，提示在 Seed 里补上，不静默跳过。

### 界面色清单

界面色的角色全库统一。Seed 没写的角色在解析时从 `paper` 和 `ink` 推导，所以 Seed 只写和推导不同的地方；基础色里已有同名颜色时（例如雾面网格的 `surface`），这个角色就用基础色，不在界面色里重复。推导值写成具体颜色（`rgba(r, g, b, a)` 或色值），进 `style.md` 和 CSS 变量。

| 角色 | 用途 | 默认推导 |
| --- | --- | --- |
| `surface` | 面板、表格、弹层的底 | 浅色风格等于 `paper`；深色风格（纸比墨暗）是 `ink` 6% 叠在 `paper` 上，让面板和弹层高一级 |
| `field` | 输入框的底 | 等于 `paper` |
| `overlay` | 弹层背后的遮罩 | 浅色：`ink` 50% 透明度；深色（`paper` 比 `ink` 暗）：黑色 60%，纸色压不暗深色纸面 |
| `rule` | 装饰性分隔线，不要求对比度 | `ink` 16% |
| `field-border` | 输入框和其他控件的边界 | `ink` 的透明度：对 `paper` 刚好达到 3:1 的最低值（`surface`、`field` 与纸面不同时一起算，叠了半透明 `hover`、`selected` 的底也算），向上取到 5% 的整数倍 |
| `hover` | 悬停底 | `ink` 4% |
| `selected` | 选中底 | `ink` 8% |
| `focus` | 焦点描边 | 等于 `ink` |
| `disabled` | 禁用控件的文字、图标和边线，不要求对比度 | `ink` 40% |
| `info`、`success`、`warning`、`error` | 信息、成功、待注意、出错状态的文字、图标和边线 | 按 OKLCH 色相推导：`info` 255°、`success` 150°、`warning` 75°、`error` 25°，彩度 0.13（`error` 0.16）；亮度从纸的一侧往墨的一侧找，取第一个对 `paper`、`surface` 和起始比例的浅底都够 4.5:1 的值，深色风格取 6:1；叠了半透明 `hover`、`selected` 的底上也要够 4.5:1 |
| `info-surface` 等 `<状态>-surface` | 提示条和徽标的浅底：标题与图标用状态色，正文用 `ink` | 状态色叠在底上：浅色风格从 10%、深色风格从 16% 起，逐 1% 往下降，直到状态色和 `ink` 放在上面都够 4.5:1，最低 4% |
| `on-info` 等 `on-<状态>` | 状态实底上的文字，例如实心徽标和危险按钮 | 等于 `paper` |

- 每个风格都有四种分得开的状态色（ADR 0004）。风格的颜色规则只决定状态色怎么表达：彩度高低、用细线还是实底、借用哪个已有颜色；不决定有没有。风格自己的颜色正好就是某种状态时，用 `ref` 直接指向它，例如朱做 `error`、双色印版的字版做 `info`。
- 状态色要分得开：四种状态色之间，以及状态色和 `accent`、`ink` 之间，OKLab 距离 ×100（ΔE）至少 10，`check` 逐个变体检查。状态色总和图标、文字一起出现，所以门槛比数据色板的分类色（15）低。用 `ref` 指向 `accent` 或 `ink` 的状态色算有意共用，不查这一项，但仍要过全部配对。库内颜色 Seed 撞色是错误；用户 Seed 只给一条提示。
- 清单里每个角色都能推导，所以声明了 `web` 的 Template 总能覆盖整张清单。其他类别的 Seed 不能拿清单里的角色名做 token 名。
- 跟随系统深浅色时，深色块里的推导值用深色的 `paper`、`ink` 重新算。

界面色里每个角色是一个映射：`value` 写颜色，或者 `ref` 按名字指向本 Seed 的一个基础色，二选一；`role` 写清用途。被指向的颜色随变体变了，指向它的角色跟着变。变体也可以改写界面色：写颜色值就换值，写 `ref` 就改指向。变体要改写的角色必须先写在基础的 `interface` 里；`role` 只有基础这一份，要写成不分变体的说法。

```yaml
interface:
  selected:
    ref: paper
    role: 选中项不铺底色
  info:
    value: "#456793"
    role: 藍：信息说明与提示条的细线；藍变体就是强调色
  error:
    ref: accent
    role: 朱：出错说明（朱笔即订正）；藍变体照样用朱
variants:
  ai:
    accent: "#2F4A7A"
    info:
      ref: accent
    error: "#B83A2E"
```

### 配对

除了 Seed 在 `pairs` 里写的配对，界面色清单还规定了一组必配配对，由 `check` 和 `resolve` 自动加上，颜色 Seed 的 `pairs` 只写额外的：

- 文字（`body`）：`ink`、`ink-muted`（Seed 里有时）对 `surface`、`field`、`hover`、`selected`；每种状态色对 `paper`、`surface`、自己的浅底，以及半透明的 `hover`、`selected`；`ink` 对每种浅底；`on-<状态>` 对它的状态色。
- 非文字（`ui`，3:1）：`field-border` 对 `paper`、`surface`、`field`，以及半透明的 `hover`、`selected`；`focus` 对 `paper`、`surface`。

状态色和 `field-border` 放在 `hover`、`selected` 上的配对，让表格的选中行、悬停行能放状态标签和复选框；只在这两个底是半透明时要求（推导值就是）。风格用实色块表示选中、悬停时（例如新粗野选中行的主色），不要求这两组，文法要写明状态不放在色块上。用户 Seed 这两组不过线时 `check` 只提示。`resolve` 只把过线的这两组列进配对表，实色底上过线的也列（例如日式间的选中项就是纸面）。

半透明的颜色先叠在所在的底上再算对比度：半透明的背景（如 `hover`、`selected`、`error-surface`）叠在 `paper` 上，`surface` 和 `paper` 不同时两种底都算；半透明的前景（如 `field-border`）叠在背景上。叠色像浏览器一样取整到 8 位通道。

`check` 对每个变体检查全部配对，包括界面色和推导值。`resolve` 只列出两端都在已取颜色组里的配对：文字配对进「文字配对」表，`ui` 配对进「非文字配对」表，有一端是界面色的写作「控件边界与焦点，3:1」，两端都是基础色的写作「图形与底色，3:1」。

## 形态角色

组件的形态由一组全库统一的形态角色给值（见 [ADR 0007](../../../docs/adr/0007-styles-draw-their-own-components.md)）。形态 Seed（`shape`）和深度 Seed（`depth`）写这些角色；没写的在解析时推导，所以 Seed 只写和推导不同的地方。其他类别的 Seed 不能拿角色名做 token 名。阴影角色写 `box-shadow` 的值或 `none`，其余角色是一个长度（`0`、`6px`、`0.5rem`），`check` 拦下别的写法。

| 角色 | 用途 | 默认推导 |
| --- | --- | --- |
| `radius-control` | 按钮、输入框、选择控件的圆角 | 0 |
| `radius-container` | 面板、卡片的圆角 | 同 `radius-control` |
| `radius-overlay` | 弹层的圆角 | 同 `radius-container` |
| `radius-badge` | 徽标、状态标签的圆角 | 同 `radius-control` |
| `rule-width` | 分隔线、表格行线的粗细 | 1px |
| `control-border` | 控件边线的粗细 | 同 `rule-width` |
| `rule-state` | 焦点、出错描边的粗细 | 2px |
| `elevation-raised` | 抬起的面板或按钮的阴影 | none |
| `elevation-overlay` | 弹层的阴影 | none |
| `control-height` | 按钮、输入框的高度 | 40px |
| `row-height` | 表格行高 | 40px |

- 「同某个角色」的跟着它变：场景覆盖或断点改了 `radius-control`，没写的 `radius-container`、`radius-badge` 一起变，`resolve` 把跟着变的值也写进那个断点。场景覆盖值可以直接写角色名，Seed 没写的也行。
- 只有一两个风格才有的形态（磨砂、纱面的 filter，悬停和按下的阴影，导航条的圆角）不进清单，作为风格自有 token 写在 Seed 里，由 Template 的组件写法引用。
- 旧名 `radius`、`shadow` 不再使用：它们不喂给任何角色，组件会悄悄画成直角、无阴影，所以 `check` 报错并给出对应的角色名。

## Template

文件位于 `library/templates/<id>.md`；用户或混搭的 Template 放在作品目录里，通过路径使用。

| 字段 | 说明 |
| --- | --- |
| `id`、`kind: template`、`name`、`name_en`、`family` | 标识；`family` 用于亲和与冲突判断 |
| `status`、`source` | 状态；来源为 `library`、`user` 或 `composed` |
| `scenes`、`mood` | 适用场景；用于检索的气质词 |
| `seeds` | 类别到 Seed id 的映射；`color`、`typography`、`grid`、`spacing` 必填，库内和用户 Template 还必须有 `shape`（组件的形态角色由它给值；混搭 Template 可以没有，按推导默认） |
| `variants` | `default` 与 `options`，取值来自颜色 Seed 的变体；可选 `schemes: [light, dark]` 声明深浅轴，这时 `options` 只列强调色变体；可选 `notes` 按变体名各写一句什么内容选它（如 `ai: 更冷静，适合机构与学术内容`），`show` 和 style.md 的来源一节照写；键只能是 `options` 或 `schemes` 里的名字；见下方「跟随系统深浅色」 |
| `overrides` | 按场景覆盖 token 值，见下方「场景覆盖」 |
| `exemplars` | Precedent id 列表 |
| `examples` | 可选。场景到 Workflow 制作示例的映射，路径相对插件根，例如 `web: skills/web-design/references/examples/<名称>.md`；场景必须在 `scenes` 里，文件必须存在。`resolve` 只输出当前场景那一条 |
| `checks` | 可选。场景到机检规则的映射（`graphic`、`web`、`slides`），放只写在本场景适配里的规则，格式同 Seed 的 `checks` |

正文章节依次为：`## 精神`（必填，一段话说明这个风格要解决什么阅读问题）、`## 文法`（必填：网格、对齐、层级、留白、色彩、装置、图像，以及选中、出错、完成等状态的总则）、`## 组件`（见下）、`## 场景适配`（每个场景一个 `### <场景>` 小节，用户 Template 可缺，库内见下方「库内标准」；`### web` 的末尾可以有一条粗体引导的「**应用界面**」，写后台、工具和仪表盘的做法，库内 Template 声明了 web 时必须有）、`## 常见误用`、`## 范例`（每条写明 Precedent id、借什么、不借什么；`resolve` 会把这一节原样写进 `style.md`）。

**组件。**
- **写法规范**：`## 组件` 按全库统一的 12 项清单顺序用粗体条目逐条写清该风格画法（按钮、输入框、选择控件、分段控件与标签页、导航、表格行、徽标与状态标签、提示、弹层、面板与卡片、加载与空状态、操作结果），写法如 `- **按钮**：……`。官网与应用界面共用同一套组件，`### web` 的应用界面条目只管版面、密度与标题区。
- **解析行为**：取了界面色组（`web` 默认，其余场景加 `--with interface`）时，`resolve` 将本节写入 `style.md`；缺省时标注未验证、由 Workflow 推导。
- **组件样张（`<id>.components.html`）**：照 `assets/components.html` 基准骨架编写——1 个 `<style>` 加 12 个位于最外层的 `data-component="<组件名>"` 区块（按清单顺序、标签闭合），包含基准该块的全部文字（含 `placeholder`/`value`/`aria-label`）和 `data-state` 状态标记（`hover`/`focus`/`selected`/`disabled`/`error`）。颜色只用 `var(--color-*)`，圆角、阴影、边线与描边宽度只用形态角色变量；`check` 自动拦截写死值与漏项。样张在 shadow root 中按 880px 宽渲染。
- **样张封面（`<id>.cover.html`，可选）**：样张第一屏换成风格自己的脸，用这个风格的主视觉、字和颜色画，替代通用页头。片段画在 shadow root 里，左右出到页边；里面的 `<style data-page>` 移到整页上，给下面各节换皮肤：每一节带 `data-section`（`color`、`interface`、`data`、`type`、`grid`、`space`、`components`、`rules`；没有组件样张时 `components` 换成 `shape`），可以用 `order` 调先后；组件外框用 `::part(row)`、`::part(cap)`、`::part(no)`、`::part(name)` 选。封面里的 `<template data-section="<节名>">` 会放到那一节的标题下面，沿用封面的样式，用来画这个风格自己的示意（例如规则一节的对错小图）。颜色只用 `var(--color-*)`，`check` 拦截写死的色值。皮肤只改排法，不删内容。零号（`--baseline`）不套封面。

**数量的画法。** 写到「几件画几个」「占多少画多长」时，按[把数量画出来](../../../references/quantity.md)的小、中、大三档写清各长什么样，至少写明这种画法管到多少件、放不下时换成什么。只写一档，它会被用到所有数量上。

**库内标准。** 库内 Template 必须有 `shape`；五个场景都要声明并写 `### <场景>` 适配（diagram 和 data 至少一段），`### web` 有「应用界面」一条；有 `## 组件` 和组件样张。`depth`、`motion`、`iconography` 可以不声明，这时按默认做：没有阴影和材质（`elevation-*` 推导为 none），状态切换只用短而安静的过渡，图标用线形。用户 Template 声明了 web 时，缺组件一节或组件样张只提示。

库内 `verified` 的 Template 必须附同名样张 `<id>.webp`。样张的「界面色」一节先照「色彩」一节列出状态色的色样和配对。有组件样张的 Template，样张画「组件」一节，替代通用的「形态」一节；组件样张的 HTML 不进 `resolve` 的输出；style.md 写了组件一节时，节末一行给出样张的路径，说明取它的 CSS 画法，字号是缩小的示意，内容和布局不照抄，和文字冲突时以文字为准。还没有组件样张的 Template 照旧：样张画通用的「形态」，同名的 `<id>.states.html`（可选）在「界面色」一节画这个风格的状态示意，颜色只能用 `var(--color-*)`。状态示意已经并进组件样张，两份都在时 `check` 报错，要删掉 `states.html`。`muse.py specimen <id> --baseline` 把组件一节换成基准片段、套这个风格的 token，是去色对照里的零号：风格自己的画法要比它多出东西。

### 场景覆盖

`overrides.<场景>` 下写 token 名和值，例如海报的字号与 `canvas-width`。只能覆盖已有的 token。

`overrides.<场景>.breakpoints.<名称>` 写一个断点：`max-width`（形如 `767px`）必填，其余键都是 token 覆盖值，规则 token（如 `ratio-adjacent`）也可以覆盖。`resolve` 会把断点写进 `style.md` 的 frontmatter，并生成对应的 `@media` 块。

几类值不是写死的，由脚本推导或检查：

- `column-width`：由 `canvas-width`、`columns`、`gutter`、`margin` 算出参照画布下的单栏宽度。
- 展示字号：随标题字数变化，不写成 token；`size-display` 只是参照值。适配要求标题跨满栏或竖排到某个长度时，用 `muse.py fit <template> --scene <场景> (--chars <字数> | --em <宽度>) (--span <栏数> | --vertical) [--tracking <em>] [--padding <左,右>] [--border <左,右>] [--sub-length <px>] [--breakpoint <名称>]` 推导。全是汉字时给 `--chars`，按全角等宽计算；中西混排时给 `--em`：在浏览器里把标题一行设成 100px，量出宽度除以 100（含字距）。用 `--chars` 时字距默认取 `tracking-display-cjk`，没有时取 `tracking-display`；`--tracking` 显式覆盖。`--padding` 是字块到边框内侧的距离，`--border` 是板在所跨栏位内画的边框，两者都从栏位外沿量起、分开扣减；竖排时它们指上、下两端，并且直接给出整列占可用长度一半和三分之二时的字号，`--sub-length` 先扣掉同一列里小字副标题（连同它与标题之间的间隔）的长度。
- 配对：`resolve` 根据颜色 Seed 的 `pairs`、界面色清单规定的配对，以及选中底、悬停底上过线的状态色和控件边线，生成「文字配对」和「非文字配对」两张表：前者列出每种文字色可以放在哪种背景上、可用多大字号，后者列出控件边界、焦点描边和图形的颜色可以放在哪种背景上。
- 间距：用了带 `space-scale` 的间距 Seed 时，每个场景和断点的 `margin`、`gutter` 都必须取自阶梯。
- 字重：Typography Seed 用到的字重必须出现在对应字体加载地址的 `wght@` 列表里（等宽字体只要求 `weight-text`）。
- 字号比例：Template 用了带 `ratio-adjacent`、`ratio-display` 的 Seed 时，`check` 会对每个场景和每个断点检查 display/headline、headline/title 不低于 `ratio-adjacent`，display/body 不低于 `ratio-display`。

### 跟随系统深浅色

`light` 和 `dark` 两个变体名留给成对的浅色与深色值。Template 的 `options` 同时有这两个变体时，web 场景不传 `--variant` 就解析为跟随系统：

- frontmatter 写 `variant: auto`，`tokens` 是 `light` 下的值，`dark` 只列深色下变了的 token，颜色和阴影这类非颜色 token 都算。
- CSS 的 `:root` 先声明 `color-scheme: light dark`，后面紧跟一个 `@media (prefers-color-scheme: dark)` 块改写这些 token，断点块排在它之后，所以窄屏上断点的值照样生效。
- 「文字配对」和「非文字配对」表同时列浅色与深色下的对比度；`check` 本来就逐个变体检查配对，两套都要过。
- 深色块里的界面色推导值用深色的 `paper`、`ink` 重新算。取了数据色板、而 `dark` 变体有自己的数据色板时，深色块也改写 `--data-*`。
- 其他场景、或者 web 传了 `--variant`，都只取一个变体，和以前一样；这类风格单独取 `dark` 时，`:root` 声明 `color-scheme: dark`，让表单控件和滚动条也是深色。
- 场景覆盖值和断点排在变体之后，所以不能再改 `dark` 变体改写的 token，否则深色下会被盖掉；`check` 会报出来。Template 的 `options` 只能是颜色 Seed 已有的变体。

**深浅轴。** 风格既有强调色变体又要深色时（如 neo-swiss），颜色 Seed 的 `variants.dark` 写深色值，Template 写 `variants.schemes: [light, dark]`，`options` 只列强调色变体（见 [ADR 0006](../../../docs/adr/0006-dark-is-a-second-axis.md)）：

- 解析时先套强调色变体，再套深浅：深色值盖掉强调色变体按浅色纸面调过的值。`--variant` 选强调色，`--scheme light|dark` 只取一种外观；web 不给 `--scheme` 时跟随系统，其他场景取 `light`。
- frontmatter 的 `variant` 写强调色变体，另写一行 `scheme: auto|light|dark`。
- `check` 把每个强调色和每种深浅的组合都当一个变体检查（名字写作「cobalt+dark」）；深色有自己的数据色板时，写在 `data.variants.dark`，所有强调色在深色下都用它。
- 某个强调色在深色下不只要深色值，还要改别的（例如冷光在深色下纸和墨也偏冷），颜色 Seed 在 `variants` 下再写组合补丁 `<强调色>+<深浅>`，如 `cool+dark`：解析时在强调色和深浅之后最后套，界面色按同一个名字改写，数据色板先找 `data.variants.cool+dark`，再找 `dark`，再找 `cool`。只写和前两步结果不同的值；两半必须是本 Seed 已有的强调色变体和深浅变体。组合补丁不是能选的变体，不写进 Template 的 `options`；其他 Seed（如深度）也可以按同一个名字写补丁。场景覆盖值同样不能改组合补丁改写的 token。
- 没有声明深浅轴的 Template 不受 Seed 里 `dark` 的影响。

检查脚本读到 style.md 里的深色块时，在每个网页视口下再用深色打开一次，截首屏和整页；第一个视口按深色调色板检查颜色，见 web-design。

## 用户 Template

用户提供品牌规范或参考时，Agent 按 Template 的形状写一份 `source: user` 的文件。对于库里已有的同类 Seed，只要值与用户规范一致就直接引用；不一致时，在作品目录里另写一份用户 Seed，并通过 `check <路径>` 校验。精神与文法从用户规范和参考中归纳；看不出来的地方写明「沿用库内某风格的文法」或询问用户，不凭空编造。

## Precedent

文件位于 `library/precedents/<名称>-<id>.md`，不分子目录。`<名称>` 是概括原作品的小写短横线短语，例如 `art-book-fair-event`。正文按维度分节（`# Narrative`、`# Layout`、`# Typography` 等），开头用一句「借鉴范围」写明只借方法；`list precedents` 的摘要取自 `# Narrative`。

| 字段 | 说明 |
| --- | --- |
| `id` | 8 位小写字母或数字，与文件名末段一致，例如 `ljwyqi6u`。全是数字或可能被读成数字的 id 要加引号 |
| `category` | 原作品是什么，英文短语，例如 `art book fair event` |
| `modality`、`view_type` | 原作品的形态：`web`、`design-system` 或 `print`（报纸、海报、书刊等印刷品）；`landing`、`portfolio`、`component-library`、`newspaper` 等 |
| `retained_for` | 没有 Template 在 `exemplars` 里引用它时必填，写明留在库里的理由 |
| `dimensions_with_reference` | 正文 `# Dimensional References` 里有深度实现参考的维度；没有这一节就写 `[]` |
| `source_url`、`source_revision`、`source_license` | 来自开源项目时三项都填，并在 `references/third-party-notices.md` 登记这份文件的路径与许可全文；来自公有领域的作品时，`source_revision` 写馆藏或文件的标识，`source_license` 写 `public-domain`，登记时写明依据。`visual_assets_included` 说明有没有带入原作品的图像 |

`core_dimensions`、`scores`、`tags` 是拆解时的描述，脚本不读。正文里引用的 `references/…` 文件必须存在。

## 字体注册表

`library/fonts.yaml` 的 `fonts` 列表，每个字体一项：

| 字段 | open | commercial | system |
| --- | --- | --- | --- |
| `family`、`kind`、`scripts` | 必填 | 必填 | 必填 |
| `license` | 必填，如 `OFL-1.1` | `proprietary` | — |
| `official` | 必填，官方页面 | 可选 | — |
| `download` | 必填，官方下载地址 | — | — |
| `css` | 可选，网页加载地址 | — | — |
| `mirrors` | 可选，仅限官方维护或可追溯到原始发布包的分发 | — | — |
| `fallback` | 必填，回退栈 | — | — |
| `alternatives` | — | 必填：`family`（已登记的开源字体）与 `note`（差异说明） | — |

`scripts` 使用 `latin`、`greek`、`cyrillic`、`han-simplified`、`han-traditional`、`kana`、`hangul`。全部链接使用 https。`check` 只校验字段，`check --links` 联网确认链接可访问。

## 机检规则

Seed 和 Template 可以把可量化的版式规则声明成 `checks`，检查脚本 `scripts/inspect_page.mjs` 按声明测量，制作方不必再为每件作品手写测量代码。

```yaml
checks:
  roles:
    panel: 墙里的每块板
    main: 每面墙的主板，同时标 panel
  rules:
    - kind: dominant
      group: wall
      item: panel
      main: main
      min: dominant-ratio
```

- `roles` 是角色名到一句标注说明的映射。制作方按说明给元素加 `data-mk="<角色>"`，一个元素可以有多个角色。
- `rules` 的种类与参数：

| 种类 | 参数 | 量什么 |
| --- | --- | --- |
| `seams` | `group` `item` `max` | 每个 group 里相邻两个 item 的间隙 |
| `dominant` | `group` `item` `main` `min`，可选 `exclude` | main 的面积与其余最大一个 item 之比；exclude 的不参与 |
| `fill` | `text` `box` `min` | text 最宽一行与所在 box 内宽之比；在海报、演示文稿的每一页和网页的第一个视口上判定 |
| `covers` | `item` `over` `count`，可选 `avoid` | 每个 item 压住几个 over（按 item 实际在最上层的点取样）；avoid 是颜色 token，压在这种底色上也算不合格 |
| `axis` | `item` `tolerance`，可选 `field` | item 每一行中点离中轴的偏差，按版面宽度计；在 field 里时以 field 的中线为轴。`fill` 和 `axis` 量行宽时，用 `position: absolute` 挂在行外的小标（如「示例」）不算在行内 |
| `max-size` | `item` `than` | item 的字号不大于 than |
| `area` | `item` `of` `min` `max` | 每个 item 落在所在 of 里的面积占 of 的比例 |
| `sink` | `item` `over` `min` `max`，可选 `every` | over 压住 item 的深度：逐字取被压得最深的一列，占整个词的笔画高的比例。最深的那个字在 min–max 之间，没有字超过 max；over 同时标了 every 的角色时，每个字都要在 min–max 之间。截图量，见下方 |
| `backdrop` | `item` `ceiling` | item 里每行文字底下的照片亮度：文字设成透明后截图，取每行外框里第 95 百分位的亮度，不亮于颜色 token ceiling。装饰层（`aria-hidden`、`data-inspect-ignore`）和自带底色的元素（按钮）不算。截图量，见下方 |
| `scale` | `group` `item` `than` `min`，可选 `optional` | 每个 group 里 item 的字号与同组最大的 than 之比；组里没有 than 时不比较。整页都没有 than 时报 not measured；than 是可有可无的元素（如关键数字）时写 `optional: true`，整页没有就只写一句说明，不算发现 |

- 阈值写 token 名或数字。token 名在检查时按视口宽度取 style.md 里对应断点的值，所以手机上用手机断点的值；不为阈值另造数字。
- 只写要点或本场景适配里明文规定的规则。「约三分之一」这类没有 token 的说法不写成规则。
- `check` 校验种类、参数、角色是否在同一 Template 的 Seed 或场景规则里声明过，以及阈值 token 是否存在。
- `resolve` 只在 `graphic`、`web` 和 `slides` 场景输出「机检」一节：角色说明、规则的中文描述和一段 `json musekit-checks` 机读块。
- `sink` 和 `backdrop` 靠截图量：海报、演示文稿的每一页、网页的每个视口和宽度扫描里都量，量完把页面原样复位；深色复测不量 `sink`；`backdrop` 在每个视口的深色复测里按深色的 `ceiling` 再量一次，因为深色页面换了照片。
- 检查脚本对没有标记的角色报「not measured」，不当作通过。演示文稿逐页测量：某个角色只在部分页面出现时，没有它的页面不报，整份都没有才报。

