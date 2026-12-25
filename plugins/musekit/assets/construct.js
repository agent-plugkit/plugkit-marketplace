/*
 * Musekit 构成模块：把一组数排在栏线上，算成一幅几何图形。
 *
 * 用法：把本文件复制进作品目录，用带 src="construct.js" 的 script 标签引入（经典脚本，
 * file:// 下也能运行），得到全局对象 MusekitConstruct；在 Node 里用 vm 或 eval 载入也一样。
 * 没有依赖，不访问网络，同样的输入得到同样的输出。
 * 固定画布的作品（海报、slides、图）先在制作时算好，把 SVG 路径写进成品；要随数据变的网页才在页面里引入它。
 *
 * 每个函数返回 { light, figure, units }：
 *   light   亮面的路径，填 accent（要读者注意的）或 opening（中性的余量）
 *   figure  实面的路径，填 figure
 *   seams   只有 open 返回：关着的单元之间的细缝，填 seam。强调色只留给真的打开的单元
 *   units   每个单元一项 { x, edge, label, onLight }：x 是铰链线，edge 是实面在这个单元里的右缘，
 *           label 是编号左缘该放的位置，onLight 表示编号落在亮面上（字用 on-accent，否则用 on-figure）
 * 坐标都是 CSS 像素。路径可以直接放进 <path d="…">，也可以放进 clip-path: path('…')。
 *
 * 栏线：x 是第一条铰链线（左边距），step 是一栏加一个栏距。单元从铰链线到铰链线，中间不留缝。
 * hinges({ width, margin, gutter, columns }) 按画布算出 step 和每条铰链线。
 *
 *   open   开合：一栏一扇，绕左边的铰链线打开。values 是打开的占比 0–1，开口宽正好占一栏的这个比例。
 *          适合余量、进度；只有先后没有大小时，用 series(n, 0, 1) 给出匀速递增的开口。
 *   arc    弧：一项一圈，转过的角度是占比，圈宽按 ratio 递增。适合少数几项的占比、周期、时长。
 *   step   阶：一栏一阶，高度是占比，阶与阶相接成一条轮廓。适合时间序列和累计。
 *   turn   旋：一格一片板，绕自己的中点转过占比 × 180°，排成矩阵。适合几十到上百个连续的值：时刻、方向、节奏。
 *   slice  切：把一张图或一个大字按栏切成条，每条上下错开占比 × shift。照片和标题字形用它。
 */
