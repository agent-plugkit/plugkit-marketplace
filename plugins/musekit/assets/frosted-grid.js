/*
 * Musekit 雾面网格模块：把一件东西的照片按方格拆成方块，再压上一块异形的雾面玻璃，
 * 玻璃里看得见同一张照片。玻璃的轮廓由几个基本形融成，边缘会折光。
 *
 * 用法：把本文件复制进作品目录，用带 src="frosted-grid.js" 的 script 标签引入（经典脚本，
 * file:// 下也能运行），得到全局对象 MusekitFrostedGrid。没有依赖，不访问网络。
 * 单文件交付时，可以把本文件全文原样放进页面的一个 script 标签里；文件里没有会提前
 * 结束标签的字样。
 *
 * 一张画面：
 *   const grid = await MusekitFrostedGrid.mount(host, {
 *     cell: 20,                                    // ← token grid-size
 *     things: ['#kingfisher', '#persimmon'],       // <img>：白底已经抠掉，带透明通道
 *     scene: ({ cols, rows, rect }) => ({          // 单位都是格，从 host 的左上角量起
 *       things: [{ x: 35, y: 7, w: 35, flip: true }, { x: 38, y: 7, w: 30 }],
 *       shapes: [{ type: 'box', ...rect('.tray'), r: 4 }, { type: 'circle', x: 47, y: 26, r: 12, lens: true }],
 *       melt: 5,                                   // 相邻两个形融得多深
 *       veil: [{ x: 4, y: 5, w: 27, h: 36, soft: 11, alpha: 0.72 }],   // 字底下盖的白
 *     }),
 *   });
 *   grid.show(1);        // 方块一格一格翻成另一件；返回的 Promise 在翻完时兑现
 *   grid.play(4000);     // 每 4 秒换一件；grid.pause() 停下，连轻轻的晃动一起停
 *
 * host 里会插进两张画布（方块、玻璃），都是装饰，读屏看不到，也不接鼠标。画好以后 host 带上
 * data-frosted="ready"，页面用它收起 CSS 画的后备面。方格由页面的 CSS 铺，不在画布里。
 *
 * 形状：circle { x, y, r }、box { x, y, w, h, r }、drop { x, y, r, tip, h }（雨滴，尖朝上，
 * x、y 是大圆的圆心）、poly { x, y, r, n, round, turn }。每个形可以带 melt（和前面的形融得多深，
 * 盖过总的值）和 lens: true（看东西的那一块：会轻轻呼吸，跟着鼠标偏一点）。最多 8 个形、4 块白。
 * shapes 给空数组就只拆方块，不放玻璃。
 *
 * 不要画布、只要轮廓时（后台的弹层、图解、幻灯片）：outline(shapes, { melt, cell }) 给出
 * SVG path 的 d，放进 clip-path: path() 或 <path>。
 *
 * 照片：file:// 打开的页面里，<img> 读取的本地图片会污染画布，getImageData 会抛出
 * SecurityError。照片请转成 data URL 引入，或者经本地服务器打开页面。
 */
