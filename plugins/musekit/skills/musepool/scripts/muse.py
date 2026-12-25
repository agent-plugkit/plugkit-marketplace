#!/usr/bin/env python3
"""musepool 风格库工具：只用 Python 标准库，检索与解析完全在本地进行。

  python3 scripts/muse.py list templates|seeds|fonts|precedents [--scene S] [--category C]
  python3 scripts/muse.py search [--scene S] [--seeds] 关键词...
  python3 scripts/muse.py show <template|seed|precedent id 或字体名>
  python3 scripts/muse.py resolve <template id|路径> --scene S [--variant V] [--with interface|data] [--out style.md]
  python3 scripts/muse.py compose --id ID --name 名称 --family F --seeds a,b,c [--out 路径]
  python3 scripts/muse.py fit <template> --scene S (--chars N | --em W) (--span K | --vertical) [--tracking EM] [--padding L,R] [--border L,R] [--sub-length PX] [--breakpoint B]
  python3 scripts/muse.py specimen <template id|路径> [--variant V] --out specimen.html
  python3 scripts/muse.py check [路径...] [--links]
  python3 scripts/muse.py frontmatter <路径>          # 以 JSON 打印 frontmatter，供调试

字段与命名约定见 references/schema.md。
"""
from __future__ import annotations

import argparse
import itertools
import json
import math
import os
import re
import sys
import urllib.error
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
PLUGIN = SKILL.parent.parent
LIBRARY = SKILL / "library"
SEEDS = LIBRARY / "seeds"
TEMPLATES = LIBRARY / "templates"
PRECEDENTS = LIBRARY / "precedents"
FONTS = LIBRARY / "fonts.yaml"
THIRD_PARTY = SKILL / "references" / "third-party-notices.md"
SPECIMEN = SKILL / "assets" / "specimen.html"
# 组件样张的基准片段：12 个区块的骨架（文字和要画的状态）和去色对照的零号。
COMPONENT_SKELETON = SKILL / "assets" / "components.html"

CATEGORIES = (
    "color", "typography", "grid", "spacing", "shape", "depth", "texture",
    "imagery", "iconography", "motion", "data-encoding", "device", "technique",
)
REQUIRED_CATEGORIES = ("color", "typography", "grid", "spacing")
SCENES = ("graphic", "web", "slides", "diagram", "data")
STATUSES = ("draft", "verified")
SOURCES = ("library", "user", "composed")
MODALITIES = ("web", "design-system", "print")
REQUIRED_TOKENS = {
    "color": ("paper", "ink", "accent"),
    "typography": ("font-display", "font-text", "font-cjk", "size-body"),
}
LEVELS = {"body": 4.5, "large": 3.0, "ui": 3.0}
# 同时有这两个变体的 Template 在 web 场景跟随系统深浅色切换。
SCHEME_VARIANTS = ("light", "dark")


def variant_steps(variant: str | None) -> list[str]:
    """一个变体名拆成依次套用的几步：先强调色，再深浅，写作「blue+dark」。"""
    return [step for step in (variant or "").split("+") if step]


def combine(*steps: str | None) -> str | None:
    """把几步变体名合成一个名字，例如 combine("blue", "dark") 是「blue+dark」；都没有时是 None。"""
    return "+".join(step for step in steps if step) or None


def variant_patches(variant: str | None) -> list[str]:
    """一个变体名依次要套的补丁：先强调色，再深浅，最后是两者的组合补丁「blue+dark」（Seed 写了才有）。"""
    steps = variant_steps(variant)
    return [*steps, combine(*steps)] if len(steps) > 1 else steps


def is_patch(name: str) -> bool:
    """Seed 的 variants 里写成「强调色+深浅」的组合补丁，不是能单独选的变体。"""
    return "+" in str(name)


def valid_patch(name: str, variants) -> bool:
    """组合补丁要写成「强调色变体+深浅变体」，两半都是 variants 里已有的变体，顺序不能反，否则解析时永远套不上。"""
    parts = variant_steps(name)
    return (len(parts) == 2 and parts[0] in variants and parts[0] not in SCHEME_VARIANTS
            and parts[1] in SCHEME_VARIANTS and parts[1] in variants)
# 颜色组：基础色是颜色 Seed 的 tokens，界面色是 interface，数据色板是 data。场景只给默认组合，resolve --with 再加组。
COLOR_GROUPS = ("base", "interface", "data")
SCENE_GROUPS = {"graphic": ("base",), "slides": ("base",), "diagram": ("base",),
                "web": ("base", "interface"), "data": ("base", "data")}
# 状态：每种状态有状态色、浅底（<状态>-surface）和实底上的字（on-<状态>）三个角色。
# 状态色没写时按这里的 OKLCH 色相与彩度推导，亮度解到对比度够为止。
STATES = {"info": (255, 0.13), "success": (150, 0.13), "warning": (75, 0.13), "error": (25, 0.16)}
STATE_ROLES = tuple(STATES)
STATE_LABELS = {"info": "信息", "success": "成功", "warning": "待注意", "error": "出错"}
# 推导状态色时对底的对比度：深底上同样 4.5:1 的颜色发闷，取高一些。
STATE_TARGET = {"light": 4.5, "dark": 6.0}
# 浅底从这个比例起逐 1% 往下降，直到状态色和墨放在上面都够 4.5:1，最低 STATE_TINT_MIN。
STATE_TINT = {"light": 10, "dark": 16}
STATE_TINT_MIN = 4
# 四种状态色之间、状态色与 accent 和 ink 之间至少这么远才算分得开：OKLab 距离 ×100，和数据色板的 ΔE 同一量纲。
# 比分类色（15）低，因为状态色总和图标、文字一起出现，不单靠颜色。
STATE_DISTANCE = 10
# 深底上 surface 由墨叠在纸上抬高一级，面板和弹层才浮得起来；浅底上 surface 等于纸面。
SURFACE_LIFT = 6
# 界面色清单：全库统一的角色与用途，按这个顺序推导和导出。没写的角色由 derive_role 推导。
INTERFACE_ROLES = {
    "surface": "面板、表格、弹层的底",
    "field": "输入框的底",
    "overlay": "弹层背后的遮罩",
    "rule": "装饰性分隔线，不要求对比度",
    "field-border": "输入框和其他控件的边界",
    "hover": "悬停底",
    "selected": "选中底",
    "focus": "焦点描边",
    "disabled": "禁用控件的文字、图标和边线，不要求对比度",
}
for _state, _label in STATE_LABELS.items():
    INTERFACE_ROLES[_state] = f"{_label}状态的文字、图标和边线"
    INTERFACE_ROLES[f"{_state}-surface"] = f"{_label}提示条和徽标的浅底：标题与图标用 `{_state}`，正文用 `ink`"
    INTERFACE_ROLES[f"on-{_state}"] = f"{_label}实底上的文字，例如实心徽标" + ("和危险按钮" if _state == "error" else "")


# 形态角色：全库统一的组件形态，由形态、深度 Seed 给值；没写的按这里推导，所以 Seed 只写和推导不同的地方。
# 默认值是字面值，或者「同另一个角色」（跟随它，写在它后面）。按这个顺序推导和导出。见 ADR 0007。
SHAPE_ROLES = {
    "radius-control": ("按钮、输入框、选择控件的圆角", 0),
    "radius-container": ("面板、卡片的圆角", "=radius-control"),
    "radius-overlay": ("弹层的圆角", "=radius-container"),
    "radius-badge": ("徽标、状态标签的圆角", "=radius-control"),
    "rule-width": ("分隔线、表格行线的粗细", "1px"),
    "control-border": ("控件边线的粗细", "=rule-width"),
    "rule-state": ("焦点、出错描边的粗细", "2px"),
    "elevation-raised": ("抬起的面板或按钮的阴影", "none"),
    "elevation-overlay": ("弹层的阴影", "none"),
    "control-height": ("按钮、输入框的高度", "40px"),
    "row-height": ("表格行高", "40px"),
}
SHAPE_CATEGORIES = ("shape", "depth")
# 阴影角色写 box-shadow 或 none；其余角色是一个长度，组件直接拿去当圆角、线宽和高度。
SHAPE_LENGTH = re.compile(r"0|\d*\.?\d+(?:px|rem|em)")


def shape_value_problem(name: str, value) -> str | None:
    if name not in SHAPE_ROLES or name.startswith("elevation-"):
        return None
    if not SHAPE_LENGTH.fullmatch(str(value).strip()):
        return f"形态角色 {name} 的值 {value} 不是长度（写成 0、6px 或 0.5rem 这样）"
    return None
# 形态角色之前的旧 token 名：改名后旧名不再喂给任何角色，组件会悄悄画成直角、无阴影，所以 check 报错并给出新名。
RETIRED_SHAPE_TOKENS = {
    "radius": "按钮、输入框写 `radius-control`，面板、卡片写 `radius-container`，弹层写 `radius-overlay`，徽标写 `radius-badge`",
    "shadow": "抬起的面板或按钮写 `elevation-raised`，弹层写 `elevation-overlay`",
}


# 组件清单：全库统一，Template 的「## 组件」按这个顺序逐条写这个风格怎么画；清单只定有哪些，长什么样由风格决定。
COMPONENTS = ("按钮", "输入框", "选择控件", "分段控件与标签页", "导航", "表格行",
              "徽标与状态标签", "提示", "弹层", "面板与卡片", "加载与空状态", "操作结果")
# 库内 Template 的标准：这些 Seed 类别、全部场景的适配、组件一节和组件样张。用户 Template 只要求多一个 shape。
LIBRARY_CATEGORIES = ("color", "typography", "grid", "spacing", "shape")


def derive_shape(values) -> dict[str, tuple[object, str]]:
    """values 里还没有的形态角色按默认推导；返回 {角色: (值, 说明)}，跟随的角色取被跟随者当前的值。"""
    found, current = {}, dict(values)
    for name, (usage, default) in SHAPE_ROLES.items():
        if name in values:
            continue
        if isinstance(default, str) and default.startswith("="):
            value, note = current[default[1:]], f"推导：同 `{default[1:]}`"
        else:
            value, note = default, f"推导：{css_value(default)}"
        current[name] = value
        found[name] = (value, f"{usage}（{note}）")
    return found


class MuseError(Exception):
    """用户可读的错误，退出码 2。"""


# ---------------------------------------------------------------- YAML 子集

def _strip_quoted_trailing_comment(text: str) -> str:
    """带引号的字符串或行内列表/映射后面可以跟合法的 YAML 行尾注释（# ...），先剥离再解析。"""
    if not text:
        return text
    if text[0] in "\"'":
        q = text[0]
        i = 1
        while i < len(text):
            ch = text[i]
            if q == '"' and ch == "\\" and i + 1 < len(text):
                i += 2
                continue
            if ch == q:
                if q == "'" and i + 1 < len(text) and text[i + 1] == "'":
                    i += 2
                    continue
                rest = text[i + 1:].strip()
                if not rest or rest.startswith("#"):
                    return text[:i + 1]
                return text
            i += 1
        return text
    if text[0] in "[{":
        close = "]" if text[0] == "[" else "}"
        depth, quote, i = 0, "", 0
        while i < len(text):
            ch = text[i]
            if quote:
                if quote == '"' and ch == "\\" and i + 1 < len(text):
                    i += 2
                    continue
                if ch == quote:
                    quote = ""
            elif ch in "\"'":
                quote = ch
            elif ch == text[0]:
                depth += 1
            elif ch == close:
                depth -= 1
                if depth == 0:
                    rest = text[i + 1:].strip()
                    if not rest or rest.startswith("#"):
                        return text[:i + 1]
                    return text
            i += 1
    return text


def _scalar(text: str):
    text = _strip_quoted_trailing_comment(text.strip())
    if text in ("|", ">", "|-", ">-", "|+", ">+"):
        raise MuseError("frontmatter 不支持 YAML 多行块标量（| 或 >），请改写成单行加引号的字符串")
    if text.startswith("[") and text.endswith("]"):
        inner = text[1:-1].strip()
        return [] if not inner else [_scalar(part) for part in _split_flow(inner)]
    if text.startswith("{") and text.endswith("}"):
        inner = text[1:-1].strip()
        if not inner:
            return {}
        mapping = {}
        for part in _split_flow(inner):
            pair = _split_key(part)
            if not pair:
                raise MuseError(f"无法解析的行内映射项：{part}")
            k, v = pair
            mapping[k] = _scalar(v) if v else None
        return mapping
    if len(text) >= 2 and text[0] == text[-1] and text[0] in "\"'":
        return json.loads(text) if text[0] == '"' else text[1:-1].replace("''", "'")
    if text in ("null", "~", ""):
        return None
    if text in ("true", "false"):
        return text == "true"
    if re.fullmatch(r"-?\d+", text):
        return int(text)
    if re.fullmatch(r"-?\d+\.\d+", text):
        return float(text)
    if " #" in text:
        raise MuseError(f"含 # 的值要加引号：{text}")
    return text


def _split_flow(text: str) -> list[str]:
    parts, current, quote, depth = [], "", "", 0
    i = 0
    while i < len(text):
        char = text[i]
        if quote:
            current += char
            if quote == '"' and char == "\\" and i + 1 < len(text):
                i += 1
                current += text[i]
            elif char == quote:
                quote = ""
        elif char in "\"'":
            quote = char
            current += char
        elif char in "[{":
            depth += 1
            current += char
        elif char in "]}":
            depth = max(0, depth - 1)
            current += char
        elif char == "," and depth == 0:
            parts.append(current)
            current = ""
        else:
            current += char
        i += 1
    parts.append(current)
    return [part.strip() for part in parts]


def _split_key(text: str):
    match = re.match(r"^([A-Za-z0-9_\-]+(?:\+[A-Za-z0-9_\-]+)*):(?:\s+(.*))?$", text)
    return (match.group(1), match.group(2) or "") if match else None


def load_yaml(text: str):
    """解析 Musepool 使用的 YAML 子集：块映射、块列表、标量与只含标量的行内列表。"""
    lines = []
    for raw in text.splitlines():
        stripped = raw.strip()
        if not stripped or stripped.startswith("#"):
            continue
        if "\t" in raw[: len(raw) - len(raw.lstrip())]:
            raise MuseError("YAML 缩进不能使用制表符")
        lines.append((len(raw) - len(raw.lstrip(" ")), stripped))
    if not lines:
        return {}
    value, index = _block(lines, 0, lines[0][0])
    if index != len(lines):
        raise MuseError(f"无法解析的 YAML 行：{lines[index][1]}")
    return value


def _block(lines, index, indent):
    if lines[index][1].startswith("- ") or lines[index][1] == "-":
        return _list(lines, index, indent)
    return _map(lines, index, indent)


def _map(lines, index, indent, result=None):
    result = {} if result is None else result
    while index < len(lines) and lines[index][0] == indent and not lines[index][1].startswith("-"):
        pair = _split_key(lines[index][1])
        if not pair:
            raise MuseError(f"无法解析的 YAML 行：{lines[index][1]}")
        key, rest = pair
        index += 1
        if rest:
            result[key] = _scalar(rest)
        elif index < len(lines) and (lines[index][0] > indent or (
                lines[index][0] == indent and lines[index][1].startswith("-"))):
            result[key], index = _block(lines, index, lines[index][0])
        else:
            result[key] = None
    return result, index


def _list(lines, index, indent):
    result = []
    while index < len(lines) and lines[index][0] == indent and lines[index][1].startswith("-"):
        item = lines[index][1][1:].strip()
        index += 1
        if not item:
            value, index = _block(lines, index, lines[index][0])
            result.append(value)
        elif _split_key(item) and not item.startswith(("[", '"', "'")):
            key, rest = _split_key(item)
            entry = {}
            child = indent + 2
            if rest:
                entry[key] = _scalar(rest)
            elif index < len(lines) and lines[index][0] > child:
                entry[key], index = _block(lines, index, lines[index][0])
            else:
                entry[key] = None
            if index < len(lines) and lines[index][0] == child:
                entry, index = _map(lines, index, child, entry)
            result.append(entry)
        else:
            result.append(_scalar(item))
    return result, index


def frontmatter(path: Path):
    text = path.read_text(encoding="utf-8")
    match = re.match(r"^---\n(.*?)\n---(?:\n|$)", text, re.S)
    if not match:
        raise MuseError(f"{path.name} 缺少 frontmatter")
    return load_yaml(match.group(1)) or {}, text[match.end():]


def sections(body: str, level: int = 2) -> dict[str, str]:
    marker = "#" * level + " "
    found, current, buffer = {}, None, []
    for line in body.splitlines():
        if line.startswith(marker) and not line.startswith(marker + "#"):
            if current is not None:
                found[current] = "\n".join(buffer).strip()
            current, buffer = line[len(marker):].strip(), []
        elif current is not None:
            buffer.append(line)
    if current is not None:
        found[current] = "\n".join(buffer).strip()
    return found


# ---------------------------------------------------------------- 库

