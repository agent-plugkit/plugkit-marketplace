#!/usr/bin/env python3
"""文章配图：三座城市 2025 年每月共享单车骑行量（虚构示例数据），正文栏宽 680 px。

颜色、字体和字号取自 musepool 解析出的 style.md（editorial-serif · forest · 场景 data）。
版面按 96 dpi 以像素设计：figsize = px / 96，字号 pt = px × 0.75，线宽 pt = px × 0.75。
依赖 matplotlib 与 fontTools（matplotlib 自带依赖）；不用 pandas。

运行：python3 plot_rides.py [--style style.md] [--data rides.csv] [--out .] [--fonts <字体目录>]

字体：--fonts 指向放着 style.md「字体」一节所列字体文件（Source Serif 4（要有 Light）、
Noto Serif SC、Zhuque Fangsong）的目录。没给或缺字体时取本机已有的开源衬线字体（Source Han Serif SC、
Noto Serif），最后回退到 matplotlib 自带的 DejaVu Serif；字体栈里的 Georgia、Times New Roman 是商业字体，跳过。
没有仿宋时，说明和图注整段改用中文衬线加淡墨。数字全部用西文衬线的等高数字，不用等宽字体。PNG 和 SVG 用同一款
字体和字重，打印实际用到的字体文件，写进交付说明。
"""
import argparse
import csv
import json
import os
import re
from pathlib import Path
from urllib.parse import quote

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib import font_manager  # noqa: E402
from matplotlib.lines import Line2D  # noqa: E402
from matplotlib.textpath import TextPath  # noqa: E402

HERE = Path(__file__).resolve().parent
DPI = 96
WIDTH_PX = 680
PNG_SCALE = 2  # 高清屏：680 px 显示宽度导出 1360 px

CITY_ORDER = ["临川", "白沙", "北渡"]  # 图例和线尾标注的顺序按图上自上而下的位置
FOCUS = "北渡"  # 图题指向的那一项，用 accent；其余用 ink-muted
MONTH_LABELS = [f"{m} 月" for m in range(1, 13)]  # 数字与汉字之间统一留空格，同导语

# 垂直版面（px，自上而下），间距取自 style.md 的 space-scale，量的是字面（墨迹）之间的空，不是行框。
LAYOUT = {
    "top": 32,
    "figure": 112,        # 大数的字号，图题的四倍；大数、图题和两行说明上下齐平
    "figure_to_text": 24,
    "head_to_plot": 56,
    "plot_height": 300,
    "plot_to_note": 56,   # 含月份刻度的高度
    "note_gap": 12,
    "bottom": 32,
    "left": 32,           # 大数、刻度和图注共用的左缘
    "plot_left": 72,      # 坐标区的左缘，给纵轴刻度留位
    "plot_right": 72,     # 线尾的城市名在坐标区右侧
}


def read_style(path: Path) -> dict:
    """读 style.md 的 frontmatter：tokens 与 data 两段，每行一个 JSON 值。"""
    lines = path.read_text(encoding="utf-8").split("---\n")[1].splitlines()
    style, section = {"tokens": {}, "data": {}}, None
    for line in lines:
        if not line.startswith(" "):
            section = line.rstrip(":") if line.rstrip(":") in style else None
        elif section and line.startswith("  ") and not line.startswith("    "):
            key, value = line.strip().split(": ", 1)
            style[section][key] = json.loads(value)
    return style


def px(value: str | float) -> float:
    return float(re.sub("px$", "", value)) if isinstance(value, str) else float(value)


def pt(value) -> float:
    """像素换算成 matplotlib 的磅（96 dpi 下 1 px = 0.75 pt）。"""
    return px(value) * 0.75


