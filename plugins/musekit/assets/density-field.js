/*
 * Musekit 密度方块团：在方格上生成软边的密度字形方块，对应 density-field Seed。
 *
 * 用法：把本文件复制进作品目录，用带 src="density-field.js" 的 script 标签引入（经典脚本，
 * file:// 下也能运行），得到全局对象 MusekitDensityField。没有依赖，不访问网络。
 * 单文件交付时，可以把本文件全文原样放进页面的一个 script 标签里；文件里没有会提前
 * 结束标签的字样。
 *
 * 两种用法：
 *
 * 1. 静态 / 局部团（海报、演示、图解、数据图、精准锚定玻璃角）：
 *      const cells = MusekitDensityField.cluster({ cols, rows, seed, cx, cy, rx, ry });
 *      MusekitDensityField.draw(canvas, { cols, rows, cells, colors: { core, edge, ink } });
 *
 * 2. 交互式全视口雾面网格背景（现代官网、品牌站、Web 应用）：
 *      const field = MusekitDensityField.mount(canvas, {
 *        cell: 16, majorStep: 5, pointer: true, ripple: true, specular: '.glass',
 *      });
 *      // 手动切换 data-theme 后可调用 field.repaint()；卸载时调用 field.destroy()。
 *    颜色默认从 :root 的 CSS 变量（--color-grid-line、--color-tile-ochre、--color-tile-ash、
 *    --color-ink）自动读取，并随 prefers-color-scheme 与根元素 data-theme 变化自动重绘；
 *    也支持通过 coreToken（如 '--color-tile-sage'）或 colors / getColors 显式指定。
 *    自动遵守 prefers-reduced-motion（只画一帧静止画面）、document.hidden 后台停绘与触屏跳过悬停。
 *
 * cluster 返回 cols × rows 的密度表（按行排列，0 是空格，1 最浓）。cx、cy 是团心所在的格，
 * rx、ry 是横竖半轴（格数）；轮廓按 seed 不规则起伏，团心浓，向外变稀，半轴之外还有零散的
 * 淡格。同一 seed 在任何页面里结果相同；一个画面里的几团用不同的 seed 和半轴，不要复制。
 *
 * draw 按格画：每格一块底色加一个等宽字形。colors 取 style.md 的 token：
 *   core ← 团心色，默认 --color-tile-ochre（密度大于 0.2 的格）
 *   edge ← --color-tile-ash（外围与零散的格）
 *   ink  ← --color-ink（字形）
 * cell 默认 10（与方格同距），font 默认 9px 的 IBM Plex Mono（等 document.fonts 加载后再画）。
 * 画布左上角要落在方格的格线上。trail 可选，是一串渐隐短划 [[列, 行, 长度, 不透明度], …]。
 * strength 可选，是强度系数，或者按格给系数的函数 (列, 行) => 0..1：直接排在方格上的文字
 * 下方那几行、有小字的玻璃背后那一段压到约 0.42，其余保持 1（海报的玻璃背后不压，见风格的 graphic 适配）。
 *
 * bounds(cells, cols) 返回团的外包框 { left, top, right, bottom, count }，单位是格，right 与
 * bottom 不含；乘以格距、加上画布位置，就能和玻璃面板比面积。
 *
 * 方格放大时（演示的 20px 格）传 cell: 20、font: '18px "IBM Plex Mono"'，导出用 dpr: 2。整页铺一张 canvas 太大时，
 * 先在整页的格表上 cluster，再按 bounds 裁出子表、只画外包框那一块，canvas 的左上角仍落在格线上。
 * 图解和数据图的成品里留不下脚本：在浏览器里画好，导出成 2 倍 PNG，当作一张图片贴进去。
 * 用 Playwright 这类无头浏览器出图时，用文件地址打开页面（page.goto），不用 setContent：
 * 后者的页面读不到本地字体文件，字形会落到系统字体。
 */