class Library:
    def __init__(self):
        self.seeds, self.seed_paths = {}, {}
        for path in sorted(SEEDS.glob("*/*.md")):
            meta, body = frontmatter(path)
            meta["_body"] = body
            self.seeds[meta.get("id")] = meta
            self.seed_paths[meta.get("id")] = path
        self.templates = {}
        for path in sorted(TEMPLATES.glob("*.md")):
            self.templates[path.stem] = self.load_template(path)
        self.fonts = {font["family"]: font for font in (load_yaml(FONTS.read_text(encoding="utf-8")) or {}).get("fonts", [])}
        self.precedents = {}
        for path in sorted(PRECEDENTS.glob("*.md")):
            meta, body = frontmatter(path)
            meta["_body"], meta["_path"] = body, path
            self.precedents[meta.get("id")] = meta

    @staticmethod
    def load_template(path: Path):
        meta, body = frontmatter(path)
        meta["_body"], meta["_path"] = body, path
        return meta

    def seed(self, ref, template=None):
        """Seed 引用可以是库内 id，也可以是相对 Template 文件的 .md 路径（用户 Seed）。"""
        if isinstance(ref, str) and ref.endswith(".md"):
            base = template["_path"].parent if template and template.get("_path") else Path.cwd()
            path = (base / ref).resolve()
            if not path.exists():
                return None
            meta, body = frontmatter(path)
            meta["_body"] = body
            return meta
        return self.seeds.get(ref)

    def template(self, ref: str):
        path = Path(ref)
        if path.suffix == ".md" and path.exists():
            return self.load_template(path.resolve())
        if ref in self.templates:
            return self.templates[ref]
        raise MuseError(f"找不到 template：{ref}（可用：{', '.join(self.templates) or '无'}）")


def seed_points(seed) -> str:
    return sections(seed["_body"]).get("要点", "")


# ---------------------------------------------------------------- 颜色

def parse_color(text) -> tuple[float, float, float, float]:
    """读 #RGB、#RRGGBB、rgb() 和 rgba()：通道 0–255，透明度 0–1。"""
    text = str(text).strip()
    match = re.fullmatch(r"#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})", text)
    if match:
        digits = match.group(1)
        if len(digits) == 3:
            digits = "".join(char * 2 for char in digits)
        return (*(int(digits[i:i + 2], 16) for i in (0, 2, 4)), 1.0)
    match = re.fullmatch(r"rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)", text)
    if match:
        alpha = match.group(4)
        return (*(float(part) for part in match.group(1, 2, 3)), float(alpha) if alpha is not None else 1.0)
    raise MuseError(f"无法识别的颜色：{text}")


def flatten(color, ground) -> tuple[int, int, int]:
    """把颜色叠在不透明的底上，像浏览器一样取整到 8 位通道；不透明的颜色原样返回。"""
    *channels, alpha = color
    return tuple(round(c * alpha + g * (1 - alpha)) for c, g in zip(channels, ground[:3]))


def solid(colors, name: str) -> tuple[int, int, int]:
    color = parse_color(colors[name])
    if color[3] < 1:
        raise MuseError(f"{name} 必须是不透明的颜色：{colors[name]}")
    return flatten(color, color)


def luminance(color) -> float:
    channels = [c / 255 for c in color[:3]]
    linear = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]


def contrast(a, b) -> float:
    """两种不透明颜色的对比度；颜色可以是写法，也可以是 parse_color、flatten 的结果。"""
    colors = []
    for color in (a, b):
        parsed = parse_color(color) if isinstance(color, str) else color
        if len(parsed) == 4 and parsed[3] < 1:
            raise MuseError(f"{color} 是半透明颜色，要先叠在底上才能算对比度")
        colors.append(parsed)
    high, low = sorted(map(luminance, colors), reverse=True)
    return (high + 0.05) / (low + 0.05)


def with_alpha(color: str, alpha: float) -> str:
    r, g, b, _ = parse_color(color)
    return f"rgba({r:g}, {g:g}, {b:g}, {alpha:g})"


def hex_color(color) -> str:
    return "#%02X%02X%02X" % tuple(color[:3])


