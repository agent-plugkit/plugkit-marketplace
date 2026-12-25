/*
 * Musekit 隔纱模块：把一块真的纱挂到照片前面，一个大字跨过纱边。纱外的字是白的，
 * 隔着纱的那一半是影子：离纱边越远越化开，褶子从笔画前面掠过去。
 *
 * 用法：把本文件和一张纱（veil-drawn.webp、veil-side.webp、veil-wide.webp、veil-page.webp）
 * 复制进作品目录，用带 src="veil.js" 的 script 标签引入（经典脚本，file:// 下也能运行），得到
 * 全局对象 MusekitVeil。没有依赖，不访问网络。单文件交付时，可以把本文件全文原样放进页面的
 * 一个 script 标签里；文件里没有会提前结束标签的字样。
 *
 * 一张画面：
 *   const veil = await MusekitVeil.mount(host, {
 *     photo: '#willow',                 // <img>：满幅的照片
 *     plate: '#cloth',                  // <img>：纱，灰度是褶的明暗，透明通道是轮廓
 *     words: '.title, .facts',          // 压在画面上的小字，最多八块：纱上的保证够亮，照片上的保证够暗
 *     scene: ({ width, height, k }) => ({
 *       box: [0, 0, width, height],     // 纱挂在哪：x、y、宽、高，单位都是 CSS 像素，可以出画
 *       glyph: { text: '春', x: 170, y: 1060, size: 860 },   // x、y 是字的左端和基线
 *     }),
 *   });
 *   veil.pull(0.5);     // 改 scene 里的 k 再画，k 从 0 起，是多少由页面定：滚动时把纱拉到一边
 *   veil.covers('.date');   // 这块字有多少压在纱上，0 到 1：过半就换成墨字，不到就用白字
 *   veil.stir();        // 碰一下纱：飘几秒，自己静下来
 *
 * host 里会插进一张画布，是装饰，读屏看不到，也不接鼠标；大字是图形，活动名、标题另写成真的字。
 * 画好以后 host 带上 data-veil="ready"，页面用它收起 CSS 画的后备面。
 *
 * scene 还能给：flip（纱左右翻）、zoom 和 pos（照片放大多少、对着哪一处，[0.5, 0.5] 是正中）、
 * quiet（0 到 1，把整块纱压平、大字隐去；纱盖满整页、上面排正文时用 1）、
 * slip（大字往上走了多少 CSS 像素：纱盖满以后让字影跟着首屏一起滚走，别留一片空白）。
 * glyph 还能给 lean、rise、narrow、tall（切斜、抬高、收窄、拉长，默认 -0.13、-0.09、0.92、1.1），
 * weight 和 family。不要大字就不写 glyph。
 *
 * 颜色取自页面的 --color-ink、--color-paper、--color-on-photo、--color-veil-floor 和
 * --color-photo-ceiling。paper 比 ink 暗时画成暗纱：纱外的字仍是白的，隔着纱的一半是一团淡光。
 *
 * 照片：file:// 打开的页面里，<img> 读取的本地图片会污染画布，getImageData 会抛出
 * SecurityError。照片和纱请转成 data URL 引入，或者经本地服务器打开页面。
 */