(function (root) {
  'use strict';

  const GLYPHS = ['.', "'", ':', 'o', 't', 'x', 's', '%', '$', 'S', '#', '@', '8'];

  // mulberry32：小而确定的随机数序列。
  function random(seed) {
    let s = seed | 0;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 64 × 64 的平滑值噪声，取值在 [0, 1]。
  function noise(seed) {
    const r = random(seed), grid = [];
    for (let i = 0; i < 64 * 64; i++) grid.push(r());
    const at = (x, y) => grid[((y & 63) * 64) + (x & 63)];
    const ease = (t) => t * t * (3 - 2 * t);
    return function (x, y) {
      const xi = Math.floor(x), yi = Math.floor(y), xf = ease(x - xi), yf = ease(y - yi);
      const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
      return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
    };
  }

  function cluster(opts) {
    const { cols, rows, seed, cx, cy, rx, ry } = opts;
    const r = random(seed), wobble = noise(seed + 7), grain = noise(seed + 13);
    const phase = [r() * 6.28, r() * 6.28];
    const out = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const dx = (i + 0.5 - cx) / rx, dy = (j + 0.5 - cy) / ry;
        const angle = Math.atan2(dy, dx);
        // 轮廓：两三道谐波加低频噪声，让软边不圆。
        const edge = 1 + 0.12 * Math.sin(2 * angle + phase[0]) + 0.07 * Math.sin(3 * angle + phase[1])
          + 0.12 * (wobble(i * 0.09, j * 0.09) - 0.5);
        const k = Math.hypot(dx, dy) / edge;
        let d = 0;
        if (k < 1) {
          const t = 1 - k;
          d = t * t * (3 - 2 * t);
          d = d * (0.82 + 0.36 * grain(i * 0.35, j * 0.35)) + (r() - 0.5) * 0.08;
        }
        // 边缘之外按概率撒零散的淡格。
        if (d < 0.04) d = (k < 1.25 && r() < 6 * 0.5 * (1.25 - k) * (1.25 - k)) ? (r() < 0.6 ? 0.02 : 0.09) : 0;
        out.push(Math.max(0, Math.min(1, d)));
      }
    }
    return out;
  }

  function glyph(v) {
    return GLYPHS[Math.min(GLYPHS.length - 1, Math.floor(v * GLYPHS.length))];
  }

  const round = (x) => Math.round(x * 1000) / 1000;

  // 一格的底色与字形强度：团心用 core 色，外围用 edge 色，都随密度变浓；strength 整体压淡。
  function tone(v, strength) {
    const k = strength === undefined ? 1 : strength;
    const core = v > 0.2;
    return {
      fill: core ? 'core' : 'edge',
      fillAlpha: round(k * (core ? Math.min(1, 0.42 + 0.8 * v) : 0.16 + 1.1 * v)),
      inkAlpha: round(k * Math.min(0.9, 0.38 + 0.55 * v)),
    };
  }

  function bounds(cells, cols) {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity, count = 0;
    cells.forEach((v, n) => {
      if (!v) return;
      const i = n % cols, j = Math.floor(n / cols);
      count++;
      left = Math.min(left, i); top = Math.min(top, j);
      right = Math.max(right, i + 1); bottom = Math.max(bottom, j + 1);
    });
    return count ? { left, top, right, bottom, count } : { left: 0, top: 0, right: 0, bottom: 0, count: 0 };
  }

  function draw(canvas, opts) {
    const { cols, rows, cells, colors } = opts;
    const cell = opts.cell || 10;
    const dpr = opts.dpr || root.devicePixelRatio || 1;
    const width = cols * cell, height = rows * cell;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, width, height);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = opts.font || '400 9px "IBM Plex Mono", monospace';
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const v = cells[j * cols + i];
        if (!v) continue;
        const k = typeof opts.strength === 'function' ? opts.strength(i, j) : opts.strength;
        const t = tone(v, k), x = i * cell, y = j * cell;
        c.globalAlpha = t.fillAlpha;
        c.fillStyle = t.fill === 'core' ? colors.core : colors.edge;
        c.fillRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
        c.globalAlpha = t.inkAlpha;
        c.fillStyle = colors.ink;
        c.fillText(glyph(v), x + cell / 2, y + cell / 2 + 0.5);
      }
    }
    if (opts.trail) {
      c.fillStyle = colors.edge;
      for (const [i, j, length, alpha] of opts.trail) {
        c.globalAlpha = alpha;
        c.fillRect(i * cell, j * cell + cell / 2 - 0.5, length * cell, 1);
      }
    }
    c.globalAlpha = 1;
  }

  // 把 #rgb / #rrggbb / rgb(...) / rgba(...) 转成 "r, g, b" 字符串，供交互引擎按透明度合成。
  function parseRgb(color, fallback) {
    if (!color || typeof color !== 'string') return fallback;
    const s = color.trim();
    const hex = s.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
    if (hex) {
      const h = hex[1];
      if (h.length <= 4) {
        return parseInt(h[0] + h[0], 16) + ', ' + parseInt(h[1] + h[1], 16) + ', ' + parseInt(h[2] + h[2], 16);
      }
      return parseInt(h.slice(0, 2), 16) + ', ' + parseInt(h.slice(2, 4), 16) + ', ' + parseInt(h.slice(4, 6), 16);
    }
    const rgb = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
    if (rgb) {
      return Math.round(Number(rgb[1])) + ', ' + Math.round(Number(rgb[2])) + ', ' + Math.round(Number(rgb[3]));
    }
    return fallback;
  }

  // 估算颜色的相对亮度（0..1），用来区分浅色纸面与深色炭黑纸面。
  function luma(rgbStr) {
    const parts = String(rgbStr || '246, 246, 243').split(',').map(Number);
    return (0.299 * (parts[0] || 0) + 0.587 * (parts[1] || 0) + 0.114 * (parts[2] || 0)) / 255;
  }

  function resolveInteractivePalette(opts) {
    if (typeof opts.getColors === 'function') {
      const custom = opts.getColors() || {};
      return normalizePalette(custom, opts);
    }
    if (opts.colors) return normalizePalette(opts.colors, opts);
    const doc = root.document;
    const cs = doc && doc.documentElement && root.getComputedStyle
      ? root.getComputedStyle(doc.documentElement)
      : null;
    const readVar = (name) => (cs ? cs.getPropertyValue(name).trim() : '');
    const paperRgb = parseRgb(readVar('--color-paper'), '246, 246, 243');
    const dark = luma(paperRgb) < 0.45;
    const coreToken = opts.coreToken || '--color-tile-ochre';
    return normalizePalette({
      gridLine: readVar('--color-grid-line') || (dark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(28, 29, 26, 0.045)'),
      majorCross: opts.majorCross || (dark ? 'rgba(236, 235, 229, 0.13)' : 'rgba(28, 29, 26, 0.14)'),
      core: readVar(coreToken) || (dark ? '#8c6f45' : '#bf9a6a'),
      edge: readVar('--color-tile-ash') || (dark ? '#55554f' : '#a9a8a1'),
      ink: readVar('--color-ink') || (dark ? '#ecebe5' : '#1b1c19'),
      pointer: opts.pointerColor || readVar(coreToken) || (dark ? '#b28b56' : '#bf9a6a'),
      dark,
    }, opts);
  }

  function normalizePalette(raw, opts) {
    const inkProbe = parseRgb(raw.ink, '27, 28, 25');
    const dark = raw.dark !== undefined ? Boolean(raw.dark) : luma(inkProbe) > 0.55;
    const scale = opts.densityScale || {};
    const inkRgb = parseRgb(raw.ink, dark ? '236, 235, 229' : '27, 28, 25');
    const coreRgb = parseRgb(raw.core, dark ? '140, 111, 69' : '191, 154, 106');
    const edgeRgb = parseRgb(raw.edge, dark ? '85, 85, 79' : '169, 168, 161');
    const pointerRgb = parseRgb(raw.pointer || raw.core, coreRgb);
    return {
      gridLine: raw.gridLine || (dark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(28, 29, 26, 0.045)'),
      majorCross: raw.majorCross || ('rgba(' + inkRgb + ', ' + (dark ? '0.13' : '0.14') + ')'),
      coreRgb,
      edgeRgb,
      inkRgb,
      pointerRgb,
      coreMul: scale.coreMul !== undefined ? scale.coreMul : (dark ? 0.58 : 0.62),
      edgeMul: scale.edgeMul !== undefined ? scale.edgeMul : (dark ? 0.36 : 0.4),
      glyphMul: scale.glyphMul !== undefined ? scale.glyphMul : (dark ? 0.52 : 0.48),
    };
  }

  function defaultClusters(seed) {
    const r = random(seed || 2026);
    // 默认四团分布在右中上、左中、右下与底中，主动避开左上品牌与顶栏区。
    return [
      { bx: 0.86, by: 0.24, rx: 10.5, ry: 7.5, ax: 0.045, ay: 0.035, sx: 0.14, sy: 0.11, ph: r() * 6.28 },
      { bx: 0.11, by: 0.56, rx: 9.5, ry: 8.2, ax: 0.04, ay: 0.04, sx: 0.11, sy: 0.15, ph: r() * 6.28 },
      { bx: 0.89, by: 0.8, rx: 11.2, ry: 6.8, ax: 0.05, ay: 0.03, sx: 0.13, sy: 0.09, ph: r() * 6.28 },
      { bx: 0.54, by: 0.92, rx: 8.2, ry: 5.8, ax: 0.04, ay: 0.025, sx: 0.09, sy: 0.13, ph: r() * 6.28 },
    ];
  }

  // 交互式全视口 / 容器雾面网格引擎：
  // 建筑方格 + 5×5 十字刻度 + 多团缓漂密度云 + 指针局部点亮 + 阻尼点击涟漪 + 玻璃镜面高光追踪。
  function mount(canvas, opts) {
    const cfg = opts || {};
    if (!canvas || !canvas.getContext) {
      return { repaint() {}, resize() {}, pause() {}, resume() {}, destroy() {} };
    }
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      return { repaint() {}, resize() {}, pause() {}, resume() {}, destroy() {} };
    }

    const doc = canvas.ownerDocument || root.document;
    const win = (doc && doc.defaultView) || root;
    const cell = cfg.cell || 16;
    const majorStep = cfg.majorStep === false ? 0 : (cfg.majorStep === undefined ? 5 : cfg.majorStep);
    const drawGrid = cfg.grid !== false;
    const topFade = cfg.topFade === undefined ? 76 : cfg.topFade;
    const scrollParallax = cfg.scrollParallax === undefined ? 0.08 : cfg.scrollParallax;
    const enablePointer = cfg.pointer !== false;
    const enableRipple = cfg.ripple !== false;
    const specularSelector = cfg.specular === undefined ? '.glass' : cfg.specular;
    const frameInterval = cfg.frameInterval || 40;
    const allowAnimate = cfg.animate !== false;
    const container = cfg.container || null;
    const glyphFont = cfg.font || ('500 ' + Math.max(8, Math.round(cell * 0.6)) + 'px "IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace');
    const clusters = (cfg.clusters && cfg.clusters.length ? cfg.clusters : defaultClusters(cfg.seed)).map((c, idx) => ({
      bx: c.bx,
      by: c.by,
      rx: c.rx,
      ry: c.ry,
      ax: c.ax === undefined ? 0.04 : c.ax,
      ay: c.ay === undefined ? 0.03 : c.ay,
      sx: c.sx === undefined ? 0.12 : c.sx,
      sy: c.sy === undefined ? 0.11 : c.sy,
      ph: c.ph === undefined ? (c.phase !== undefined ? c.phase : idx * 1.57) : c.ph,
    }));

    const darkQuery = win.matchMedia ? win.matchMedia('(prefers-color-scheme: dark)') : null;
    const reducedQuery = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : null;

    let width = 0, height = 0, cols = 0, rows = 0, dpr = 1;
    let grain = new Float32Array(0);
    let rafId = 0, paused = false, destroyed = false;
    let t0 = (win.performance && win.performance.now) ? win.performance.now() : Date.now();
    let elapsed = 0, lastTick = 0;

    const pointer = { targetX: -9999, targetY: -9999, x: -9999, y: -9999, active: false, energy: 0 };
    const ripples = [];

    if (!container && drawGrid && doc && doc.documentElement) {
      doc.documentElement.dataset.frostedCanvas = 'ready';
    }

    function nowMs() {
      return (win.performance && win.performance.now) ? win.performance.now() : Date.now();
    }

    function measure() {
      if (container) {
        const rect = container.getBoundingClientRect();
        return { width: Math.max(0, Math.round(rect.width)), height: Math.max(0, Math.round(rect.height)) };
      }
      return { width: win.innerWidth || 0, height: win.innerHeight || 0 };
    }

    function resize() {
      if (destroyed) return;
      const size = measure();
      dpr = cfg.dpr || Math.min(win.devicePixelRatio || 1, 2);
      width = size.width;
      height = size.height;
      cols = Math.ceil(width / cell) + 1;
      rows = Math.ceil(height / cell) + 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';

      grain = new Float32Array(cols * rows);
      const gr = random((cfg.seed || 907) + cols * 17 + rows);
      for (let i = 0; i < grain.length; i++) grain[i] = gr();
      renderFrame(elapsed);
    }

    function renderFrame(timeSec) {
      if (destroyed || !width || !height) return;
      const pal = resolveInteractivePalette(cfg);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // 竖向格线相对画布中线对称，便于居中内容列与方格对齐。
      const originX = Math.floor((width % cell) * 0.5);
      const originY = 0;

      if (drawGrid) {
        ctx.beginPath();
        ctx.strokeStyle = pal.gridLine;
        ctx.lineWidth = 1;
        for (let x = originX + 0.5; x < width; x += cell) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
        }
        for (let y = originY + 0.5; y < height; y += cell) {
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
        }
        ctx.stroke();

        if (majorStep > 1) {
          ctx.beginPath();
          ctx.strokeStyle = pal.majorCross;
          ctx.lineWidth = 1;
          for (let j = 0; j < rows; j += majorStep) {
            const py = originY + j * cell + 0.5;
            for (let i = 0; i < cols; i += majorStep) {
              const px = originX + i * cell + 0.5;
              ctx.moveTo(px - 2.5, py);
              ctx.lineTo(px + 2.5, py);
              ctx.moveTo(px, py - 2.5);
              ctx.lineTo(px, py + 2.5);
            }
          }
          ctx.stroke();
        }
      }

      const scrollShiftY = (!container && scrollParallax) ? ((win.scrollY || 0) * scrollParallax) : 0;
      const narrow = width < 768;
      const activeClusters = clusters.map((c) => {
        const cxPx = (c.bx + Math.sin(timeSec * c.sx + c.ph) * c.ax) * width;
        const rawY = (c.by + Math.cos(timeSec * c.sy + c.ph * 1.3) * c.ay) * height;
        const span = height + 240;
        const wrappedY = ((((rawY - scrollShiftY) % span) + span) % span) - 120;
        return {
          cx: (cxPx - originX) / cell,
          cy: (wrappedY - originY) / cell,
          rx: narrow ? c.rx * 0.65 : c.rx,
          ry: narrow ? c.ry * 0.65 : c.ry,
          ph: c.ph,
        };
      });

      const ptrCol = (pointer.x - originX) / cell;
      const ptrRow = (pointer.y - originY) / cell;
      const ptrRadius = cfg.pointerRadius || (narrow ? 5.5 : 8.5);
      const ptrRadiusSq = ptrRadius * ptrRadius;

      ctx.font = glyphFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let j = 0; j < rows; j++) {
        const py = originY + j * cell;
        const headerFade = (topFade > 0 && py < topFade) ? Math.max(0.18, py / topFade) : 1;
        for (let i = 0; i < cols; i++) {
          const px = originX + i * cell;
          const g = grain[j * cols + i] || 0.5;

          let ambient = 0;
          for (let k = 0; k < activeClusters.length; k++) {
            const cl = activeClusters[k];
            const dx = (i + 0.5 - cl.cx) / cl.rx;
            const dy = (j + 0.5 - cl.cy) / cl.ry;
            const distSq = dx * dx + dy * dy;
            if (distSq > 1.55) continue;
            const dist = Math.sqrt(distSq);
            const ang = Math.atan2(dy, dx);
            const wobble = 1 + 0.13 * Math.sin(2 * ang + cl.ph + timeSec * 0.25) + 0.08 * Math.cos(3 * ang - cl.ph);
            const norm = dist / wobble;
            if (norm < 1) {
              const u = 1 - norm;
              const s = u * u * (3 - 2 * u) * (0.78 + 0.34 * g);
              if (s > ambient) ambient = s;
            } else if (norm < 1.24 && g > 0.72) {
              const scatter = (1.24 - norm) * 0.45;
              if (scatter > ambient) ambient = scatter;
            }
          }

          let hoverBoost = 0;
          if (enablePointer && pointer.energy > 0.01) {
            const hdx = i + 0.5 - ptrCol;
            const hdy = j + 0.5 - ptrRow;
            const hDistSq = hdx * hdx + hdy * hdy;
            if (hDistSq < ptrRadiusSq) {
              const hNorm = 1 - Math.sqrt(hDistSq) / ptrRadius;
              hoverBoost = hNorm * hNorm * pointer.energy * (0.72 + 0.28 * g);
            }
          }

          let rippleBoost = 0;
          if (enableRipple && ripples.length) {
            for (let r = 0; r < ripples.length; r++) {
              const rp = ripples[r];
              const age = timeSec - rp.start;
              if (age < 0 || age > 1.4) continue;
              const ringR = 1.5 + age * 14;
              const d = Math.hypot(i + 0.5 - rp.col, j + 0.5 - rp.row);
              const band = Math.abs(d - ringR);
              if (band < 1.8) {
                const fade = 1 - age / 1.4;
                const val = (1 - band / 1.8) * fade * fade * 0.65;
                if (val > rippleBoost) rippleBoost = val;
              }
            }
          }

          const total = Math.min(1, ambient * headerFade + hoverBoost * 0.85 + rippleBoost);
          if (total < 0.06) continue;

          const isCore = total > 0.24 || hoverBoost > 0.22 || rippleBoost > 0.16;
          const fillAlpha = isCore
            ? Math.min(0.85, (0.14 + 0.56 * total) * pal.coreMul + hoverBoost * 0.24)
            : Math.min(0.55, (0.09 + 0.42 * total) * pal.edgeMul);

          ctx.fillStyle = (hoverBoost > 0.28 || rippleBoost > 0.2)
            ? 'rgba(' + pal.pointerRgb + ', ' + fillAlpha.toFixed(3) + ')'
            : isCore
              ? 'rgba(' + pal.coreRgb + ', ' + fillAlpha.toFixed(3) + ')'
              : 'rgba(' + pal.edgeRgb + ', ' + fillAlpha.toFixed(3) + ')';

          ctx.fillRect(px + 1, py + 1, cell - 1.5, cell - 1.5);

          if (total > 0.15) {
            const glyphAlpha = Math.min(0.75, (0.2 + 0.58 * total) * pal.glyphMul + hoverBoost * 0.28);
            ctx.fillStyle = 'rgba(' + pal.inkRgb + ', ' + glyphAlpha.toFixed(3) + ')';
            ctx.fillText(glyph(total), px + cell * 0.5, py + cell * 0.5 + 0.5);
          }
        }
      }
    }

    function shouldAnimate() {
      return !destroyed && !paused && allowAnimate && !(reducedQuery && reducedQuery.matches) && !(doc && doc.hidden);
    }

    function tick(now) {
      rafId = 0;
      if (!shouldAnimate()) return;
      if (now - lastTick >= frameInterval) {
        lastTick = now;
        elapsed = (now - t0) / 1000;
        if (pointer.active) {
          pointer.x += (pointer.targetX - pointer.x) * 0.22;
          pointer.y += (pointer.targetY - pointer.y) * 0.22;
          pointer.energy = Math.min(1, pointer.energy + 0.12);
        } else {
          pointer.energy = Math.max(0, pointer.energy - 0.07);
        }
        for (let r = ripples.length - 1; r >= 0; r--) {
          if (elapsed - ripples[r].start > 1.45) ripples.splice(r, 1);
        }
        renderFrame(elapsed);
      }
      rafId = win.requestAnimationFrame(tick);
    }

    function startLoop() {
      if (!rafId && shouldAnimate() && win.requestAnimationFrame) {
        t0 = nowMs() - elapsed * 1000;
        lastTick = 0;
        rafId = win.requestAnimationFrame(tick);
      }
    }

    function stopLoop() {
      if (rafId && win.cancelAnimationFrame) {
        win.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function localPoint(e) {
      if (!container) return { x: e.clientX, y: e.clientY };
      const rect = container.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      if (enablePointer) {
        const pt = localPoint(e);
        pointer.targetX = pt.x;
        pointer.targetY = pt.y;
        if (!pointer.active) {
          pointer.x = pt.x;
          pointer.y = pt.y;
          pointer.active = true;
        }
      }
      if (specularSelector && e.target && e.target.closest) {
        const glass = e.target.closest(specularSelector);
        if (glass) {
          const rect = glass.getBoundingClientRect();
          glass.style.setProperty('--mx', (e.clientX - rect.left).toFixed(1) + 'px');
          glass.style.setProperty('--my', (e.clientY - rect.top).toFixed(1) + 'px');
        }
      }
    };

    const onPointerLeave = () => { pointer.active = false; };

    const onPointerDown = (e) => {
      if (!enableRipple || !shouldAnimate()) return;
      const pt = localPoint(e);
      const originX = Math.floor((width % cell) * 0.5);
      ripples.push({ col: (pt.x - originX) / cell, row: pt.y / cell, start: elapsed });
      if (ripples.length > 2) ripples.shift();
    };

    const onVisibility = () => {
      if (doc && doc.hidden) stopLoop();
      else startLoop();
    };

    const onDarkChange = () => renderFrame(elapsed);

    const onReducedChange = () => {
      if (reducedQuery && reducedQuery.matches) {
        stopLoop();
        renderFrame(elapsed);
      } else {
        startLoop();
      }
    };

    const cleanups = [];
    const listen = (target, type, fn, opt) => {
      if (!target || !target.addEventListener) return;
      target.addEventListener(type, fn, opt);
      cleanups.push(() => target.removeEventListener(type, fn, opt));
    };

    if (enablePointer || specularSelector) {
      listen(win, 'pointermove', onPointerMove, { passive: true });
      listen(doc && doc.documentElement, 'pointerleave', onPointerLeave, { passive: true });
      listen(win, 'blur', onPointerLeave, { passive: true });
    }
    if (enableRipple) {
      listen(win, 'pointerdown', onPointerDown, { passive: true });
    }
    listen(doc, 'visibilitychange', onVisibility);
    if (darkQuery) listen(darkQuery, 'change', onDarkChange);
    if (reducedQuery) listen(reducedQuery, 'change', onReducedChange);

    let ro = null;
    if (container && win.ResizeObserver) {
      ro = new win.ResizeObserver(resize);
      ro.observe(container);
    } else {
      listen(win, 'resize', resize, { passive: true });
    }

    let mo = null;
    if (doc && doc.documentElement && win.MutationObserver) {
      mo = new win.MutationObserver(() => renderFrame(elapsed));
      mo.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    }

    if (doc && doc.fonts && doc.fonts.ready) {
      doc.fonts.ready.then(() => { if (!destroyed) renderFrame(elapsed); });
    }

    resize();
    if (shouldAnimate()) startLoop();

    return {
      repaint() {
        renderFrame(elapsed);
      },
      resize,
      pause() {
        paused = true;
        stopLoop();
      },
      resume() {
        paused = false;
        if (shouldAnimate()) startLoop();
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        stopLoop();
        for (const fn of cleanups) fn();
        if (ro) ro.disconnect();
        if (mo) mo.disconnect();
        if (!container && drawGrid && doc && doc.documentElement) {
          delete doc.documentElement.dataset.frostedCanvas;
        }
      },
    };
  }

  root.MusekitDensityField = { glyphs: GLYPHS, cluster, glyph, tone, bounds, draw, mount };
})(typeof window !== 'undefined' ? window : globalThis);
