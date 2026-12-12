# 制作方法

## 选工具

- **静态图（默认）**：用当前环境已有的标准绘图库，例如 Python 的 matplotlib。数据从文件读取，脚本和数据放在作品目录里，运行一次就能重新生成成品。
- **网页里的图**：页面本身用 style.md 的 CSS 变量时，可以直接写 SVG，或用 D3、Vega-Lite 这类库；数据仍从文件或页面里的 JSON 读取，不把数值手写进路径坐标。
- 不用生图工具画数据图，也不把截图描摹成图。

## 把 style.md 接进绘图工具

style.md 的 frontmatter 是给工具读的值。读取 `tokens` 和 `data` 两段，映射成工具的参数，不另起一套颜色和字号。

适配写了就按适配：style.md「本场景适配」写了某个元素用什么颜色、线宽、不透明度，或焦点怎么画（靠形还是靠色、用哪个 token），按适配；下面这张表和后面的默认样式只用在适配没写的地方。数据色板说明里的强调做法也一样，只在适配没写焦点画法时用。

| style.md | 用在 |
| --- | --- |
| `paper` | 图的背景；导出 PNG 时背景不透明。学术出版用白底，见 profile |
| `ink` | 图题、数值标注、坐标轴线 |
| `ink-muted` | 刻度文字、副标题、图注与来源；网格线用它叠 35 % 不透明度。风格没有 `ink-muted` 时用 `ink` |
| `accent` | 结论句指向的那一项；只强调一项时，其余序列用 `ink-muted`。用了分类色板就不再用 `accent` |
| `data.categorical` | 序列身份，按顺序取用，不循环、不跳号。唯一的例外是 style.md 标出的近出错色：页面同时出现出错状态时跳过它，后面的颜色依次前移，并在交付说明里写明。剂量、等级这类有顺序的少量类别仍按身份取色，图例和标注按顺序排列；要让读者读出大小时改用顺序色板，跳过太接近纸面、看不清的前几档 |
| `data.sequential` | 数值大小：第一色最接近纸面，越往后离纸面越远（浅色纸面上由浅到深，深色纸面上由深到浅） |
| `data.diverging` | 相对基准的方向，中点对应基准值 |
| `font-text`、`font-cjk` | 全部文字；西文和数字（包括刻度）用 `font-text`，本场景适配另有规定时按适配；中文回退到 `font-cjk` |
| `size-title`、`size-body`、`size-meta` | 图题；副标题、刻度与数值标注；图注与来源。刻度放不下或压过数据时可以退到 `size-meta`，数值标注保持 `size-body` |
| `rule-width` | 坐标轴线和网格线的线宽。数据线要明显更粗；style.md 没有数据线宽和点径，按目标尺寸自定，写进交付说明 |

style.md 的字号按网页参照尺寸给出（像素）。图按目标宽度导出后会缩放显示，所以按最终展示宽度检查：文章配图在正文宽度下，数值标注要和正文差不多大；刻度退到 `size-meta` 时，缩放后不小于 12 px。缩放后太小时，把整套字号按同一比例放大，不只放大其中一个。学术出版用期刊规定的字号（磅），见[学术出版 profile](academic.md)。`canvas-width`、`columns`、`margin` 是网页的参照值，数据图不用：画布宽取展示宽度，四周留白按刻度和标注所需，取间距阶梯上的值。

间距按看得见的字面量：文字到文字、文字到刻度线或图区边、文字到画布边，都从字形的墨迹边量起，不从文字框或行框量。行框在字形上下多出字体自带的留白，多出多少因字体和字符而异（中文、数字、带降部的西文各不相同）；按行框排，32 px 的间距会排成四十多 px。风格的间距 Seed 要求区块起点落在 8 的倍数上时，在数据图里只管间距本身：间距取阶梯上的值、按字墨量，区块的绝对起点不必落在 8 的倍数上（按字墨排，起点由字墨上沿决定）。

### matplotlib