(function (root) {
  'use strict';

  const GLYPHS = ['.', "'", ':', 'o', 't', 'x', 's', '%', '$', 'S', '#', '@', '8'];
  const SUB = 8; // 每格取 8 × 8 个点求平均色
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const ease = (t) => t * t * (3 - 2 * t);

  // 32 位整数哈希：按格子坐标取随机数，结果与遍历顺序无关。
  function hash(i, j) {
    let h = Math.imul(i | 0, 0x165667b1) ^ Math.imul(j | 0, 0x27d4eb2d);
    h = Math.imul(h ^ (h >>> 13), 0x85ebca6b);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  /* ---------- 轮廓 ---------- */

  function one(s, px, py) {
    let x = px - s.x, y = py - s.y;
    if (s.type === 'box') {
      const r = Math.min(s.r || 0, s.w / 2, s.h / 2);
      const qx = Math.abs(x - s.w / 2) - s.w / 2 + r, qy = Math.abs(y - s.h / 2) - s.h / 2 + r;
      return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
    }
    if (s.type === 'drop') {
      const b = (s.r - s.tip) / s.h, a = Math.sqrt(1 - b * b);
      x = Math.abs(x);
      y = -y;
      const k = y * a - x * b;
      if (k < 0) return Math.hypot(x, y) - s.r;
      if (k > a * s.h) return Math.hypot(x, y - s.h) - s.tip;
      return x * a + y * b - s.r;
    }
    if (s.type === 'poly') {
      const t = s.turn || 0, c = Math.cos(t), z = Math.sin(t);
      [x, y] = [c * x + z * y, c * y - z * x];
      const an = Math.PI / s.n, round = s.round || 0, l = Math.hypot(x, y);
      const bn = ((Math.atan2(x, y) % (2 * an)) + 2 * an) % (2 * an) - an, ri = (s.r - round) * Math.cos(an);
      const qx = l * Math.cos(bn) - ri;
      let qy = l * Math.abs(Math.sin(bn));
      qy -= Math.min(qy, ri * Math.tan(an));
      return Math.hypot(qx, qy) * Math.sign(qx) - round;
    }
    return Math.hypot(x, y) - s.r;
  }

  /** 点 (x, y) 到玻璃边的距离，单位是格；里面是负数。 */
  function distance(shapes, x, y, melt) {
    let d = one(shapes[0], x, y);
    for (let i = 1; i < shapes.length; i++) {
      const e = one(shapes[i], x, y), k = Math.max(shapes[i].melt == null ? melt || 0 : shapes[i].melt, 1e-4);
      const h = clamp01(0.5 + (0.5 * (d - e)) / k);
      d = d + (e - d) * h - k * h * (1 - h);
    }
    return d;
  }

  /**
   * 玻璃的轮廓，返回 SVG path 的 d。纯函数。
   * opts: { melt = 0, cell = 1（一格多少像素）, step = 0.25（多细，单位是格）, grow = 0（整圈外扩几格） }
   */
  function outline(shapes, opts) {
    const o = opts || {}, step = o.step || 0.25, cell = o.cell || 1, grow = o.grow || 0;
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (const s of shapes) {
      const box = s.type === 'box', up = s.type === 'drop' ? s.h + s.tip : s.r;
      l = Math.min(l, box ? s.x : s.x - s.r);
      r = Math.max(r, box ? s.x + s.w : s.x + s.r);
      t = Math.min(t, box ? s.y : s.y - Math.max(up, s.r));
      b = Math.max(b, box ? s.y + s.h : s.y + s.r);
    }
    const pad = (o.melt || 0) + grow + 2 * step;
    l -= pad; t -= pad;
    const nx = Math.ceil((r + pad - l) / step), ny = Math.ceil((b + pad - t) / step), w = nx + 1;
    const v = new Float64Array(w * (ny + 1));
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[j * w + i] = distance(shapes, l + i * step, t + j * step, o.melt) - grow || 1e-9;
    // 每个小格的边上找零点，再把同一格里的两个零点连起来；边的编号当钥匙，首尾相接成圈。
    const next = new Map(), at = new Map();
    const cross = (i, j, down) => {
      const a = v[j * w + i], c = down ? v[(j + 1) * w + i] : v[j * w + i + 1], f = a / (a - c), key = (j * w + i) * 2 + (down ? 1 : 0);
      if (!at.has(key)) at.set(key, [l + (i + (down ? 0 : f)) * step, t + (j + (down ? f : 0)) * step]);
      return key;
    };
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const q = [v[j * w + i] < 0, v[j * w + i + 1] < 0, v[(j + 1) * w + i + 1] < 0, v[(j + 1) * w + i] < 0];
        const side = [() => cross(i, j, false), () => cross(i + 1, j, true), () => cross(i, j + 1, false), () => cross(i, j, true)];
        // 顺时针走：从「里 → 外」的边出来，到「外 → 里」的边进去。
        const out = [0, 1, 2, 3].filter((n) => q[n] && !q[(n + 1) % 4]), into = [0, 1, 2, 3].filter((n) => !q[n] && q[(n + 1) % 4]);
        for (const n of out) next.set(side[n](), side[into.length > 1 ? (n + 1) % 4 : into[0]]());
      }
    }
    const f = (n) => String(Math.round(n * cell * 10) / 10), parts = [];
    while (next.size) {
      const first = next.keys().next().value, ring = [];
      for (let k = first; next.has(k); ) {
        ring.push(at.get(k));
        const to = next.get(k);
        next.delete(k);
        k = to;
      }
      // 过每条短边的中点走二次曲线，折线就看不见了。
      const mid = (p, q) => f((p[0] + q[0]) / 2) + ' ' + f((p[1] + q[1]) / 2), n = ring.length;
      parts.push('M' + mid(ring[n - 1], ring[0]) + ring.map((p, i) => `Q${f(p[0])} ${f(p[1])} ${mid(p, ring[(i + 1) % n])}`).join('') + 'Z');
    }
    return parts.join('');
  }

  /* ---------- 方块 ---------- */

  /**
   * 像素变方块。data 是 RGBA，一格 SUB × SUB 个像素；返回 cols × rows 个 { r, g, b, a } 或 null。
   * scatter 是边上掉出来的散块有多少（0 不掉）。纯函数，同样的输入得到同样的输出。
   */
  function cells(data, cols, rows, scatter) {
    const w = cols * SUB, out = new Array(cols * rows).fill(null), loose = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        let r = 0, g = 0, b = 0, a = 0;
        for (let y = 0; y < SUB; y += 2) {
          for (let x = 0; x < SUB; x += 2) {
            const k = ((j * SUB + y) * w + i * SUB + x) * 4, p = data[k + 3];
            r += data[k] * p; g += data[k + 1] * p; b += data[k + 2] * p; a += p;
          }
        }
        if (a >= 0.16 * 255 * 16) out[j * cols + i] = { r: r / a, g: g / a, b: b / a, a: a / (255 * 16) };
      }
    }
    const some = scatter == null ? 0.16 : scatter;
    if (some) {
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const z = hash(i, j);
          if (z > some || out[j * cols + i]) continue;
          let near = null, far = 9;
          for (let v = -3; v <= 3; v++) {
            for (let u = -3; u <= 3; u++) {
              const c = i + u >= 0 && i + u < cols && out[(j + v) * cols + i + u], e = Math.hypot(u, v);
              if (c && c.a >= 0.6 && e < far) { far = e; near = c; }
            }
          }
          if (near && z < some * Math.exp(0.8 - far * 0.8)) loose.push([j * cols + i, { r: near.r, g: near.g, b: near.b, a: 0.18 + (0.5 * hash(j, i)) / far, loose: true }]);
        }
      }
    }
    for (const [k, c] of loose) out[k] = c;
    return out;
  }

  /** 一格的字形和两种颜色：越深的格字形越密，字和底同一个色相，亮格压暗、暗格提亮。 */
  function tone(c) {
    const light = (0.3 * c.r + 0.59 * c.g + 0.11 * c.b) / 255, [m, up] = light > 0.32 ? [0.62, 0] : [1.75, 26];
    const rgb = (f, d, a) => `rgba(${[c.r, c.g, c.b].map((v) => Math.round(Math.min(255, v * f + d))).join(', ')}, ${Math.round(a * 1000) / 1000})`;
    return { glyph: GLYPHS[Math.floor(Math.min(0.999, (1 - light) * c.a * 1.25) * GLYPHS.length)], fill: rgb(1, 0, c.a), ink: rgb(m, up, 0.6 * Math.min(1, c.a + 0.2)) };
  }

  /** 从 a 翻到 b：p 从 0 到 1，离 (cx, cy) 近的格先翻。返回这一格该画谁、画多大。 */
  function flip(a, b, p, i, j, cx, cy) {
    if (!b) return [a, 1];
    const t = clamp01(p * 1.9 - Math.min(0.9, Math.hypot(i - cx, j - cy) / 52 + hash(i + 9, j) * 0.22));
    return t < 0.5 ? [a, 1 - 2 * t] : [b, 2 * t - 1];
  }

  function paint(ctx, cols, rows, cell, get) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `500 ${Math.round(cell * 0.56)}px "IBM Plex Mono", Menlo, Consolas, monospace`;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const [c, k] = get(j * cols + i, i, j);
        if (!c || k <= 0.02) continue;
        const t = tone(c), w = (cell - 1) * k, g = (cell - 1 - w) / 2 + 1; // 每格让出 1px，露出方格线
        ctx.fillStyle = t.fill;
        ctx.fillRect(i * cell + g, j * cell + g, w, w);
        if (k < 0.7) continue;
        ctx.fillStyle = t.ink;
        ctx.fillText(t.glyph, (i + 0.5) * cell + 0.5, (j + 0.5) * cell + 1);
      }
    }
  }

  /* ---------- 照片 ---------- */

  const sheet = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };

  /** 三遍方框模糊，近似高斯；按不透明度加权，边上不发黑。不用 ctx.filter，Safari 没有。 */
  function soften(canvas, radius, lift) {
    const { width: w, height: h } = canvas, ctx = canvas.getContext('2d', { willReadFrequently: true }), image = ctx.getImageData(0, 0, w, h), d = image.data;
    let a = new Float32Array(w * h * 4), b = new Float32Array(w * h * 4);
    for (let i = 0; i < a.length; i += 4) {
      const p = d[i + 3] / 255, mean = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
      for (let k = 0; k < 3; k++) a[i + k] = (mean + (d[i + k] - mean) * lift.saturate) * lift.light * p;
      a[i + 3] = d[i + 3];
    }
    const r = Math.max(1, Math.round(radius * 0.94)), n = 2 * r + 1; // 三遍合起来的标准差约等于 radius
    const pass = (src, dst, len, lines, along, across) => {
      for (let l = 0; l < lines; l++) {
        for (let k = 0; k < 4; k++) {
          const o = l * across + k;
          let sum = 0;
          for (let i = -r; i <= r; i++) sum += i < 0 || i >= len ? 0 : src[o + i * along];
          for (let i = 0; i < len; i++) {
            dst[o + i * along] = sum / n;
            const add = i + r + 1, cut = i - r;
            sum += (add < len ? src[o + add * along] : 0) - (cut >= 0 ? src[o + cut * along] : 0);
          }
        }
      }
    };
    for (let t = 0; t < 3; t++) {
      pass(a, b, w, h, 4, w * 4);
      pass(b, a, h, w, w * 4, 4);
    }
    for (let i = 0; i < a.length; i += 4) {
      const p = a[i + 3] / 255 || 1;
      for (let k = 0; k < 3; k++) d[i + k] = a[i + k] / p;
      d[i + 3] = a[i + 3];
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }

  /** 按这一屏的大小备好一件东西：取色用的小图、玻璃里的软图、透到四周的淡光。 */
  function prepare(img, pose, cell, blur) {
    const w = pose.w, h = (w * img.naturalHeight) / img.naturalWidth;
    const put = (c, pad, scale) => {
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      if (pose.flip) x.setTransform(-1, 0, 0, 1, c.width, 0);
      x.drawImage(img, pad * scale, pad * scale, w * cell * scale, h * cell * scale);
      return c;
    };
    const pad = Math.ceil(blur * 4), wide = blur * 11, far = Math.ceil(wide * 2.5);
    const soft = soften(put(sheet(w * cell + pad * 2, h * cell + pad * 2), pad, 1), blur, { saturate: 1.12, light: 1.06 });
    const halo = soften(put(sheet((w * cell + far * 2) / 8, (h * cell + far * 2) / 8), far, 1 / 8), wide / 8, { saturate: 1.5, light: 1 });
    // 先缩到一半一半，再缩到取色的大小：直接缩会漏掉像素，边上发毛。
    let small = sheet(img.naturalWidth, img.naturalHeight);
    const first = small.getContext('2d');
    if (pose.flip) first.setTransform(-1, 0, 0, 1, small.width, 0);
    first.drawImage(img, 0, 0);
    while (small.width / 2 > w * SUB) {
      const half = sheet(small.width / 2, small.height / 2);
      half.getContext('2d').drawImage(small, 0, 0, half.width, half.height);
      small = half;
    }
    return { x: pose.x, y: pose.y, w, h, soft, pad, halo, far, small };
  }

  /* ---------- 玻璃 ---------- */

  const VERTEX = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAGMENT = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 R; uniform float D; uniform sampler2D clear; uniform int N; uniform vec4 A[8], B[8]; uniform float K[8];
uniform int M; uniform vec4 X[4]; uniform vec2 Y[4]; uniform vec3 V; uniform float edge, bend, grain, shade, dark;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float one(int i, vec2 p) {
  vec4 a = A[i], b = B[i]; p -= a.xy; int t = int(b.w);
  if (t == 0) return length(p) - a.z;
  if (t == 1) { vec2 q = abs(p) - a.zw + b.x; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - b.x; }
  if (t == 2) {
    float r1 = a.z, r2 = b.x, h = a.w, m = (r1 - r2) / h, n = sqrt(1. - m * m); p = vec2(abs(p.x), -p.y);
    float k = dot(p, vec2(-m, n));
    return k < 0. ? length(p) - r1 : k > n * h ? length(p - vec2(0., h)) - r2 : dot(p, vec2(n, m)) - r1;
  }
  float c = cos(b.z), s = sin(b.z), an = 3.14159265 / b.y; p = vec2(c * p.x + s * p.y, c * p.y - s * p.x);
  float bn = mod(atan(p.x, p.y), 2. * an) - an, ri = (a.z - b.x) * cos(an); vec2 q = length(p) * vec2(cos(bn), abs(sin(bn))) - vec2(ri, 0.);
  q.y -= clamp(q.y, 0., ri * tan(an)); return length(q) * sign(q.x) - b.x;
}
float field(vec2 p) {
  float d = one(0, p);
  for (int i = 1; i < N; i++) { float e = one(i, p), h = clamp(.5 + .5 * (d - e) / K[i], 0., 1.); d = mix(d, e, h) - K[i] * h * (1. - h); }
  return d;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, R.y * D - gl_FragCoord.y) / D; float d = field(p);
  // 影子：一层落在下面的软影，一层贴边的细影；玻璃里面不画，字底下才不发灰
  float s = shade * (1. - smoothstep(-34., 46., field(p - vec2(0., 30.)))) + (dark > .5 ? .4 : .08) * (1. - smoothstep(-2., 6., field(p - vec2(0., 3.))));
  float m = smoothstep(.5, -.5, d); vec4 under = vec4(vec3(dark > .5 ? 0. : .08), 1.) * clamp(s, 0., .8) * (dark > .5 ? 1. : .72);
  if (m <= 0.) { o = under; return; }
  vec2 e = vec2(1., 0.), g = vec2(field(p + e.xy) - field(p - e.xy), field(p + e.yx) - field(p - e.yx)), n = g / max(length(g), 1e-4);
  // 折光：越靠边弯得越多，三种颜色弯得略有不同
  float t = clamp(-d / edge, 0., 1.), lip = 1. - sqrt(1. - (1. - t) * (1. - t)); vec2 off = -n * lip * bend;
  vec2 j = (vec2(hash(floor(p * D)), hash(floor(p * D) + 17.3)) - .5) * grain * 2.;
  vec3 c = vec3(texture(clear, (p + off * 1.09 + j) / R).r, texture(clear, (p + off + j) / R).g, texture(clear, (p + off * .91 + j) / R).b);
  float veil = 0.;
  for (int i = 0; i < M; i++) { float w = length(max(abs(p - X[i].xy) - X[i].zw, 0.)); veil = max(veil, Y[i].x * (1. - smoothstep(0., Y[i].y, w))); }
  c = mix(c, V, veil); c += (hash(floor(p * D) + 5.) - .5) * (dark > .5 ? .05 : .022); c = mix(c, V, (dark > .5 ? .03 : .12) * (1. - t));
  // 光从左上来：迎光的边亮，背光的边收一道暗
  float lit = dot(n, vec2(-.55, -.83)), rim = smoothstep(3.2, .4, -d), wide = smoothstep(9., 2., -d);
  c = mix(c, vec3(1.), rim * (dark > .5 ? .62 : .95) * smoothstep(-.1, .85, lit)); c = mix(c, vec3(1.), wide * (dark > .5 ? .16 : .5) * smoothstep(.2, 1., lit));
  c = mix(c, vec3(1.), wide * (dark > .5 ? .1 : .3) * smoothstep(.45, 1., -lit)); c *= 1. - (dark > .5 ? 0. : .13) * smoothstep(1.6, .2, -d) * smoothstep(.1, .9, -lit);
  c = mix(c, dark > .5 ? vec3(.55) : vec3(.55, .6, .64), smoothstep(1.4, .2, abs(d)) * .3 * (1. - .6 * smoothstep(0., 1., lit)));
  o = mix(under, vec4(c, 1.), m);
}`;
  const TYPE = { circle: 0, box: 1, drop: 2, poly: 3 };

  /** 着色器画的玻璃：有折光。拿不到 WebGL2 时返回 null。 */
  function shader(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const u = (name) => gl.getUniformLocation(program, name), one1 = (name, v) => gl.uniform1f(u(name), v);
    return function draw(clear, f) {
      const U = f.cell;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, clear);
      gl.uniform2f(u('R'), f.width, f.height);
      one1('D', f.dpr); one1('edge', f.edge); one1('bend', f.bend); one1('grain', f.grain); one1('shade', f.shadow); one1('dark', f.dark ? 1 : 0);
      gl.uniform3fv(u('V'), f.surface.map((c) => c / 255));
      gl.uniform1i(u('N'), f.shapes.length);
      gl.uniform4fv(u('A'), f.shapes.flatMap((s) => (s.type === 'box' ? [s.x + s.w / 2, s.y + s.h / 2, s.w / 2, s.h / 2] : [s.x, s.y, s.r, s.h || 0]).map((n) => n * U)));
      gl.uniform4fv(u('B'), f.shapes.flatMap((s) => [(s.type === 'box' ? Math.min(s.r || 0, s.w / 2, s.h / 2) : s.type === 'drop' ? s.tip : s.round || 0) * U, s.n || 0, s.turn || 0, TYPE[s.type]]));
      gl.uniform1fv(u('K'), f.shapes.map((s) => Math.max(s.melt == null ? f.melt : s.melt, 1e-3) * U));
      gl.uniform1i(u('M'), f.veil.length);
      if (f.veil.length) {
        gl.uniform4fv(u('X'), f.veil.flatMap((v) => [v.x + v.w / 2, v.y + v.h / 2, v.w / 2, v.h / 2].map((n) => n * U)));
        gl.uniform2fv(u('Y'), f.veil.flatMap((v) => [v.alpha == null ? 0.84 : v.alpha, Math.max(v.soft == null ? 4 : v.soft, 0.05) * U]));
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  /** 二维画布画的玻璃：没有折光，轮廓、软图、盖白、影子和亮边都在。 */
  function flat(canvas) {
    const ctx = canvas.getContext('2d');
    return function draw(clear, f) {
      const D = f.dpr, path = new Path2D(outline(f.shapes, { melt: f.melt, cell: f.cell })), rgb = f.surface.join(', ');
      ctx.setTransform(D, 0, 0, D, 0, 0);
      ctx.clearRect(0, 0, f.width, f.height);
      ctx.save();
      ctx.shadowColor = `rgba(${f.dark ? '0, 0, 0' : '20, 26, 32'}, ${f.dark ? 0.5 : f.shadow * 1.4})`;
      ctx.shadowBlur = 60 * D;
      ctx.shadowOffsetY = 26 * D;
      ctx.fillStyle = `rgb(${rgb})`;
      ctx.fill(path);
      ctx.restore();
      ctx.save();
      ctx.clip(path);
      ctx.drawImage(clear, 0, 0, f.width, f.height);
      // 软边的白：真正的矩形画在画布外，只让它的影子落进来
      for (const v of f.veil) {
        const far = f.width * 2, soft = (v.soft == null ? 4 : v.soft) * f.cell;
        ctx.shadowColor = `rgba(${rgb}, ${v.alpha == null ? 0.84 : v.alpha})`;
        ctx.shadowBlur = soft * D;
        ctx.shadowOffsetX = far * D;
        ctx.fillStyle = '#000';
        ctx.fillRect(v.x * f.cell - far - soft / 3, v.y * f.cell - soft / 3, v.w * f.cell + (soft * 2) / 3, v.h * f.cell + (soft * 2) / 3);
      }
      ctx.shadowColor = 'transparent';
      const rim = ctx.createLinearGradient(0, 0, f.width, f.height);
      for (const [at, k] of [[0, 1], [0.5, 0.35], [1, 0.8]]) rim.addColorStop(at, `rgba(255, 255, 255, ${f.dark ? k * 0.3 : k})`);
      ctx.strokeStyle = rim;
      ctx.lineWidth = 5;
      ctx.stroke(path);
      ctx.restore();
      ctx.strokeStyle = f.dark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(23, 28, 32, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke(path);
    };
  }

  /* ---------- 装到页面上 ---------- */

  const parse = (text, fallback) => {
    const c = sheet(1, 1).getContext('2d', { willReadFrequently: true });
    c.fillStyle = fallback;
    c.fillStyle = text || fallback;
    c.fillRect(0, 0, 1, 1);
    return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };

  /**
   * opts:
   *   cell      方格边长，px                things   <img> 元素或选择器的数组
   *   scene     见文件头                    start    先画第几件，默认 0
   *   blur      玻璃里虚化多少，默认 7       scatter  散块有多少，默认 0.16
   *   edge、bend  折光从边上多宽开始、弯多少，默认 32、42      grain  雾面的颗粒，默认 2.8
   *   shadow    影子深浅，默认 0.16          sway     晃动，默认 true；海报这类静止的画面传 false
   *   webgl     传 false 就不用着色器       onchange (index) => {}，翻到一半、内容该换的时候调用
   * 颜色取自 host 上的 --color-paper、--color-surface；深浅按 paper 的明暗判断，换主题会重画。
   */
  async function mount(host, opts) {
    const o = Object.assign({ blur: 7, scatter: 0.16, edge: 32, bend: 42, grain: 2.8, shadow: 0.16, sway: true, start: 0, webgl: true }, opts);
    const cell = o.cell, images = o.things.map((t) => (typeof t === 'string' ? document.querySelector(t) : t));
    await Promise.all(images.map((i) => i.decode()));
    if (document.fonts) await document.fonts.load(`500 ${cell}px "IBM Plex Mono"`, GLYPHS.join('')).catch(() => {});
    const calm = root.matchMedia('(prefers-reduced-motion: reduce)');
    const layer = (z) => {
      const c = document.createElement('canvas');
      c.setAttribute('aria-hidden', 'true');
      c.style.cssText = `position:absolute;left:0;top:0;pointer-events:none;z-index:${z}`;
      return c;
    };
    const blocks = layer(0), glass = layer(1), ink = blocks.getContext('2d');
    host.prepend(blocks, glass);
    let draw = o.webgl ? shader(glass) : null;
    const refracts = !!draw;
    if (!draw) draw = flat(glass);
    let W, H, D, cols, rows, scene, ready, clear, look, now = o.start, next = null, turn = 0, done = null;
    let clock = 0, last = 0, frame = 0, timer = 0, moving = true, seen = true, aim = [0, 0], lean = [0, 0];

    function paper() {
      const css = getComputedStyle(host), p = parse(css.getPropertyValue('--color-paper'), '#f3f4f4');
      look = { dark: p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11 < 110, surface: parse(css.getPropertyValue('--color-surface'), '#fbfcfd') };
    }
    function layout() {
      const box = host.getBoundingClientRect();
      D = Math.min(root.devicePixelRatio || 1, 2);
      W = Math.round(box.width);
      H = Math.round(box.height);
      cols = Math.ceil(W / cell);
      rows = Math.ceil(H / cell);
      const rect = (target) => {
        const r = (typeof target === 'string' ? host.querySelector(target) : target).getBoundingClientRect();
        return { x: (r.left - box.left) / cell, y: (r.top - box.top) / cell, w: r.width / cell, h: r.height / cell };
      };
      scene = o.scene({ cols, rows, width: W, height: H, rect });
      const key = (p) => [p.w, p.flip].join();
      const old = ready || [];
      ready = images.map((img, i) => {
        const pose = scene.things[i];
        // 只挪了位置、大小没变的，不重新虚化
        return old[i] && old[i].key === key(pose) ? Object.assign(old[i], { x: pose.x, y: pose.y }) : Object.assign(prepare(img, pose, cell, o.blur), { key: key(pose) });
      });
      for (const c of [blocks, glass]) {
        c.width = W * D;
        c.height = H * D;
        c.style.width = W + 'px';
        c.style.height = H + 'px';
      }
      clear = sheet(W, H);
    }
    const swing = (t, i) => {
      const k = o.sway && !calm.matches ? 1 : 0, s = clock * 0.9 + i * 2;
      return { x: t.x + k * 0.3 * Math.sin(s), y: t.y + k * 0.45 * Math.sin(s * 1.39 + 1), turn: k * 0.014 * Math.sin(s * 0.89) };
    };
    function sample(i) {
      const t = ready[i], p = swing(t, i), c = sample.canvas || (sample.canvas = sheet(1, 1)), w = cols * SUB, h = rows * SUB;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const x = c.getContext('2d', { willReadFrequently: true });
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, w, h);
      x.translate((p.x + t.w / 2) * SUB, (p.y + t.h / 2) * SUB);
      x.rotate(p.turn);
      x.drawImage(t.small, (-t.w / 2) * SUB, (-t.h / 2) * SUB, t.w * SUB, t.h * SUB);
      return cells(x.getImageData(0, 0, w, h).data, cols, rows, o.scatter);
    }
    function render() {
      const a = sample(now), b = next == null ? null : sample(next), lens = scene.shapes.find((s) => s.lens), cx = lens ? lens.x : cols / 2, cy = lens ? lens.y : rows / 2;
      ink.setTransform(D, 0, 0, D, 0, 0);
      ink.clearRect(0, 0, W, H);
      paint(ink, cols, rows, cell, (k, i, j) => flip(a[k], b && b[k], turn, i, j, cx, cy, b));
      const x = clear.getContext('2d');
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalAlpha = 1;
      x.fillStyle = `rgb(${look.surface.join(', ')})`;
      x.fillRect(0, 0, W, H);
      const e = next == null ? 0 : ease(turn);
      for (const [i, k] of [[now, 1 - e], [next, e]]) {
        if (i == null || !k) continue;
        const t = ready[i], p = swing(t, i);
        x.setTransform(1, 0, 0, 1, (p.x + t.w / 2) * cell, (p.y + t.h / 2) * cell);
        x.rotate(p.turn);
        const w = t.w * cell, h = t.h * cell;
        x.globalAlpha = k * (look.dark ? 0.3 : 0.5);
        x.drawImage(t.halo, -w / 2 - t.far, -h / 2 - t.far, w + t.far * 2, h + t.far * 2);
        x.globalAlpha = k;
        x.drawImage(t.soft, -w / 2 - t.pad, -h / 2 - t.pad, w + t.pad * 2, h + t.pad * 2);
      }
      const alive = o.sway && !calm.matches ? 1 : 0;
      // 只拆方块的画面没有形：放一个画布外的小圆，否则左上角会留一团影子
      const shapes = (scene.shapes.length ? scene.shapes : [{ type: 'circle', x: -1e3, y: -1e3, r: 1 }]).map((s) => (s.lens ? Object.assign({}, s, { x: s.x + lean[0] + alive * 0.25 * Math.sin(clock * 1.1), y: s.y + lean[1] + alive * 0.3 * Math.sin(clock * 0.9), r: s.r + alive * 0.2 * Math.sin(clock * 1.1) }) : s));
      draw(clear, { width: W, height: H, dpr: D, cell, shapes, melt: scene.melt == null ? 3 : scene.melt, veil: scene.veil || [], edge: o.edge, bend: o.bend, grain: o.grain, shadow: o.shadow, dark: look.dark, surface: look.surface });
    }
    const active = () => seen && !document.hidden && !calm.matches && (next != null || (moving && o.sway));
    function tick(t) {
      frame = 0;
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
      // 每秒约 30 帧：晃得慢，多画也看不出来
      if (last && t - last < 30) { frame = root.requestAnimationFrame(tick); return; }
      last = t;
      step(dt);
      if (active()) frame = root.requestAnimationFrame(tick);
      else last = 0;
    }
    /** 往前走 dt 秒并重画。录视频、截图时可以自己一步一步调。 */
    function step(dt) {
      if (moving) clock += dt;
      lean = lean.map((v, i) => v + (aim[i] - v) * Math.min(1, dt * 4));
      if (next != null) {
        const before = turn;
        turn = Math.min(1, turn + dt);
        if (before < 0.5 && turn >= 0.5 && o.onchange) o.onchange(next);
        if (turn === 1) settle();
      }
      render();
    }
    function settle() {
      now = next;
      next = null;
      turn = 0;
      const f = done;
      done = null;
      if (f) f();
    }
    const wake = () => { if (!frame && active()) frame = root.requestAnimationFrame(tick); };
    function show(i) {
      if (next != null) { if (turn < 0.5 && o.onchange) o.onchange(next); settle(); }
      if (i === now) return Promise.resolve();
      next = i;
      if (calm.matches || !seen || document.hidden) { // 不动的时候直接换
        if (o.onchange) o.onchange(i);
        settle();
        render();
        return Promise.resolve();
      }
      return new Promise((r) => { done = r; wake(); });
    }
    const api = {
      show, step, get index() { return next == null ? now : next; }, get playing() { return !!timer; }, refracts,
      play(every) {
        root.clearInterval(timer);
        moving = true;
        if (!calm.matches && every) timer = root.setInterval(() => { if (seen && !document.hidden) show((api.index + 1) % images.length); }, every);
        wake();
      },
      pause() {
        root.clearInterval(timer);
        timer = 0;
        moving = false;
      },
      redraw() { paper(); layout(); render(); wake(); },
      destroy() {
        api.pause();
        root.cancelAnimationFrame(frame);
        for (const f of undo) f();
        blocks.remove();
        glass.remove();
        delete host.dataset.frosted;
      },
    };
    const undo = [], on = (target, type, f, how) => { target.addEventListener(type, f, how); undo.push(() => target.removeEventListener(type, f, how)); };
    paper();
    layout();
    render();
    host.dataset.frosted = 'ready';
    let size = W + 'x' + H;
    const sized = new ResizeObserver(() => {
      const box = host.getBoundingClientRect(), s = Math.round(box.width) + 'x' + Math.round(box.height);
      if (s !== size) { size = s; layout(); render(); }
    });
    sized.observe(host);
    const inView = new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; wake(); });
    inView.observe(host);
    const themed = new MutationObserver(() => { paper(); render(); });
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
    undo.push(() => sized.disconnect(), () => inView.disconnect(), () => themed.disconnect());
    on(root.matchMedia('(prefers-color-scheme: dark)'), 'change', () => { paper(); render(); });
    on(calm, 'change', () => { if (calm.matches) api.pause(); render(); wake(); });
    on(document, 'visibilitychange', wake);
    on(glass, 'webglcontextlost', (e) => { e.preventDefault(); draw = () => {}; });
    on(glass, 'webglcontextrestored', () => { draw = shader(glass) || draw; render(); });
    if (o.sway && root.matchMedia('(hover: hover)').matches) {
      on(host, 'pointermove', (e) => {
        const box = host.getBoundingClientRect(), lens = scene.shapes.find((s) => s.lens);
        if (!lens || !moving) return;
        const dx = (e.clientX - box.left) / cell - lens.x, dy = (e.clientY - box.top) / cell - lens.y, far = Math.hypot(dx, dy) || 1, k = Math.min(1, far / 14) / far;
        aim = [dx * k, dy * k]; // 最多偏一格
        wake();
      }, { passive: true });
      on(host, 'pointerleave', () => { aim = [0, 0]; });
    }
    wake();
    return api;
  }

  root.MusekitFrostedGrid = { GLYPHS, SUB, distance, outline, cells, tone, flip, mount };
})(typeof window === 'undefined' ? globalThis : window);