def oklch_color(lightness: float, chroma: float, hue: float) -> tuple[int, int, int]:
    """OKLCH 转 8 位 sRGB；超出色域时只降彩度，亮度和色相不变。"""
    def linear(c):
        a, b = c * math.cos(math.radians(hue)), c * math.sin(math.radians(hue))
        l, m, s = ((lightness + x * a + y * b) ** 3 for x, y in
                   ((0.3963377774, 0.2158037573), (-0.1055613458, -0.0638541728), (-0.0894841775, -1.2914855480)))
        return (4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
                -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
                -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
    low, high = 0.0, chroma
    if not all(0 <= x <= 1 for x in linear(chroma)):
        for _ in range(24):
            middle = (low + high) / 2
            low, high = (middle, high) if all(0 <= x <= 1 for x in linear(middle)) else (low, middle)
        chroma = low
    return tuple(round(255 * min(1.0, max(0.0, 12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055)))
                 for x in linear(chroma))


def dark_ground(colors) -> bool:
    """纸比墨暗，即深色风格。"""
    return luminance(solid(colors, "paper")) < luminance(solid(colors, "ink"))


def state_grounds(colors) -> list[tuple[int, int, int]]:
    """状态色要放的底：纸面，surface 与纸面不同时再加上 surface。"""
    paper = solid(colors, "paper")
    surface = flatten(parse_color(colors.get("surface", colors["paper"])), paper)
    return [paper] + ([surface] if surface != paper else [])


# 表格的选中行、悬停行要能放状态色和控件边线。只算半透明的选中底、悬停底（推导值就是）；
# 风格自己用实色块表示选中、悬停时（例如新粗野选中行的主色），不要求这两组配对，由文法写明状态不放在色块上。
INTERACTION_GROUNDS = ("hover", "selected")


def translucent(value) -> bool:
    return parse_color(value)[3] < 1


def interaction_grounds(colors, grounds) -> list[tuple[int, int, int]]:
    """半透明的 hover、selected 叠在各种底上的结果；没有这两个角色或它们是实色时为空。"""
    return [flatten(parse_color(colors[name]), ground) for name in INTERACTION_GROUNDS
            if name in colors and translucent(colors[name]) for ground in grounds]


def interaction_pair(fg: str, bg: str) -> bool:
    """状态色、控件边线和焦点放在选中底、悬停底上的配对：用户 Seed 不过线只提示，resolve 不列出。"""
    return bg in INTERACTION_GROUNDS and (fg in STATES or fg in ("field-border", "focus"))


def pair_shortfall(fg: str, bg: str, ground: str | None, ratio: float, level: str) -> str:
    label = f"{fg}/{bg}（叠在 {ground} 上）" if ground else f"{fg}/{bg} "
    shortfall = f"{label}对比 {ratio:.2f} 低于 {level} 要求 {LEVELS[level]}"
    # 用户 Seed 里写死的状态色多半只按纸面调过；选中行、悬停行上不够时只提示，resolve 不把它列进配对表。
    return shortfall + ("：选中行、悬停行上不要放这个颜色，style.md 的配对表不会列出它" if interaction_pair(fg, bg) else "")


def state_tint(fg, colors) -> int:
    """浅底的比例：从起始比例逐 1% 往下降，直到状态色和墨叠在各种底上的浅底上都够 4.5:1。"""
    ink = solid(colors, "ink")
    start = STATE_TINT["dark" if dark_ground(colors) else "light"]
    for percent in range(start, STATE_TINT_MIN - 1, -1):
        tints = [flatten((*fg, percent / 100), ground) for ground in state_grounds(colors)]
        if all(contrast(fg, t) >= LEVELS["body"] and contrast(ink, t) >= LEVELS["body"] for t in tints):
            return percent
    return STATE_TINT_MIN


def derive_state(name: str, colors, hue: float | None = None, chroma: float | None = None) -> str:
    """按色相和彩度推导状态色：亮度从纸的一侧往墨的一侧找，取第一个对纸面、surface 和起始比例的浅底都达到目标对比度，
    叠了半透明选中底、悬停底的纸面上也够正文 4.5:1 的值。"""
    hue = STATES[name][0] if hue is None else hue
    chroma = STATES[name][1] if chroma is None else chroma
    dark = dark_ground(colors)
    target, tint = STATE_TARGET["dark" if dark else "light"], STATE_TINT["dark" if dark else "light"] / 100
    grounds = state_grounds(colors)
    rows = interaction_grounds(colors, grounds)
    steps = range(980, 148, -2) if not dark else range(150, 982, 2)
    for step in steps:
        fg = oklch_color(step / 1000, chroma, hue)
        if (all(contrast(fg, g) >= target for g in grounds + [flatten((*fg, tint), g) for g in grounds])
                and all(contrast(fg, g) >= LEVELS["body"] for g in rows)):
            return hex_color(fg)
    return hex_color(fg)


def derive_role(name: str, colors) -> tuple[str, str]:
    """按界面色清单推导一个角色，返回 (值, 推导说明)。colors 里已有清单中排在它前面的角色。"""
    paper, ink = solid(colors, "paper"), solid(colors, "ink")
    if name == "surface" and dark_ground(colors):
        return hex_color(flatten((*ink, SURFACE_LIFT / 100), paper)), f"推导：`ink` {SURFACE_LIFT}% 叠在 `paper` 上，深底上让面板和弹层高一级"
    if name in ("surface", "field"):
        return colors["paper"], "推导：等于 `paper`"
    if name in STATES:
        hue, chroma = STATES[name]
        target = STATE_TARGET["dark" if dark_ground(colors) else "light"]
        return derive_state(name, colors), f"推导：OKLCH 色相 {hue}°、彩度 {chroma:g}，亮度取对纸面和浅底够 {target:g}:1 的值"
    if name.endswith("-surface") and name[:-len("-surface")] in STATES:
        state = name[:-len("-surface")]
        percent = state_tint(solid(colors, state), colors)
        return with_alpha(colors[state], percent / 100), f"推导：`{state}` {percent}%"
    if name.startswith("on-") and name[len("on-"):] in STATES:
        return colors["paper"], "推导：等于 `paper`"
    if name == "focus":
        return colors["ink"], "推导：等于 `ink`"
    if name == "overlay":
        # 深色时纸已是最暗的颜色，叠纸色压不暗平的纸面，改用黑色并加深一些
        if luminance(paper) < luminance(ink):
            return "rgba(0, 0, 0, 0.6)", "推导：深色时用黑色 60%"
        return with_alpha(colors["ink"], 0.5), "推导：`ink` 50%"
    if name == "field-border":
        # 对纸面刚好达到 3:1 的最低透明度，surface、field 与纸面不同时一起算，叠了半透明选中底、悬停底的也算，
        # 向上取到 5% 的整数倍；墨对纸面本身不到 3:1 时封顶为 100%，由配对检查报出。
        grounds = [paper] + [ground for ground in (flatten(parse_color(colors[g]), paper) for g in ("surface", "field")) if ground != paper]
        grounds += interaction_grounds(colors, grounds)
        percent = next((p for p in range(5, 101, 5)
                        if all(contrast(flatten((*ink, p / 100), g), g) >= LEVELS["ui"] for g in grounds)), 100)
        return with_alpha(colors["ink"], percent / 100), f"推导：`ink` {percent}%，对所在的底至少 3:1 的最低透明度"
    percent = {"rule": 16, "hover": 4, "selected": 8, "disabled": 40}[name]
    return with_alpha(colors["ink"], percent / 100), f"推导：`ink` {percent}%"


def interface_entry(seed, name: str, variant: str | None) -> dict | None:
    """Seed 原文里一个界面色在变体下的写法：{"value": ...} 或 {"ref": ...}；没写时为 None。

    变体可以是「强调色+深浅」：先强调色，再深浅，最后是组合补丁，后一步改写了这个角色就以后一步为准。"""
    written = seed.get("interface") or {}
    if name not in written:
        return None
    raw = written[name]
    for step in variant_patches(variant):
        change = (seed.get("variants") or {}).get(step) or {}
        if name in change:
            raw = change[name]
    return raw if isinstance(raw, dict) else {"value": raw}


def interface_colors(seed, colors, variant: str | None) -> dict[str, tuple[str, str]]:
    """界面色：Seed 写了的角色取它的值或指向的基础色，没写的按清单推导。

    colors 是已应用变体与场景覆盖的基础色，其中已有的角色不再出现在结果里。变体可以改写界面色的值或指向。
    返回 {角色: (值, 说明)}。"""
    written = seed.get("interface") or {}
    palette, found = dict(colors), {}
    # field-border 要量选中底、悬停底上的对比，所以先推这两个；输出仍按清单的顺序。
    order = [name for name in INTERFACE_ROLES if name != "field-border"]
    order.insert(order.index("selected") + 1, "field-border")
    for name in order:
        usage = INTERFACE_ROLES[name]
        if name in colors:
            continue
        entry = interface_entry(seed, name, variant)
        if entry is not None:
            if "ref" in entry:
                if entry["ref"] not in colors:
                    raise MuseError(f"界面色 {name} 指向的 {entry['ref']} 不是基础色")
                value, note = colors[entry["ref"]], f"同 `{entry['ref']}`"
            else:
                value, note = entry.get("value"), ""
            parse_color(value)
            role = written[name].get("role") or usage
        else:
            (value, note), role = derive_role(name, palette), usage
        palette[name] = value
        found[name] = (value, f"{role}（{note}）" if note else role)
    return {name: found[name] for name in INTERFACE_ROLES if name in found}


def state_collisions(seed, palette, variant: str | None) -> list[str]:
    """四种状态色要彼此分得开，也要和 accent、ink 分得开；Seed 用 ref 指向 accent 或 ink 的，算有意共用。"""
    found = []
    states = [name for name in STATE_ROLES if name in palette]
    shown = {name: hex_color(solid(palette, name)) for name in [*states, "accent", "ink"] if name in palette}
    for i, a in enumerate(states):
        for b in states[i + 1:]:
            distance = color_distance(shown[a], shown[b])
            if distance < STATE_DISTANCE:
                found.append(f"状态色 {a} 和 {b} 分不开（ΔE {distance:.1f}，至少 {STATE_DISTANCE}）")
    for name in states:
        entry = interface_entry(seed, name, variant) or {}
        for other in ("accent", "ink"):
            if other not in shown or entry.get("ref") == other:
                continue
            distance = color_distance(shown[name], shown[other])
            if distance < STATE_DISTANCE:
                found.append(f"状态色 {name} 和 `{other}` 分不开（ΔE {distance:.1f}，至少 {STATE_DISTANCE}）："
                             f"换一个颜色；有意共用时用 ref 指向 `{other}`")
    return found


def row_pairs(names) -> list[list[str]]:
    """状态色、控件边线和焦点放在选中底、悬停底上的配对，只取两端都在 names 里的。
    选中行里的复选框得到焦点时，焦点环就画在这两种底上。"""
    return [[fg, bg, level] for bg in INTERACTION_GROUNDS if bg in names
            for fg, level in [*((state, "body") for state in STATE_ROLES), ("field-border", "ui"), ("focus", "ui")] if fg in names]


def required_pairs(names) -> list[list[str]]:
    """界面色清单规定的配对，只取两端都在 names 里的。names 是颜色表：选中底、悬停底只有半透明时才要求放状态色和控件边线。"""
    pairs = [[fg, bg, "body"] for fg in ("ink", "ink-muted") for bg in ("surface", "field", "hover", "selected")]
    pairs += [pair for pair in row_pairs(names) if translucent(names[pair[1]])]
    pairs += [[state, bg, "body"] for state in STATE_ROLES for bg in ("paper", "surface", f"{state}-surface")]
    pairs += [["ink", f"{state}-surface", "body"] for state in STATE_ROLES]
    pairs += [[f"on-{state}", state, "body"] for state in STATE_ROLES]
    pairs += [["field-border", bg, "ui"] for bg in ("paper", "surface", "field")]
    pairs += [["focus", bg, "ui"] for bg in ("paper", "surface")]
    return [pair for pair in pairs if pair[0] in names and pair[1] in names]


def color_pairs(seed, names) -> list[list[str]]:
    """颜色 Seed 自己写的配对加上清单规定的配对，两端都在 names 里才列出；同一组前景与背景只留要求高的一条。"""
    found = {}
    for fg, bg, level in [*(seed.get("pairs") or []), *required_pairs(names)]:
        if fg in names and bg in names and LEVELS[level] > LEVELS.get(found.get((fg, bg)), 0):
            found[(fg, bg)] = level
    return [[fg, bg, level] for (fg, bg), level in found.items()]


def pair_ratios(colors, fg: str, bg: str) -> list[tuple[str | None, float]]:
    """前景放在背景上的对比度，返回 [(垫在下面的底, 对比度)]；背景不透明时底为 None。

    半透明的背景先叠在 paper 上，surface 与 paper 不同时也叠在 surface 上，两种都算；半透明的前景再叠在背景上。"""
    paper = solid(colors, "paper")
    back = parse_color(colors[bg])
    if back[3] >= 1:
        grounds = [(None, flatten(back, back))]
    else:
        bases = [("paper", paper)]
        if "surface" in colors and bg != "surface":
            surface = flatten(parse_color(colors["surface"]), paper)
            if surface != paper:
                bases.append(("surface", surface))
        grounds = [(name, flatten(back, base)) for name, base in bases]
    front = parse_color(colors[fg])
    return [(name, contrast(flatten(front, ground), ground)) for name, ground in grounds]


# 机检：Seed 和 Template 用 checks 声明可量的版式规则，inspect_page.mjs 按声明测量。
# 每种规则：必填的角色参数、可选的角色参数、阈值参数（token 名或数字）、整数参数、可选的颜色 token、可选的布尔开关。
CHECK_SCENES = ("graphic", "web", "slides")
CHECK_KINDS = {
    "seams": {"roles": ("group", "item"), "thresholds": ("max",)},
    "dominant": {"roles": ("group", "item", "main"), "optional_roles": ("exclude",), "thresholds": ("min",)},
    "fill": {"roles": ("text", "box"), "thresholds": ("min",)},
    "covers": {"roles": ("item", "over"), "ints": ("count",), "colors": ("avoid",)},
    "axis": {"roles": ("item",), "optional_roles": ("field",), "thresholds": ("tolerance",)},
    "max-size": {"roles": ("item", "than")},
    "area": {"roles": ("item", "of"), "thresholds": ("min", "max")},
    "scale": {"roles": ("group", "item", "than"), "thresholds": ("min",), "flags": ("optional",)},
    "sink": {"roles": ("item", "over"), "optional_roles": ("every",), "thresholds": ("min", "max")},
    "backdrop": {"roles": ("item",), "colors": ("ceiling",), "required": ("ceiling",)},
}
CHECK_TEXT = {
    "seams": "每面 `{group}` 里相邻两块 `{item}` 的间隙不超过 `{max}`",
    "dominant": "每面 `{group}` 里 `{main}` 的面积至少是其余最大一块 `{item}` 的 `{min}` 倍{exclude}",
    "fill": "`{text}` 的字宽至少是所在 `{box}` 内宽的 `{min}`；在海报、演示文稿的每一页和网页的第一个视口上判定，网页的其他宽度只报数值",
    "covers": "每张 `{item}` 压住 {count} 块 `{over}`{avoid}",
    "axis": "每个 `{item}` 的每一行，中点离中轴不超过版面宽度的 `{tolerance}`{field}",
    "max-size": "`{item}` 的字号不大于 `{than}`",
    "area": "每块 `{item}` 落在所在 `{of}` 里的面积，占 `{of}` 的 `{min}` 到 `{max}`",
    "scale": "每个 `{group}` 里 `{item}` 的字号至少是同组最大的 `{than}` 的 `{min}` 倍；组里没有 `{than}` 时不比较{optional}",
    "sink": "`{over}` 压住 `{item}` 最深的一列占整个词笔画高的 `{min}` 到 `{max}`，逐字量{every}",
    "backdrop": "`{item}` 里每行文字底下最亮的约 5% 像素不亮于 `{ceiling}`；装饰层和自带底色的按钮不算",
}


def check_rule_problems(rule) -> list[str]:
    """只查规则本身的形状；角色是否声明、token 是否存在由 Template 检查。"""
    if not isinstance(rule, dict):
        return ["每条规则必须是映射"]
    spec = CHECK_KINDS.get(rule.get("kind"))
    if not spec:
        return [f"未知的规则种类 {rule.get('kind')}（可用：{', '.join(CHECK_KINDS)}）"]
    known = {"kind", *spec.get("roles", ()), *spec.get("optional_roles", ()), *spec.get("thresholds", ()),
             *spec.get("ints", ()), *spec.get("colors", ()), *spec.get("flags", ())}
    problems = [f"{rule['kind']} 不认识参数 {key}" for key in rule if key not in known]
    for key in (*spec.get("roles", ()), *spec.get("thresholds", ()), *spec.get("ints", ()), *spec.get("required", ())):
        if rule.get(key) in (None, ""):
            problems.append(f"{rule['kind']} 缺少参数 {key}")
    for key in spec.get("flags", ()):
        if key in rule and not isinstance(rule[key], bool):
            problems.append(f"{rule['kind']} 的 {key} 必须是 true 或 false")
    for key in spec.get("ints", ()):
        if key in rule and not isinstance(rule[key], int):
            problems.append(f"{rule['kind']} 的 {key} 必须是整数")
    for key in spec.get("thresholds", ()):
        if key in rule and not isinstance(rule[key], (int, float, str)):
            problems.append(f"{rule['kind']} 的 {key} 必须是 token 名或数字")
    return problems


def check_spec_problems(spec) -> list[str]:
    if not isinstance(spec, dict) or not isinstance(spec.get("roles"), dict) or not isinstance(spec.get("rules"), list):
        return ["checks 必须有 roles（角色到说明的映射）和 rules（规则列表）"]
    return [problem for rule in spec["rules"] for problem in check_rule_problems(rule)]


def scene_checks(lib: Library, template, scene: str):
    """合并 Template 各 Seed 的规则和 Template 自己为本场景写的规则。"""
    roles, rules = {}, []
    specs = [(lib.seed(ref, template) or {}).get("checks") for ref in (template.get("seeds") or {}).values()]
    specs.append((template.get("checks") or {}).get(scene))
    for spec in specs:
        if isinstance(spec, dict):
            roles.update(spec.get("roles") or {})
            rules += [rule for rule in spec.get("rules") or [] if isinstance(rule, dict)]
    return roles, rules


def check_section(roles, rules) -> list[str]:
    used = []
    for rule in rules:
        spec = CHECK_KINDS[rule["kind"]]
        for key in (*spec.get("roles", ()), *spec.get("optional_roles", ())):
            if rule.get(key) and rule[key] not in used:
                used.append(rule[key])
    out = ["## 机检", "",
           "跑检查脚本 `inspect_page.mjs` 时，它按下面的规则量版式，并把量到的数值写进摘要，不用再自己写测量代码。"
           "先给元素加 `data-mk` 标记；一个元素可以有多个角色，用空格分开，如 `data-mk=\"panel main\"`。", ""]
    out += [f"- `{role}`：{roles[role]}" for role in used]
    out += ["", "规则："]
    for rule in rules:
        extra = {
            "exclude": f"；`{rule['exclude']}` 不参与比较" if rule.get("exclude") else "",
            "avoid": f"，不压在底色为 `{rule['avoid']}` 的板上" if rule.get("avoid") else "",
            "field": f"；标了 `{rule['field']}` 的元素里以它的中线为轴，其余以画布或视口的中线为轴" if rule.get("field") else "",
            "optional": f"；整件作品没有 `{rule['than']}` 时这条不适用" if rule.get("optional") else "",
            "every": f"；同时标了 `{rule['every']}` 的前景（横贯画框）要压住每一个字，其余前景只要压住其中一段" if rule.get("every") else "",
        }
        out.append("- " + CHECK_TEXT[rule["kind"]].format_map({**rule, **extra}) + "。")
    out += ["", "```json musekit-checks", json.dumps({"rules": rules}, ensure_ascii=False), "```", ""]
    return out


def scheme_axis(template) -> list[str]:
    """Template 声明的深浅这条轴（variants.schemes）；没声明时为空，Seed 有 dark 也不跟着变。"""
    return list((template.get("variants") or {}).get("schemes") or [])


def follows_system(template) -> bool:
    variants = template.get("variants") or {}
    names = [*(variants.get("options") or []), *(variants.get("schemes") or [])]
    return all(name in names for name in SCHEME_VARIANTS)


def template_tokens(lib: Library, template, scene: str | None, variant: str | None, groups=None, scheme: str | None = None):
    """合并 Seed 的值，依次应用变体与场景覆盖值；取了界面色组时，最后补上界面色。返回 (值, 角色, 所属类别, 变体)。

    变体名来自颜色 Seed；其他 Seed 也可以按同一个变体名改写自己的 token，例如深色下的阴影。
    声明了深浅轴（variants.schemes）的 Template 先套强调色变体，再套 scheme（light 或 dark），
    最后套 Seed 写了的组合补丁「强调色+深浅」。
    groups 是要取的颜色组，默认按场景取；不给场景时只取基础色。"""
    groups = SCENE_GROUPS.get(scene, ("base",)) if groups is None else groups
    values, roles, owner = {}, {}, {}
    for category, seed_id in (template.get("seeds") or {}).items():
        seed = lib.seed(seed_id, template)
        if not seed:
            raise MuseError(f"template 引用了不存在的 seed：{seed_id}")
        for name, token in (seed.get("tokens") or {}).items():
            if name in values:
                raise MuseError(f"token {name} 同时来自 {owner[name]} 和 {category}")
            values[name] = token.get("value") if isinstance(token, dict) else token
            roles[name] = token.get("role", "") if isinstance(token, dict) else ""
            owner[name] = category
    variants = template.get("variants") or {}
    variant = variant or variants.get("default")
    if variant and variant not in (variants.get("options") or []):
        raise MuseError(f"没有变体 {variant}（可用：{', '.join(variants.get('options') or [])}）")
    if scheme and scheme not in scheme_axis(template):
        raise MuseError(f"{template.get('id')} 没有声明深浅（variants.schemes），不能指定 scheme {scheme}")
    for step in variant_patches(combine(variant, scheme)):
        for seed_id in template["seeds"].values():
            seed = lib.seed(seed_id, template)
            # 颜色 Seed 的变体也可以改写界面色，那部分由 interface_colors 处理。
            interface = seed.get("interface") or {}
            values.update((name, value) for name, value in ((seed.get("variants") or {}).get(step) or {}).items()
                          if name not in interface)
    if scene:
        for name, value in ((template.get("overrides") or {}).get(scene) or {}).items():
            if name == "breakpoints":
                continue
            if name not in values and name not in SHAPE_ROLES:
                raise MuseError(f"场景覆盖值 {name} 不对应任何 token")
            values[name] = value
    # 形态角色在覆盖值之后推导：覆盖了 radius-control，跟随它的角色也跟着变。
    for name, (value, role) in derive_shape(values).items():
        values[name], roles[name], owner[name] = value, role, "derived"
    for name in SHAPE_ROLES:
        if name in values and not roles.get(name):
            roles[name] = SHAPE_ROLES[name][0]
    if "interface" in groups:
        colors = {name: value for name, value in values.items() if owner.get(name) == "color"}
        for name, (value, role) in interface_colors(lib.seed(template["seeds"]["color"], template), colors, combine(variant, scheme)).items():
            if name in values:
                raise MuseError(f"token {name} 同时来自 {owner.get(name)} 和界面色")
            values[name], roles[name], owner[name] = value, role, "color"
    derived = column_width(values)
    if derived is not None:
        values["column-width"] = f"{round(derived, 2):g}px"
        roles["column-width"] = "推导值：参照画布下单栏的宽度"
        owner["column-width"] = "grid"
    return values, roles, owner, variant


def scene_breakpoints(template, scene: str | None, values, owner=None) -> dict[str, dict]:
    """返回 {断点名: {"max-width": ..., "tokens": {名: 值}}}，token 必须已存在于场景值中。

    给了 owner 时，断点改了被跟随的形态角色（如 radius-control），推导出来跟随它的角色也写进这个断点。"""
    found = {}
    raw = ((template.get("overrides") or {}).get(scene) or {}).get("breakpoints") or {} if scene else {}
    for name, entry in raw.items():
        entry = dict(entry or {})
        width = entry.pop("max-width", None)
        if not isinstance(width, str) or not re.fullmatch(r"\d+px", width):
            raise MuseError(f"断点 {name} 需要形如 767px 的 max-width")
        for token in entry:
            if token not in values or token == "column-width":
                raise MuseError(f"断点 {name} 的覆盖值 {token} 不对应任何 token")
        if owner is not None:
            base = {token: value for token, value in {**values, **entry}.items() if owner.get(token) != "derived" or token in entry}
            entry.update({token: value for token, (value, _) in derive_shape(base).items()
                          if value != values.get(token)})
        found[name] = {"max-width": width, "tokens": entry}
    return found


def px(value) -> float | None:
    if isinstance(value, (int, float)):
        return float(value)
    match = re.fullmatch(r"(-?\d+(?:\.\d+)?)px", str(value))
    return float(match.group(1)) if match else None


def em(value) -> float | None:
    if isinstance(value, (int, float)):
        return float(value)
    match = re.fullmatch(r"(-?\d+(?:\.\d+)?)(?:em)?", str(value))
    return float(match.group(1)) if match else None


def side_pair(raw, option: str) -> tuple[float, float]:
    parts = [part.strip() for part in str(raw).split(",")]
    if len(parts) not in (1, 2):
        raise MuseError(f"{option} 写一个值，或者 左,右 两个值")
    try:
        left, right = float(parts[0]), float(parts[-1])
    except ValueError:
        raise MuseError(f"{option} 不是数字：{raw}") from None
    if not all(math.isfinite(v) and v >= 0 for v in (left, right)):
        raise MuseError(f"{option} 必须是不小于 0 的数")
    return left, right


def default_tracking(values) -> float:
    """fit 按全角汉字计算，所以优先取中文展示字距。"""
    for name in ("tracking-display-cjk", "tracking-display"):
        if name in values:
            value = em(values[name])
            if value is None:
                raise MuseError(f"{name} 必须以 em 为单位：{values[name]}")
            return value
    return 0.0


def column_width(values) -> float | None:
    canvas, margin, gutter = px(values.get("canvas-width")), px(values.get("margin")), px(values.get("gutter"))
    columns = values.get("columns")
    if None in (canvas, margin, gutter) or not isinstance(columns, int) or columns < 1:
        return None
    return (canvas - 2 * margin - (columns - 1) * gutter) / columns


def ratio_problems(values, label: str) -> list[str]:
    """按 scale-contrast 的比例检查展示层级；没有比例 token 时不检查。"""
    problems = []
    sizes = {name: px(values.get(f"size-{name}")) for name in ("display", "headline", "title", "body")}
    adjacent, display = values.get("ratio-adjacent"), values.get("ratio-display")
    if isinstance(adjacent, (int, float)):
        for big, small in (("display", "headline"), ("headline", "title")):
            if sizes[big] and sizes[small] and sizes[big] / sizes[small] < adjacent - 1e-9:
                problems.append(f"{label}：size-{big}/size-{small} = {sizes[big] / sizes[small]:.2f}，低于 ratio-adjacent {adjacent}")
    if isinstance(display, (int, float)) and sizes["display"] and sizes["body"]:
        if sizes["display"] / sizes["body"] < display - 1e-9:
            problems.append(f"{label}：size-display/size-body = {sizes['display'] / sizes['body']:.2f}，低于 ratio-display {display}")
    return problems


def spacing_problems(values, label: str) -> list[str]:
    scale = values.get("space-scale")
    if not isinstance(scale, list):
        return []
    problems = []
    for name in ("margin", "gutter"):
        size = px(values.get(name))
        if size is not None and size not in scale:
            problems.append(f"{label}：{name} {values.get(name)} 不在间距阶梯 {scale} 中")
    return problems


def font_stack(lib: Library, family: str, cjk: str | None) -> list[str]:
    stack = [family]
    if cjk and cjk != family:
        stack.append(cjk)
    for name in (lib.fonts.get(family) or {}).get("fallback", []) + (
            (lib.fonts.get(cjk) or {}).get("fallback", []) if cjk else []):
        if name not in stack:
            stack.append(name)
    generic = [name for name in stack if name in ("sans-serif", "serif", "monospace")]
    return [name for name in stack if name not in generic] + generic[:1]


def css_value(value) -> str:
    return "0" if value == 0 else str(value)


def css_variables(lib: Library, values, owner) -> list[str]:
    lines = []
    cjk = values.get("font-cjk")
    for name, value in values.items():
        if name.startswith("font-"):
            stack = font_stack(lib, value, None if name == "font-cjk" else cjk)
            rendered = ", ".join(item if item in ("sans-serif", "serif", "monospace") else f'"{item}"' for item in stack)
            lines.append(f"  --{name}: {rendered};")
        elif isinstance(value, list):
            for position, item in enumerate(value, 1):
                lines.append(f"  --{name.removesuffix('-scale')}-{position}: {item}px;")
        else:
            prefix = "color-" if owner.get(name) == "color" else ""
            lines.append(f"  --{prefix}{name}: {css_value(value)};")
    return lines


def used_fonts(lib: Library, values):
    families = []
    for name, value in values.items():
        if name.startswith("font-") and value not in families:
            families.append(value)
    return [lib.fonts[family] for family in families if family in lib.fonts]


# ---------------------------------------------------------------- 命令

def cmd_list(args, lib: Library):
    if args.what == "templates":
        for template in lib.templates.values():
            if args.scene and args.scene not in template.get("scenes", []):
                continue
            print(f"{template['id']}  {template['name']}  [{template['status']}]  场景：{', '.join(template.get('scenes', []))}")
    elif args.what == "seeds":
        for seed in lib.seeds.values():
            if args.category and seed["category"] != args.category:
                continue
            print(f"{seed['category']}/{seed['id']}  {seed['name']}  [{seed['nature']}, {seed['status']}]")
    elif args.what == "fonts":
        for font in lib.fonts.values():
            print(f"{font['family']}  [{font['kind']}]  {', '.join(font.get('scripts', []))}")
    else:
        for entry in lib.precedents.values():
            gist = sections(entry["_body"], level=1).get("Narrative", "").replace("\n", " ")
            print(f"{entry['id']}  {entry['category']}  —  {gist[:90]}")


# 中英常见设计气质词同义扩展：无命中时仍回显封闭词表，这里只补充最高频的自然说法。
SEARCH_ALIASES: dict[str, tuple[str, ...]] = {
    "极简": ("克制", "留白", "minimal"),
    "简约": ("克制", "留白", "minimal"),
    "minimalist": ("minimal", "克制"),
    "minimalism": ("minimal", "克制"),
    "现代": ("当代", "秩序", "理性", "modern"),
    "modern": ("当代", "swiss", "minimal"),
    "科技": ("仪器感", "工程", "理性", "tech", "blueprint"),
    "技术": ("仪器感", "工程", "理性", "tech", "blueprint"),
    "活泼": ("好玩", "活力", "年轻", "playful"),
    "俏皮": ("好玩", "playful"),
    "brutalist": ("brutal", "新粗野"),
    "文艺": ("文学", "人文", "诗意", "literary"),
    "复古": ("复古而不旧", "印刷", "print", "newspaper"),
    "vintage": ("复古而不旧", "print"),
    "retro": ("复古而不旧", "risograph"),
    "商务": ("可信", "机构感", "秩序", "saas", "workspace"),
    "企业": ("机构感", "可信", "秩序", "saas", "workspace"),
    "后台": ("任务导向", "工作台", "saas", "dashboard"),
    "仪表盘": ("任务导向", "工作台", "仪器感", "dashboard"),
    "暗黑": ("dark", "深色"),
    "暗色": ("dark", "深色"),
    "夜间": ("dark", "深色"),
}
DARK_WORDS = {"深色", "暗黑", "暗色", "夜间", "dark", "night"}


def _supports_dark(item) -> bool:
    variants = item.get("variants") or {}
    options = variants.get("options") or []
    return "dark" in options or "dusk" in options or "dark" in scheme_axis(item)


def cmd_search(args, lib: Library):
    words = [word.lower() for word in args.words]
    pool = lib.seeds.values() if args.seeds else lib.templates.values()
    results = []
    for item in pool:
        if args.scene and args.scene not in item.get("scenes", []):
            continue
        # 名称与气质词是策展人写下的定位，命中权重高于正文里的偶然出现。
        label = " ".join([item.get("id", ""), item.get("name", ""), item.get("name_en", ""), item.get("family", ""),
                          " ".join(map(str, item.get("mood", []) + item.get("affinity", [])))]).lower()
        body = item["_body"].lower()
        dark_capable = not args.seeds and _supports_dark(item)
        score = 0
        hits = []
        for word in words:
            if word in DARK_WORDS and not args.seeds:
                if dark_capable:
                    score += 4
                    hits.append(f"{word}（深色外观）")
                continue
            if word in label:
                score += 3
                hits.append(word)
                continue
            alias_hit = next((target for target in SEARCH_ALIASES.get(word, ()) if target in label), None)
            if alias_hit:
                score += 2
                hits.append(f"{word}→{alias_hit}")
                continue
            if word in body:
                score += 1
                hits.append(word)
        if words and not hits:
            continue
        verified = item.get("status") == "verified"
        # 同分时，已经写了本场景适配的风格排在前面：「直接做取第一名」不该取到要推导的那个。
        adapted = bool(args.scene and not args.seeds
                       and args.scene in sections(sections(item["_body"]).get("场景适配", ""), 3))
        results.append((score, adapted, verified, item, hits))
    results.sort(key=lambda row: row[:3], reverse=True)
    if not results:
        print("无命中：换用风格名、气质词或去掉场景限制再试。")
        if not args.seeds:
            moods = dict.fromkeys(str(mood) for item in pool
                                  if not args.scene or args.scene in item.get("scenes", [])
                                  for mood in item.get("mood", []))
            print(f"{args.scene + ' 场景' if args.scene else '库里'}可用的气质词：{'、'.join(moods)}")
        return
    for count, _, _, item, hits in results[: args.n]:
        label = f"{item['category']}/{item['id']}" if args.seeds else item["id"]
        line = f"{label}  {item['name']}  [{item.get('status')}]"
        if not args.seeds and args.scene:
            has = args.scene in sections(sections(item["_body"]).get("场景适配", ""), 3)
            line += f"  {args.scene} 适配：{'有' if has else '缺失，需推导'}"
        if not args.seeds:
            specimen = TEMPLATES / f"{item['id']}.webp"
            line += f"  样张：{specimen.relative_to(SKILL) if specimen.exists() else '无'}"
        print(line)
        if hits:
            print(f"    命中：{', '.join(hits)}")


def variant_notes(template) -> dict[str, str]:
    """Template 给各变体写的选用说明（`variants.notes`），按 options、schemes 的顺序；没写的变体不列。"""
    variants = template.get("variants") or {}
    notes = variants.get("notes") if isinstance(variants.get("notes"), dict) else {}
    return {name: notes[name] for name in [*(variants.get("options") or []), *scheme_axis(template)] if name in notes}


def template_summary(template) -> list[str]:
    """Template 的摘要：选风格和定变体要的事实。值和规则不在这里，制作时从 resolve 出的 style.md 取。"""
    variants = template.get("variants") or {}
    options, schemes = variants.get("options") or [], scheme_axis(template)
    adapted = sections(sections(template["_body"]).get("场景适配", ""), 3)
    scenes = [f"{scene}（{'已写适配' if scene in adapted else '未验证适配'}）" for scene in template.get("scenes", [])]
    lines = [f"{template['id']}  {template['name']}  {template.get('name_en', '')}".rstrip(),
             f"状态：{template.get('status')}",
             f"场景：{'、'.join(scenes)}",
             f"变体：{', '.join(options) if options else '无'}"
             + (f"（默认 {variants['default']}）" if variants.get("default") else ""),
             *(f"  {name}：{text}" for name, text in variant_notes(template).items()),
             f"深浅：{', '.join(schemes) if schemes else '未声明'}",
             f"气质：{'、'.join(map(str, template.get('mood', [])))}"]
    # A library template is named by its id and its files from the skill; a user's by the paths it was given as.
    path = template["_path"]
    mine = path.is_relative_to(TEMPLATES)
    ref = template["id"] if mine else os.path.relpath(path)
    shown = lambda file: file.relative_to(SKILL) if mine else os.path.relpath(file)
    specimen = TEMPLATES / f"{template['id']}.webp" if mine else None
    components = components_path(template)
    lines.append(f"样张：{shown(specimen) if specimen and specimen.exists() else '无'}")
    lines.append(f"组件样张：{shown(components) if components and components.exists() else '无'}")
    lines.append(f"制作时用 resolve {ref} --scene <场景> 取 style.md；看 Template 原文用 show {ref} --full。")
    return lines


def cmd_show(args, lib: Library):
    ref = args.ref
    path = Path(ref)
    if path.suffix == ".md" and path.exists():
        # A user's template, by its path. Its seeds and other files are read where they are, not shown here.
        template = lib.load_template(path.resolve())
        if template.get("kind") != "template":
            raise MuseError(f"{ref} 不是 Template：show 接受 Template 的路径，Seed 直接读文件")
        print(path.read_text(encoding="utf-8") if args.full else "\n".join(template_summary(template)), end="" if args.full else "\n")
    elif ref in lib.templates:
        template = lib.templates[ref]
        if args.full:
            print(template["_path"].read_text(encoding="utf-8"), end="")
        else:
            print("\n".join(template_summary(template)))
    elif ref in lib.seeds:
        print(lib.seed_paths[ref].read_text(encoding="utf-8"), end="")
    elif ref in lib.precedents:
        print(lib.precedents[ref]["_path"].read_text(encoding="utf-8"), end="")
    elif ref in lib.fonts:
        print(json.dumps(lib.fonts[ref], ensure_ascii=False, indent=2))
    else:
        raise MuseError(f"找不到 {ref}：可以是 template、seed、precedent 的 id、字体名，或用户 Template 的路径")


def data_palette(color, variant):
    """颜色 Seed 在某个变体下的数据色板：变体在 data.variants 里有整组色板时用它，否则用默认色板。

    「强调色+深浅」先看组合补丁，再看深浅（深色纸面要自己的一组），最后看强调色。"""
    data = (color or {}).get("data")
    if not isinstance(data, dict):
        return data
    by_variant = data.get("variants") if isinstance(data.get("variants"), dict) else {}
    for step in reversed(variant_patches(variant)):
        if isinstance(by_variant.get(step), dict):
            return by_variant[step]
    return data


def near_error(categorical, error) -> list[int]:
    """分类色里离出错色不到 STATE_DISTANCE 的位置（从 1 数起）：图和出错状态同页时，读者会把这个序列读成出错。"""
    return [i for i, color in enumerate(categorical, 1) if color_distance(color, error) < STATE_DISTANCE]


def variant_error(lib: Library, template, scene: str | None, variant: str | None, scheme: str | None = None) -> str:
    """这个变体的出错色；data 场景不取界面色，也照样算出来。"""
    values = template_tokens(lib, template, scene, variant, ("base", "interface"), scheme)[0]
    return hex_color(solid(values, "error"))


def none_near_error_note(error: str, prefix: str = "") -> str:
    """算过、没有近出错色时也写一句，制作者才分得清「不近」和「漏标」。"""
    return f"{prefix}分类色里没有和出错色 `error`（{error}）相近的颜色：页面有出错状态时，图也照顺序取色。"


def near_error_note(categorical, near: list[int], error: str, prefix: str = "") -> str:
    shown = "、".join(f"第 {i} 色 {categorical[i - 1]}" for i in near)
    it = "它" if len(near) == 1 else "它们"
    return (f"{prefix}分类色{shown} 和出错色 `error`（{error}）相近：页面同时出现出错状态时跳过{it}，后面的颜色依次前移，"
            "并在交付说明里写明跳过了哪一色。")


def data_variables(data) -> list[str]:
    return [f"  --data-{short}-{i}: {color};" for kind, short in zip(DATA_KINDS, ("cat", "seq", "div"))
            for i, color in enumerate(data[kind], 1)]


def data_note(data, values) -> str:
    """数据色板之后的用法说明：按 accent 对纸面够不够 3:1、是否也是分类色、有没有 ink-muted 来写。"""
    has_muted = "ink-muted" in values
    rest = "`ink-muted`" if has_muted else "`ink` 的浅色调（网点或透明度）"
    text_colors = "`ink` 与 `ink-muted`" if has_muted else "`ink`"
    accent = str(values.get("accent", "")).upper()
    shared = [i for i, color in enumerate(data["categorical"], 1) if color.upper() == accent]
    # 离 accent 不到「分得开」的距离，读者看来就是同一个颜色：照「也是分类色」处理。
    close = [i for i, color in enumerate(data["categorical"], 1)
             if not shared and accent.startswith("#") and color_distance(color, accent) < STATE_DISTANCE]
    if accent and contrast(accent, values["paper"]) < 3:
        lead = (f"强调色 `accent` 对纸面不到 3:1：不在分类色里，也不能做线、点和文字，只能做带 `ink` 边框的填充；"
                f"只想突出一项时，用它填充那一项并加边框，其余用 {rest}。")
    elif shared:
        lead = (f"强调色 `accent` 也是分类色的第 {shared[0]} 色：只想突出一项时，用 `accent` 标那一项，其余用 {rest}；"
                "按分类色区分多个序列时，不再另用 `accent` 强调。")
    elif close:
        lead = (f"强调色 `accent` 和分类色第 {close[0]} 色 {data['categorical'][close[0] - 1]} 相近，读起来是同一个颜色："
                f"只想突出一项时，用 `accent` 标那一项，其余用 {rest}；按分类色区分多个序列时，不再另用 `accent` 强调。")
    else:
        lead = f"强调色 `accent` 不在分类色里：只想突出一项时，用 `accent` 标那一项，其余用 {rest}。"
    return f"{lead}数值、刻度、标注和图例的文字用 {text_colors}，不用序列色。"


def cmd_resolve(args, lib: Library):
    if args.scene not in SCENES:
        raise MuseError(f"未知场景 {args.scene}（可用：{', '.join(SCENES)}）")
    template = lib.template(args.template)
    if args.scene not in template.get("scenes", []):
        raise MuseError(f"{template['id']} 没有声明适用于 {args.scene}")
    # 场景给默认的颜色组，--with 再加组；顺序固定为基础色、界面色、数据色板。
    groups = [group for group in COLOR_GROUPS if group in SCENE_GROUPS[args.scene] or group in (args.groups or [])]
    # web 不指定外观、风格又有浅色和深色时，跟随系统：:root 取浅色，深色块只写深色改写的值。
    # 深浅只有两个变体的风格（light、dark）用 --variant 选外观；声明了深浅轴的风格用 --variant 选强调色、--scheme 选深浅。
    axis = bool(scheme_axis(template))
    if args.scheme and not axis:
        raise MuseError(f"{template['id']} 没有声明深浅（variants.schemes），不能指定 --scheme；只取一个变体时用 --variant")
    if axis:
        auto = args.scene == "web" and not args.scheme and follows_system(template)
        scheme = "light" if auto else (args.scheme or "light")
        values, roles, owner, variant = template_tokens(lib, template, args.scene, args.variant, groups, scheme)
        dark_values = template_tokens(lib, template, args.scene, args.variant, groups, "dark")[0] if auto else {}
        light_name, dark_name = combine(variant, scheme), combine(variant, "dark")
    else:
        auto = args.scene == "web" and not args.variant and follows_system(template)
        scheme = None
        values, roles, owner, variant = template_tokens(lib, template, args.scene, "light" if auto else args.variant, groups)
        dark_values = template_tokens(lib, template, args.scene, "dark", groups)[0] if auto else {}
        light_name, dark_name = variant, "dark"
    dark = {name: value for name, value in dark_values.items() if values.get(name) != value}
    color = lib.seed(template["seeds"]["color"], template)
    data = dark_data = None
    if "data" in groups:
        if not color.get("data"):
            raise MuseError(f"{template['id']} 的颜色 Seed {color['id']} 没有数据色板，取不了 data 组。"
                            "在这个颜色 Seed 里补上 `data`（分类、顺序、发散三套，规则见 musepool 的字段约定，可以交给 style-builder 补），"
                            "再重新解析。")
        data = data_palette(color, light_name)
        # 跟随系统时，深色变体有自己的色板就写进深色块。
        dark_data = data_palette(color, dark_name) if auto else None
        if dark_data == data:
            dark_data = None
        # 离出错色太近的分类色：跟随系统时浅色、深色各算各的，色板相同而出错色不同时也要算。
        error = variant_error(lib, template, args.scene, variant, scheme)
        near = near_error(data["categorical"], error)
        if auto:
            dark_error = (variant_error(lib, template, args.scene, variant, "dark") if axis
                          else variant_error(lib, template, args.scene, "dark"))
            dark_near = near_error((dark_data or data)["categorical"], dark_error)
    if auto and not axis:
        variant = "auto"
    parts = sections(template["_body"])
    adaptation = sections(parts.get("场景适配", ""), 3).get(args.scene)
    out = ["---", f"template: {template['id']}", f"name: {template['name']}",
           f"variant: {variant or 'none'}", *([f"scheme: {'auto' if auto else scheme}"] if axis else []), f"scene: {args.scene}", f"color-groups: [{', '.join(groups)}]",
           f"status: {template['status']}", f"source: {template.get('source', 'library')}",
           f"adaptation: {'provided' if adaptation else 'missing'}", "tokens:"]
    for name, value in values.items():
        out.append(f"  {name}: {json.dumps(value, ensure_ascii=False)}")
    if dark:
        out.append("dark:")
        out += [f"  {name}: {json.dumps(value, ensure_ascii=False)}" for name, value in dark.items()]
    if data:
        out.append("data:")
        out += [f"  {kind}: {json.dumps(data[kind])}" for kind in DATA_KINDS]
    breakpoints = scene_breakpoints(template, args.scene, values, owner)
    if breakpoints:
        out.append("breakpoints:")
        for name, entry in breakpoints.items():
            out += [f"  {name}:", f"    max-width: {entry['max-width']}"]
            out += [f"    {token}: {json.dumps(value, ensure_ascii=False)}" for token, value in entry["tokens"].items()]
    out += ["---", "", f"# 风格：{template['name']} · {args.scene}", "", "## 来源与状态", ""]
    note = variant_notes(template).get(variant)
    named = f"{variant}（{note}）" if variant and note else variant or "无"
    if axis:
        shown_variant = f"{named}，深浅{'跟随系统切换' if auto else '取 ' + scheme}"
    else:
        shown_variant = "light / dark，跟随系统深浅色切换" if auto else named
    out.append(f"- Template `{template['id']}`，来源 {template.get('source', 'library')}，状态 {template['status']}，变体 {shown_variant}。")
    if auto:
        out.append("- 跟随系统深浅色：`:root` 是浅色值，`@media (prefers-color-scheme: dark)` 块改写深色下变化的值（颜色、阴影等）。"
                   "页面的颜色与阴影都从变量取，不写死；只要一种外观时，用 "
                   + ("`--scheme light` 或 `--scheme dark`" if axis else "`--variant light` 或 `--variant dark`") + " 重新解析。")
    if template["status"] != "verified":
        out.append("- 这个风格尚未通过人工确认，交付时说明它是 draft。")
    css = ["```css", ":root {"]
    if auto:
        css.append("  color-scheme: light dark;")
    elif (scheme == "dark" if axis else variant == "dark" and follows_system(template)):
        css.append("  color-scheme: dark;")
    css += css_variables(lib, values, owner)
    if data:
        css += data_variables(data)
    css.append("}")
    if dark or dark_data:
        # 写在断点之前：断点改写的值在窄屏上照样生效，和只取一个变体时一致。
        css += ["/* 深色：跟随系统 */", "@media (prefers-color-scheme: dark) {", "  :root {"]
        css += ["  " + line for line in css_variables(lib, dark, owner) + (data_variables(dark_data) if dark_data else [])]
        css += ["  }", "}"]
    for name, entry in breakpoints.items():
        if not entry["tokens"]:
            css.append(f"/* {name}：max-width {entry['max-width']}，只调整版面，没有 token 变化 */")
            continue
        css += [f"/* {name} */", f"@media (max-width: {entry['max-width']}) {{", "  :root {"]
        css += ["  " + line for line in css_variables(lib, entry["tokens"], owner)]
        css += ["  }", "}"]
    out += ["", "## Tokens", "", *css, "```", ""]
    out += ["| token | 角色 |", "| --- | --- |"]
    out += [f"| `{name}` | {role} |" for name, role in roles.items() if role]
    # 跟随系统时，每组配对在浅色和深色下各列一个对比度；半透明的颜色叠在底上算，取各种底里最低的一个。
    schemes = {"浅色对比": values, "深色对比": dark_values} if auto else {"对比": values}
    # 选中底、悬停底上的状态色和控件边线过线才列出：半透明的底 check 已经要求过线（用户 Seed 不够时只提示）；
    # 实色底（新粗野选中行的主色、日式间的纸面）不要求，过线时照样列出，代理才知道能不能这样用。
    def holds(fg, bg, level):
        return all(ratio >= LEVELS[level] for scheme in schemes.values() for _, ratio in pair_ratios(scheme, fg, bg))
    pairs = [pair for pair in color_pairs(color, values) if not interaction_pair(*pair[:2])]
    pairs += [pair for pair in row_pairs(values) if holds(*pair)]

    def pair_rows(chosen, usage):
        rows = [f"| `{fg}` | `{bg}` | " + " | ".join(f"{min(r for _, r in pair_ratios(scheme, fg, bg)):.2f}:1"
                                                     for scheme in schemes.values()) + f" | {usage(fg, bg, level)} |"
                for fg, bg, level in chosen]
        def layered(end):
            return any(parse_color(scheme[pair[end]])[3] < 1 for scheme in schemes.values() for pair in chosen)
        ways = (["半透明的前景叠在背景上"] if layered(0) else []) + (
            ["半透明的背景叠在 `paper` 上，`surface` 与 `paper` 不同时也叠在 `surface` 上，取较低的一个"] if layered(1) else [])
        return rows, ("表里的对比已经把半透明的颜色叠在底上算过：" + "；".join(ways) + "。") if ways else ""

    rows, note = pair_rows([pair for pair in pairs if pair[2] != "ui"], lambda fg, bg, level: "任意字号" if level == "body" else "仅大字")
    out += ["", "## 文字配对", "", "文字只能按下表放在对应背景上。大字指不小于 24px，或不小于 18.7px 的粗体。" + note, ""]
    out += [f"| 文字 | 背景 | {' | '.join(schemes)} | 可用字号 |", "| --- | --- | " + "--- | " * len(schemes) + "--- |", *rows]
    out += ["", "未列出的组合不要使用。" + ("`disabled` 不在表里：它写停用控件的文字、输入框的占位字，这些不要求对比度；要读的正文、说明和数字不用它。"
                                    "表格空格里的「—」这类字用哪个颜色，照「组件」一节。"
                                    if "disabled" in values else ""), ""]
    ui = [pair for pair in pairs if pair[2] == "ui"]
    if ui:
        # 两端都是基础色的画图形；有一端是界面色的画控件，没取界面组的海报、slides 里没有。
        def control(fg, bg):
            return fg in INTERFACE_ROLES or bg in INTERFACE_ROLES
        rows, note = pair_rows(ui, lambda fg, bg, level: "控件边界与焦点，3:1" if control(fg, bg) else "图形与底色，3:1")
        kinds = {control(fg, bg) for fg, bg, _ in ui}
        subject = "控件的边界、焦点描边和图形" if len(kinds) == 2 else "控件的边界和焦点描边" if True in kinds else "图形"
        loose = [f"`{name}`" for name in ("rule", "disabled") if name in values]
        out += ["## 非文字配对", "", f"{subject}只按下表放在对应背景上。" + note
                + (f"{'、'.join(loose)} 不要求对比度，不能用来画控件边界。" if loose else ""), ""]
        out += [f"| 颜色 | 背景 | {' | '.join(schemes)} | 用途 |", "| --- | --- | " + "--- | " * len(schemes) + "--- |", *rows, ""]
    if data:
        skipping = near or (auto and dark_near)
        order = ("颜色按顺序取用，不循环；只有下面写明的近出错色可以跳过" if skipping else "颜色按顺序取用，不循环、不跳号")
        out += ["## 数据色板", "", f"按数据要做的事选一组。{order}；同一序列在各面板里用同一个颜色。本场景适配写了焦点怎么画时，按适配，下面的强调做法只在适配没写时用。", "",
                "| 用途 | 颜色 | 怎么用 |", "| --- | --- | --- |",
                f"| 分类 `categorical` | {'、'.join(data['categorical'])} | 区分序列身份。序列比颜色多时，把小项合并为「其他」或分面，不另造颜色；除颜色外再配直接标注、形状或线型 |",
                f"| 顺序 `sequential` | {'、'.join(data['sequential'])} | 表示多少：第一色最接近纸面，越往后离纸面越远 |",
                f"| 发散 `diverging` | {'、'.join(data['diverging'])} | 表示偏离基准的方向，中点对应基准值 |", "",
                data_note(data, values), ""]
        if near:
            out += [near_error_note(data["categorical"], near, error, "浅色下" if auto else ""), ""]
        else:
            out += [none_near_error_note(error, "浅色下" if auto else ""), ""]
        if dark_data:
            out += ["深色下换用另一组，CSS 的深色块已经改写 `--data-*`：" + "；".join(
                f"{kind} {'、'.join(dark_data[kind])}" for kind in DATA_KINDS) + "。", ""]
            dark_note = data_note(dark_data, {**values, **dark})
            if dark_note != data_note(data, values):
                out += ["深色下" + dark_note, ""]
        if auto and dark_near:
            out += [near_error_note((dark_data or data)["categorical"], dark_near, dark_error, "深色下"), ""]
        elif auto:
            out += [none_near_error_note(dark_error, "深色下"), ""]
    out += ["## 字体", ""]
    font_source = getattr(args, "font_source", "default") or "default"
    for font in used_fonts(lib, values):
        mirrors = font.get("mirrors") or []
        if font_source == "mirror" and mirrors:
            primary = "、".join(mirrors)
            fallback_note = f"（官方：{font['css']}）" if font.get("css") else ""
            links = f"网页加载 {primary}{fallback_note}"
        elif font.get("css"):
            mirror_note = f"（镜像：{'、'.join(mirrors)}）" if mirrors else ""
            links = f"网页加载 {font['css']}{mirror_note}"
        else:
            links = "无网页加载地址，本地安装使用"
        out.append(f"- {font['family']}（{font.get('license', font['kind'])}）：{links}；下载 {font.get('download', '无')}。")
    out += ["", "Google Fonts 受限或超时时，改用上面列出的镜像 CSS 地址（按字重分文件的镜像按实际用到的字重逐个引入），或在解析时传 `--font-source mirror`。",
            "要离线、内嵌或自包含时，从下载地址取字体文件，自己写 `@font-face`，`font-family` 用字体栈里的名字。"
            "可变字体（文件名带 `[wght]` 这类轴）写一条，`font-weight` 写它支持的范围（如 `100 900`），各个字重才都对应到这个文件。"
            "静态字体每个字重一个文件、各写一条，`font-weight` 写这个文件的字重，以字体里的 "
            "`usWeightClass` 为准（通常 Regular 400、Medium 500、SemiBold 600、Bold 700、ExtraBold 800、Black 900）；"
            "上面用到的每个字重都要有文件，缺了浏览器会借相邻字重或合成粗体。"]
    out += ["", "## 文法", "", parts.get("文法", "")]
    if "interface" in groups:
        # 取了界面色就有交互组件：web 默认取，画了应用界面的演示文稿用 --with interface 也取。
        out += ["", "## 组件", "", parts.get("组件") or (
            "未验证：本风格还没有写组件的做法。由 Workflow 按上面的文法和「Tokens」里的形态角色推导每个组件，"
            "并在交付时说明推导了哪些决定。")]
        specimen = components_path(template)
        if parts.get("组件") and specimen and specimen.exists():
            # A user's page is named relative to this style.md (or to where the command ran, when printed), never by
            # an absolute path, which would carry the machine's folders into the work.
            where = (f"插件内的 `{specimen.relative_to(PLUGIN).as_posix()}`" if specimen.is_relative_to(PLUGIN)
                     else f"相对{'本文件' if args.out else '运行命令的目录'}的 "
                          f"`{Path(os.path.relpath(specimen, Path(args.out).resolve().parent if args.out else Path.cwd())).as_posix()}`")
            out += ["", f"组件样张：{where} 画出了上面每个组件和它的状态。取它的 CSS 画法（线、框、字重、状态怎么画）；"
                    "字号是缩小的示意，作品里按「Tokens」和本场景适配；内容和布局不照抄；和上面的文字冲突时以文字为准。"]
    out += ["", "## 本场景适配", ""]
    out.append(adaptation or f"未验证适配：本风格没有为 {args.scene} 写过适配。由 Workflow 按上面的文法推导，并在交付时说明推导了哪些决定。")
    out += ["", "## Seed 要点", ""]
    for category, seed_id in template["seeds"].items():
        seed = lib.seed(seed_id, template)
        out += [f"### {seed['name']}（{category}）", "", seed_points(seed), ""]
        boundary = sections(seed["_body"]).get("适用与边界")
        if boundary:
            out += ["**适用与边界**：" + boundary.replace("\n", " "), ""]
        for tool in seed.get("tools") or []:
            out += [f"制作工具：插件内的 `{tool}`，用法写在文件开头。复制进作品目录使用，不要在成品里引用插件路径。", ""]
    if args.scene in CHECK_SCENES:
        check_roles, check_rules = scene_checks(lib, template, args.scene)
        if check_rules:
            out += check_section(check_roles, check_rules)
    out += ["## 常见误用", "", parts.get("常见误用", "无。"), ""]
    shown = [e for e in template.get("exemplars") or [] if e in lib.precedents]
    example = (template.get("examples") or {}).get(args.scene)
    # 范例一节只在有东西可看时出现：正文、原始记录或制作示例。
    if parts.get("范例") or shown or example:
        out += ["## 范例", ""]
    if parts.get("范例"):
        out += [parts["范例"], ""]
    if shown:
        out.append("原始记录：" + "、".join(f"`muse.py show {e}`" for e in shown) + "。只借方法，不搬运内容、文案、品牌和图片。")
    if example:
        out += ["", f"制作示例：插件内的 `{example}` 记录了这个风格在本场景的一次完整制作，包括 Brief、栏位决定、评审发现与修正。学判断过程，不照搬构图。"]
    text = "\n".join(out).rstrip() + "\n"
    if args.out:
        Path(args.out).write_text(text, encoding="utf-8")
        print(f"已写入 {args.out}")
    else:
        print(text, end="")


def conflicts_between(a, b) -> bool:
    banned = set(a.get("conflicts") or [])
    return b["id"] in banned or bool(banned & set(b.get("affinity") or []))


def cmd_compose(args, lib: Library):
    chosen = []
    for seed_id in [item.strip() for item in args.seeds.split(",") if item.strip()]:
        if seed_id not in lib.seeds:
            raise MuseError(f"找不到 seed：{seed_id}")
        chosen.append(lib.seeds[seed_id])
    by_category = {}
    for seed in chosen:
        if seed["category"] in by_category:
            raise MuseError(f"{seed['category']} 类别出现了两个 seed：{by_category[seed['category']]['id']}、{seed['id']}")
        by_category[seed["category"]] = seed
    missing = [category for category in REQUIRED_CATEGORIES if category not in by_category]
    if missing:
        raise MuseError(f"缺少必需类别：{', '.join(missing)}")
    clashes = [f"{a['id']} × {b['id']}" for i, a in enumerate(chosen) for b in chosen[i + 1:]
               if conflicts_between(a, b) or conflicts_between(b, a)]
    if clashes:
        sys.stderr.write("musepool: 这些 seed 互相声明了冲突，不能组合：" + "；".join(clashes) + "\n")
        return 3
    for seed in chosen:
        if args.family not in (seed.get("affinity") or []):
            sys.stderr.write(f"警告：{seed['id']} 没有声明与 {args.family} 的亲和关系，组合前写明采用它的理由。\n")
    scenes = [scene for scene in SCENES if all(scene in seed.get("scenes", []) for seed in chosen)]
    color = by_category["color"]
    names = [name for name in (color.get("variants") or {}) if not is_patch(name)]
    # 颜色 Seed 既有强调色变体又有 dark 时，深浅单独成一条轴；只有 light、dark 时照旧当两个变体。
    options = [name for name in names if name not in SCHEME_VARIANTS] or names
    schemes = list(SCHEME_VARIANTS) if "dark" in names and options != names else []
    out = ["---", f"id: {args.id}", "kind: template", f"name: {args.name}", f"family: {args.family}",
           "status: draft", "source: composed", f"scenes: [{', '.join(scenes)}]", "mood: []", "seeds:"]
    out += [f"  {category}: {seed['id']}" for category, seed in by_category.items()]
    if options:
        out += ["variants:", f"  default: {options[0]}", f"  options: [{', '.join(options)}]"]
        if schemes:
            out.append(f"  schemes: [{', '.join(schemes)}]")
    out += ["exemplars: []", "---", "", f"# {args.name}", "", "## 精神", "",
            "（混搭：写一段话，说明这组 Seed 合起来要解决什么阅读问题。）", "", "## 文法", ""]
    for seed in chosen:
        out += [f"- **{seed['name']}**：", seed_points(seed), ""]
    out += ["## 场景适配", "", "## 常见误用", "", "（写出这组组合最容易退化成的样子。）", "", "## 范例", ""]
    text = "\n".join(out).rstrip() + "\n"
    if args.out:
        Path(args.out).write_text(text, encoding="utf-8")
        print(f"已写入 {args.out}（draft，补写精神、文法与常见误用后再 resolve）")
    else:
        print(text, end="")
    return 0


def components_path(template) -> Path | None:
    """组件样张：和 Template 文件同名、后缀 .components.html 的 HTML 片段。"""
    path = template.get("_path")
    return path.with_name(f"{path.stem}.components.html") if path else None


def component_entries(template) -> list[str] | None:
    """「## 组件」里粗体引导的条目名，按出现顺序；没有这一节时为 None。"""
    part = sections(template.get("_body", "")).get("组件")
    if part is None:
        return None
    return re.findall(r"^- \*\*(.+?)\*\*[：:]", part, re.M)


def component_problems(template) -> list[str]:
    """「## 组件」要按组件清单逐条写，一条不多一条不少，顺序和名字都照清单。"""
    found = component_entries(template)
    if found is None:
        return ["正文缺少「## 组件」"]
    if found != list(COMPONENTS):
        return [f"「## 组件」要按组件清单的顺序写 {len(COMPONENTS)} 条粗体条目（{'、'.join(COMPONENTS)}）：{list_mismatch(found)}"]
    return []


def standard_shortfalls(lib: Library, template) -> list[str]:
    """库内 Template 离组件标准还差什么：必需的 Seed 类别、全部场景及其适配、web 的应用界面、组件一节与组件样张。"""
    found = []
    seeds = template.get("seeds") or {}
    missing = [category for category in LIBRARY_CATEGORIES if category not in seeds]
    if missing:
        found.append(f"缺少必需类别 {', '.join(missing)}")
    scenes = template.get("scenes") or []
    undeclared = [scene for scene in SCENES if scene not in scenes]
    if undeclared:
        found.append(f"没有声明场景 {', '.join(undeclared)}（库内 Template 五个场景都要声明并写适配）")
    adaptations = sections(sections(template.get("_body", "")).get("场景适配", ""), 3)
    unwritten = [scene for scene in SCENES if scene in scenes and scene not in adaptations]
    if unwritten:
        found.append(f"「## 场景适配」缺少 {', '.join(f'### {scene}' for scene in unwritten)}")
    if "web" in adaptations and "**应用界面**" not in adaptations["web"]:
        found.append("「### web」缺少粗体引导的「**应用界面**」一条")
    found += component_problems(template)
    path = components_path(template)
    if not (path and path.exists()):
        found.append(f"缺少组件样张 {path.name if path else str(template.get('id')) + '.components.html'}")
    return found


def literal_colors(markup: str) -> list[str]:
    """片段里写死的颜色：颜色只用 var(--color-*)，色值改了样张才跟着变。"""
    return sorted(set(re.findall(r"#[0-9A-Fa-f]{3,8}\b|\b(?:rgba?|hsla?)\(", markup)))


def list_mismatch(found: list[str]) -> str:
    """和组件清单比，说出缺了哪些、多了哪些，都不缺不多就是顺序不对。"""
    missing = [name for name in COMPONENTS if name not in found]
    extra = [name for name in found if name not in COMPONENTS]
    return "；".join([*([f"缺少 {'、'.join(missing)}"] if missing else []),
                     *([f"清单外的 {'、'.join(extra)}"] if extra else [])]) or "顺序不对"


def fragment_problems(markup: str) -> list[str]:
    """组件样张（风格的或基准片段）的全部规矩：不写死颜色和形态，照骨架画区块、文字和状态。"""
    problems = []
    colors = literal_colors(markup)
    if colors:
        problems.append(f"写了字面色值 {', '.join(colors)}，颜色只用 var(--color-*)")
    shapes = literal_shapes(markup)
    if shapes:
        problems.append(f"写死了形态 {'；'.join(sorted(set(shapes)))}，圆角、阴影和线宽用形态角色的变量")
    return problems + skeleton_problems(markup)


def literal_shapes(markup: str) -> list[str]:
    """组件样张里写死的形态：圆角、阴影、边线和描边的宽度要取形态角色的变量，写死了换风格值也不跟着变。"""
    found = []
    for prop, value in re.findall(r"(?<![\w-])(box-shadow|outline(?:-width)?|border(?:-(?!spacing)[a-z]+)*)\s*:\s*([^;{}]+)", markup):
        bare = re.sub(r"var\([^()]*(?:\([^()]*\)[^()]*)*\)", "", value)
        if re.search(r"(?<![\w-])\d*\.?\d+(?:px|rem|em)\b", bare):
            found.append(f"{prop}: {value.strip()}")
    return found


class _BlockParser(HTMLParser):
    """把组件样张拆成区块：带 data-component 的元素，收集它里面的文字（含 placeholder、value、aria-label）和 data-state。"""
    VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}

    def __init__(self):
        super().__init__()
        self.blocks: list[dict] = []
        self.depth = 0  # 当前区块里打开的元素层数；0 表示不在区块里
        self.outer = 0  # 区块之外打开的元素层数：区块要在最外层，样张的外框才认得出

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if self.depth == 0:
            if "data-component" in attrs:
                self.blocks.append({"name": attrs["data-component"], "text": [], "states": [], "nested": self.outer > 0})
                self.depth = 1
            elif tag not in self.VOID:
                self.outer += 1
            return
        block = self.blocks[-1]
        # 图标按钮的文字写在 aria-label 里，输入框的写在 placeholder、value 里，都算。
        block["text"] += [attrs[k] for k in ("placeholder", "value", "aria-label") if attrs.get(k)]
        if attrs.get("data-state"):
            block["states"].append(attrs["data-state"])
        if tag not in self.VOID:
            self.depth += 1

    def handle_startendtag(self, tag, attrs):
        # 自闭合标签开了就关：区块里的照常收文字和状态，区块外的不改层数。
        if self.depth == 0 and "data-component" not in dict(attrs):
            return
        self.handle_starttag(tag, attrs)
        if tag not in self.VOID:
            self.depth -= 1

    def handle_endtag(self, tag):
        if tag in self.VOID:
            return
        if self.depth:
            self.depth -= 1
        elif self.outer:
            self.outer -= 1

    def handle_data(self, data):
        if self.depth and data.strip():
            self.blocks[-1]["text"].append(data.strip())