- 字体：style.md「字体」一节有每款字体的下载地址。本机没有时先问用户能不能下载（说明字体名和来源）；同意就把字体文件放进作品目录，用 `matplotlib.font_manager.fontManager.addfont(路径)` 注册后再设 `font.family`，不依赖系统里碰巧装了什么字体。只注册还不够：系统里装了同名字体时，取字体仍可能取到系统那份（版本不同，字宽和字形也可能不同），PNG 和检查用的 SVG 就不是同一套字。注册之后、第一次取字体之前，把 `fontManager.ttflist` 里和作品目录字体同名、文件却不在作品目录的条目删掉；同一族在系统里的其他字重会一起删掉，所以要用的字重都放进作品目录。再用下面的 `findfont` 逐个角色打印实际文件，路径不在作品目录下时停下来查。`font.family` 写成列表（西文字体在前、中文字体在后），中文才不会显示成方框。
- 取不到字体（用户不同意、问不到或没有网络）时用替代字体，不擅自下载：
  - style.md 写了哪些字体角色（`font-display`、`font-text`、`font-cjk`、`font-label`、`font-mono` 等），就各选一款本机已有的开源字体，按各自字体栈的顺序找。同一设计的地区版本可以直接替代，例如 Source Han Sans CN 代 Noto Sans SC。栈里的商业字体（Helvetica Neue、Arial、苹方、微软雅黑等）跳过，替代字体会进 PNG，也可能嵌进 PDF 或转成 SVG 路径。西文和数字都找不到时用 matplotlib 自带的 DejaVu Sans（衬线风格用 DejaVu Serif）；它不装在系统里，浏览器打开活文字的 SVG 时找不到它，所以这时交付的 SVG 用 `"path"`。中文找不到开源字体时停下来告诉用户，不出方框。
  - 中文按类替代：宋体代宋体，黑体代黑体，仿宋代仿宋（本机没有开源仿宋时，这一段整段用宋体加淡墨，不在一句里混两种字形）。某个角色要的那一类本机一款开源字体都没有（例如要宋体，只装了开源黑体），而又问不到用户能否下载时，用另一类代替，不停下；交付说明「字体」一项的第一句写明丢了什么，例如标题组靠宋黑对比分层的风格，替代后这层对比没有了，去色后认风格也少了这一条。
  - 缺 style.md 要的字重时，取浏览器按 CSS 字重匹配会选的那一款，例如要 600 而只有 400、500、700 时取 700。
  - PNG 和 SVG 用同一套替代字体：`font.family` 写替代字体的名字和实际字重，SVG 的字体栈以它们开头（matplotlib 写进去的就是这些），后面可以接 style.md 的字体和通用族。不要把 SVG 的字体栈改成以 style.md 的字体开头，也不要把字重改回 style.md 的值，否则装了原字体的电脑上，SVG 和 PNG 会是两套字形。
  - 用 `font_manager.findfont(FontProperties(family=…, weight=…), fallback_to_default=False)` 打印每个角色实际用到的文件和字重。`.ttc` 字体集合只会读到第一个字面，它可能是最粗的一款，要核对实际字重。
  - 交付说明的「字体」一项写：style.md 要的字体、实际用的字体（文件和字重）、为什么没用原字体、替代后看得出的差异（字宽、字重、数字字形），以及换回的办法（把字体文件放进作品目录，重跑脚本）。
- 可变字体和等宽数字：matplotlib 只读可变字体的默认实例（默认字重因字体而异，可能是 100 也可能是 600），也开不了 OpenType 特性，style.md 的 `tabular-nums` 在图里不生效。要用可变字体的某个字重、或要等宽数字时，用 fontTools 做成静态的工作副本，存进作品目录的 `fonts/`，只注册这些副本，不注册可变字体本身；PNG、交付 SVG 和检查 SVG 的 `@font-face` 都指向同一批副本，三处才是同一套字形：

  ```python
  from fontTools.ttLib import TTFont
  from fontTools.varLib import instancer

  def working_copy(src, out, weight):
      font = TTFont(src)
      if "fvar" in font:  # 可变字体：定在要的字重，其余轴取默认值
          axes = {a.axisTag: a.defaultValue for a in font["fvar"].axes}
          font = instancer.instantiateVariableFont(font, {**axes, "wght": weight}, updateFontNames=True)
          font["OS/2"].usWeightClass = weight
      swap = {}  # tnum 的单替换：默认数字字形 → 等宽数字字形
      gsub = font["GSUB"].table if "GSUB" in font else None
      for record in gsub.FeatureList.FeatureRecord if gsub else []:
          if record.FeatureTag == "tnum":
              for index in record.Feature.LookupListIndex:
                  for sub in gsub.LookupList.Lookup[index].SubTable:
                      swap.update(getattr(getattr(sub, "ExtSubTable", sub), "mapping", None) or {})
      for table in font["cmap"].tables:  # 让数字码位直接指向等宽字形
          table.cmap.update({code: swap[glyph] for code, glyph in table.cmap.items() if glyph in swap})
      font.save(out)
  ```

  每个要用的字重做一份（例如 `Archivo-800-tnum.ttf`），做完打印 0–9 的步进宽度（`font["hmtx"][cmap[ord(c)]][0]`），应当全部相等。字体没有 `tnum` 特性时数字保持原样，交付说明写明数字不等宽。
