/*
 * Musekit 网点模块：把墨量场做成印版。墨够的地方是实地，墨一少就连续地散成网点，
 * 先是实地里的小白孔，再是棋盘，最后是越来越小的圆点。
 *
 * 用法：把本文件复制进作品目录，用带 src="halftone.js" 的 script 标签引入（经典脚本，
 * file:// 下也能运行），得到全局对象 MusekitHalftone。没有依赖，不访问网络。
 * 单文件交付时，可以把本文件全文原样放进页面的一个 script 标签里；文件里没有会提前
 * 结束标签的字样。Node 里也能用（vm 里跑一遍），fade 不碰页面，可以事先算好写死。
 *
 * 四步做一张两版的画面：
 *   1. const photo = H.pixels(img)                       读照片，白底已经抠掉（带透明通道）
 *   2. const s = H.split(photo, { width, height, cell })  分成 body（物版的明暗）和 detail（字版的细节）
 *   3. const b = H.plate({ width, height, dpr, cell, angle, field: s.body, mask: s.mask })
 *   4. H.print(canvas, [{ plate: b, x, y }], { width, height, dpr, color })
 * 一种墨一块画布，画布用 mix-blend-mode: multiply 叠在纸上，叠到的地方就是第三色。
 *
 * 参数与 halftone-plate Seed 的 token 对应：
 *   cell   ← halftone-cell（物版、渐变的粗点）或 halftone-fine（字版画细节的细点），px
 *   angle  ← halftone-angle（字版）或 halftone-angle-accent（物版），单位为度
 *
 * 墨量场和遮罩都是函数 (x, y) => 0..1，0 是纸，1 是满墨，坐标为 CSS 像素。墨量场决定点的
 * 大小；遮罩是边界，直接裁在点上，所以粗点也有利落的轮廓。
 *
 * 重画：画布尺寸随容器变化时用 watch(容器, render) 包住第 2–4 步。格距不跟着缩放，所以
 * 手机上东西小了，点还是看得见。
 *
 * 照片：file:// 打开的页面里，<img> 读取的本地图片会污染画布，getImageData 会抛出
 * SecurityError。照片请转成 data URL 引入，或者经本地服务器打开页面。
 */