def css_weight(family: str, wanted: int) -> int:
    """家族里没有要的字重时，取浏览器按 CSS 字重匹配会选的那一款，PNG 和 SVG 才是同一个字面。"""
    have = sorted({f.weight if isinstance(f.weight, int) else font_manager.weight_dict.get(f.weight, 400)
                   for f in font_manager.fontManager.ttflist if f.name == family and f.style == "normal"})
    if not have or wanted in have:
        return wanted
    up, down = [w for w in have if w > wanted], [w for w in have if w < wanted][::-1]
    if wanted > 500:
        order = up + down
    elif wanted < 400:
        order = down + up
    else:
        order = [w for w in up if w <= 500] + down + [w for w in up if w > 500]
    return order[0]


def register_fonts(font_dir: Path | None) -> set[str]:
    """注册字体目录里的字体，删掉系统里的同名字体（否则 findfont 仍可能取系统那份），返回注册的族名。"""
    if font_dir is None:
        return set()
    root = font_dir.resolve()
    files = sorted(root.glob("*.[ot]tf"))
    for font in files:
        font_manager.fontManager.addfont(str(font))
    local = {font_manager.FontProperties(fname=font).get_name() for font in files}
    font_manager.fontManager.ttflist = [
        f for f in font_manager.fontManager.ttflist if f.name not in local or Path(f.fname).resolve().parent == root]
    return local


def setup_fonts(tokens: dict) -> tuple[list[str], int, list[str]]:
    """确定实际使用的字体，返回正文的 font.family 列表、半粗实际用的字重和仿宋的 family 列表。"""
    names = {f.name for f in font_manager.fontManager.ttflist}
    # style.md 的字体取不到时只用开源替代：Source Han Serif SC 与 Noto Serif SC 是同一设计，里面的西文就来自 Source Serif
    latin = next((n for n in (tokens["font-text"], tokens["font-cjk"], "Source Han Serif SC", "Noto Serif") if n in names), "DejaVu Serif")
    cjk = next((n for n in (tokens["font-cjk"], "Source Han Serif SC") if n in names), None)
    if cjk is None:
        raise SystemExit(f"没有找到 {tokens['font-cjk']} 或开源的中文衬线字体：用 --fonts 指向字体目录")
    family = list(dict.fromkeys([latin, cjk, "DejaVu Serif"]))
    # 仿宋只给中文的另一种声音；缺字或没有时整段落回中文衬线，不在一句里混两种字形。
    # 仿宋里的「1」像字母 I，所以西文衬线排在仿宋前面，数字先取它。
    voice = [latin, tokens["font-voice"], *family[1:]] if tokens["font-voice"] in names else family
    return family, css_weight(latin, int(tokens["weight-strong"])), voice


def read_rides(path: Path) -> dict[str, list[float]]:
    series: dict[str, dict[int, float]] = {}
    with path.open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            year, month = row["month"].split("-")
            assert year == "2025", row
            series.setdefault(row["city"], {})[int(month)] = float(row["rides_10k"])
    for city, months in series.items():
        missing = sorted(set(range(1, 13)) - set(months))
        assert not missing, f"{city} 缺少月份 {missing}"  # 有缺失时不能无说明地连线
    return {city: [series[city][m] for m in range(1, 13)] for city in CITY_ORDER}


def ink_extent(text: str, size: float, family: list[str], weight: int = 400) -> tuple[float, float]:
    """字面相对基线的下沿和上沿（px，向上为正）：按 methods 用 TextPath 量墨迹，不用行框。"""
    box = TextPath((0, 0), text, size=pt(size), prop=font_manager.FontProperties(family=family, weight=weight)).get_extents()
    return box.y0 / 0.75, box.y1 / 0.75