def component_blocks(markup: str) -> list[dict]:
    """组件样张的区块，按出现顺序：{name, text: [文字片段], states: [data-state]}。"""
    parser = _BlockParser()
    parser.feed(markup)
    return parser.blocks


def skeleton_problems(markup: str) -> list[str]:
    """组件样张要照基准片段的骨架：区块按组件清单排，每块里有基准那块的全部文字和要画的状态。怎么排、怎么画不管。"""
    blocks = component_blocks(markup)
    nested = [b["name"] for b in blocks if b["nested"]]
    if nested:
        # 样张的外框只给最外层的区块编号、定宽；包在别的元素里的区块不进外框，对照图的宽度也就对不齐。
        return [f"区块 {'、'.join(nested)} 包在别的元素里，data-component 要写在片段最外层"]
    names = [b["name"] for b in blocks]
    if names != list(COMPONENTS):
        return [f"区块要按组件清单的顺序写 {len(COMPONENTS)} 个 data-component：{list_mismatch(names)}"]
    skeleton = COMPONENT_SKELETON.read_text(encoding="utf-8")
    problems = []
    squash = lambda text: re.sub(r"\s+", "", text)
    for block, base in zip(blocks, component_blocks(skeleton)):
        drawn = squash("".join(block["text"]))
        lost = [t for t in dict.fromkeys(base["text"]) if squash(t) not in drawn]
        if lost:
            problems.append(f"「{block['name']}」缺少骨架里的文字 {'、'.join(f'「{t}」' for t in lost)}")
        unset = [state for state in dict.fromkeys(base["states"]) if state not in block["states"]]
        if unset:
            problems.append(f"「{block['name']}」没有画出状态 {'、'.join(unset)}（用 data-state 标出）")
    return problems