- 文字定位：用 `va="baseline"` 按基线放文字，字面的上下左右沿用 `matplotlib.textpath.TextPath((0, 0), 文字, size=字号磅值, prop=同一个 FontProperties).get_extents()` 算：单位是磅、y 向上，乘 96/72 换成像素后，字面顶 = 基线 − `y1`，字面底 = 基线 − `y0`；齐左时字面左缘 = 锚点 x + `x0`，要让字面贴齐左轴就把锚点左移 `x0`。齐右和居中的 `ha="right"`、`ha="center"` 对齐的是字的步进宽度：行首行尾是全角标点或空格时（「虚构示例数据。」），步进宽度比字墨多出大半个字宽：17px 字号实测齐右时字墨右缘离对齐线 11px，居中时字墨中线偏左 5px。这时用 `ha="left"`，锚点取「右缘 − `x1`」或「中线 − (`x0` + `x1`) ÷ 2」。数字和不带标点的文字用 `ha="right"`、`ha="center"` 只差约 1px，可以直接用。`va="top"` 和 `get_window_extent()` 对齐的是行框，不是字面。字面比例因字体和字符而异，不要写死一个系数，换了替代字体也要重新算。
- 导出后检查中文、负号和上下标都正确。
- 尺寸：`figsize` 以英寸为单位。文章配图按 96 dpi 设计版面：`figsize` = 显示宽度 px ÷ 96，字号 pt = px × 0.75。PNG 导出时 `dpi` = 96 × 倍率，高清屏取 2，例如 680 px 宽的图导出 1360 px；SVG 的原生宽度就是显示宽度。matplotlib 写出的 SVG 以 pt 为单位（680 px 宽写成 `width="510pt"`，字号、坐标也是 pt）。浏览器按 1 pt = 4/3 px 显示，仍是 680 px；排版软件这类按 pt 读尺寸的工具会把它当成 510 宽。所以屏幕上看的图交付 SVG 时，把根元素的 `width`、`height` 改成 px（数值乘 4/3，`width="680px"`），`viewBox` 不动；检查脚本两种单位都认。学术出版按毫米设置，见 profile。
- 样式：去掉上、右两条轴线；网格只留数值方向，线宽 `rule-width`，颜色 `ink-muted`，不透明度 0.35（`alpha=0.35`）。
- 导出：PNG 用 `savefig(..., dpi=..., facecolor=paper)`；交付的 SVG 默认转路径（`svg.fonttype: "path"`）：网页用 `<img>` 嵌入 SVG 时不加载外部字体，交给排版方的电脑也多半没装这些字体。只有确知它会内联进加载了这些网页字体的页面，或用户要在编辑软件里改字时，才交付活文字（`"none"`）。放进网页的 SVG 转路径后屏幕阅读器读不到字：根元素加 `role="img"`，紧跟着写 `<title>`（图题）和 `<desc>`（结论和图注），交付说明附同样的替代文字。`"none"` 不嵌入字体，字体栈里可以留着授权不明的回退字体，栈尾接通用族（`serif` 或 `sans-serif`）；`"path"` 和 PDF 会把字形嵌进文件，只用开源字体。
- 检查用的 SVG：检查脚本从 SVG 的活文字读事实和字体。交付不含 SVG，或交付的 SVG 用 `"path"` 时，同一张图另导一份 `svg.fonttype: "none"` 的 SVG 放进 `review/`，只给检查用。检查脚本用浏览器渲染这份 SVG，字体从系统里取：在它的 `<style>` 里写 `@font-face`，`src` 指向作品目录的字体文件，否则本机没装的字体会回退，检查看到的字形和 PNG 不同。

## 数据处理

读取原始列名、单位和缺失值，保留用于作图的数据文件。需要汇总时在脚本里计算，并在图注写明聚合对象和统计量。排序、筛选、换算和变换都写在脚本里，不在表格软件里手改后再读入。

## 标注

- 序列不超过 4 个时直接在数据旁标注序列名，可以不放图例；更多时用图例，并按图上的顺序排列。分面或矩阵里每个分面、每一行已经写着序列名时，不再另放图例。
- 只标注结论需要的数值，不给每个点都写数字。
- 差值和变化量带符号：正值写「+450」，负值用减号「−120」（U+2212，不用连字符），零写「0」；刻度和标注用同一种写法。横向的差值条负值向左画，数值标在条的外端外侧，正负两边离条端的距离相同。
- 直接标注相撞时（两条标注的字面间距小于 4px），标注让位、数据点不动：沿数值轴把相撞的标注各向外推开一半，字面之间留至少 4px；推开时不越过另一侧，原来在数据点右边的仍在右边。推开的距离超过一行字高时，改用一条细引线连到数据点，或把这几项收进图例。
- 「示例数据」声明写进图内图注末尾，用 `size-meta` 和 `ink-muted`；学术图见 profile。