(function (root) {
  'use strict';

  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

  // 32 位整数哈希：按格子坐标取随机数，结果与遍历顺序无关。
  function hash(i, j, seed) {
    let h = Math.imul(i | 0, 0x27d4eb2d) ^ Math.imul(j | 0, 0x165667b1) ^ Math.imul((seed | 0) + 1, 0x9e3779b1);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  /** 平滑的随机起伏，返回 (x, y) => -1..1，每 scale 像素变一次。墨道的毛边、墨色的浓淡都用它。 */
  function noise(seed, scale) {
    const at = (i, j) => hash(i, j, seed) * 2 - 1;
    const smooth = (t) => t * t * (3 - 2 * t);
    return function (x, y) {
      x /= scale;
      y = (y || 0) / scale;
      const xi = Math.floor(x), yi = Math.floor(y);
      const u = smooth(x - xi), v = smooth(y - yi);
      const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
  }

  /** 折线：ramp([[0, 1], [0.5, 1], [1, 0.1]])(t) 按 t 取墨量，两端之外取端点的值。 */
  function ramp(stops) {
    return function (t) {
      if (t <= stops[0][0]) return stops[0][1];
      for (let i = 1; i < stops.length; i++) {
        const [a, p] = stops[i - 1], [b, q] = stops[i];
        if (t <= b) return b === a ? q : p + ((q - p) * (t - a)) / (b - a);
      }
      return stops[stops.length - 1][1];
    };
  }

  // 网屏：cos + cos 的等高线在亮部是圆点、中间调是棋盘、暗部是圆孔。先把它的取值换成
  // 「比它低的占多少」，墨量多少，印出来的面积就是多少。
  const RANK = (() => {
    const n = 256, bins = 2048, count = new Float64Array(bins + 1);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const s = Math.cos((2 * Math.PI * (i + 0.5)) / n) + Math.cos((2 * Math.PI * (j + 0.5)) / n);
        count[Math.floor(((2 - s) / 4) * bins)]++;
      }
    }
    let sum = 0;
    return Float32Array.from(count, (c) => (sum += c) / (n * n));
  })();
  const COS = Float32Array.from({ length: 1024 }, (_, i) => Math.cos((2 * Math.PI * i) / 1024));

  /**
   * 做一块印版，返回 { width, height, dpr, alpha }：每个设备像素一个 0–255 的墨。纯函数，
   * 同样的输入得到同样的输出。
   * opts: { width, height, cell, angle = 45, field, mask, dpr = 1 }
   * 网屏的原点在画布左上角，几块同样 cell、angle 的版画在同一张画布上时，点能对齐。
   */
  function plate(opts) {
    const dpr = opts.dpr || 1, W = Math.round(opts.width * dpr), H = Math.round(opts.height * dpr);
    const { cell, field, mask } = opts, rad = ((opts.angle == null ? 45 : opts.angle) * Math.PI) / 180;
    const ca = (Math.cos(rad) / cell) * 1024, sa = (Math.sin(rad) / cell) * 1024;
    const hard = Math.max((cell * dpr) / 2.4, 1); // 一个设备像素宽的过渡，边缘不毛也不糊
    const alpha = new Uint8ClampedArray(W * H);
    for (let j = 0; j < H; j++) {
      const y = (j + 0.5) / dpr;
      for (let i = 0; i < W; i++) {
        const x = (i + 0.5) / dpr;
        const m = mask ? mask(x, y) : 1;
        if (m <= 0) continue;
        const ink = clamp01(field(x, y));
        if (ink <= 0.004) continue;
        let v = 1;
        if (ink < 0.996) {
          const s = COS[Math.floor(x * ca + y * sa) & 1023] + COS[Math.floor(y * ca - x * sa) & 1023];
          v = clamp01((ink - RANK[Math.floor(((2 - s) / 4) * 2048)]) * hard + 0.5);
        }
        alpha[j * W + i] = v * m * 255;
      }
    }
    return { width: W, height: H, dpr, alpha };
  }

  /**
   * 把几块同色的印版印到一张画布上，重叠处不加深。
   * items: [{ plate, x = 0, y = 0 }]，x、y 是 CSS 像素；opts: { width, height, dpr = 1, color }
   */
  function print(canvas, items, opts) {
    const dpr = opts.dpr || 1, ctx = canvas.getContext('2d');
    canvas.width = Math.round(opts.width * dpr);
    canvas.height = Math.round(opts.height * dpr);
    canvas.style.width = opts.width + 'px';
    canvas.style.height = opts.height + 'px';
    for (const { plate: p, x = 0, y = 0 } of items) {
      const layer = document.createElement('canvas'), image = new ImageData(p.width, p.height);
      for (let i = 0; i < p.alpha.length; i++) image.data[i * 4 + 3] = p.alpha[i];
      layer.width = p.width;
      layer.height = p.height;
      layer.getContext('2d').putImageData(image, 0, 0);
      ctx.drawImage(layer, Math.round(x * dpr), Math.round(y * dpr));
    }
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = opts.color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-over';
  }

  // 方框模糊：每个像素取边长 2r + 1 的方框平均，画布外按边上的值算。
  function blur(src, w, h, r) {
    const pass = (a, n, m, step, jump) => {
      const out = new Float32Array(a.length);
      for (let k = 0; k < m; k++) {
        const o = k * jump, at = (i) => a[o + Math.min(n - 1, Math.max(0, i)) * step];
        let sum = 0;
        for (let i = -r; i <= r; i++) sum += at(i);
        for (let i = 0; i < n; i++) {
          out[o + i * step] = sum / (2 * r + 1);
          sum += at(i + r + 1) - at(i - r);
        }
      }
      return out;
    };
    return r < 1 ? src : pass(pass(src, w, h, 1, w), h, w, w, 1);
  }

  /**
   * 把一件抠好的东西分成两版。photo 是 { width, height, data }（RGBA，透明处没有东西）。
   * opts: {
   *   width, height        东西在画面里的大小（CSS 像素），照片拉伸到这个尺寸
   *   cell                 物版的粗点格距；明暗先按它模糊一次，点里不混进细节
   *   body = [0.05, 1]     物版：亮度到前一个数为止满墨，到后一个数时只剩 floor
   *   floor = 0.45         物版最亮处的墨量；低于 0.4 时轮廓会散
   *   detail = [0, 0.6]    字版：亮度到前一个数为止满墨，到后一个数时没有墨
   *   thin = cell          比它窄的地方（杆、提手）物版直接印实，不然细杆会断成几个点
   *   solid                可选，(x, y) => 0..1：1 的地方物版印实。让东西压住字的那一侧是 1
   * }
   * 返回 { mask, body, detail }，都是 (x, y) => 0..1。
   */
  function split(photo, opts) {
    const { width, height, cell } = opts, { width: w, height: h, data } = photo;
    const body = opts.body || [0.05, 1], detail = opts.detail || [0, 0.6];
    const floor = opts.floor == null ? 0.45 : opts.floor, solid = opts.solid, scale = w / width;
    const lum = new Float32Array(w * h), cover = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const a = data[i * 4 + 3] / 255;
      cover[i] = a;
      lum[i] = a * ((0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255) + 1 - a;
    }
    const soft = blur(lum, w, h, Math.round(cell * scale * 0.35));
    const near = blur(cover, w, h, Math.round((opts.thin == null ? cell : opts.thin) * 1.2 * scale)); // 正好 thin 宽的杆，方框里占 0.42
    const read = (map) => (x, y) => {
      const u = (x / width) * w - 0.5, v = (y / height) * h - 0.5, i = Math.floor(u), j = Math.floor(v);
      if (i < -1 || j < -1 || i >= w || j >= h) return 0;
      const at = (p, q) => map[Math.min(h - 1, Math.max(0, q)) * w + Math.min(w - 1, Math.max(0, p))];
      const s = u - i, t = v - j;
      return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
    };
    const L = read(lum), S = read(soft), N = read(near), M = read(cover);
    const dark = (g, [d, l]) => 1 - clamp01((g - d) / (l - d));
    return {
      mask: M,
      body(x, y) {
        if (N(x, y) < 0.42) return 1;
        const tone = floor + (1 - floor) * Math.pow(dark(S(x, y), body), 0.7), k = solid ? clamp01(solid(x, y)) : 0;
        return tone + (1 - tone) * k;
      },
      detail: (x, y) => dark(L(x, y), detail),
    };
  }

  /** 浏览器端：把图片或画布读成像素 { width, height, data }，交给 split。 */
  function pixels(source) {
    const canvas = document.createElement('canvas');
    canvas.width = source.naturalWidth || source.width;
    canvas.height = source.naturalHeight || source.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0);
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  }

  /**
   * 界面里的渐变：从实地散成网点（或反过来）的一条，写成 CSS mask 用的 SVG，不用画布。
   * opts: { tile = 24, height, stops, across = false }
   *   tile    圆点横向的间隔；点按 45° 错开排，行距是它的一半
   *   stops   [[0, 1], [1, 0.05]]，从上到下的墨量；across 时从左到右
   * 返回 { url, width, height }：mask: url(...) 0 0 / width height repeat-x（across 时 repeat-y）。
   */
  function fade(opts) {
    const p = opts.tile || 24, rows = Math.round(opts.height / (p / 2)), ink = ramp(opts.stops), n = (v) => +v.toFixed(2);
    // 墨占一半时是边长 p / 2 的方格（棋盘），越少角越圆，直到变成圆点。share 是它占这一格的多少。
    const blot = (x, y, share) => {
      const round = clamp01((0.5 - share) / 0.3), s = Math.sqrt((share * p * p) / 2 / (1 - ((4 - Math.PI) / 4) * round * round));
      const q = (s / 2) * round, l = s - 2 * q, arc = (dx, dy) => (q > 0.01 ? `a${n(q)} ${n(q)} 0 0 1 ${n(dx)} ${n(dy)}` : '');
      return `M${n(x - s / 2 + q)} ${n(y - s / 2)}h${n(l)}${arc(q, q)}v${n(l)}${arc(-q, q)}h${n(-l)}${arc(-q, -q)}v${n(-l)}${arc(q, -q)}z`;
    };
    let path = '';
    for (let j = 0; j < rows; j++) {
      const y = (j + 0.5) * (p / 2), t = clamp01(ink((j + 0.5) / rows)), solid = t > 0.5;
      // 墨过半时画实地、挖出白孔；不到一半时画点。点长在孔和孔的正中间，两边正好接上。
      if (solid) path += `M0 ${n((j * p) / 2)}h${p}v${n(p / 2)}h${-p}z`;
      const share = solid ? 1 - t : t;
      if (share > 0.004) for (const x of (j % 2 === 0) === solid ? [0, p] : [p / 2]) path += blot(x, y, share);
    }
    const h = rows * (p / 2), size = opts.across ? [h, p] : [p, h];
    const turn = opts.across ? ` transform='matrix(0 1 1 0 0 0)'` : '';
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size[0]}' height='${size[1]}'><path fill-rule='evenodd'${turn} d='${path}'/></svg>`;
    return { url: 'data:image/svg+xml,' + svg.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23'), width: size[0], height: size[1] };
  }

  /**
   * 浏览器端：字体就绪后按容器的 clientWidth、clientHeight（含内边距、不含边框）调用 render，
   * 尺寸变化时防抖后再调用；只看尺寸，设备像素比变化时不会重画。
   * render 收到 { width, height, dpr }，单位为 CSS 像素，dpr 不超过 2。
   * opts.delay 是防抖毫秒数，默认 100。返回停止监听的函数。
   */
  function watch(element, render, opts) {
    const delay = (opts && opts.delay) ?? 100;
    let ready = false, timer = 0, last = '', stopped = false;
    const run = () => {
      const width = element.clientWidth, height = element.clientHeight;
      const key = width + 'x' + height;
      if (stopped || key === last) return;
      last = key;
      render({ width, height, dpr: Math.min(root.devicePixelRatio || 1, 2) });
    };
    const schedule = () => {
      if (!ready || stopped) return;
      clearTimeout(timer);
      timer = setTimeout(run, delay);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    document.fonts.ready.then(() => { ready = true; schedule(); });
    return () => {
      stopped = true;
      clearTimeout(timer);
      observer.disconnect();
    };
  }

  root.MusekitHalftone = { noise, ramp, plate, print, pixels, split, fade, watch };
})(typeof window !== 'undefined' ? window : globalThis);