def states_path(template) -> Path | None:
    """样张的状态示意：和 Template 文件同名、后缀 .states.html 的 HTML 片段。"""
    path = template.get("_path")
    return path.with_name(f"{path.stem}.states.html") if path else None


def states_markup(template) -> str:
    path = states_path(template)
    return path.read_text(encoding="utf-8") if path and path.exists() else ""


def cover_markup(template) -> str:
    """样张的封面：和 Template 文件同名、后缀 .cover.html 的 HTML 片段，风格自己的脸。没有时为空，样张画通用页头。"""
    path = template.get("_path")
    cover = path.with_name(f"{path.stem}.cover.html") if path else None
    return cover.read_text(encoding="utf-8") if cover and cover.exists() else ""


def components_markup(template, baseline: bool = False) -> str:
    """样张的组件一节：风格自己的组件样张；baseline 时换成基准片段（零号）。都没有时为空，样张照旧画通用的形态。"""
    if baseline:
        return COMPONENT_SKELETON.read_text(encoding="utf-8")
    path = components_path(template)
    return path.read_text(encoding="utf-8") if path and path.exists() else ""


def specimen_html(lib: Library, template, variant: str | None, scheme: str | None = None, baseline: bool = False, font_source: str = "default") -> str:
    values, roles, owner, variant = template_tokens(lib, template, None, variant, None, scheme)
    # 界面色另取一份：色彩一节只列基础色，界面色一节用它画状态色和其他界面色。
    full, full_roles, full_owner, _ = template_tokens(lib, template, None, variant, ("base", "interface"), scheme)
    color = lib.seed(template["seeds"]["color"], template)
    # 色彩一节演示基础色之间的文字配对；状态色的对比度写在界面色一节。
    pairs = []
    for fg, bg, level in color_pairs(color, values):
        if level == "ui":
            continue
        ratio = min(r for _, r in pair_ratios(values, fg, bg))
        pairs.append({"fg": fg, "bg": bg, "level": level, "ratio": round(ratio, 2), "pass": ratio >= LEVELS[level]})

    def lowest(fg, bg):
        return round(min(r for _, r in pair_ratios(full, fg, bg)), 2)

    state_family = {name for state in STATE_ROLES for name in (state, f"{state}-surface", f"on-{state}")}
    palette = data_palette(color, combine(variant, scheme))
    near = near_error(palette["categorical"], hex_color(solid(full, "error"))) if palette else []
    data = {
        "id": template["id"], "name": template["name"], "name_en": template.get("name_en", ""),
        "status": template["status"], "variant": combine(variant, scheme),
        "colors": [{"name": n, "value": v, "role": roles.get(n, "")} for n, v in values.items() if owner[n] == "color"],
        "states": [{"name": s, "value": full[s], "role": full_roles.get(s, "")} for s in STATE_ROLES],
        "statePairs": [{"fg": fg, "bg": bg, "ratio": lowest(fg, bg), "pass": lowest(fg, bg) >= LEVELS["body"]}
                       for s in STATE_ROLES for fg, bg in ((s, f"{s}-surface"), (f"on-{s}", s))],
        # 组件样张：有了它，组件一节替代通用的「形态」，状态示意并进组件里；baseline 时画基准片段。
        "componentsHtml": (components := components_markup(template, baseline)),
        "baseline": baseline,
        # 封面和页面皮肤；零号用来对照通用画法，不套封面。
        "coverHtml": "" if baseline else cover_markup(template),
        # 还没有组件样张的风格（过渡期）：和 Template 同名的 .states.html 画状态示意，没有就只列色样和配对。
        "statesHtml": "" if components else states_markup(template),
        "interface": [{"name": n, "value": full[n], "role": full_roles.get(n, "")}
                      for n in INTERFACE_ROLES if n not in values and n not in state_family],
        # 数据色板：三套色样和各色对纸面的对比度；用户的颜色 Seed 没写色板时这一节不出现。
        # 分类色离出错色太近的标「近出错色」：图和出错状态同页时跳过它。
        "data": [{"kind": kind, "colors": [{"value": c, "ratio": round(contrast(c, values["paper"]), 2),
                                            "nearError": kind == "categorical" and i in near}
                                           for i, c in enumerate(palette[kind], 1)]}
                 for kind in DATA_KINDS] if palette else [],
        "type": [{"name": n, "value": v} for n, v in values.items() if n.startswith("size-")],
        "fonts": [{"family": f["family"], "license": f.get("license", f["kind"])} for f in used_fonts(lib, values)],
        "space": values.get("space-scale", []), "columns": values.get("columns", 12),
        "pairs": pairs,
        "rules": [{"name": seed["name"], "category": c, "points": seed_points(seed)}
                  for c, seed in ((c, lib.seed(s, template)) for c, s in template["seeds"].items())
                  if seed["nature"] == "rule"],
    }
    link_urls = []
    for f in used_fonts(lib, values):
        mirrors = f.get("mirrors") or []
        if font_source == "mirror" and mirrors:
            link_urls.extend(mirrors)
        elif f.get("css"):
            link_urls.append(f["css"])
    links = "\n".join(f'<link rel="stylesheet" href="{url}">' for url in link_urls)
    css = "\n".join(css_variables(lib, full, full_owner))
    page = SPECIMEN.read_text(encoding="utf-8")
    return (page.replace("__FONT_LINKS__", links).replace("__CSS_VARS__", css)
            .replace("__SPEC__", json.dumps(data, ensure_ascii=False).replace("</", "<\\/")))


