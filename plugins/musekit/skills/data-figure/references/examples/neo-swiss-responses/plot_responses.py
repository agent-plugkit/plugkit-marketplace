#!/usr/bin/env python3
"""学术出版示例：全部原始点、均值和样本 SD，宽 160 mm。

颜色和字体取自 musepool 解析出的 style.md（场景 data），字号与线宽按出版规范。
依赖 matplotlib；不属于插件的检索运行依赖。

运行：python3 plot_responses.py <style.md> <输出目录> [--fonts <字体文件目录>]
"""
import argparse
import csv
import json
import statistics
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib import colors, font_manager  # noqa: E402

WIDTH_MM, HEIGHT_MM = 160, 56
MM = 1 / 25.4
# 期刊图用白底：印在白纸上不多出一块 paper 色底。
BACKGROUND = "#FFFFFF"


def read_tokens(path: Path) -> dict:
    """读 style.md 的 frontmatter 里 tokens 一段，每行一个 JSON 值。"""
    tokens, inside = {}, False
    for line in path.read_text(encoding="utf-8").split("---\n")[1].splitlines():
        if not line.startswith(" "):
            inside = line == "tokens:"
        elif inside and not line.startswith("    "):
            key, value = line.strip().split(": ", 1)
            tokens[key] = json.loads(value)
    return tokens


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("style", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("--fonts", type=Path, help="放 style.md 所列字体文件的目录")
    args = parser.parse_args()
    tokens = read_tokens(args.style)

    # 注册字体目录里的字体，并删掉系统里的同名字体：否则 findfont 仍可能取系统那份。
    local = set()
    if args.fonts:
        root = args.fonts.resolve()
        files = sorted(root.glob("*.[ot]tf"))
        for font in files:
            font_manager.fontManager.addfont(str(font))
        local = {font_manager.FontProperties(fname=font).get_name() for font in files}
        font_manager.fontManager.ttflist = [
            f for f in font_manager.fontManager.ttflist if f.name not in local or Path(f.fname).resolve().parent == root]
    for name in local:
        path = Path(font_manager.findfont(font_manager.FontProperties(family=name), fallback_to_default=False))
        if path.resolve().parent != root:
            raise SystemExit(f"{name} 取到了字体目录之外的 {path}")
    plt.rcParams.update({
        "font.family": [tokens["font-text"], tokens["font-cjk"], "DejaVu Sans"],
        "font.size": 8,
        "svg.fonttype": "path",
        "pdf.fonttype": 42,
    })

    groups = {"A": [], "B": []}
    source = Path(__file__).with_name("responses.csv")
    with source.open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            groups[row["condition"]].append(float(row["response_ms"]))

    ink, muted, accent = tokens["ink"], tokens["ink-muted"], tokens["accent"]
    # 灰带是墨色的 16%，直接调成不透明的灰：竖线不会从带子里透出来，黑白打印也看得见。
    band = tuple(1 - 0.16 * (1 - channel) for channel in colors.to_rgb(ink))
    # 坐标直接用毫米，左上角是原点：版面按栏线排，不让 matplotlib 决定位置。
    fig = plt.figure(figsize=(WIDTH_MM * MM, HEIGHT_MM * MM), facecolor=BACKGROUND)
    ax = fig.add_axes((0, 0, 1, 1), facecolor=BACKGROUND)
    ax.set(xlim=(0, WIDTH_MM), ylim=(HEIGHT_MM, 0))
    ax.axis("off")

    def line(x, y, color=ink, width=0.75, alpha=1.0, z=1.0):
        ax.plot(x, y, color=color, linewidth=width, alpha=alpha, solid_capstyle="butt", zorder=z)

    # 左边一栏写名字，右边是横向的刻度；两组上下对齐，用同一把尺。
    left, right, names, top, row_height = 34.0, 160.0, 28.0, 0.5, 21.0
    low, high = 10, 23
    position = lambda value: left + (value - low) / (high - low) * (right - left)
    bottom = top + row_height * len(groups)
    # 每个刻度是一条竖线，数字挂在线的右边；第一条加重，是整张图的左轴。
    for tick in range(low, high, 2):
        x = position(tick)
        line([x, x], [top, bottom + 5], width=0.75 if tick == low else 0.5, alpha=1 if tick == low else 0.22)
        ax.text(x + 1, bottom + 5, str(tick), va="bottom", fontsize=8, color=muted)
    ax.text(0, bottom + 5, "Response (ms)", va="bottom", fontsize=8, color=ink)

    for index, (key, values) in enumerate(groups.items()):
        y0 = top + index * row_height
        mean, sd = statistics.mean(values), statistics.stdev(values)
        for span in ([0, names], [left, right]):
            line(span, [y0, y0], z=2)
        ax.text(0, y0 + 2.2, f"Condition {key}", va="top", fontsize=9, color=ink)
        # 三样东西靠形状分开：墨点是每一次观测，灰带是均值 ± 1 SD，强调色的竖线是均值，数值挂在它旁边。
        center = y0 + 13
        ax.fill_betweenx([center - 3.2, center + 3.2], position(mean - sd), position(mean + sd),
                         color=band, linewidth=0, zorder=2)
        line([position(mean)] * 2, [y0 + 2.2, center + 4.8], color=accent, width=2.25, z=3)
        ax.text(position(mean) + 1.4, y0 + 2.2, f"{mean:.1f} ± {sd:.1f}", va="top", fontsize=9, color=ink,
                bbox={"facecolor": BACKGROUND, "edgecolor": "none", "pad": 1}, zorder=2.5)
        # 四个值各不相同，画在同一条线上就不会重叠；横向位置只表示响应时间，不表示先后。
        ax.scatter([position(v) for v in values], [center] * len(values), s=36, facecolor=ink, edgecolor="none", zorder=4)
    for span in ([0, names], [left, right]):
        line(span, [bottom, bottom], z=2)

    ax.text(0, HEIGHT_MM - 0.6, "n = 4 per condition. Dots, single observations; vertical bar, mean; "
            "grey band, ±1 sample SD. Synthetic teaching data.", va="bottom", fontsize=7, color=muted)

    args.out.mkdir(parents=True, exist_ok=True)
    for suffix in ("svg", "pdf"):
        fig.savefig(args.out / f"responses.{suffix}", facecolor=BACKGROUND)
    fig.savefig(args.out / "responses.png", dpi=300, facecolor=BACKGROUND)
    print("\n".join(str(args.out / f"responses.{s}") for s in ("svg", "pdf", "png")))


if __name__ == "__main__":
    main()