(function (root) {
  'use strict';

  const rad = (d) => (d * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const n = (v) => String(+(+v).toFixed(2));
  const pt = (x, y) => n(x) + ' ' + n(y);
  const poly = (points) => 'M' + points.map((p) => pt(p[0], p[1])).join('L') + 'Z';

  function hinges(opts) {
    const columns = opts.columns || 12;
    const step = (opts.width - 2 * opts.margin + opts.gutter) / columns;
    return { step, column: step - opts.gutter, lines: Array.from({ length: columns + 1 }, (_, i) => opts.margin + i * step) };
  }

  /**
   * 开合的角度（度）：让门扇投影后的宽正好是 1 − share。depth 是视距与门宽之比。
   * 透视会把转向读者的那条边放大，直接用 acos(1 − share) 开口会偏小，所以这里反解。
   * share 为 0 时是 0（关严、没有斜边）；只要有一点余量，斜边就看得出来。
   */
  function openAngle(share, depth) {
    const s = clamp01(share), d = depth || 6;
    if (s === 0) return 0;
    const width = (a) => (Math.cos(a) * d) / (d - Math.sin(a));
    let low = Math.asin(1 / d), high = Math.PI / 2; // 投影宽从这里起单调变窄
    for (let i = 0; i < 40; i++) {
      const mid = (low + high) / 2;
      if (width(mid) > 1 - s) low = mid; else high = mid;
    }
    return deg((low + high) / 2);
  }

  /**
   * 开合。opts: { values, x, y, step, height, right?, depth = 6, eye = 0.5, seam = 1.5, crop?, labelMin = 32, labelPad = 12 }
   * right 是亮面的右缘（默认到最后一栏，出血时给画布宽）；eye 是视点在高度上的位置 0–1；
   * labelMin 是写下一个编号要的门扇宽：不够时编号移到亮面上，都放在离铰链 labelMin + labelPad / 2 处，几个编号仍等距；
   * seam 是关着的门之间那条缝的宽；crop 为 'top' 或 'bottom' 时那一边不出斜边，像被版面裁掉。
   */
  function open(opts) {
    const { x, y, step, height } = opts, depth = opts.depth || 6, eye = y + height * (opts.eye == null ? 0.5 : opts.eye);
    const seam = opts.seam == null ? 1.5 : opts.seam, need = opts.labelMin || 32, pad = opts.labelPad == null ? 12 : opts.labelPad;
    const angles = opts.values.map((v) => openAngle(v, depth));
    const bottom = y + height, last = angles.length - 1, right = opts.right == null ? x + step * angles.length : opts.right;
    const block = (from, to) => (to - from > 0.05 ? poly([[from, y], [to, y], [to, bottom], [from, bottom]]) : '');
    let light = '', seams = '', figure = '', from = null;
    const units = angles.map((a, i) => {
      const hx = x + i * step, end = i === last ? right : hx + step, t = rad(a), scale = depth / (depth - Math.sin(t));
      const free = a > 0 ? Math.max(hx, Math.min(hx + step * Math.cos(t) * scale, hx + step - seam)) : i === last ? end : end - seam;
      // 亮面只铺在打开的单元后面，相邻的连成一块；关着的单元之间只有一条缝
      if (a > 0) {
        if (from == null) from = hx;
        if (i === last) light += block(from, end);
      } else {
        if (from != null) light += block(from, hx);
        from = null;
        seams += block(free, end);
      }
      const up = opts.crop === 'top' ? y : eye + (y - eye) * scale;
      const down = opts.crop === 'bottom' ? bottom : eye + (bottom - eye) * scale;
      if (free - hx > 0.05) figure += poly([[hx, y], [free, up], [free, down], [hx, bottom]]);
      const onLight = free - hx < need;
      return { x: hx, edge: free, label: hx + (onLight ? need + pad / 2 : pad), onLight, angle: a };
    });
    return { light, seams, figure, units };
  }

  // 一段圆环：从 from 度起顺时针转 sweep 度，0 度在正上方。
  function ring(cx, cy, r0, r1, from, sweep) {
    const at = (r, a) => pt(cx + r * Math.sin(rad(a)), cy - r * Math.cos(rad(a)));
    if (sweep >= 359.99) {
      const circle = (r, dir) => 'M' + pt(cx, cy - r) + 'A' + n(r) + ' ' + n(r) + ' 0 1 ' + dir + ' ' + pt(cx, cy + r)
        + 'A' + n(r) + ' ' + n(r) + ' 0 1 ' + dir + ' ' + pt(cx, cy - r) + 'Z';
      return circle(r1, 1) + (r0 > 0 ? circle(r0, 0) : '');
    }
    const big = sweep > 180 ? 1 : 0, end = from + sweep;
    return 'M' + at(r1, from) + 'A' + n(r1) + ' ' + n(r1) + ' 0 ' + big + ' 1 ' + at(r1, end)
      + (r0 > 0 ? 'L' + at(r0, end) + 'A' + n(r0) + ' ' + n(r0) + ' 0 ' + big + ' 0 ' + at(r0, from) : 'L' + pt(cx, cy)) + 'Z';
  }

  /**
   * 弧。opts: { values, cx, cy, radius, inner = 0, ratio = 1, gap = 3, from = 0, turn = 0, accent? }
   * 从里到外一项一圈，圈宽按 ratio 递增（1 是等宽，2 是每圈翻倍）；turn 是相邻两圈起点错开的度数。
   * accent 是走亮面的那几项的下标，其余走实面。
   */
  function arc(opts) {
    const count = opts.values.length, inner = opts.inner || 0, ratio = opts.ratio || 1, gap = opts.gap == null ? 3 : opts.gap;
    const lit = [].concat(opts.accent == null ? [] : opts.accent);
    const weights = opts.values.map((_, i) => Math.pow(ratio, i));
    const unit = (opts.radius - inner - gap * (count - 1)) / weights.reduce((a, b) => a + b, 0);
    let r = inner, light = '', figure = '';
    const units = opts.values.map((v, i) => {
      const r0 = r, r1 = r + unit * weights[i], from = (opts.from || 0) + (opts.turn || 0) * i, sweep = clamp01(v) * 360;
      r = r1 + gap;
      const d = sweep > 0 ? ring(opts.cx, opts.cy, r0, r1, from, sweep) : '';
      if (lit.includes(i)) light += d; else figure += d;
      return { x: opts.cx, inner: r0, edge: r1, from, sweep, label: opts.cy - r1, onLight: lit.includes(i) };
    });
    return { light, figure, units };
  }

  /**
   * 阶。opts: { values, x, y, step, height, right?, accent?, hang = false }
   * 阶从底边升起；hang 为 true 时从顶边垂下来。accent 是走亮面的下标。right 让最后一阶出血。
   */
  function step(opts) {
    const lit = [].concat(opts.accent == null ? [] : opts.accent), last = opts.values.length - 1;
    let light = '', figure = '';
    const units = opts.values.map((v, i) => {
      const hx = opts.x + i * opts.step, edge = i === last && opts.right != null ? opts.right : hx + opts.step;
      const h = clamp01(v) * opts.height, top = opts.hang ? opts.y : opts.y + opts.height - h;
      const d = h > 0 ? poly([[hx, top], [edge, top], [edge, top + h], [hx, top + h]]) : '';
      if (lit.includes(i)) light += d; else figure += d;
      return { x: hx, edge, top, bottom: top + h, label: hx, onLight: lit.includes(i) };
    });
    return { light, figure, units };
  }

  /**
   * 旋。opts: { values | angles, x, y, step, columns = 12, width?, length?, accent? }
   * 从左到右、从上到下一格一片板，格子是 step 见方，板绕自己的中点转，0 度竖直、顺时针为正；
   * values 的 1 是半圈（180 度），再转就和 0 重合。width 默认三分之一格，length 默认一格。
   */
  function turn(opts) {
    const s = opts.step, columns = opts.columns || 12, w = (opts.width || s / 3) / 2, l = (opts.length || s) / 2;
    const lit = [].concat(opts.accent == null ? [] : opts.accent);
    const angles = opts.angles || opts.values.map((v) => clamp01(v) * 180);
    let light = '', figure = '';
    const units = angles.map((a, i) => {
      const hx = opts.x + (i % columns) * s, top = opts.y + Math.floor(i / columns) * s;
      const cx = hx + s / 2, cy = top + s / 2, c = Math.cos(rad(a)), k = Math.sin(rad(a));
      const at = (u, v) => [cx + u * c - v * k, cy + u * k + v * c];
      const d = poly([at(-w, -l), at(w, -l), at(w, l), at(-w, l)]);
      if (lit.includes(i)) light += d; else figure += d;
      return { x: hx, edge: hx + s, top, bottom: top + s, label: hx, angle: a, onLight: lit.includes(i) };
    });
    return { light, figure, units };
  }

  /**
   * 切。opts: { values, x, y, step, height, shift, right? }，返回每一条的裁切框和位移。
   * light 是全部条的轮廓（错开以后），figure 为空；画法是同一张图放 N 遍，每遍用这一条的框裁，再整体下移 dy。
   */
  function slice(opts) {
    const last = opts.values.length - 1;
    let light = '';
    const units = opts.values.map((v, i) => {
      const hx = opts.x + i * opts.step, edge = i === last && opts.right != null ? opts.right : hx + opts.step, dy = v * opts.shift;
      light += poly([[hx, opts.y + dy], [edge, opts.y + dy], [edge, opts.y + dy + opts.height], [hx, opts.y + dy + opts.height]]);
      return { x: hx, edge, width: edge - hx, dy, clip: poly([[hx, opts.y], [edge, opts.y], [edge, opts.y + opts.height], [hx, opts.y + opts.height]]), label: hx, onLight: true };
    });
    return { light, figure: '', units };
  }

  // 等差、等比数列：count 项，从 from 到 to（含两端）。数据本身没有大小、只有先后时用它给次序。
  function series(count, from, to, kind) {
    return Array.from({ length: count }, (_, i) => {
      const t = count > 1 ? i / (count - 1) : 0;
      return kind === 'geometric' ? from * Math.pow(to / from, t) : from + (to - from) * t;
    });
  }

  root.MusekitConstruct = { hinges, openAngle, open, arc, step, turn, slice, series };
})(typeof window !== 'undefined' ? window : globalThis);
