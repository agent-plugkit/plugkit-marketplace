/*
 * Musekit 折本模块：把一张纸折成几面，在上面按印泥、刻印。
 *
 * 用法：把本文件复制进作品目录，用带 src="orihon.js" 的 script 标签引入（经典脚本，
 * file:// 下也能运行），得到全局对象 MusekitOrihon；在 Node 里用 vm 或 eval 载入也一样。
 * 没有依赖，不访问网络，同样的输入得到同样的输出。
 * 固定画布的作品和控件里的印泥先在制作时算好，把路径写进成品；要随数据变的网页才在页面里引入它。
 *
 *   folds  折面：一张纸折成 panels 面，相邻两面一明一暗。返回 { background, creases, panels }，
 *          background 是铺在纸上的渐变（配 mix-blend-mode: multiply，深色纸用 screen），creases 是折痕的位置（百分数）。
 *   stamp  印：一枚印泥按在纸上的样子，边缘毛、有露白，每个 seed 的轻重和歪斜都不同。
 *          不给 carve 是一块素印泥，用作选中；给了 carve 就是白文印。返回画在 100 × 100 里的路径，用 fill-rule: evenodd 填色。
 *   mask   把 stamp 的路径包成 data URI，给 CSS 的 mask 用，颜色由 background 给。
 */
