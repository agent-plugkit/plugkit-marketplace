#!/usr/bin/env python3
"""从一篇 Markdown 里抽出 Mermaid 围栏，并给出结构信号。

只读源文件，不改原文，也不判断散文里要不要新增图。关系图都交给 diagram-design 做可编辑图解；
这里报出的标签、条件（边上的文字，时序图 alt / else / opt / loop 等后面的文字）、分支、回路、分组和数字，供写它的 Brief 核对清单时对照。

用法：

  python3 scripts/plan_article.py path/to/article.md
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

FENCE = re.compile(r"^```([^\n`]*)\n(.*?)^```[ \t]*$", re.M | re.S)
NODE_ID = re.compile(r"[A-Za-z_\u4e00-\u9fff][\w\u4e00-\u9fff-]*")
FLOW_HEADER = re.compile(r"^(?:flowchart|graph)(?:\s+(?:TB|TD|BT|RL|LR))?\b\s*;?\s*", re.I)
INLINE_ARROW = re.compile(r"(?:--|-\.|==)\s+([^\s>][^>]*?)\s+(?:-->|\.->|==>|---)")
ARROW = re.compile(r"-->|==>|-\.->|---")
EDGE_LABEL = re.compile(r"\|([^|]*)\|")
SEQUENCE_MESSAGE = re.compile(r"^(\S+?)\s*-+>>?\+?\s*(\S+?)\s*:\s*(.*)$")
PARTICIPANT = re.compile(r"^participant\s+(\S+)(?:\s+as\s+(.*))?$", re.I)
CONTROL = re.compile(r"^(alt|else|opt|par|and|loop|critical|break)\b", re.I)
SKIP_LINE = re.compile(
    r"^(flowchart|graph|sequenceDiagram|stateDiagram(?:-v2)?|direction|subgraph|end|classDef|class|style|linkStyle)\b",
    re.I,
)
STATE_ALIAS = re.compile(r'^state\s+"([^"]+)"\s+as\s+([\w\u4e00-\u9fff-]+)\s*$', re.I)
STATE_BLOCK = re.compile(r'^state\s+(?:"([^"]+)"\s+as\s+)?([\w\u4e00-\u9fff-]+)\s*\{\s*$', re.I)
STATE_TRANSITION = re.compile(
    r"^(\[\*\]|[\w\u4e00-\u9fff-]+)\s*-->\s*(\[\*\]|[\w\u4e00-\u9fff-]+)(?:\s*:\s*(.*))?$"
)
STATE_DESC = re.compile(r"^([\w\u4e00-\u9fff-]+)\s*:\s*(.+)$")

# 节点形状定界符，按开启定界符从长到短排列，避免单层括号抢先截断双层形状。
NODE_SHAPES = (
    ("((", "))"),
    ("([", "])"),
    ("[[", "]]"),
    ("[(", ")]"),
    ("{{", "}}"),
    ("[/", "/]"),
    ("[\\", "\\]"),
    ("[/", "\\]"),
    ("[\\", "/]"),
    ("[", "]"),
    ("(", ")"),
    ("{", "}"),
)


def extract_fences(text: str) -> list[dict]:
    fences = []
    for match in FENCE.finditer(text):
        header = match.group(1).strip().lower().split()
        if not header or header[0] != "mermaid":
            continue
        code = match.group(2).strip("\n")
        if not code.strip():
            continue
        fences.append({
            "index": len(fences) + 1,
            "line": text[: match.start()].count("\n") + 1,
            "code": code,
        })
    return fences


def _kind(code: str) -> str:
    for line in code.splitlines():
        stripped = re.sub(r"%%.*", "", line).strip()
        if not stripped:
            continue
        if stripped.startswith("sequenceDiagram"):
            return "sequence"
        if stripped.startswith("stateDiagram"):
            return "state"
        return "flow"
    return "flow"


def _split_semicolons(line: str) -> list[str]:
    """按引号与括号外的分号拆分单行多条 Mermaid 语句。"""
    parts: list[str] = []
    buf: list[str] = []
    quote = ""
    depth = 0
    i = 0
    while i < len(line):
        ch = line[i]
        if quote:
            buf.append(ch)
            if ch == "\\" and i + 1 < len(line):
                i += 1
                buf.append(line[i])
            elif ch == quote:
                quote = ""
        elif ch in "\"'":
            quote = ch
            buf.append(ch)
        elif ch in "([{":
            depth += 1
            buf.append(ch)
        elif ch in ")]}":
            depth = max(0, depth - 1)
            buf.append(ch)
        elif ch == ";" and depth == 0:
            stmt = "".join(buf).strip()
            if stmt:
                parts.append(stmt)
            buf = []
        else:
            buf.append(ch)
        i += 1
    tail = "".join(buf).strip()
    if tail:
        parts.append(tail)
    return parts


def _flow_statements(code: str) -> list[str]:
    stmts: list[str] = []
    for raw in code.splitlines():
        line = re.sub(r"%%.*", "", raw).strip()
        if not line:
            continue
        header = FLOW_HEADER.match(line)
        if header and ";" in line:
            line = line[header.end():].strip()
            if not line:
                continue
        stmts.extend(_split_semicolons(line))
    return stmts


def _parse_node(line: str, pos: int) -> tuple[str, str | None, int] | None:
    """从 line[pos:] 解析单个 Mermaid 节点，返回 (node_id, explicit_label, next_pos)。"""
    m = NODE_ID.match(line, pos)
    if not m:
        return None
    node_id = m.group(0)
    end = m.end()
    for open_d, close_d in NODE_SHAPES:
        if not line.startswith(open_d, end):
            continue
        inner_start = end + len(open_d)
        if inner_start < len(line) and line[inner_start] == '"':
            # 引号包裹的标签：扫描至配对引号后再匹配闭合定界符，避免内部方括号提前截断。
            i = inner_start + 1
            chars: list[str] = []
            while i < len(line):
                if line[i] == "\\" and i + 1 < len(line):
                    chars.append(line[i + 1])
                    i += 2
                    continue
                if line[i] == '"':
                    after_q = i + 1
                    while after_q < len(line) and line[after_q].isspace():
                        after_q += 1
                    if line.startswith(close_d, after_q):
                        return node_id, "".join(chars), after_q + len(close_d)
                    break
                chars.append(line[i])
                i += 1
        close_idx = line.find(close_d, inner_start)
        if close_idx != -1:
            label = line[inner_start:close_idx].strip()
            if len(label) >= 2 and label[0] == '"' and label[-1] == '"':
                label = label[1:-1]
            return node_id, label, close_idx + len(close_d)
    return node_id, None, end


def _remember(labels: dict[str, str], node_id: str, explicit: str | None) -> None:
    if explicit is not None and explicit.strip():
        labels[node_id] = explicit.strip()
    else:
        labels.setdefault(node_id, node_id)


def _parse_node_group(line: str, pos: int, labels: dict[str, str]) -> tuple[list[str], int]:
    """解析由 & 连接的一组节点（如 A & B），返回 (node_ids, next_pos)。"""
    nodes: list[str] = []
    cur = pos
    while cur < len(line):
        while cur < len(line) and line[cur].isspace():
            cur += 1
        parsed = _parse_node(line, cur)
        if not parsed:
            break
        node_id, explicit, cur = parsed
        _remember(labels, node_id, explicit)
        nodes.append(node_id)
        look = cur
        while look < len(line) and line[look].isspace():
            look += 1
        if look < len(line) and line[look] == "&":
            cur = look + 1
            continue
        break
    return nodes, cur


def _flow_signals(code: str) -> dict:
    labels: dict[str, str] = {}
    edges: list[tuple[str, str]] = []
    edge_labels: list[str] = []
    has_group = False
    for line in _flow_statements(code):
        if not line or SKIP_LINE.match(line):
            if line.lower().startswith("subgraph"):
                has_group = True
            continue
        position = 0
        previous: list[str] = []
        while position < len(line):
            if line[position].isspace():
                position += 1
                continue
            inline = INLINE_ARROW.match(line, position)
            arrow = inline or ARROW.match(line, position)
            if arrow:
                position = arrow.end()
                if inline:
                    edge_labels.append(inline.group(1).strip())
                label_match = None if inline else EDGE_LABEL.match(line, position)
                if label_match:
                    edge_labels.append(label_match.group(1).strip())
                    position = label_match.end()
                targets, next_pos = _parse_node_group(line, position, labels)
                if previous and targets:
                    for src in previous:
                        for dst in targets:
                            edges.append((src, dst))
                    previous = targets
                    position = next_pos
                    continue
                break
            group, next_pos = _parse_node_group(line, position, labels)
            if group:
                previous = group
                position = next_pos
                continue
            position += 1
    outgoing: dict[str, int] = {}
    for source, _target in edges:
        outgoing[source] = outgoing.get(source, 0) + 1
    return {
        "labels": list(labels.values()),
        "conditions": list(dict.fromkeys(label for label in edge_labels if label)),
        "edgeCount": len(edges),
        "maxOutDegree": max(outgoing.values(), default=0),
        "hasBranch": max(outgoing.values(), default=0) > 1,
        "hasLoop": _has_cycle(edges),
        "hasPreciseNumber": _has_digit([*labels.values(), *edge_labels]),
        "hasGroup": has_group,
    }


def _state_signals(code: str) -> dict:
    labels: dict[str, str] = {}
    edges: list[tuple[str, str]] = []
    conditions: list[str] = []
    has_group = False
    for raw in code.splitlines():
        line = re.sub(r"%%.*", "", raw).strip()
        if not line or line == "}" or SKIP_LINE.match(line):
            continue
        block = STATE_BLOCK.match(line)
        if block:
            has_group = True
            _remember(labels, block.group(2), block.group(1))
            continue
        alias = STATE_ALIAS.match(line)
        if alias:
            _remember(labels, alias.group(2), alias.group(1))
            continue
        trans = STATE_TRANSITION.match(line)
        if trans:
            src, dst, cond = trans.group(1), trans.group(2), (trans.group(3) or "").strip()
            if src != "[*]":
                _remember(labels, src, None)
            if dst != "[*]":
                _remember(labels, dst, None)
            edges.append((src, dst))
            if cond:
                conditions.append(cond)
            continue
        desc = STATE_DESC.match(line)
        if desc and desc.group(1) != "[*]":
            _remember(labels, desc.group(1), desc.group(2).strip())
    outgoing: dict[str, int] = {}
    for source, _target in edges:
        if source != "[*]":
            outgoing[source] = outgoing.get(source, 0) + 1
    cycle_edges = [(s, t) for s, t in edges if s != "[*]" and t != "[*]"]
    return {
        "labels": list(labels.values()),
        "conditions": list(dict.fromkeys(conditions)),
        "edgeCount": len(edges),
        "maxOutDegree": max(outgoing.values(), default=0),
        "hasBranch": max(outgoing.values(), default=0) > 1,
        "hasLoop": _has_cycle(cycle_edges),
        "hasPreciseNumber": _has_digit([*labels.values(), *conditions]),
        "hasGroup": has_group,
    }


def _sequence_signals(code: str) -> dict:
    labels: list[str] = []
    conditions: list[str] = []
    has_branch = False
    has_loop = False
    for raw in code.splitlines():
        line = re.sub(r"%%.*", "", raw).strip()
        if not line or line.startswith("sequenceDiagram"):
            continue
        control = CONTROL.match(line)
        if control:
            word = control.group(1).lower()
            text = line[control.end():].strip()
            if text:
                conditions.append(text)
            if word == "loop" or word == "critical":
                has_loop = True
            elif word != "break":
                has_branch = True
            continue
        participant = PARTICIPANT.match(line)
        if participant:
            labels.append((participant.group(2) or participant.group(1)).strip())
            continue
        message = SEQUENCE_MESSAGE.match(line)
        if message:
            labels.extend([message.group(1), message.group(2)])
            text = message.group(3).strip()
            if text:
                labels.append(text)
    unique = list(dict.fromkeys(labels))
    return {
        "labels": unique,
        "conditions": list(dict.fromkeys(conditions)),
        "edgeCount": sum(1 for raw in code.splitlines() if SEQUENCE_MESSAGE.match(raw.strip())),
        "maxOutDegree": 0,
        "hasBranch": has_branch,
        "hasLoop": has_loop,
        "hasPreciseNumber": _has_digit([*unique, *conditions]),
        "hasGroup": False,
    }


def _has_cycle(edges: list[tuple[str, str]]) -> bool:
    graph: dict[str, list[str]] = {}
    nodes: set[str] = set()
    for source, target in edges:
        graph.setdefault(source, []).append(target)
        nodes.update((source, target))
    color: dict[str, int] = {}

    def visit(node: str) -> bool:
        color[node] = 1
        for nxt in graph.get(node, []):
            state = color.get(nxt, 0)
            if state == 1 or (state == 0 and visit(nxt)):
                return True
        color[node] = 2
        return False

    return any(visit(node) for node in nodes if color.get(node, 0) == 0)


def _has_digit(values: list[str]) -> bool:
    return any(re.search(r"\d", value) for value in values)


def _meaningful(code: str) -> bool:
    for stmt in _flow_statements(code):
        if stmt and not SKIP_LINE.match(stmt):
            return True
    return False


def analyze(text: str) -> dict:
    fences = []
    for fence in extract_fences(text):
        if not _meaningful(fence["code"]):
            continue
        kind = _kind(fence["code"])
        if kind == "sequence":
            signals = _sequence_signals(fence["code"])
        elif kind == "state":
            signals = _state_signals(fence["code"])
        else:
            signals = _flow_signals(fence["code"])
        fences.append({
            **fence,
            "index": len(fences) + 1,
            "kind": kind,
            "signals": signals,
        })
    return {"fences": fences}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="抽出 Markdown 中的 Mermaid 并报出结构信号")
    parser.add_argument("article", type=Path)
    args = parser.parse_args(argv)
    if not args.article.is_file():
        sys.stderr.write(f"plan_article: 找不到文章 {args.article}\n")
        return 2
    report = analyze(args.article.read_text(encoding="utf-8"))
    json.dump(report, sys.stdout, ensure_ascii=False, indent=2)
    sys.stdout.write("\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