def fmt(value: float) -> str:
    return f"{value:g}"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--style", type=Path, default=HERE / "style.md")
    parser.add_argument("--data", type=Path, default=HERE / "rides.csv")
    parser.add_argument("--out", type=Path, default=HERE)
    parser.add_argument("--fonts", type=Path, help="放 style.md 所列字体文件的目录")
    args = parser.parse_args()

    style = read_style(args.style)
    t = style["tokens"]
    paper, ink, muted, accent = t["paper"], t["ink"], t["ink-muted"], t["accent"]
    size_title, size_body, size_meta = px(t["size-title"]), px(t["size-body"]), px(t["size-meta"])
    rule = px(t["rule-width"])

    local = register_fonts(args.fonts)
    family, strong, voice = setup_fonts(t)
    light = css_weight(family[0], int(t["weight-figure"]))
    plt.rcParams.update({
        "font.family": family,
        "font.size": pt(size_meta),
        "axes.unicode_minus": False,
    })
    for name, weight in ((family[0], int(t["weight-text"])), (family[0], strong), (family[1], int(t["weight-text"])),
                         (voice[1] if voice is not family else family[0], int(t["weight-text"])), (family[0], light)):
        path = Path(font_manager.findfont(font_manager.FontProperties(family=name, weight=weight), fallback_to_default=False))
        print("font:", name, weight, "->", path)
        if name in local and path.resolve().parent != args.fonts.resolve():
            raise SystemExit(f"{name} 取到了字体目录之外的 {path}")

    rides = read_rides(args.data)
    focus = rides[FOCUS]
    lo, hi = min(focus), max(focus)
    lo_month, hi_month = focus.index(lo) + 1, focus.index(hi) + 1
    ratio = hi / lo
    others = {c: max(v) / min(v) for c, v in rides.items() if c != FOCUS}
    assert all(r < 2 for r in others.values())  # 图题「起落最大」：另两城峰谷之比都不到 2 倍
    # 图注描述另两城的季节形状，月份由数据算出。
    linchuan, baisha = rides["临川"], rides["白沙"]
    lc_peak = linchuan.index(max(linchuan)) + 1
    bs_peaks = [m for m in range(2, 12) if baisha[m - 2] < baisha[m - 1] > baisha[m]]
    assert len(bs_peaks) == 2 and min(baisha[5:8]) < min(baisha[p - 1] for p in bs_peaks), bs_peaks

    # ---- 文字（图题与说明由我创作，数字由数据算出） ----
    figure = f"{ratio:.1f}"
    title = f"{FOCUS}的骑行，随季节起落最大"
    lede = f"{hi_month} 月的骑行量约是 {lo_month} 月的 {ratio:.1f} 倍。"
    facts = "2025 年，每月共享单车骑行量，单位：万次"
    note = [f"图 1\u3000临川 {lc_peak} 月最高；白沙盛夏略有回落，{bs_peaks[0]} 月和 {bs_peaks[1]} 月各有一个高点。",
            "每城每月一个值，虚构示例数据。"]

    # ---- 版面（px） ----
    # 文字按基线放：大数的字面定出一组的上下缘，图题顶着上缘，说明的末行压着下缘。
    L = LAYOUT
    weight = int(t["weight-text"])
    size_voice = size_meta + 2 if voice is not family else size_meta  # 仿宋笔画细，比同级的宋体大
    below, above = ink_extent(figure, L["figure"], family, light)
    head_top, base = L["top"], L["top"] + above
    head_bottom = base - below
    box = TextPath((0, 0), figure, size=pt(L["figure"]), prop=font_manager.FontProperties(family=family, weight=light)).get_extents()
    text_x = L["left"] + (box.x1 - box.x0) / 0.75 + 8 + size_title + L["figure_to_text"]
    title_base = head_top + ink_extent(title, size_title, family, strong)[1]
    facts_base = head_bottom + ink_extent(facts, size_voice, voice, weight)[0]
    lede_base = (title_base + facts_base) / 2 + 3
    plot_top = head_bottom + L["head_to_plot"]
    plot_bottom = plot_top + L["plot_height"]
    y, note_bases = plot_bottom + L["plot_to_note"], []
    for i, line in enumerate(note):
        low, high = ink_extent(line, size_voice, voice, weight)
        note_bases.append(y + high)
        y += high - low + (L["note_gap"] if i < len(note) - 1 else L["bottom"])

    W, H = WIDTH_PX, round(y)
    fig = plt.figure(figsize=(W / DPI, H / DPI), dpi=DPI, facecolor=paper)

    def fy(top_px: float) -> float:  # 像素（自上而下）→ figure 坐标（自下而上）
        return 1 - top_px / H

    def put(x: float, base_px: float, text: str, size: float, fam: list[str], w: int, color: str):
        fig.text(x / W, fy(base_px), text, ha="left", va="baseline", color=color, fontsize=pt(size), family=fam, fontweight=w)

    put(L["left"] - box.x0 / 0.75, base, figure, L["figure"], family, light, ink)
    put(text_x - L["figure_to_text"] - size_title, base, "倍", size_title, family, strong, ink)
    put(text_x, title_base, title, size_title, family, strong, ink)
    put(text_x, lede_base, lede, size_voice, voice, weight, ink)
    put(text_x, facts_base, facts, size_voice, voice, weight, muted)
    for line, line_base in zip(note, note_bases):
        put(L["left"], line_base, line, size_voice, voice, weight, muted)

    # ---- 图区：齐左，退后的网格，强调一条线 ----
    ax = fig.add_axes((L["plot_left"] / W, fy(plot_bottom),
                       (W - L["plot_left"] - L["plot_right"]) / W, L["plot_height"] / H))
    ax.set_facecolor(paper)
    months = list(range(1, 13))
    ax.set_xlim(0.6, 12.15)  # 右端紧贴 12 月，线尾标注落在网格线之外
    ax.set_ylim(0, 400)  # 从 0 起：「4.4 倍」在图上就是两点高度之比
    ax.set_yticks(range(0, 401, 100))
    ax.set_xticks(months, MONTH_LABELS)
    for side in ("top", "right", "left"):
        ax.spines[side].set_visible(False)
    ax.spines["bottom"].set_color(ink)
    ax.spines["bottom"].set_linewidth(pt(rule))
    ax.yaxis.grid(True, color=muted, alpha=0.3, linewidth=pt(rule))
    for line in ax.get_ygridlines():
        line.set_clip_on(False)  # 最上面一条压在坐标区的边上，裁掉半条就比别的淡
    ax.set_axisbelow(True)
    ax.tick_params(axis="both", length=0, labelsize=pt(size_meta), labelcolor=muted, pad=pt(8))
    # 刻度个位对齐；最宽的那个数左端落在大数、图注共用的左缘上
    widest = TextPath((0, 0), "400", size=pt(size_meta), prop=font_manager.FontProperties(family=family, weight=weight)).get_extents()
    ax.tick_params(axis="y", pad=pt(L["plot_left"] - L["left"]) - widest.x1)

    styles = {
        "临川": dict(color=muted, linewidth=pt(t["rule-state"]), linestyle="-", marker="o", markersize=pt(5)),
        "白沙": dict(color=muted, linewidth=pt(t["rule-state"]), linestyle=(0, (0.1, 2.4)), dash_capstyle="round", marker="o", markersize=pt(5)),
        "北渡": dict(color=accent, linewidth=pt(3), linestyle="-", marker="o", markersize=pt(8)),
    }
    for city in CITY_ORDER:
        s = styles[city]
        ax.plot(months, rides[city], zorder=4 if city == FOCUS else 3,
                markeredgecolor=paper, markeredgewidth=pt(1), clip_on=False, **s)
        # 线尾直接标注序列名；文字用 ink / ink-muted，不用序列色。
        ax.annotate(city, (12, rides[city][-1]), xytext=(pt(12), 0), textcoords="offset points",
                    ha="left", va="center", fontsize=pt(size_body),
                    color=ink if city == FOCUS else muted)  # 焦点靠墨色区分，不加粗：半粗只给标题

    # 只标结论需要的两个值：北渡的低谷与高峰。
    # 低谷写在点的下方，高峰写在上方：字面离点心 12 px，按基线放。
    _, top = ink_extent(fmt(lo), size_body, family)
    for month, value, dy in ((lo_month, lo, -(12 + top)), (hi_month, hi, 12)):
        ax.annotate(fmt(value), (month, value), xytext=(0, pt(dy)), textcoords="offset points",
                    ha="center", va="baseline", fontsize=pt(size_body), color=ink)

    args.out.mkdir(parents=True, exist_ok=True)
    stem = args.out / "rides-by-month"
    # 交付的 SVG 转成路径：不知道杂志用 <img> 还是内联嵌入，<img> 不加载外部字体。
    # 根元素的宽高写成 px（matplotlib 写的是 pt，按 pt 读尺寸的排版软件会当成 510 宽）；转路径后读屏读不到字，补 title 和 desc。
    def save_svg(path: Path, fonttype: str) -> str:
        with plt.rc_context({"svg.fonttype": fonttype}):
            fig.savefig(path, facecolor=paper)
        text = path.read_text(encoding="utf-8")
        return re.sub(r'(<svg[^>]*?) width="([\d.]+)pt" height="([\d.]+)pt"',
                      lambda m: f'{m[1]} width="{float(m[2]) * 4 / 3:g}px" height="{float(m[3]) * 4 / 3:g}px"', text, count=1)

    svg = Path(f"{stem}.svg")
    text = save_svg(svg, "path")
    alt = f"<title>{title}</title><desc>{lede}{facts}。{''.join(note)}</desc>"
    text = re.sub(r"(<svg[^>]*?)>", lambda m: f'{m[1]} role="img">{alt}', text, count=1)
    svg.write_text(text, encoding="utf-8")

    # 检查用的活文字版放进 review/：在实际用到的字体之后接上 style.md 的开源字体与通用 serif，
    # 页面加载了这些网页字体、要内联嵌入时也可以用它；没有这些字体的电脑仍落到衬线体，而不是无衬线。
    (args.out / "review").mkdir(exist_ok=True)
    svg = args.out / "review" / svg.name
    text = save_svg(svg, "none")
    serif = [t["font-text"], t["font-cjk"], "Source Han Serif SC"]
    stacks = [(family, [])]
    if voice is not family:
        stacks.append((voice, [t["font-voice"], "STFangsong", "FangSong"]))
    for used, extra in stacks:
        before = ", ".join(f"'{n}'" for n in used)
        after = ", ".join(f"'{n}'" for n in dict.fromkeys([*extra, *family[:2], *serif])) + ", serif"
        text = text.replace(f"font-family: {before};", f"font-family: {after};")
    # 检查脚本用浏览器渲染这份 SVG：给了字体目录时用 @font-face 指向那里的文件，
    # 否则它取系统里的同名字体（或回退），量到的字形和 PNG 不是同一套。
    if args.fonts:
        root = args.fonts.resolve()
        faces = [
            f"@font-face {{ font-family: '{f.name}'; font-weight: {f.weight}; font-style: {f.style}; "
            f"src: url('{quote(os.path.relpath(f.fname, svg.parent.resolve()))}'); }}"
            for f in font_manager.fontManager.ttflist if Path(f.fname).resolve().parent == root]
        text = text.replace('<style type="text/css">', '<style type="text/css">\n' + "\n".join(faces) + "\n", 1)
    svg.write_text(text, encoding="utf-8")
    fig.savefig(f"{stem}.png", dpi=DPI * PNG_SCALE, facecolor=paper)
    print(f"{stem}.svg（转路径）\n{svg}（活文字，供检查）\n{stem}.png  ({W * PNG_SCALE} x {H * PNG_SCALE} px; display {W} x {H})")
    print(f"{FOCUS}: min {fmt(lo)} ({lo_month} 月), max {fmt(hi)} ({hi_month} 月), ratio {ratio:.2f}")
    for c, r in others.items():
        print(f"{c}: max/min {r:.2f}")


if __name__ == "__main__":
    main()