(function (root) {
  'use strict';

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const r1 = (v) => String(+v.toFixed(1));
  const r3 = (v) => String(+v.toFixed(3));

  // 可重复的格点噪声：同一个 seed 永远得到同一枚印
  function noise(seed) {
    const at = (x, y) => {
      let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1274126177);
      h = Math.imul(h ^ (h >>> 13), 1103515245);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
    };
    const smooth = (t) => t * t * (3 - 2 * t);
    const one = (x, y) => {
      const ix = Math.floor(x), iy = Math.floor(y), u = smooth(x - ix), v = smooth(y - iy);
      const a = at(ix, iy), b = at(ix + 1, iy), c = at(ix, iy + 1), d = at(ix + 1, iy + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    return (x, y) => one(x, y) * 0.6 + one(x * 2.1 + 17, y * 2.1 + 5) * 0.28 + one(x * 4.3 + 41, y * 4.3 + 23) * 0.12;
  }

  // 刀路：只认 M、L、H、V，坐标 0–100
  function polylines(d) {
    const lines = [];
    let x = 0, y = 0;
    for (const [, cmd, args] of String(d).matchAll(/([MLHV])([^MLHV]*)/g)) {
      const v = (args.match(/-?\d*\.?\d+/g) || []).map(Number);
      if (cmd === 'H') for (const to of v) lines[lines.length - 1].push([(x = to), y]);
      else if (cmd === 'V') for (const to of v) lines[lines.length - 1].push([x, (y = to)]);
      else for (let i = 0; i + 1 < v.length; i += 2) {
        x = v[i]; y = v[i + 1];
        if (cmd === 'M' && i === 0) lines.push([[x, y]]); else lines[lines.length - 1].push([x, y]);
      }
    }
    return lines;
  }
  function toSegment(px, py, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = dx * dx + dy * dy;
    const t = len ? clamp(((px - a[0]) * dx + (py - a[1]) * dy) / len, 0, 1) : 0;
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  }

  // 刀口：到一段刀路的距离，两头是切齐的方头，不是圆头；half 是刀口宽的一半
  function toCut(px, py, a, b, half) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    const along = (px - a[0]) * ux + (py - a[1]) * uy, across = Math.abs((px - a[0]) * uy - (py - a[1]) * ux);
    const over = Math.max(-along, along - len) - half, side = across - half;
    return over > 0 && side > 0 ? Math.hypot(over, side) : Math.max(over, side);
  }

  // 去掉几乎在一条直线上的点，路径才短
  function simplify(points, tolerance) {
    if (points.length < 4) return points;
    const keep = new Uint8Array(points.length), stack = [[0, points.length - 1]];
    keep[0] = keep[points.length - 1] = 1;
    while (stack.length) {
      const [from, to] = stack.pop();
      let far = 0, index = -1;
      for (let i = from + 1; i < to; i++) {
        const d = toSegment(points[i][0], points[i][1], points[from], points[to]);
        if (d > far) { far = d; index = i; }
      }
      if (far > tolerance) { keep[index] = 1; stack.push([from, index], [index, to]); }
    }
    return points.filter((_, i) => keep[i]);
  }

  // 等值线：field > 0 的地方是印泥，返回闭合的轮廓
  function contours(field, cells) {
    const size = 100 / cells, grid = [];
    for (let j = 0; j <= cells; j++) for (let i = 0; i <= cells; i++) {
      grid.push(i === 0 || j === 0 || i === cells || j === cells ? -1 : field(i * size, j * size) || 1e-6);
    }
    const v = (i, j) => grid[j * (cells + 1) + i], next = new Map(), where = new Map();
    const cross = (i, j, k, l) => {
      const a = v(i, j), b = v(k, l), t = a / (a - b), key = i + j * 1000 + (k !== i ? 0 : 1000000);
      where.set(key, [(i + (k - i) * t) * size, (j + (l - j) * t) * size]);
      return key;
    };
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
      const code = (v(i, j) > 0 ? 8 : 0) | (v(i + 1, j) > 0 ? 4 : 0) | (v(i + 1, j + 1) > 0 ? 2 : 0) | (v(i, j + 1) > 0 ? 1 : 0);
      if (code === 0 || code === 15) continue;
      const top = () => cross(i, j, i + 1, j), right = () => cross(i + 1, j, i + 1, j + 1), bottom = () => cross(i, j + 1, i + 1, j + 1), left = () => cross(i, j, i, j + 1);
      // 每段都让印泥在走向的右手边，段首尾相接就是一圈
      const link = (a, b) => next.set(a, b);
      if (code === 1) link(bottom(), left()); else if (code === 2) link(right(), bottom()); else if (code === 3) link(right(), left());
      else if (code === 4) link(top(), right()); else if (code === 5) { link(top(), left()); link(bottom(), right()); }
      else if (code === 6) link(top(), bottom()); else if (code === 7) link(top(), left()); else if (code === 8) link(left(), top());
      else if (code === 9) link(bottom(), top()); else if (code === 10) { link(left(), bottom()); link(right(), top()); }
      else if (code === 11) link(right(), top()); else if (code === 12) link(left(), right()); else if (code === 13) link(bottom(), right());
      else link(left(), bottom());
    }
    const loops = [];
    while (next.size) {
      const start = next.keys().next().value, loop = [];
      for (let key = start; next.has(key);) { loop.push(where.get(key)); const to = next.get(key); next.delete(key); key = to; }
      if (loop.length > 2) loops.push(loop);
    }
    return loops;
  }
  const area = (loop) => Math.abs(loop.reduce((sum, p, i) => { const q = loop[(i + 1) % loop.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

  // 刻出来的边是直的，印泥的边是圆的：round 时以每个点为控制点，从中点走到中点
  function outline(points, round) {
    const at = (p) => r1(p[0]) + ' ' + r1(p[1]), mid = (p, q) => at([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]), count = points.length;
    if (!round || count < 4) return 'M' + points.map(at).join('L') + 'Z';
    return 'M' + mid(points[count - 1], points[0]) + points.map((p, i) => 'Q' + at(p) + ' ' + mid(p, points[(i + 1) % count])).join('') + 'Z';
  }

  /**
   * 印。opts: { seed = 1, shape = 'square' | 'round', press = 0.8, carve?, cut = 4.2, detail? }
   * press 是按得多实 0–1：1 几乎没有露白，0.5 斑驳得厉害。carve 是刀路（M L H V，坐标 0–100），cut 是刀口宽，两头切方。
   * detail 是细节的格数：素印泥默认 40，路径约一两千字节；带刀路默认 132。
   */
  function stamp(opts) {
    const o = opts || {}, seed = o.seed == null ? 1 : o.seed, press = clamp(o.press == null ? 0.8 : o.press, 0, 1);
    const cutLines = o.carve ? polylines(o.carve) : [], cut = (o.cut == null ? 4.2 : o.cut) / 2, cells = o.detail || (o.carve ? 132 : 40);
    const edge = noise(seed * 7 + 1), hole = noise(seed * 13 + 5), knife = noise(seed * 19 + 3);
    const rough = o.carve ? 2.2 : 9, grain = o.carve ? 4.2 : 15, lean = (seed * 2.399963) % (Math.PI * 2);
    const threshold = (o.carve ? 0.5 : 0.56) - press * 0.34;
    const field = (x, y) => {
      const u = Math.abs(x - 50), w = Math.abs(y - 50);
      let d = o.shape === 'round' ? 43 - Math.hypot(u, w) : Math.min(46 - u, 46 - w, 62.5 - (u + w) * 0.7071);
      d += (edge(x / 13, y / 13) - 0.62) * rough;
      if (cutLines.length) {
        let near = Infinity;
        for (const line of cutLines) for (let i = 1; i < line.length; i++) near = Math.min(near, toCut(x, y, line[i - 1], line[i], cut));
        d = Math.min(d, near + (knife(x / 5, y / 5) - 0.5) * 1.5);
      }
      // 印没有压平：朝 lean 的一侧轻一点，露白多一点
      const tilt = ((x - 50) * Math.cos(lean) + (y - 50) * Math.sin(lean)) / 50;
      return Math.min(d, (hole(x / grain, y / grain) - threshold - tilt * (o.carve ? 0.05 : 0.09)) * 24);
    };
    return contours(field, cells).filter((loop) => area(loop) > (o.carve ? 0.25 : 3))
      .map((loop) => outline(simplify(loop.concat([loop[0]]), o.carve ? 0.12 : 0.5).slice(0, -1), !o.carve)).join('');
  }

  const mask = (path) => "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath fill-rule='evenodd' d='" + path + "'/%3E%3C/svg%3E\")";

  /**
   * 折面。opts: { panels, shade = '92, 84, 72', depth = 1, from = 0, light? }
   * shade 是背光面的颜色（r, g, b），depth 是明暗的轻重，from 为 1 时第一面就背光。
   * light 只给深色纸用：深色纸再压暗看不出来，要把受光的一面提亮，例如 '255, 240, 220'。
   */
  function folds(opts) {
    const count = opts.panels, width = 100 / count, k = opts.depth == null ? 1 : opts.depth, shade = opts.shade || '92, 84, 72';
    const stop = (alpha, at) => 'rgba(' + shade + ', ' + r3(alpha * k) + ') ' + r3(at) + '%';
    const lit = (alpha, at) => 'rgba(' + opts.light + ', ' + r3(alpha) + ') ' + r3(at) + '%';
    const stops = [], panels = [];
    for (let i = 0; i < count; i++) {
      const a = i * width, b = a + width, dark = (i + (opts.from || 0)) % 2 === 1;
      panels.push({ from: a, to: b, dark });
      if (dark) stops.push(stop(0.13, a), stop(0.075, a + width * 0.16), stop(0.06, b - width * 0.2), stop(0.085, b));
      else if (opts.light) stops.push(lit(0.085, a), lit(0.06, a + width * 0.2), lit(0.05, b - width * 0.12), lit(0.03, b));
      else stops.push(stop(0, a), stop(0.008, a + width * 0.5), stop(0.04, b - width * 0.08), stop(0.11, b));
    }
    return { background: 'linear-gradient(90deg, ' + stops.join(', ') + ')', creases: panels.slice(1).map((p) => p.from), panels };
  }

  root.MusekitOrihon = { folds, stamp, mask };
})(typeof window !== 'undefined' ? window : globalThis);