def cmd_fit(args, lib: Library):
    template = lib.template(args.template)
    values = template_tokens(lib, template, args.scene, None)[0]
    point = None
    if args.breakpoint:
        declared = scene_breakpoints(template, args.scene, values)
        if args.breakpoint not in declared:
            names = "、".join(declared) or "没有"
            raise MuseError(f"--breakpoint {args.breakpoint} 不是 {args.template} 在 {args.scene} 场景声明的断点（已声明：{names}）。"
                            "它只接受断点名，不接受像素宽；画布宽不是参照画布时，不用 fit，按 style.md 的写法定字号")
        point = declared[args.breakpoint]
        values = {**values, **point["tokens"]}
    columns, margin, gutter = values.get("columns"), px(values.get("margin")), px(values.get("gutter"))
    if not isinstance(columns, int) or margin is None or gutter is None:
        raise MuseError("需要 columns、margin、gutter 三个 token")
    if (args.chars is None) == (args.em is None):
        raise MuseError("--chars 和 --em 二选一：全是汉字时给字数，中西混排时给浏览器实测的整行宽度")
    if args.em is not None:
        if not (math.isfinite(args.em) and args.em > 0):
            raise MuseError("--em 必须大于 0")
        if args.tracking is not None:
            raise MuseError("--tracking 只用于 --chars；--em 的实测宽度已经含字距")
        units = args.em
    else:
        if args.chars < 1:
            raise MuseError("--chars 必须大于 0")
        # 字块长度 = 字号 × (字数 + (字数 - 1) × 字距)，字距以 em 计。
        tracking = args.tracking if args.tracking is not None else default_tracking(values)
        units = args.chars + (args.chars - 1) * tracking
    sides = ("上", "下") if args.vertical else ("左", "右")

    def side_note(label, pair):
        first, second = pair
        return f"{label} {first:g}px" if first == second else f"{label}{sides[0]} {first:g}px、{sides[1]} {second:g}px"

    padding, border = side_pair(args.padding, "--padding"), side_pair(args.border, "--border")
    insets = sum(padding) + sum(border)
    measure = (f"实测宽 {args.em:g}em" if args.em is not None
               else f"字数 {args.chars}，字距 {tracking:g}em")
    note = (f"{measure}，{side_note('内边距', padding)}"
            + (f"，{side_note('边框', border)}" if any(border) else "")
            + ("" if args.em is not None else "（按全角汉字等宽计算；中西混排、或行首行尾有全角标点（引号、句号的墨迹只占半个字宽）时，"
                                     "改用浏览器实测的 --em，开引号可以悬挂到行外）"))
    if args.sub_length is not None and not args.vertical:
        raise MuseError("--sub-length 只用于竖排（--vertical）")
    if args.vertical:
        height = px(values.get("canvas-height"))
        if height is None:
            raise MuseError("竖排需要 canvas-height token")
        sub = args.sub_length or 0
        if not (math.isfinite(sub) and sub >= 0):
            raise MuseError("--sub-length 必须是不小于 0 的数")
        length = height - 2 * margin - insets
        print(f"{note}，竖排" + (f"，同一列里其余文字 {sub:g}px" if sub else ""))
        print(f"参照画布高 {height:g}px：可用长度 {length:g}px，排满时展示字号 {(length - sub) / units:.1f}px（参照值 {values.get('size-display')}）")
        for name, share in (("一半", 1 / 2), ("三分之二", 2 / 3)):
            target = length * share
            size = f"展示字号 {(target - sub) / units:.1f}px" if target > sub else "放不下，同一列里其余文字已经超过这个长度"
            print(f"整列占可用长度的{name}（{target:g}px）：{size}")
        print("整列长度按墨迹量，包括同一列里接在标题后的小字；按构图在这两个字号之间取值。")
        return
    if not 1 <= args.span <= columns:
        raise MuseError(f"--span 必须在 1 到 {columns} 之间")
    print(f"{note}，跨 {args.span}/{columns} 栏")

    def span_width(viewport: float) -> float:
        if args.span == columns:
            return viewport - 2 * margin - insets
        return (viewport - 2 * margin - (columns - 1) * gutter) / columns * args.span + (args.span - 1) * gutter - insets

    canvas = px(values.get("canvas-width"))
    if canvas is not None and not args.breakpoint:
        width = span_width(canvas)
        print(f"参照画布 {canvas:g}px：可用宽度 {round(width, 1):g}px，展示字号 {width / units:.1f}px（参照值 {values.get('size-display')}）")
    # 100cqi 是根容器的内容宽度，不含滚动条；100vw 含滚动条，会让顶满的标题溢出。
    viewport = f"min(100cqi, {canvas:g}px)" if canvas is not None and not args.breakpoint else "100cqi"
    if args.span == columns:
        span = f"{viewport} - {2 * margin:g}px"
    else:
        span = f"({viewport} - {2 * margin:g}px - {columns - 1} * {gutter:g}px) / {columns} * {args.span} + {args.span - 1} * {gutter:g}px"
    if insets:
        span = f"{span} - {insets:g}px"
    print(f"流式表达式：calc(({span}) / {units:g})")
    print("表达式里的 100cqi 需要在标题的祖先上声明 container-type: inline-size；这个祖先要和视口同宽、没有左右内边距（通常是包住整页内容的一层，例如 main，把 body 的 margin 设为 0），否则外边距会被扣两次。不要声明在 body 上：它会成为 fixed 元素的包含块，弹层和吸顶条跟着错位。")
    if args.breakpoint:
        edge = px(point["max-width"])
        print(f"这个断点的流式字号在断点上沿 {edge:g}px 时为 {span_width(edge) / units:.1f}px，是它的最大值。"
              "它不应大于断点以上的版面在同一宽度的标题字号；大于时用 min(流式表达式, 那个字号) 封顶，避免窗口变窄时标题反而变大。")
    print("适配要求跨满栏时以这个结果为准，它可以超过参照值；标题设为不换行；汉字墨迹比字身略窄，对齐强左轴时按浏览器实测的墨迹边界微调。")


def cmd_specimen(args, lib: Library):
    template = lib.template(args.template)
    Path(args.out).write_text(
        specimen_html(lib, template, args.variant, args.scheme, args.baseline, getattr(args, "font_source", "default") or "default"),
        encoding="utf-8",
    )
    print(f"已写入 {args.out}")


# ---------------------------------------------------------------- 检查

DATA_KINDS = ("categorical", "sequential", "diverging")
# 色盲模拟：Machado、Oliveira、Fernandes 2009，严重度 1.0，作用在线性 RGB 上。
CVD = {
    "红色盲": ((0.152286, 1.052583, -0.204868), (0.114503, 0.786281, 0.099216), (-0.003882, -0.048116, 1.051998)),
    "绿色盲": ((0.367322, 0.860646, -0.227968), (0.280085, 0.672501, 0.047413), (-0.011820, 0.042940, 0.968881)),
}