(function (root) {
  'use strict';

  const WORDS = 8; // 最多八块小字

  const VERTEX = `attribute vec2 a; varying vec2 v; void main() { v = vec2(a.x * .5 + .5, .5 - a.y * .5); gl_Position = vec4(a, 0., 1.); }`;
  const FRAGMENT = `precision highp float;
varying vec2 v;
uniform sampler2D Photo, Soft, Far, Plate, Sharp, Blur;
uniform vec2 R;                 // 画面大小，CSS 像素
uniform vec4 box, W[${WORDS}];  // 纱挂在哪；小字的位置，CSS 像素
uniform float quiet, slip, feather, flip, dark, stir, t, wash, fold, lit, floorL, ceilL, D;
uniform vec3 ink, paper, bare;
float lum(vec3 c) { c = mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); return dot(c, vec3(.2126, .7152, .0722)); }
// 纱：r 褶，g 轮廓，b 厚薄，a 离边多远（边上小，里面大）
vec4 cloth(vec2 p) {
  vec2 u = (p - box.xy) / box.zw;
  float free = stir * u.y; // 挂着的那头不动，越往下飘得越开
  u.x += free * (sin(u.y * 4.1 + t * 1.3) * .011 + sin(u.y * 9.7 - t * 2.1 + u.x * 4.) * .005);
  u.y += free * sin(u.x * 5.3 + t * 1.1) * .006;
  if (flip > .5) u.x = 1. - u.x;
  vec2 c = clamp(u, .002, .998);
  return texture2D(Plate, c);
}
void main() {
  vec2 p = v * R;
  vec4 k = cloth(p);
  vec2 slope = vec2(cloth(p + vec2(3., 0.)).b - cloth(p - vec2(3., 0.)).b, cloth(p + vec2(0., 3.)).b - cloth(p - vec2(0., 3.)).b);
  vec3 raw = texture2D(Photo, v).rgb, near = texture2D(Soft, v + slope * .05).rgb, far = texture2D(Far, v + slope * .08).rgb;
  // 放小字的地方：纱上把褶压平，照片上把亮处收住
  float w = 0.;
  for (int i = 0; i < ${WORDS}; i++) {
    vec2 d = max(abs(p - W[i].xy) - W[i].zw, 0.);
    w = max(w, (1. - smoothstep(0., feather, length(d))) * step(1., W[i].z));
  }
  w = max(w, quiet);
  float r = mix(k.r, .35, w * .9), thick = mix(k.b, .35, w * .9), deep = smoothstep(.62, 1., k.a);
  vec3 under = mix(near, far, clamp(.25 + thick * 1.3, 0., 1.));
  under = mix(vec3(dot(under, vec3(.2126, .7152, .0722))), under, mix(1.2, .8, quiet));
  // 纱散开的光：白的，染上底下照片大面积的颜色；照片很暗的地方不染，免得发脏
  float fl = dot(far, vec3(.2126, .7152, .0722));
  vec3 light = mix(vec3(1.), clamp(far / max(fl, .04), .6, 1.5), mix(.35, .13, quiet) * smoothstep(.015, .11, fl));
  vec3 c;
  if (dark < .5) {
    float full = mix(wash, 1.12, quiet), lift = mix(lit, .88, quiet); // 盖满整页时更白，上面要排正文
    c = mix(under * 1.15, light * (lift + (1. - lift) * .9 * r), min(full * (.72 + .5 * r), 1.));
    c = mix(c, vec3(1.), fold * pow(r, 2.6));
  } else {
    c = mix(under * .5, paper * light, wash * (1.02 - .3 * r));
    c += light * (.05 + .5 * fold * pow(r, 2.2));
  }
  if (w > 0. && floorL >= 0.) {
    float l = lum(c);
    if (dark < .5) c = mix(c, vec3(1.), w * clamp((floorL - l) / max(1. - l, .01) * 1.5, 0., 1.));
    else c *= 1. - w * clamp((l - floorL) / max(l, .01), 0., 1.) * .62;
  }
  // 大字：纱外是光，隔着纱是影子。薄的地方清楚，厚的地方化开、变淡，褶从笔画前面掠过去
  vec2 g = v + vec2(0., slip / R.y); // 滚走的字影
  float here = step(g.y, 1.), sharp = texture2D(Sharp, g).a * here, soft = texture2D(Blur, g + slope * .03).a * here;
  float shade = mix(sharp, soft, clamp((thick - .22) * 1.8 + deep * .5, 0., 1.));
  shade *= (1. - quiet) * (1. - smoothstep(.45, .95, r) * .7) * (1. - .3 * deep) * (dark < .5 ? 1. : .62);
  c = mix(c, ink, shade);
  vec3 o = raw;
  if (w > 0. && ceilL >= 0.) { float l = lum(o); o *= 1. - w * clamp((l - ceilL) / max(l, .01), 0., 1.) * .62; }
  o = mix(o, bare, sharp * (1. - quiet));
  // 纱边：里面一道亮线，外面一点影子
  o *= 1. - .3 * cloth(p + vec2(-4., -6.)).g * (1. - k.g);
  float rim = k.g * (1. - cloth(p + vec2(2.2, 1.2)).g + 1. - cloth(p - vec2(2.2, 1.2)).g);
  c = mix(c, vec3(1.), clamp(rim, 0., 1.) * (dark < .5 ? .55 : .3));
  gl_FragColor = vec4(mix(o, c, k.g), 1.);
}`;

  const sheet = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };

  /** 三遍方框模糊，近似高斯。边外按边上的颜色接着算，四周不发暗。不用 ctx.filter，Safari 没有。 */
  function soften(d, w, h, radius) {
    let a = Float32Array.from(d), b = new Float32Array(d.length);
    const r = Math.max(1, Math.round(radius * 0.94)), n = 2 * r + 1;
    const pass = (src, dst, len, lines, along, across) => {
      for (let l = 0; l < lines; l++) {
        for (let k = 0; k < 4; k++) {
          const o = l * across + k, at = (i) => src[o + (i < 0 ? 0 : i >= len ? len - 1 : i) * along];
          let sum = 0;
          for (let i = -r; i <= r; i++) sum += at(i);
          for (let i = 0; i < len; i++) {
            dst[o + i * along] = sum / n;
            sum += at(i + r + 1) - at(i - r);
          }
        }
      }
    };
    for (let t = 0; t < 3; t++) {
      pass(a, b, w, h, 4, w * 4);
      pass(b, a, h, w, w * 4, 4);
    }
    return a;
  }
  /** 缩到 1/q 再模糊，返回小画布；放大时由显卡补平。 */
  function blurred(source, radius, q) {
    const c = sheet(source.width / q, source.height / q), x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high';
    x.drawImage(source, 0, 0, c.width, c.height);
    const image = x.getImageData(0, 0, c.width, c.height);
    image.data.set(soften(image.data, c.width, c.height, radius / q));
    x.putImageData(image, 0, 0);
    return c;
  }

  /** 一张纱 → 四个通道：褶、轮廓、厚薄（褶的低频）、离边多远。 */
  function weave(image) {
    const c = sheet(image.naturalWidth || image.width, image.naturalHeight || image.height), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(image, 0, 0);
    const full = x.getImageData(0, 0, c.width, c.height), d = full.data;
    const q = Math.max(1, Math.round(Math.max(c.width, c.height) / 300)), w = Math.ceil(c.width / q), h = Math.ceil(c.height / q);
    const small = new Float32Array(w * h * 4);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const s = (Math.min(j * q, c.height - 1) * c.width + Math.min(i * q, c.width - 1)) * 4, m = d[s + 3];
        small.set([(d[s] * m) / 255, m, m, m], (j * w + i) * 4);
      }
    }
    const thin = soften(small, w, h, 5), wide = soften(small, w, h, 34);
    // 小图按双线性放回原尺寸
    const read = (a, k, X, Y) => {
      const i = Math.min(X, w - 1.001), j = Math.min(Y, h - 1.001), i0 = i | 0, j0 = j | 0, u = i - i0, s = j - j0, o = (j0 * w + i0) * 4 + k;
      return (a[o] * (1 - u) + a[o + 4] * u) * (1 - s) + (a[o + w * 4] * (1 - u) + a[o + w * 4 + 4] * u) * s;
    };
    for (let j = 0, o = 0; j < c.height; j++) {
      for (let i = 0; i < c.width; i++, o += 4) {
        const m = d[o + 3], X = i / q, Y = j / q;
        d[o] = (d[o] * m) / 255;
        d[o + 1] = m;
        d[o + 2] = (read(thin, 0, X, Y) / Math.max(read(thin, 1, X, Y), 13)) * m;
        d[o + 3] = read(wide, 1, X, Y);
      }
    }
    return full;
  }

  /** 照片铺满画面：放大 zoom 倍，对着 pos 那一处。 */
  function cover(image, w, h, zoom, pos) {
    const c = sheet(w, h), x = c.getContext('2d'), iw = image.naturalWidth || image.width, ih = image.naturalHeight || image.height;
    const k = Math.max(w / iw, h / ih) * zoom;
    x.imageSmoothingQuality = 'high';
    x.drawImage(image, (w - iw * k) * pos[0], (h - ih * k) * pos[1], iw * k, ih * k);
    return c;
  }

  const fontOf = (g) => `${g.weight || 700} ${g.size}px ${g.family || '"Noto Serif SC", serif'}`;
  function letter(w, h, D, g) {
    const c = sheet(w * D, h * D), x = c.getContext('2d');
    if (!g) return c;
    const pick = (k, v) => (g[k] == null ? v : g[k]);
    x.scale(D, D);
    x.translate(g.x, g.y);
    x.transform(1, pick('rise', -0.09), pick('lean', -0.13), 1, 0, 0);
    x.scale(pick('narrow', 0.92), pick('tall', 1.1));
    x.font = fontOf(g);
    x.textBaseline = 'alphabetic';
    x.fillText(g.text, 0, 0);
    return c;
  }

  // 颜色名、rgb()、#rrggbb 都交给浏览器认；半透明的只取颜色
  function parse(text, fallback) {
    const x = parse.pen || (parse.pen = sheet(1, 1).getContext('2d', { willReadFrequently: true }));
    x.fillStyle = fallback;
    if (text && text.trim()) x.fillStyle = text.trim();
    x.fillRect(0, 0, 1, 1);
    return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }
  /** WCAG 相对亮度，0 到 1。 */
  function luminance(rgb) {
    const [r, g, b] = rgb.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function shader(canvas) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true });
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
    const a = gl.getAttribLocation(program, 'a'), at = {}, u = (n) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(program, n)));
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const names = ['Photo', 'Soft', 'Far', 'Plate', 'Sharp', 'Blur'];
    names.forEach((n, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
      gl.uniform1i(u(n), i);
    });
    return {
      load(name, source) {
        gl.activeTexture(gl.TEXTURE0 + names.indexOf(name));
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      },
      draw(f) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(u('R'), f.width, f.height);
        gl.uniform4fv(u('box'), f.box);
        gl.uniform1f(u('feather'), Math.max(70, Math.min(f.width, f.height) * 0.19));
        const w = new Float32Array(WORDS * 4);
        f.words.slice(0, WORDS).forEach((r, i) => w.set([r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2], i * 4));
        gl.uniform4fv(u('W'), w);
        for (const k of ['quiet', 'slip', 'stir', 't', 'wash', 'fold', 'lit', 'floorL', 'ceilL']) gl.uniform1f(u(k), f[k]);
        gl.uniform1f(u('flip'), f.flip ? 1 : 0);
        gl.uniform1f(u('dark'), f.dark ? 1 : 0);
        for (const k of ['ink', 'paper', 'bare']) gl.uniform3fv(u(k), f[k].map((v) => v / 255));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  }

  /** 没有 WebGL 时用二维画布叠：少了折光和飘动，照片、纱、跨过纱边的字都在。 */
  function flat(canvas) {
    const x = canvas.getContext('2d'), got = {};
    const tinted = (mask, rgb) => {
      const c = sheet(mask.width, mask.height), p = c.getContext('2d');
      p.drawImage(mask, 0, 0);
      p.globalCompositeOperation = 'source-in';
      p.fillStyle = `rgb(${rgb.join(', ')})`;
      p.fillRect(0, 0, c.width, c.height);
      return c;
    };
    return {
      load(name, source) {
        if (name === 'Plate') {
          // 褶画成半透明的白，轮廓单独一张
          const pair = [0, 1].map(() => new ImageData(source.width, source.height));
          for (let i = 0; i < source.data.length; i += 4) {
            pair[0].data.set([255, 255, 255, 255 * Math.pow(source.data[i] / 255, 1.6)], i);
            pair[1].data[i + 3] = source.data[i + 1];
          }
          [got.fold, got.edge] = pair.map((p) => { const c = sheet(p.width, p.height); c.getContext('2d').putImageData(p, 0, 0); return c; });
        } else got[name] = source;
      },
      draw(f) {
        const w = canvas.width, h = canvas.height, D = w / f.width, c = sheet(w, h), p = c.getContext('2d');
        const hang = (ctx, image) => {
          ctx.save();
          const [bx, by, bw, bh] = f.box.map((v) => v * D);
          if (f.flip) { ctx.translate(bx * 2 + bw, 0); ctx.scale(-1, 1); }
          ctx.drawImage(image, bx, by, bw, bh);
          ctx.restore();
        };
        const spots = (ctx, rgb, alpha) => {
          for (const r of f.words) {
            ctx.save();
            ctx.shadowColor = `rgba(${rgb}, ${alpha})`;
            ctx.shadowBlur = 200 * D;
            ctx.shadowOffsetX = w * 2;
            ctx.fillStyle = '#000';
            ctx.fillRect((r.x - 24) * D - w * 2, (r.y - 24) * D, (r.w + 48) * D, (r.h + 48) * D);
            ctx.restore();
          }
        };
        p.drawImage(got.Far, 0, 0, w, h);
        p.fillStyle = f.dark ? `rgba(${f.paper.join(', ')}, ${f.wash})` : `rgba(255, 255, 255, ${f.wash * 0.72})`;
        p.fillRect(0, 0, w, h);
        p.globalAlpha = f.dark ? f.fold * 0.3 : f.fold;
        hang(p, got.fold);
        p.globalAlpha = 1;
        spots(p, f.dark ? f.paper.join(', ') : '255, 255, 255', 0.45);
        for (const name of ['Blur', 'Sharp']) {
          p.globalAlpha = (f.dark ? 0.35 : 0.55) * (1 - f.quiet);
          p.drawImage(tinted(got[name], f.ink), 0, -f.slip * D, w, h);
        }
        p.globalAlpha = 1;
        p.globalCompositeOperation = 'destination-in';
        hang(p, got.edge);
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.drawImage(got.Photo, 0, 0, w, h);
        spots(x, '8, 10, 11', 0.6);
        x.globalAlpha = 1 - f.quiet;
        x.drawImage(tinted(got.Sharp, f.bare), 0, -f.slip * D, w, h);
        x.globalAlpha = 1;
        x.drawImage(c, 0, 0);
      },
    };
  }

  async function mount(host, opts) {
    const o = Object.assign({ wash: 0.74, fold: 0.55, lit: 0.8, webgl: true, sway: true, words: '', dpr: 2 }, opts);
    const [photo, plate] = [o.photo, o.plate].map((t) => (typeof t === 'string' ? document.querySelector(t) : t));
    await Promise.all([photo.decode(), plate.decode()]);
    const calm = root.matchMedia('(prefers-reduced-motion: reduce)');
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:0';
    host.prepend(canvas);
    let pen = o.webgl ? shader(canvas) : null;
    const woven = !!pen;
    if (!pen) pen = flat(canvas);
    const cloth = weave(plate);
    pen.load('Plate', cloth);
    let W, H, D, k = 0, look, now, words, energy = 0, clock = 0, last = 0, frame = 0, seen = true, was = '', wrote = '';

    function colours() {
      const css = getComputedStyle(host), take = (n, f) => parse(css.getPropertyValue('--color-' + n), f);
      const ink = take('ink', '#111112'), paper = take('paper', '#e6e9ea'), dark = luminance(paper) < luminance(ink);
      look = {
        ink, paper, dark, bare: take('on-photo', '#f7f7f5'),
        floorL: luminance(take('veil-floor', dark ? '#4a4f52' : '#a9adae')), ceilL: luminance(take('photo-ceiling', '#5f6365')),
      };
    }
    const rectOf = (target) => {
      const a = host.getBoundingClientRect(), r = (typeof target === 'string' ? document.querySelector(target) : target).getBoundingClientRect();
      return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height };
    };
    const pose = () => Object.assign({ box: [0, 0, W, H], flip: false, quiet: 0, slip: 0, zoom: 1, pos: [0.5, 0.5] }, o.scene({ width: W, height: H, k, rect: rectOf }));
    async function layout() {
      const size = host.getBoundingClientRect();
      W = Math.round(size.width);
      H = Math.round(size.height);
      D = Math.min(root.devicePixelRatio || 1, o.dpr);
      now = pose();
      if (now.glyph && document.fonts) await document.fonts.load(fontOf(now.glyph), now.glyph.text).catch(() => {});
      canvas.width = W * D;
      canvas.height = H * D;
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      const unit = (W / 1080) * (W > H ? 0.7 : 1) * D, key = JSON.stringify([W, H, D, now.zoom, now.pos]), text = JSON.stringify([W, H, D, now.glyph]);
      if (key !== was) {
        const full = cover(photo, W * D, H * D, now.zoom, now.pos);
        pen.load('Photo', full);
        pen.load('Soft', blurred(full, Math.max(14 * unit, 6), 4));
        pen.load('Far', blurred(full, Math.max(70 * unit, 30), 16));
        was = key;
      }
      if (text !== wrote) {
        const sharp = letter(W, H, D, now.glyph);
        pen.load('Sharp', sharp);
        pen.load('Blur', blurred(sharp, Math.max(16 * unit, 5), 4));
        wrote = text;
      }
      measure();
    }
    function measure() {
      words = o.words ? [...document.querySelectorAll(o.words)].filter((e) => e.getClientRects().length).map(rectOf).filter((r) => r.x < W && r.y < H && r.x + r.w > 0 && r.y + r.h > 0) : [];
    }
    function render() {
      pen.draw(Object.assign({ width: W, height: H, box: now.box, flip: now.flip, quiet: now.quiet, slip: now.slip, words, stir: calm.matches ? 0 : energy, t: clock, wash: o.wash, fold: o.fold, lit: o.lit }, look));
    }
    const active = () => woven && o.sway && seen && !document.hidden && !calm.matches && energy > 0.004;
    function tick(time) {
      frame = 0;
      if (last && time - last < 15) { frame = root.requestAnimationFrame(tick); return; }
      step(Math.min(0.05, last ? (time - last) / 1000 : 0.016));
      last = time;
      if (active()) frame = root.requestAnimationFrame(tick);
      else { last = 0; energy = 0; render(); }
    }
    const wake = () => { if (!frame && active()) frame = root.requestAnimationFrame(tick); };
    /** 往前走 dt 秒并重画。录视频、截图时可以自己一步一步调。 */
    function step(dt) {
      clock += dt;
      energy *= Math.exp(-dt / 0.9); // 约四秒静下来
      render();
    }
    const api = {
      woven, step, wake,
      get k() { return k; },
      /** 把 scene 的 k 换成新值再画。只重算纱挂在哪，照片和字不重画。 */
      pull(value) {
        if (value === k) return;
        k = value;
        const to = pose();
        now = Object.assign({}, now, { box: to.box, flip: to.flip, quiet: to.quiet, slip: to.slip });
        measure();
        api.stir(0.25);
        render();
      },
      /** 一块字有多少压在纱上，0 到 1。纱拉开、落回以后，用它决定字是墨色还是白色。 */
      covers(target) {
        const r = rectOf(target), n = 6;
        let sum = 0;
        for (let i = 0; i < n * n; i++) {
          let u = (r.x + (r.w * ((i % n) + 0.5)) / n - now.box[0]) / now.box[2], v = (r.y + (r.h * (((i / n) | 0) + 0.5)) / n - now.box[1]) / now.box[3];
          if (now.flip) u = 1 - u;
          const at = (t, size) => Math.floor(Math.min(0.998, Math.max(0.002, t)) * size);
          sum += cloth.data[(at(v, cloth.height) * cloth.width + at(u, cloth.width)) * 4 + 1] / 255;
        }
        return sum / (n * n);
      },
      /** 碰一下纱：amount 是力气，1 最大。 */
      stir(amount) {
        energy = Math.min(1, Math.max(energy, amount == null ? 1 : amount));
        wake();
      },
      async redraw() { colours(); await layout(); render(); },
      destroy() {
        root.cancelAnimationFrame(frame);
        for (const f of undo) f();
        canvas.remove();
        delete host.dataset.veil;
      },
    };
    const undo = [], on = (target, type, f, how) => { target.addEventListener(type, f, how); undo.push(() => target.removeEventListener(type, f, how)); };
    await api.redraw();
    host.dataset.veil = 'ready';
    let size = W + 'x' + H;
    const sized = new ResizeObserver(() => {
      const r = host.getBoundingClientRect(), s = Math.round(r.width) + 'x' + Math.round(r.height);
      if (s !== size) { size = s; api.redraw(); }
    });
    sized.observe(host);
    const inView = new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; wake(); });
    inView.observe(host);
    const themed = new MutationObserver(() => { colours(); render(); });
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
    undo.push(() => sized.disconnect(), () => inView.disconnect(), () => themed.disconnect());
    on(root.matchMedia('(prefers-color-scheme: dark)'), 'change', () => { colours(); render(); });
    on(calm, 'change', () => { energy = 0; render(); });
    on(document, 'visibilitychange', wake);
    on(canvas, 'webglcontextlost', (e) => { e.preventDefault(); pen = { load() {}, draw() {} }; });
    on(canvas, 'webglcontextrestored', () => { pen = shader(canvas) || pen; was = wrote = ''; pen.load('Plate', cloth); api.redraw(); });
    if (o.sway && root.matchMedia('(hover: hover)').matches) on(host, 'pointermove', () => api.stir(0.35), { passive: true });
    return api;
  }

  root.MusekitVeil = { WORDS, weave, soften, luminance, mount };
})(typeof window === 'undefined' ? globalThis : window);