def linear_rgb(hex_color: str) -> list[float]:
    value = hex_color.lstrip("#")
    channels = [int(value[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]


def oklab(rgb) -> tuple[float, float, float]:
    r, g, b = (min(1.0, max(0.0, c)) for c in rgb)
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)


def color_distance(a: str, b: str, matrix=None) -> float:
    """两色在 OKLab 中的距离 ×100；给出矩阵时先做色盲模拟。"""
    def lab(hex_color):
        rgb = linear_rgb(hex_color)
        if matrix:
            rgb = [sum(row[i] * rgb[i] for i in range(3)) for row in matrix]
        return oklab(rgb)
    return math.dist(lab(a), lab(b)) * 100


def data_problems(data, paper: str, library: bool = False) -> list[str]:
    """数据色板的机检：分类色可辨，顺序色和发散色从纸面往外走，发散色中点中性。库内色板的分类色正好 6 个。"""
    if not isinstance(data, dict) or any(not isinstance(data.get(kind), list) for kind in DATA_KINDS):
        return ["数据色板必须有 categorical、sequential、diverging 三组颜色列表"]
    bad = [c for kind in DATA_KINDS for c in data[kind] if not re.fullmatch(r"#[0-9A-Fa-f]{6}", str(c))]
    if bad:
        return [f"数据色板含无效颜色 {', '.join(map(str, bad))}"]
    # 纸面可以写成 #RGB 或 rgb()，下面按 OKLab 算亮度前先统一成 #RRGGBB。
    paper = hex_color(solid({"paper": paper}, "paper"))
    problems = []
    categorical, sequential, diverging = (data[kind] for kind in DATA_KINDS)
    if library and len(categorical) != 6:
        problems.append(f"数据色板 categorical 在库内必须正好 6 个颜色，现在是 {len(categorical)} 个")
    elif not 3 <= len(categorical) <= 6:
        problems.append("数据色板 categorical 需要 3–6 个颜色")
    for c in categorical:
        if contrast(c, paper) < 3:
            problems.append(f"数据色板 categorical 的 {c} 对纸面只有 {contrast(c, paper):.2f}:1，至少 3:1")
    # 分类色按顺序取用，n 个序列会让前 n 个颜色同框，所以任意两色都要分得开，不只相邻的。
    for a, b in itertools.combinations(categorical, 2):
        if color_distance(a, b) < 15:
            problems.append(f"数据色板 categorical 的 {a} 与 {b} 太接近（ΔE {color_distance(a, b):.1f}，至少 15）")
        for name, matrix in CVD.items():
            if color_distance(a, b, matrix) < 8:
                problems.append(f"数据色板 categorical 的 {a} 与 {b} 在色盲模拟下太接近（{name} ΔE {color_distance(a, b, matrix):.1f}，至少 8）")
    # 色带从纸面往外走：第一色最接近纸面，越往后离纸面越远。浅色纸面上就是由浅到深，深色纸面上反过来由深到浅。
    lightness = lambda c: oklab(linear_rgb(c))[0]
    dark = lightness(paper) < 0.5
    away = (lambda c: lightness(c)) if dark else (lambda c: -lightness(c))
    if not 3 <= len(sequential) <= 9:
        problems.append("数据色板 sequential 需要 3–9 个颜色")
    if any(away(a) >= away(b) for a, b in zip(sequential, sequential[1:])):
        problems.append("数据色板 sequential 必须由深到浅排列：深色纸面上从接近纸面的暗色排起" if dark
                        else "数据色板 sequential 必须由浅到深排列")
    elif sequential and contrast(sequential[-1], paper) < 3:
        problems.append(f"数据色板 sequential 最后一色 {sequential[-1]} 对纸面不到 3:1")
    if len(diverging) < 5 or len(diverging) % 2 == 0:
        problems.append("数据色板 diverging 必须是奇数个颜色，至少 5 个")
    else:
        half = len(diverging) // 2
        mid = diverging[half]
        _, a, b = oklab(linear_rgb(mid))
        if math.hypot(a, b) > 0.03:
            problems.append(f"数据色板 diverging 的中点必须是中性色，{mid} 带有色相")
        for arm in (diverging[half::-1], diverging[half:]):
            if any(away(x) >= away(y) for x, y in zip(arm, arm[1:])):
                problems.append(f"数据色板 diverging 从中点向两端必须逐级变{'浅（深色纸面上从纸面往外走）' if dark else '深'}")
                break
        for end in (diverging[0], diverging[-1]):
            if contrast(end, paper) < 3:
                problems.append(f"数据色板 diverging 端点 {end} 对纸面不到 3:1")
    return problems


def check_fonts(lib: Library, errors: list[str]):
    for family, font in lib.fonts.items():
        kind = font.get("kind")
        where = f"fonts.yaml {family}"
        if kind not in ("open", "commercial", "system"):
            errors.append(f"{where}：kind 必须是 open、commercial 或 system")
            continue
        if not font.get("scripts"):
            errors.append(f"{where}：缺少 scripts")
        if kind == "open":
            for field in ("license", "official", "download", "fallback"):
                if not font.get(field):
                    errors.append(f"{where}：开源字体缺少 {field}")
        if kind == "commercial":
            alternatives = font.get("alternatives") or []
            if not alternatives:
                errors.append(f"{where}：版权字体必须给出开源替代")
            for alt in alternatives:
                target = lib.fonts.get(alt.get("family"))
                if not target or target.get("kind") != "open":
                    errors.append(f"{where}：替代 {alt.get('family')} 不是已登记的开源字体")
                if not alt.get("note"):
                    errors.append(f"{where}：替代 {alt.get('family')} 缺少差异说明")
        for url in font_urls(font):
            if not url.startswith("https://"):
                errors.append(f"{where}：链接必须使用 https：{url}")


def font_urls(font) -> list[str]:
    return [u for u in [font.get("official"), font.get("download"), font.get("css"), *(font.get("mirrors") or [])] if u]


def check_seed(lib: Library, seed, path: Path | None, errors: list[str], notes: list[str] | None = None):
    where = f"seed {seed.get('id')}"
    for field in ("id", "category", "nature", "name", "status", "scenes"):
        if not seed.get(field):
            errors.append(f"{where}：缺少 {field}")
    category = seed.get("category")
    if category not in CATEGORIES:
        errors.append(f"{where}：未知类别 {category}")
    if seed.get("nature") not in ("value", "rule"):
        errors.append(f"{where}：nature 必须是 value 或 rule")
    if seed.get("status") not in STATUSES:
        errors.append(f"{where}：status 必须是 draft 或 verified")
    if any(scene not in SCENES for scene in seed.get("scenes") or []):
        errors.append(f"{where}：scenes 含未知场景")
    if path is not None and (path.parent.name != category or path.stem != seed.get("id")):
        errors.append(f"{where}：文件应位于 seeds/{category}/{seed.get('id')}.md")
    if "要点" not in sections(seed.get("_body", "")):
        errors.append(f"{where}：正文缺少「## 要点」")
    tools = seed.get("tools") or []
    if not isinstance(tools, list):
        errors.append(f"{where}：tools 必须是插件 assets/ 内的路径列表")
        tools = []
    assets = (PLUGIN / "assets").resolve()
    for tool in tools:
        target = (PLUGIN / str(tool)).resolve()
        if assets not in target.parents or not target.is_file():
            errors.append(f"{where}：制作工具 {tool} 不是插件 assets/ 里存在的文件")
    if "checks" in seed:
        errors += [f"{where}：{problem}" for problem in check_spec_problems(seed["checks"])]
    tokens = seed.get("tokens") or {}
    # 颜色 Seed 的 token、界面色和变体有结构问题时，先修结构，不再计算配对。
    shaped = len(errors)
    for name, token in tokens.items():
        if not isinstance(token, dict) or "value" not in token:
            errors.append(f"{where}：token {name} 缺少 value")
    for name in REQUIRED_TOKENS.get(category, ()):
        if name not in tokens:
            errors.append(f"{where}：{category} seed 必须定义 {name}")
    for name in sorted(set(tokens) & set(RETIRED_SHAPE_TOKENS)):
        errors.append(f"{where}：token {name} 已改成形态角色，{RETIRED_SHAPE_TOKENS[name]}（见 musepool 字段约定的「形态角色」）")
    if category not in SHAPE_CATEGORIES:
        for name in sorted(set(tokens) & set(SHAPE_ROLES)):
            errors.append(f"{where}：token {name} 是形态角色，只能由形态或深度 Seed 给值，换一个名字")
    else:
        for name, token in tokens.items():
            problem = isinstance(token, dict) and shape_value_problem(name, token.get("value"))
            if problem:
                errors.append(f"{where}：{problem}")
        for variant, change in (seed.get("variants") or {}).items():
            for name, value in (change.items() if isinstance(change, dict) else ()):
                problem = shape_value_problem(name, value.get("value") if isinstance(value, dict) else value)
                if problem:
                    errors.append(f"{where}：变体 {variant} 中{problem}")
    interface = seed.get("interface") or {}
    if not isinstance(interface, dict) or (interface and category != "color"):
        errors.append(f"{where}：interface 只用于颜色 Seed，是界面色角色到颜色的映射")
        interface = {}
    variants = seed.get("variants") or {}
    if not (isinstance(variants, dict) and all(isinstance(change, dict) for change in variants.values())):
        errors.append(f"{where}：variants 必须是按变体名给出的 token 改写映射")
        variants = {}
    for variant, change in variants.items():
        if is_patch(variant) and category == "color":
            # 组合补丁的两半必须是本 Seed 已有的强调色变体和深浅变体，见 ADR 0006；其他类别的 Seed 由 Template 对照颜色 Seed 检查。
            if not valid_patch(variant, variants):
                errors.append(f"{where}：组合补丁 {variant} 要写成「强调色变体+深浅变体」，两半都得是本 Seed 已有的变体")
        unknown = [name for name in change if name not in tokens and name not in interface]
        if unknown:
            errors.append(f"{where}：变体 {variant} 改写了不存在的 token {', '.join(unknown)}")
        for name, value in change.items():
            if not isinstance(value, dict):
                continue
            if name not in interface or set(value) != {"ref"}:
                errors.append(f"{where}：变体 {variant} 的 {name} 只能写一个颜色值；只有界面色角色能用 ref 改指向")
            elif value["ref"] not in tokens:
                errors.append(f"{where}：变体 {variant} 让 {name} 指向的 {value['ref']} 不是基础色")
    if category == "typography":
        for name, token in tokens.items():
            if not name.startswith("font-"):
                continue
            font = lib.fonts.get(token.get("value"))
            if not font:
                errors.append(f"{where}：{name} 使用了未登记的字体 {token.get('value')}")
            elif font.get("kind") != "open":
                errors.append(f"{where}：{name} 只能使用开源字体，{font['family']} 是 {font['kind']}")
        weights = {name: t.get("value") for name, t in tokens.items() if name.startswith("weight-") and isinstance(t, dict)}
        for name, token in tokens.items():
            if not name.startswith("font-") or not isinstance(token, dict):
                continue
            css = (lib.fonts.get(token.get("value")) or {}).get("css") or ""
            loaded = css_weights(css)
            if not loaded:
                continue
            needed = {
                "font-display": {weights.get("weight-display")},
                "font-text": {weights.get("weight-text"), weights.get("weight-strong")},
                "font-mono": {weights.get("weight-text")},
            }.get(name, set(weights.values()))
            missing = sorted(w for w in needed if isinstance(w, int) and w not in loaded)
            if missing:
                errors.append(f"{where}：{name}（{token.get('value')}）的加载地址缺少字重 {', '.join(map(str, missing))}")
        cjk = lib.fonts.get((tokens.get("font-cjk") or {}).get("value"))
        if cjk and not any(script.startswith("han") for script in cjk.get("scripts", [])):
            errors.append(f"{where}：font-cjk 不覆盖汉字")
        if seed.get("archetype") and seed["archetype"] not in lib.fonts:
            errors.append(f"{where}：原型字体 {seed['archetype']} 未登记")
    if category == "color":
        # 基础色按变体展开；再补上界面色，每个变体都要过 Seed 自己的配对和清单规定的配对。
        palettes = {"default": {n: t["value"] for n, t in tokens.items() if isinstance(t, dict) and "value" in t}}
        apply = lambda palette, change: {**palette, **{n: v for n, v in change.items() if n in tokens and not isinstance(v, dict)}}
        for variant, change in variants.items():
            if not is_patch(variant):
                palettes[variant] = apply(palettes["default"], change)
        # 强调色变体和深浅叠在一起用时（Template 声明了深浅轴），每种组合也要过：先套强调色，再套深浅，最后套组合补丁。
        accents = [name for name in variants if name not in SCHEME_VARIANTS and not is_patch(name)]
        for accent in accents:
            for scheme in (name for name in SCHEME_VARIANTS if name in variants):
                name = combine(accent, scheme)
                palettes[name] = apply(apply(palettes[accent], variants[scheme]), variants.get(name) or {})
        for name, token in interface.items():
            if name not in INTERFACE_ROLES:
                errors.append(f"{where}：界面色 {name} 不在角色清单里（可用：{'、'.join(INTERFACE_ROLES)}）")
            elif name in tokens:
                errors.append(f"{where}：{name} 同时写在基础色和界面色里，只留一处")
            elif not isinstance(token, dict) or ("value" in token) == ("ref" in token):
                errors.append(f"{where}：界面色 {name} 要写 value 或 ref 中的一个")
            elif "ref" in token and token["ref"] not in tokens:
                errors.append(f"{where}：界面色 {name} 指向的 {token['ref']} 不是基础色")
        full = {}
        if len(errors) == shaped:
            try:
                for variant, palette in palettes.items():
                    roles = interface_colors(seed, palette, None if variant == "default" else variant)
                    full[variant] = {**palette, **{name: value for name, (value, _) in roles.items()}}
            except MuseError as error:
                errors.append(f"{where}：{error}")
                full = {}
        names = set(tokens) | set(INTERFACE_ROLES)
        valid = []
        for pair in seed.get("pairs") or []:
            if isinstance(pair, list) and len(pair) == 3 and pair[0] in names and pair[1] in names and pair[2] in LEVELS:
                valid.append(pair)
            else:
                errors.append(f"{where}：对比配对 {pair} 无效")
        for variant, palette in full.items():
            try:
                for fg, bg, level in color_pairs({"pairs": valid}, palette):
                    for ground, ratio in pair_ratios(palette, fg, bg):
                        if ratio < LEVELS[level]:
                            problem = f"{where}：{variant} 中 {pair_shortfall(fg, bg, ground, ratio, level)}"
                            user_row = path is None and notes is not None and interaction_pair(fg, bg)
                            (notes if user_row else errors).append(problem)
                # 用户 Seed 放在用户自己的项目里，插件更新时改不到，状态色撞色只提示；库内 Seed 必须分得开。
                collisions = [f"{where}：{variant} 中 {problem}"
                              for problem in state_collisions(seed, palette, None if variant == "default" else variant)]
                (notes if path is None and notes is not None else errors).extend(collisions)
            except MuseError as error:
                errors.append(f"{where}：{variant} 中 {error}")
        if "data" in seed:
            by_variant = seed["data"].get("variants") if isinstance(seed["data"], dict) else None
            if by_variant is not None and not (isinstance(by_variant, dict) and all(isinstance(v, dict) for v in by_variant.values())):
                errors.append(f"{where}：data.variants 必须是按变体名给出的色板映射")
                by_variant = None
            known = seed.get("variants") or {}
            stray = [name for name in by_variant or {} if name not in known and not (is_patch(name) and valid_patch(name, known))]
            if stray:
                errors.append(f"{where}：数据色板给了不存在的变体 {', '.join(stray)}")
            checked = set()
            for variant, palette in palettes.items():
                data = data_palette(seed, variant)
                if "paper" not in palette or (id(data), palette["paper"]) in checked:
                    continue
                checked.add((id(data), palette["paper"]))
                label = f"变体 {variant} 的" if data is not seed["data"] else ""
                errors += [f"{where}：{label}{problem}" for problem in data_problems(data, palette["paper"], path is not None)]
        elif path is not None:
            # 库内每个风格都能画多序列的图，见 ADR 0005；用户 Seed 的色板仍可不写。
            errors.append(f"{where}：库内颜色 Seed 必须有数据色板 data")


def css_weights(css: str) -> set[int]:
    """读取 Google Fonts 地址里的字重，支持 wght@400;700、ital,wght@0,400;1,400 与 100..900 范围。"""
    match = re.search(r"wght@([\d;,.]+)", css)
    if not match:
        return set()
    weights = set()
    for part in match.group(1).split(";"):
        value = part.split(",")[-1]
        if ".." in value:
            low, high = (int(x) for x in value.split(".."))
            weights.update(range(low, high + 1, 100))
        elif value:
            weights.add(int(value))
    return weights


def check_template(lib: Library, template, errors: list[str], notes: list[str]):
    where = f"template {template.get('id')}"
    for field in ("id", "name", "family", "status", "scenes", "seeds"):
        if not template.get(field):
            errors.append(f"{where}：缺少 {field}")
    if template.get("kind") != "template":
        errors.append(f"{where}：kind 必须是 template")
    if template.get("status") not in STATUSES:
        errors.append(f"{where}：status 必须是 draft 或 verified")
    if template.get("source", "library") not in SOURCES:
        errors.append(f"{where}：source 必须是 library、user 或 composed")
    seeds = template.get("seeds") or {}
    for category in REQUIRED_CATEGORIES:
        if category not in seeds:
            errors.append(f"{where}：缺少必需类别 {category}")
    for category, seed_id in seeds.items():
        seed = lib.seed(seed_id, template)
        if not seed:
            errors.append(f"{where}：引用了不存在的 seed {seed_id}")
        elif seed.get("category") != category:
            errors.append(f"{where}：{seed_id} 属于 {seed.get('category')}，不能放在 {category}")
    loaded = [seed for seed in (lib.seed(ref, template) for ref in seeds.values()) if seed]
    for i, a in enumerate(loaded):
        for b in loaded[i + 1:]:
            if conflicts_between(a, b) or conflicts_between(b, a):
                errors.append(f"{where}：{a['id']} 与 {b['id']} 互相冲突")
    if any(scene not in SCENES for scene in template.get("scenes") or []):
        errors.append(f"{where}：scenes 含未知场景")
    color = lib.seed(seeds.get("color"), template) if seeds.get("color") else None
    for category, seed_id in seeds.items():
        seed = lib.seed(seed_id, template)
        if not seed or category == "color" or not color or not isinstance(seed.get("variants"), dict):
            continue
        for name in seed["variants"]:
            known = color.get("variants") or {}
            if name not in known and not (is_patch(name) and valid_patch(name, known)):
                errors.append(f"{where}：{seed['id']} 的变体 {name} 不是颜色 Seed {color['id']} 的变体")
    for name in ((template.get("variants") or {}).get("options") or []) if color else []:
        if name not in (color.get("variants") or {}):
            errors.append(f"{where}：变体 {name} 不是颜色 Seed {color['id']} 的变体")
    advice = (template.get("variants") or {}).get("notes")
    if advice is not None:
        selectable = [*((template.get("variants") or {}).get("options") or []), *scheme_axis(template)]
        if not isinstance(advice, dict):
            errors.append(f"{where}：variants.notes 要写成「变体名: 一句选用说明」")
        else:
            for name, text in advice.items():
                if name not in selectable:
                    errors.append(f"{where}：variants.notes 的 {name} 不是能选的变体（可选：{', '.join(selectable)}）")
                elif not isinstance(text, str) or not text.strip():
                    errors.append(f"{where}：variants.notes 的 {name} 要写一句选用说明")
    schemes = scheme_axis(template)
    if schemes:
        # 深浅轴只有 light 和 dark；light 可以就是默认值，dark 要由颜色 Seed 给出。强调色和深浅分两条轴，不混写。
        if sorted(schemes) != sorted(SCHEME_VARIANTS):
            errors.append(f"{where}：variants.schemes 只能是 [light, dark]")
        if color and "dark" not in (color.get("variants") or {}):
            errors.append(f"{where}：声明了深浅轴，但颜色 Seed {color['id']} 没有 dark 变体")
        mixed = [name for name in ((template.get("variants") or {}).get("options") or []) if name in SCHEME_VARIANTS]
        patched = [name for name in ((template.get("variants") or {}).get("options") or []) if is_patch(name)]
        if patched:
            errors.append(f"{where}：options 只列强调色变体，组合补丁 {', '.join(patched)} 由解析自动套用，不能单独选")
        if mixed:
            errors.append(f"{where}：声明了深浅轴时，options 只列强调色变体，{', '.join(mixed)} 写在 schemes 里")
    if follows_system(template):
        # 覆盖值排在变体之后，会盖掉深色值：深色下就用错了值。
        darkened = {name for seed in loaded if isinstance(seed.get("variants"), dict)
                    for variant, change in seed["variants"].items() if variant_steps(variant)[-1:] == ["dark"]
                    for name in (change or {})}
        for scene, entry in (template.get("overrides") or {}).items():
            entry = entry if isinstance(entry, dict) else {}
            places = [(scene, entry), *((f"{scene}/{name}", point or {}) for name, point in (entry.get("breakpoints") or {}).items())]
            for label, tokens in places:
                for name in sorted(set(tokens) & darkened):
                    errors.append(f"{where}：{label} 的覆盖值 {name} 也被 dark 变体改写，深色下会被覆盖值盖掉；只留一处")
    if "data" in (template.get("scenes") or []) and color and "data" not in color:
        errors.append(f"{where}：声明了 data 场景，但颜色 Seed {color['id']} 没有数据色板")
    # 界面色的角色名全库统一，其他类别的 token 不能占用。
    for category, seed_id in seeds.items():
        seed = lib.seed(seed_id, template)
        if seed and category != "color":
            for name in sorted(set(seed.get("tokens") or {}) & set(INTERFACE_ROLES)):
                errors.append(f"{where}：{seed['id']} 的 token {name} 和界面色角色重名，换一个名字")
    for scene in (template.get("overrides") or {}):
        if scene not in SCENES:
            errors.append(f"{where}：overrides 含未知场景 {scene}")
    parts = sections(template.get("_body", ""))
    for heading in ("精神", "文法"):
        if heading not in parts:
            errors.append(f"{where}：正文缺少「## {heading}」")
    for exemplar in template.get("exemplars") or []:
        if exemplar not in lib.precedents:
            errors.append(f"{where}：范例 {exemplar} 不存在")
    examples = template.get("examples") or {}
    if not isinstance(examples, dict):
        errors.append(f"{where}：examples 必须是场景到制作示例路径的映射")
        examples = {}
    for scene, path in examples.items():
        if scene not in (template.get("scenes") or []):
            errors.append(f"{where}：examples 的场景 {scene} 不在 scenes 里")
        target = (PLUGIN / str(path)).resolve()
        if PLUGIN.resolve() not in target.parents or target.suffix != ".md" or not target.is_file():
            errors.append(f"{where}：制作示例 {path} 不是插件内存在的 Markdown 文件")
    checks = template.get("checks") or {}
    if not isinstance(checks, dict):
        errors.append(f"{where}：checks 必须是场景到规则的映射")
        checks = {}
    for scene, spec in checks.items():
        if scene not in CHECK_SCENES or scene not in (template.get("scenes") or []):
            errors.append(f"{where}：checks 的场景 {scene} 必须是 {'、'.join(CHECK_SCENES)} 之一，并在 scenes 里")
        errors += [f"{where}：checks.{scene}：{problem}" for problem in check_spec_problems(spec)]
    if all(lib.seed(seed_id, template) for seed_id in seeds.values()):
        for scene in CHECK_SCENES:
            if scene not in (template.get("scenes") or []):
                continue
            roles, rules = scene_checks(lib, template, scene)
            try:
                names = template_tokens(lib, template, scene, None)[0]
            except MuseError as error:
                errors.append(f"{where}：{scene}：{error}")
                continue
            for rule in rules:
                spec = CHECK_KINDS.get(rule.get("kind"))
                if not spec:
                    continue
                for key in (*spec.get("roles", ()), *spec.get("optional_roles", ())):
                    if rule.get(key) and rule[key] not in roles:
                        errors.append(f"{where}：{scene} 的 {rule['kind']} 规则用了没有声明的角色 {rule[key]}")
                for key in (*spec.get("thresholds", ()), *spec.get("colors", ())):
                    value = rule.get(key)
                    if isinstance(value, str) and value not in names:
                        errors.append(f"{where}：{scene} 的 {rule['kind']} 规则引用了不存在的 token {value}")
    if all(lib.seed(seed_id, template) for seed_id in seeds.values()):
        try:
            variants = template.get("variants") or {}
            # 声明了深浅轴时，每个强调色在浅色和深色下各算一次。
            combos = [(variant, scheme) for variant in variants.get("options") or [None] for scheme in scheme_axis(template) or [None]]
            for variant, scheme in combos:
                for scene in [None, *(template.get("overrides") or {})]:
                    values = template_tokens(lib, template, scene, variant, None, scheme)[0]
                    if (variant, scheme) == combos[0]:
                        errors += [f"{where}：{p}" for p in ratio_problems(values, scene or "基础值")]
                        errors += [f"{where}：{p}" for p in spacing_problems(values, scene or "基础值")]
                        for name, entry in scene_breakpoints(template, scene, values).items():
                            merged = {**values, **entry["tokens"]}
                            errors += [f"{where}：{p}" for p in ratio_problems(merged, f"{scene}/{name}")]
                            errors += [f"{where}：{p}" for p in spacing_problems(merged, f"{scene}/{name}")]
                if "web" in (template.get("scenes") or []):
                    # 界面色在每个变体下都要解析得出来。用户的颜色 Seed 撞色在这里提示：用户平时 check 的是 Template；
                    # 库内 Seed 由 check_seed 报错。
                    web = template_tokens(lib, template, "web", variant, None, scheme)[0]
                    if str(seeds["color"]).endswith(".md"):
                        problems = state_collisions(color, web, combine(variant, scheme))
                        problems += [pair_shortfall(fg, bg, ground, ratio, level)
                                     for fg, bg, level in color_pairs(color, web) if interaction_pair(fg, bg)
                                     for ground, ratio in pair_ratios(web, fg, bg) if ratio < LEVELS[level]]
                        for problem in problems:
                            note = f"{where}：{combine(variant, scheme) or 'default'} 中 {problem}"
                            if note not in notes:
                                notes.append(note)
        except MuseError as error:
            errors.append(f"{where}：{error}")
    if template.get("status") == "verified" and template.get("source", "library") == "library":
        if not (TEMPLATES / f"{template['id']}.webp").exists():
            errors.append(f"{where}：verified 的 template 必须附样张 {template['id']}.webp")
    # 封面和状态示意的颜色只能取 CSS 变量，色值改了样张才跟着变。
    literal = literal_colors(cover_markup(template))
    if literal:
        errors.append(f"{where}：样张的封面写了字面色值 {', '.join(literal)}，颜色只用 var(--color-*)")
    literal = literal_colors(states_markup(template))
    if literal:
        errors.append(f"{where}：样张的状态示意 {states_path(template).name} 写了字面色值 {', '.join(literal)}，颜色只用 var(--color-*)")
    path = components_path(template)
    if path and path.exists():
        errors += [f"{where}：组件样张 {path.name} {problem}" for problem in fragment_problems(path.read_text(encoding="utf-8"))]
        # 状态示意已经并进组件样张，两份都在时样张只画组件，旧文件就成了没人看的残留。
        if states_markup(template):
            errors.append(f"{where}：有了组件样张，状态示意 {states_path(template).name} 已并进去，删掉它")
    source = template.get("source", "library")
    if source == "library":
        errors += [f"{where}：{problem}" for problem in standard_shortfalls(lib, template)]
    elif source == "user":
        if "shape" not in seeds:
            errors.append(f"{where}：缺少必需类别 shape（组件的圆角、线宽、阴影由它给值，见 musepool 字段约定的「形态角色」）")
        if "web" in (template.get("scenes") or []):
            # 用户 Template 放在用户自己的项目里，插件更新时改不到，组件一节和组件样张只提示。
            missing = component_problems(template)
            path = components_path(template)
            # 样张按 Template 的文件名找：用户风格目录里的 template.md 对应 template.components.html，不是 <id>.components.html。
            if not (path and path.exists()):
                missing.append(f"缺少组件样张 {path.name if path else str(template.get('id')) + '.components.html'}（放在 Template 旁边）")
            if missing:
                notes.append(f"{where}：声明了 web，建议补上组件的写法：{'；'.join(missing)}")


def check_links(lib: Library) -> list[str]:
    failures = []
    for family, font in lib.fonts.items():
        for url in font_urls(font):
            request = urllib.request.Request(url, headers={"User-Agent": "musepool-check"})
            try:
                with urllib.request.urlopen(request, timeout=20) as response:
                    status = response.status
            except urllib.error.HTTPError as error:
                status = error.code
            except (urllib.error.URLError, TimeoutError) as error:
                failures.append(f"{family}：{url} 无法访问（{error}）")
                continue
            if status >= 400:
                failures.append(f"{family}：{url} 返回 {status}")
    return failures


def check_precedent(entry, used: set[str], errors: list[str]):
    pid = entry.get("id")
    where = f"precedent {pid}"
    for field in ("id", "category", "modality", "view_type"):
        if not entry.get(field):
            errors.append(f"{where}：缺少 {field}")
    if entry.get("modality") and entry["modality"] not in MODALITIES:
        errors.append(f"{where}：modality 应为 {'、'.join(MODALITIES[:-1])} 或 {MODALITIES[-1]}")
    if not (isinstance(pid, str) and re.fullmatch(r"[a-z0-9]{8}", pid)):
        errors.append(f"{where}：id 应为 8 位小写字母或数字")
    if not entry["_path"].name.endswith(f"-{pid}.md"):
        errors.append(f"{where}：文件名应为 <名称>-{pid}.md")
    if pid not in used and not entry.get("retained_for"):
        errors.append(f"{where}：没有 Template 引用，需要写 retained_for")
    body = entry["_body"]
    if bool(entry.get("dimensions_with_reference")) != ("# Dimensional References" in body):
        errors.append(f"{where}：dimensions_with_reference 与正文的「# Dimensional References」一节对不上")
    for ref in sorted(set(re.findall(r"references/[\w./-]*\w", body))):
        if not (SKILL / ref).exists():
            errors.append(f"{where}：正文引用了不存在的 {ref}")
    if entry.get("source_url"):
        for field in ("source_revision", "source_license"):
            if not entry.get(field):
                errors.append(f"{where}：有 source_url 时必须写 {field}")
        if entry["_path"].relative_to(SKILL).as_posix() not in THIRD_PARTY.read_text(encoding="utf-8"):
            errors.append(f"{where}：第三方来源没有登记在 references/third-party-notices.md")


def check_skeleton(errors: list[str]) -> None:
    """基准片段本身也守组件样张的规矩：它是每个风格的骨架，也是去色对照的零号。"""
    markup = COMPONENT_SKELETON.read_text(encoding="utf-8")
    errors += [f"基准组件片段 {COMPONENT_SKELETON.name} {problem}" for problem in fragment_problems(markup)]


def cmd_check(args, lib: Library):
    # 提示不影响结果：写在结论之后，退出码只看 errors。
    errors: list[str] = []
    notes: list[str] = []
    seen: set[Path] = set()
    if args.paths:
        # A template's own seeds (refs ending .md) are checked with it, each file once however it was reached.
        queue = [Path(raw).resolve() for raw in args.paths]
        while queue:
            path = queue.pop(0)
            if path in seen:
                continue
            seen.add(path)
            meta, body = frontmatter(path)
            meta["_body"], meta["_path"] = body, path
            if meta.get("kind") == "template":
                check_template(lib, meta, errors, notes)
                queue += [(path.parent / ref).resolve() for ref in (meta.get("seeds") or {}).values()
                          if isinstance(ref, str) and ref.endswith(".md") and (path.parent / ref).exists()]
            else:
                check_seed(lib, meta, None, errors, notes)
    else:
        check_fonts(lib, errors)
        check_skeleton(errors)
        for seed_id, seed in lib.seeds.items():
            check_seed(lib, seed, lib.seed_paths[seed_id], errors)
        for template in lib.templates.values():
            if template["_path"].stem != template.get("id"):
                errors.append(f"template {template.get('id')}：文件名应为 {template.get('id')}.md")
            check_template(lib, template, errors, notes)
        used = {e for template in lib.templates.values() for e in template.get("exemplars") or []}
        for entry in lib.precedents.values():
            check_precedent(entry, used, errors)
    if args.links:
        errors += check_links(lib)
    if errors:
        print("检查未通过：")
        print("\n".join(f"- {error}" for error in errors))
    else:
        scope = f"{len(seen)} 个文件" if args.paths else (
            f"{len(lib.seeds)} 个 seed，{len(lib.templates)} 个 template，{len(lib.precedents)} 个 precedent，{len(lib.fonts)} 个字体")
        print(f"检查通过：{scope}{'，链接均可访问' if args.links else ''}。")
    if notes:
        print("提示：")
        print("\n".join(f"- {note}" for note in notes))
    return 1 if errors else 0


def cmd_frontmatter(args, lib: Library):
    path = Path(args.path)
    data = load_yaml(path.read_text(encoding="utf-8")) if path.suffix in (".yaml", ".yml") else frontmatter(path)[0]
    print(json.dumps(data, ensure_ascii=False, indent=2))


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="muse.py", description="Musepool 风格库：检索、组合、解析与检查。")
    sub = parser.add_subparsers(dest="command", required=True)
    p = sub.add_parser("list", help="列出 template、seed、字体或范例")
    p.add_argument("what", choices=("templates", "seeds", "fonts", "precedents"))
    p.add_argument("--scene", choices=SCENES)
    p.add_argument("--category", choices=CATEGORIES)
    p = sub.add_parser("search", help="按场景与关键词检索 template（或 --seeds 检索 seed）")
    p.add_argument("words", nargs="*")
    p.add_argument("--scene", choices=SCENES)
    p.add_argument("--seeds", action="store_true")
    p.add_argument("-n", type=int, default=5)
    p = sub.add_parser("show", help="查看 template 的摘要（--full 看原文），或 seed、precedent、字体的完整内容")
    p.add_argument("ref", help="库内的 id、字体名，或用户 Template 的路径")
    p.add_argument("--full", action="store_true", help="template 打印原文；seed、precedent、字体本来就是完整内容")
    p = sub.add_parser("resolve", help="把 template 解析成某个场景的 style.md")
    p.add_argument("template")
    p.add_argument("--scene", required=True)
    p.add_argument("--variant")
    p.add_argument("--scheme", choices=SCHEME_VARIANTS,
                   help="声明了深浅轴的风格只取一种外观：light 或 dark；不给时 web 跟随系统，其他场景取 light")
    p.add_argument("--with", dest="groups", action="append", choices=("interface", "data"),
                   help="在场景默认的颜色组之外再取一组，可重复：interface（界面色）、data（数据色板）")
    p.add_argument("--font-source", choices=("default", "mirror"), default="default",
                   help="网页字体加载源：default（默认官方 CSS，附镜像地址）或 mirror（优先用镜像 CSS）")
    p.add_argument("--out")
    p = sub.add_parser("compose", help="把一组 seed 组合成 draft template")
    p.add_argument("--id", required=True)
    p.add_argument("--name", required=True)
    p.add_argument("--family", required=True)
    p.add_argument("--seeds", required=True)
    p.add_argument("--out")
    p = sub.add_parser("fit", help="按标题字数推导展示字号")
    p.add_argument("template")
    p.add_argument("--scene", required=True, choices=SCENES)
    p.add_argument("--chars", type=int, help="标题的汉字数（全是全角字时）")
    p.add_argument("--em", type=float,
                   help="中西混排时用：标题一行（竖排时一列）在浏览器里实测的长度，单位 em（字号 100px 时的长度 ÷ 100，含字距）")
    p.add_argument("--span", type=int, default=0, help="横排时跨几栏")
    p.add_argument("--tracking", type=float, default=None,
                   help="字距，单位 em；默认取 tracking-display-cjk，没有时取 tracking-display")
    p.add_argument("--padding", default="0",
                   help="字块到边框内侧的距离，单位 px；和 --border 相加就是字块到所跨栏位外沿的距离。两侧不同时写成 左,右（竖排时为 上,下）")
    p.add_argument("--border", default="0",
                   help="字块所在的板在所跨栏位内画的边框宽度，单位 px，写法同 --padding")
    p.add_argument("--sub-length", type=float, default=None,
                   help="竖排时同一列里其余文字（如小字副标题，连同它与标题之间的间隔）的长度，单位 px")
    p.add_argument("--vertical", action="store_true", help="竖排：按画布高度推导")
    p.add_argument("--breakpoint")
    p = sub.add_parser("specimen", help="生成样张 HTML")
    p.add_argument("template")
    p.add_argument("--variant")
    p.add_argument("--scheme", choices=SCHEME_VARIANTS, help="声明了深浅轴的风格：画 light 或 dark 那一套")
    p.add_argument("--baseline", action="store_true", help="组件一节画基准片段（零号），用这个风格的 token，供去色对照")
    p.add_argument("--font-source", choices=("default", "mirror"), default="default",
                   help="网页字体加载源：default（默认官方 CSS）或 mirror（优先用镜像 CSS）")
    p.add_argument("--out", required=True)
    p = sub.add_parser("check", help="机检字体、seed 与 template")
    p.add_argument("paths", nargs="*")
    p.add_argument("--links", action="store_true", help="联网检查字体链接")
    p = sub.add_parser("frontmatter", help="以 JSON 打印 frontmatter 或 YAML 文件")
    p.add_argument("path")
    args = parser.parse_args(argv)
    handlers = {
        "list": cmd_list, "search": cmd_search, "show": cmd_show, "resolve": cmd_resolve,
        "compose": cmd_compose, "fit": cmd_fit, "specimen": cmd_specimen, "check": cmd_check, "frontmatter": cmd_frontmatter,
    }
    try:
        return handlers[args.command](args, Library()) or 0
    except (MuseError, OSError, ValueError) as error:
        sys.stderr.write(f"musepool: {error}\n")
        return 2


if __name__ == "__main__":
    sys.exit(main())
