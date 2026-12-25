/*
 * Musekit 光场模块：整页只有一束光，它停在现在该看的那一处。往下滚，光走到下一处；选了哪一项、
 * 填到哪一格，光移到哪；光照到哪，哪里先看见。一条发丝线先到，光跟上。
 *
 * 用法：把本文件复制进作品目录，用带 src="light.js" 的 script 标签引入（经典脚本，file:// 下也能
 * 运行），得到全局对象 MusekitLight。没有依赖，不访问网络。单文件交付时，可以把本文件全文原样
 * 放进页面的一个 script 标签里；文件里没有会提前结束标签的字样。
 *
 * 光落在两种面上，各自会插进一张装饰用的画布（读屏看不到，不接鼠标）：
 *   <section data-light-wall>…</section>                 墙：混凝土纹理，照亮的、影子里的两种颜色
 *   <figure data-light-photo data-floor=".85">           照片：data-floor 是地面线在图高的几成
 *     <img data-shade src="…"> <img data-sun src="…">    没有直射光的一张、有光的一张；
 *   </figure>                                            只有前一张时，由模块自己把光打上去
 *
 * 光停的地方写在内容上：
 *   <div data-light="arch" data-light-pad="20 28 0">     形状：circle、arch、beam（两头圆）、box
 *   <ul data-light-group><li data-light="beam">…         一组里只停一处，换哪一处用 to()；写成
 *                                                        data-light-group="scroll" 时，照着的滚出窗口就换最近的
 *   <div data-light-track>…                              高出窗口的一段，里面几处按滚动依次停
 *   data-light-round="60"                               两头圆的光，圆角最多多大
 *   data-light-line="#arc"                               停在这里时，发丝线照另一个元素画；它的形状写
 *                                                        data-light-shape="circle"，自己不是停的地方
 *   data-light-leaf=".5"                                 树影从上往下占光的几成，0 是没有
 *
 *   const light = await MusekitLight.mount({ wall: '#tex', leaf: '#leaf' });
 *   light.to(el);        // 选了这一项、焦点到了这一格：光移过去
 *   light.hint(el);      // 只移发丝线，预告下一处（悬停、下一步）；hint(null) 收回
 *   light.go(el);        // 滚到这一处
 *   el 被照到时带上 data-lit，并收到一个会冒泡的 light 事件：页面用它展开内容
 *
 * 颜色取自页面的 --color-sunlit、--color-shade-near、--color-shade、--color-beam。只有一张照片时另取
 * --color-photo-ambient（没照到的地方乘什么颜色）、--color-photo-sun（光的颜色）、--light-gain（多强）。
 * 树影多深是 --light-leaf，发丝线离光的边多远是 --light-gap。深色外观里光从右上照进来，那一头更亮，
 * 亮多少是 --light-bloom；字排得密的界面设成 0，光是匀的，小字才读得清。
 *
 * 要求减少动态时光不走，直接停到那一处；树影不晃。没有 WebGL2 或者图片读不出像素时不画画布，
 * html 上写 data-light-mode="flat"，data-lit 照给，页面用 CSS 把照到的那一处提亮。
 * file:// 打开的页面里外链的图片读不出像素：照片转成 data URL 引入，或者经本地服务器打开。
 */
(function (root) {
  'use strict';

  const VERTEX = `#version 300 es
in vec2 a; out vec2 v; void main() { v = vec2(a.x * .5 + .5, .5 - a.y * .5); gl_Position = vec4(a, 0., 1.); }`;
  const FRAGMENT = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D A, B, Leaf;     // 墙的纹理或影子里的照片；有光的照片；树影
uniform vec2 R, O;                // 面有多大；左上角在窗口哪里，CSS 像素
uniform vec4 L, G, crop;          // 光、线：中心和半宽半高；照片裁哪一块
uniform vec2 Lr, Gr;              // 光、线：上面的圆角、下面的圆角
uniform float photo, hasB, page, tile, floorY, soft, power, trace, leaf, leafEnd, leafW, leafX, reach, t, stir, gain, thin, bloom;
uniform vec3 sunlit, near, far, beam, ambient, sun;
float box(vec2 p, vec4 b, vec2 r) {
  p -= b.xy;
  float k = min(p.y < 0. ? r.x : r.y, min(b.z, b.w));
  vec2 q = abs(p) - b.zw + k;
  return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - k;
}
// 离光来的那边多远：近的一头边是利的，远的一头化开一点
float away(vec2 p) { return clamp(dot((p - L.xy) / max(L.z, L.w), normalize(vec2(-.6, .8))) * .5 + .5, 0., 1.); }
float inside(vec2 p, float s) { s *= 1. + 2.6 * away(p) * away(p); return power * (1. - smoothstep(-s, s, box(p, L, Lr))); }
// 树影：从光的右上角探进来，越往下越淡
float twig(vec2 p) {
  if (leaf <= 0. || leafEnd <= 0.) return 1.;
  vec2 u = (p - vec2(leafX + leafW * .04 - leafW, L.y - L.w - leafW * .03)) / vec2(leafW, leafW * .558);
  u.x += stir * (sin(t * 1.3 + u.y * 3.2) * .012 + sin(t * 2.3 + u.x * 5.) * .004) * (1.2 - u.x);
  u.y += stir * sin(t * 1.7 + u.x * 4.) * .006;
  float down = (p.y - L.y + L.w) / max(2. * L.w, 1.);
  return mix(1., texture(Leaf, clamp(u, .001, .999)).r, leaf * (1. - smoothstep(leafEnd * .55, leafEnd, down)) * step(0., u.x));
}
void main() {
  vec2 p = O + v * R;
  float d = box(p, L, Lr);
  vec3 c;
  if (photo < .5) {
    vec3 tex = texture(A, vec2(p.x, v.y * R.y + page) / vec2(tile, tile * .5625)).rgb;
    vec3 lit = sunlit * tex * (1. - .15 * away(p)) * twig(p);
    // 暗处的光：从右上照进来，那一头最亮，往左下慢慢落回 sunlit；光的一头伸出窗口时，亮处在窗口外面
    float small = min(L.z, L.w), wide = small + 30.;
    vec2 from = p - vec2(L.x + L.z > leafX + 1. ? leafX + 56. + .6 * small : L.x + L.z - .16 * small, L.y - L.w + .16 * small);
    lit = mix(lit, beam * tex, bloom * exp(-dot(from, from) / (wide * wide)));
    vec3 shade = mix(near, far, smoothstep(0., reach, max(d, 0.))) * tex;
    c = mix(shade, lit, inside(p, soft));
  } else {
    vec3 s = texture(A, crop.xy + v * crop.zw).rgb, lit;
    vec2 q = p;
    float under = p.y - floorY, gleam = 0.;
    if (under > 0.) {   // 光从墙上折到地上：压扁一些；地面再映出墙上那块光
      q = vec2(p.x - under * .3, floorY + under * 2.4);
      gleam = power * (1. - smoothstep(-70., 70., box(vec2(p.x, floorY - under), L, Lr))) * exp(-under / 130.);
    }
    vec3 dim = s * ambient * (1. + .22 * power * exp(-max(d, 0.) / 260.) + .8 * gleam);
    if (hasB > .5) lit = texture(B, crop.xy + v * crop.zw).rgb;
    else {
      vec3 e = pow(s, vec3(2.2)) * gain;
      lit = pow(e / (1. + e * .32), vec3(1. / 2.2)) * sun * twig(q);
    }
    c = mix(dim, lit, inside(q, soft));
  }
  float g = abs(box(p, G, Gr));
  // 照片里拱形的线立在地面上，不往下穿过地板和人
  float stand = photo > .5 && Gr.y < 1. ? 1. - smoothstep(floorY - 1., floorY + 1., p.y) : 1.;
  // 线先走一步去圈下一处时，从光的背后绕过去，不压光里的字
  stand *= smoothstep(0., 1.5, d);
  c = mix(c, beam, trace * stand * (1. - smoothstep(thin * .5 - .35, thin * .5 + .55, g)));
  o = vec4(c, 1.);
}`;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const S = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const KEYS = ['x', 'y', 'w', 'h', 'top', 'foot'];
  /** 两个形状之间：直着走像在搬箱子，中心走一段弧。 */
  function between(a, b, t) {
    const o = {};
    for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t;
    const dx = b.x - a.x, dy = b.y - a.y, bow = Math.sin(Math.PI * t) * 0.07;
    o.x += dy * bow;
    o.y -= Math.abs(dx) * bow;
    return o;
  }
  /** 元素的位置加形状 → 光的中心、半宽、半高、上下圆角，窗口里的 CSS 像素。 */
  function shape(rect, kind, pad, round) {
    const [t, r, b, l] = pad, x0 = rect.left - l, x1 = rect.right + r, y0 = rect.top - t, y1 = rect.bottom + b;
    const o = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2, h: (y1 - y0) / 2, top: 0, foot: 0 };
    if (kind === 'circle') o.w = o.h = o.top = o.foot = Math.max(o.w, o.h);
    else if (kind === 'arch') o.top = Math.min(o.w, 2 * o.h);
    else if (kind === 'beam') o.top = o.foot = Math.min(o.w, o.h, round || Infinity);
    return o;
  }
  const pads = (text) => { const n = String(text || '0').trim().split(/\s+/).map(Number), [t, r = t, b = t, l = r] = n; return [t, r, b, l]; };
  /**
   * 滚到 y 时光该在第几处、线该在第几处，都是整数：滚动只决定照哪一处，走过去由时间推动，
   * 所以停下来的时候光和线一定在某一处，不会僵在半路上压着字。wide 是比窗口高的那几处前后各多占多少。
   */
  function progress(at, y, down, wide) {
    const n = at.length, half = (i) => (wide && wide[i]) || 0;
    if (!n) return { light: 0, line: 0 };
    let i = 0;
    while (i < n - 1 && y >= at[i + 1] - half(i + 1)) i++;
    if (i === n - 1) return { light: i, line: i };
    const from = at[i] + half(i), x = (y - from) / Math.max(1, at[i + 1] - half(i + 1) - from);
    return { light: i + (x > 0.5 ? 1 : 0), line: i + (x > (down ? 0.25 : 0.75) ? 1 : 0) };   // 往哪边滚，线都先到
  }

  const pen2d = () => pen2d.x || (pen2d.x = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }));
  function colour(text, fallback) {
    const x = pen2d();
    x.fillStyle = fallback;
    if (text && text.trim()) x.fillStyle = text.trim();
    x.fillRect(0, 0, 1, 1);
    return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255);
  }

  function shader(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn('光场：着色器没有编译成功，改用没有纹理的光', gl.getProgramInfoLog(program)); return null; }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, 'a'), at = {}, u = (n) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(program, n)));
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const names = ['A', 'B', 'Leaf'];
    names.forEach((n, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
      gl.uniform1i(u(n), i);
    });
    return {
      load(name, source) {
        gl.activeTexture(gl.TEXTURE0 + names.indexOf(name));
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.generateMipmap(gl.TEXTURE_2D);
        for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
      },
      draw(f) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        for (const k in f) {
          const n = f[k];
          if (typeof n === 'number') gl.uniform1f(u(k), n);
          else gl['uniform' + n.length + 'fv'](u(k), n);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  }

  const settledImage = (img) => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise((ok) => { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', ok, { once: true }); }));

  async function mount(opts) {
    const o = Object.assign({ manual: false, root: document.body, wall: null, leaf: null, open: true, webgl: true, dpr: 1.5, tile: 1600 }, opts);
    const find = (t) => (typeof t === 'string' ? document.querySelector(t) : t), html = document.documentElement;
    const calm = root.matchMedia('(prefers-reduced-motion: reduce)');
    const undo = [], on = (target, type, f, how) => { target.addEventListener(type, f, how); undo.push(() => target.removeEventListener(type, f, how)); };

    /* ---------- 光停的地方 ---------- */
    let stops = [];
    function collect() {
      const was = new Map(stops.map((s) => [s.box, s])), out = [];
      for (const el of o.root.querySelectorAll('[data-light]')) {
        const box = el.closest('[data-light-group]') || el;
        if (out.some((s) => s.box === box) || !el.getClientRects().length) continue;   // 这个宽度下没画出来的不停
        const s = was.get(box) || { box, el, from: null, k: 1, ms: 700, y: -1e4 }, track = el.closest('[data-light-track]');
        s.track = track && getComputedStyle(track.firstElementChild).position === 'sticky' ? track : null;   // 不停住的时候，一处一处按位置停
        out.push(s);
      }
      stops = out;
    }
    const kindOf = (el, s) => (s && s.as && s.el === el ? s.as : el.dataset.light || el.dataset.lightShape || 'box');
    const shapeOf = (el, s) => shape(el.getBoundingClientRect(), kindOf(el, s), pads(el.dataset.lightPad), Number(el.dataset.lightRound));
    /** 一处的光现在的样子：组里正在换的话，在旧的和新的中间。 */
    function lightOf(s) {
      const to = shapeOf(s.el, s);
      if (s.k >= 1 || !s.from) return to;
      const a = s.from.el ? shapeOf(s.from.el) : (() => { const r = s.box.getBoundingClientRect(), f = Object.assign({}, s.from.at); f.x += r.left; f.y += r.top; return f; })();
      return between(a, to, S(0, 1, s.k));
    }
    let at = [], wide = [];
    function survey() {
      const vh = root.innerHeight, y = root.scrollY, end = html.scrollHeight - vh;
      const tracks = new Map();
      for (const s of stops) if (s.track) tracks.set(s.track, (tracks.get(s.track) || []).concat(s));
      wide = [];
      at = stops.map((s) => {
        if (s.track) {
          const r = s.track.getBoundingClientRect(), list = tracks.get(s.track);
          return r.top + y + Math.max(0, r.height - vh) * ((list.indexOf(s) + 0.5) / list.length);
        }
        const r = s.box.getBoundingClientRect(), want = Number(s.box.dataset.lightAt || 0.5);
        wide[stops.indexOf(s)] = Math.max(0, r.height - 0.6 * vh) / 2;   // 比窗口高的一组：整段滚完都算它的
        return clamp(r.top + y + r.height / 2 - vh * want, 0, end);
      });
      for (let i = 1; i < at.length; i++) at[i] = Math.max(at[i], at[i - 1] + 1);
    }

    /* ---------- 光落在的面 ---------- */
    const wallImage = find(o.wall), leafImage = find(o.leaf), faces = [];
    let flat = !o.webgl, gap = 14;
    async function face(el) {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:0';
      const pen = shader(canvas);
      if (!pen) throw new Error('没有 WebGL2');
      const f = { el, canvas, pen, photo: el.hasAttribute('data-light-photo'), seen: true, look: null, crop: [0, 0, 1, 1] };
      if (leafImage) { await settledImage(leafImage); pen.load('Leaf', leafImage); }
      if (f.photo) {
        f.shade = el.querySelector('img[data-shade]');
        f.sun = el.querySelector('img[data-sun]');
        const put = async (name, img) => { if (!img) return; await settledImage(img); pen.load(name, img); };
        await Promise.all([put('A', f.shade), put('B', f.sun)]);
        for (const [n, img] of [['A', f.shade], ['B', f.sun]]) if (img) on(img, 'load', () => { pen.load(n, img); wake(); });
      } else if (wallImage) { await settledImage(wallImage); pen.load('A', wallImage); }
      el.prepend(canvas);
      el.dataset.lightReady = '';
      faces.push(f);
    }
    function paints() {
      gap = parseFloat(getComputedStyle(html).getPropertyValue('--light-gap')) || 14;
      for (const f of faces) {
        const css = getComputedStyle(f.el), c = (n, d) => colour(css.getPropertyValue(n), d), v = (n, d) => { const x = parseFloat(css.getPropertyValue(n)); return Number.isNaN(x) ? d : x; };
        f.look = {
          sunlit: c('--color-sunlit', '#faf9f6'), near: c('--color-shade-near', '#d9dee2'), far: c('--color-shade', '#c2c9cf'), beam: c('--color-beam', '#ffffff'),
          ambient: f.sun ? [1, 1, 1] : c('--color-photo-ambient', '#ffffff'), sun: c('--color-photo-sun', '#fffdf6'), gain: v('--light-gain', 5.2), leaf: v('--light-leaf', 0.5),
        };
        // 深色外观里照亮的墙并不亮，靠这一头的亮边看出是光，不是一块颜色
        f.look.bloom = v('--light-bloom', f.look.sunlit[0] + f.look.sunlit[1] + f.look.sunlit[2] < 1.5 ? 0.38 : 0);
        f.floor = f.el.dataset.floor ? Number(f.el.dataset.floor) : 9;
        if (f.shade) f.pos = getComputedStyle(f.shade).objectPosition.split(' ').map((p) => parseFloat(p) / 100);
      }
    }

    /* ---------- 走 ---------- */
    const now = { light: 0, line: 0 }, speed = { light: 0, line: 0 }, hinted = { el: null, k: 0, was: null };
    let down = true, lastY = root.scrollY, energy = 0, clock = 0, opened = o.open && !calm.matches ? 0 : 1, frame = 0, last = 0, busy = 0, lit = null, current = 0;
    const along = (p, pick) => {
      const i = Math.min(Math.floor(p), stops.length - 1), t = p - i;
      return t > 0.0005 && i + 1 < stops.length ? between(pick(stops[i]), pick(stops[i + 1]), t) : pick(stops[i]);
    };
    const lineOf = (s) => {
      const own = s.el.dataset.lightLine && document.querySelector(s.el.dataset.lightLine);
      if (own && own.getClientRects().length) return shapeOf(own);
      const b = shapeOf(s.el, s), g = gap;
      return { x: b.x, y: b.y, w: b.w + g, h: b.h + g, top: b.top && b.top + g, foot: b.foot && b.foot + g };
    };
    const vec = (b) => [[b.x, b.y, Math.max(b.w, 0.5), Math.max(b.h, 0.5)], [b.top, b.foot]];
    function mark() {
      current = clamp(Math.round(now.light), 0, stops.length - 1);
      const el = stops[current].el;
      if (el === lit) return;
      if (lit) delete lit.dataset.lit;
      lit = el;
      el.dataset.lit = '';
      el.dispatchEvent(new CustomEvent('light', { bubbles: true }));
      survey();
    }
    /** data-light-group="scroll" 的组比窗口高时：照着的那一个滚出窗口了，换成离窗口中间最近的一个。 */
    function near() {
      const s = stops[clamp(Math.round(now.light), 0, stops.length - 1)], vh = root.innerHeight;
      if (!s || s.k < 1 || s.box.dataset.lightGroup !== 'scroll' || s.el === s.box || Math.abs(root.scrollY - s.y) < 80) return;   // 刚点过、刚走到的那一个，滚开了才换
      const r = s.el.getBoundingClientRect(), seen = Math.min(r.bottom, 0.95 * vh) - Math.max(r.top, 0.1 * vh);
      if (seen > 0.45 * Math.min(r.height, vh)) return;
      const far = (e) => { const q = e.getBoundingClientRect(); return Math.abs(q.top + q.height / 2 - vh / 2); };
      const all = [...s.box.querySelectorAll('[data-light]')].filter((e) => e.getClientRects().length).sort((a, b) => far(a) - far(b));
      if (all.length && all[0] !== s.el) api.to(all[0]);
    }
    function step(dt) {
      const y = root.scrollY;
      if (y !== lastY) { down = y > lastY; lastY = y; }
      const want = progress(at, y, down, wide);
      near();
      clock += dt;
      if (calm.matches) { now.light = now.line = want.light; speed.light = speed.line = 0; opened = 1; energy = 0; for (const s of stops) s.k = 1; hinted.k = hinted.el ? 1 : 0; }
      else {
        for (const k of ['light', 'line']) {
          if (Math.abs(want[k] - now[k]) > 1.6) now[k] = want[k] - Math.sign(want[k] - now[k]) * 1.2;   // 跳得很远时不把中间每一处都照一遍
          // 起步慢、收住也慢，中途换了方向也接得上
          const w = k === 'line' ? 13 : 7.5, x = now[k] - want[k], c = (speed[k] + w * x) * dt, e = Math.exp(-w * dt);
          now[k] = clamp(want[k] + (x + c) * e, 0, stops.length - 1);
          speed[k] = (speed[k] - w * c) * e;
          if (Math.abs(want[k] - now[k]) < 0.002 && Math.abs(speed[k]) < 0.02) { now[k] = want[k]; speed[k] = 0; }
        }
        for (const s of stops) if (s.k < 1) s.k = Math.min(1, s.k + (dt * 1000) / s.ms);
        opened = Math.min(1, opened + dt / 1.7);
        hinted.k += ((hinted.el ? 1 : 0) - hinted.k) * (1 - Math.exp(-dt / 0.09));
        if (hinted.k < 0.002 && !hinted.el) hinted.k = 0;
        const move = Math.abs(want.light - now.light) + (stops.some((s) => s.k < 1) ? 0.4 : 0);
        energy = Math.max(energy * Math.exp(-dt / 1.1), Math.min(1, move * 3));
      }
      mark();
      draw();
      return calm.matches || (want.light === now.light && want.line === now.line && opened === 1 && energy < 0.004 && stops.every((s) => s.k >= 1) && (hinted.k === 0 || hinted.k > 0.998));
    }
    function draw() {
      if (flat || !stops.length) return;
      const light = along(now.light, lightOf), e = S(0, 1, opened), t = now.light % 1, turning = stops[current].k < 1 ? stops[current].k : 0;
      let line = along(now.line, lineOf);
      if (hinted.k > 0 && hinted.was) { const b = shapeOf(hinted.was), g = gap * 0.3; line = between(line, { x: b.x, y: b.y, w: b.w + g, h: b.h + g, top: b.top && b.top + g, foot: b.foot && b.foot + g }, S(0, 1, hinted.k)); }
      if (e < 1) { const k = 0.5 + 0.5 * e; for (const n of ['w', 'h', 'top', 'foot']) light[n] *= k; light.x += (1 - e) * 220; light.y -= (1 - e) * 60; }
      // 在路上时边化开一点，弧边一直认得出；线和树影在路上淡掉，不横着扫过字
      const way = 4 * t * (1 - t), turn = 4 * turning * (1 - turning), p = now.line % 1, k = hinted.k, soft = 1.4 + 9 * way + 7 * turn + 70 * (1 - e);
      const faint = (1 - S(0, 0.5, 4 * p * (1 - p))) * (1 - S(0, 0.5, 4 * k * (1 - k))) * (turning ? S(0, 0.35, turning) : 1);
      const [L, Lr] = vec(light), [G, Gr] = vec(line), end = Number(stops[current].el.dataset.lightLeaf || 0.55);
      const leafEnd = now.leaf = now.leaf == null || calm.matches ? end : now.leaf + (end - now.leaf) * 0.12;
      for (const f of faces) {
        const r = f.el.getBoundingClientRect();
        if (r.bottom < -40 || r.top > root.innerHeight + 40 || r.width < 1 || r.height < 1) continue;
        const D = Math.min(root.devicePixelRatio || 1, o.dpr), w = Math.round(r.width * D), h = Math.round(r.height * D);
        if (f.canvas.width !== w || f.canvas.height !== h) { f.canvas.width = w; f.canvas.height = h; }
        const more = {};
        if (f.photo) {
          const iw = f.shade.naturalWidth, ih = f.shade.naturalHeight, k = Math.max(r.width / iw, r.height / ih), cw = r.width / (iw * k), ch = r.height / (ih * k);
          more.crop = [(1 - cw) * f.pos[0], (1 - ch) * f.pos[1], cw, ch];
          more.floorY = r.top + ((f.floor - more.crop[1]) / ch) * r.height;
        } else more.crop = [0, 0, 1, 1];
        f.pen.draw(Object.assign({
          R: [r.width, r.height], O: [r.left, r.top], L, Lr, G, Gr, soft, power: e, trace: 0.85 * S(0.35, 1, opened) * faint, leafEnd: leafEnd * (1 - Math.max(way, turn)), t: clock, stir: energy, thin: 1.15,
          leafW: clamp(Math.min(light.w, light.h * 2.4) * 1.9, 420, 1100), leafX: Math.min(light.x + light.w, root.innerWidth), reach: clamp(Math.min(light.w, light.h) * 2.4, 260, 900), photo: f.photo ? 1 : 0, hasB: f.sun ? 1 : 0, page: r.top + root.scrollY, tile: o.tile, floorY: 1e6,
        }, f.look, more));
      }
    }
    function tick(time) {
      frame = 0;
      const dt = Math.min(0.1, last ? (time - last) / 1000 : 0.016);
      last = time;
      const still = step(dt);
      if ((still && time > busy) || document.hidden) last = 0;
      else frame = root.requestAnimationFrame(tick);
    }
    const wake = () => { if (!frame && !o.manual) frame = root.requestAnimationFrame(tick); };
    /** 内容正在展开、收起：这段时间里每帧重新量位置。 */
    const follow = (ms) => { busy = Math.max(busy, performance.now() + (ms || 700)); wake(); };

    const api = {
      get flat() { return flat; },
      get stop() { return stops[current] && stops[current].box; },
      to(el, how) {
        el = find(el);
        const s = stops.find((q) => q.box === el || q.box.contains(el));
        if (!s) return;
        const as = how || null;
        if (s.el === el && s.as === as) return;
        const r = s.box.getBoundingClientRect(), a = lightOf(s), b = shape(el.getBoundingClientRect(), as || el.dataset.light || 'box', pads(el.dataset.lightPad));
        if (s.k < 1 || s.as) { a.x -= r.left; a.y -= r.top; s.from = { at: a }; } else s.from = { el: s.el };
        s.el = el;
        s.y = root.scrollY;
        s.as = as;
        s.k = 0;
        s.ms = clamp(420 + Math.hypot(b.x - a.x, b.y - a.y) * 0.55, 480, 950);
        follow(s.ms + 100);
      },
      hint(el) { hinted.el = find(el) || null; if (hinted.el) hinted.was = hinted.el; wake(); },
      go(el) {
        el = find(el);
        const i = stops.findIndex((q) => q.box === el || q.box.contains(el));
        if (i < 0) return;
        survey();
        const s = stops[i], b = (s.track ? s.box : el).getBoundingClientRect(), vh = root.innerHeight;
        // 一处比窗口高，从它的开头看起；组里的一个，滚到它自己
        const top = s.track || (el === s.box && b.height <= 0.8 * vh) ? at[i] : b.top + root.scrollY - (b.height > 0.8 * vh ? 0.12 * vh : (vh - b.height) / 2);
        root.scrollTo({ top: Math.round(clamp(top, 0, html.scrollHeight - vh)), behavior: calm.matches ? 'auto' : 'smooth' });
      },
      follow, wake, step,
      /** 内容增减以后重新认一遍停的地方。 */
      refresh() { collect(); survey(); paints(); mark(); follow(200); },
      destroy() { root.cancelAnimationFrame(frame); for (const f of undo) f(); for (const f of faces) { f.canvas.remove(); delete f.el.dataset.lightReady; } if (lit) delete lit.dataset.lit; delete html.dataset.lightMode; },
    };

    if (!flat) {
      try { for (const el of o.root.querySelectorAll('[data-light-wall], [data-light-photo]')) await face(el); }
      catch (e) { flat = true; for (const f of faces) { f.canvas.remove(); delete f.el.dataset.lightReady; } faces.length = 0; }
    }
    collect();
    survey();
    paints();
    html.dataset.lightMode = flat ? 'flat' : 'drawn';
    const first = progress(at, root.scrollY, true, wide);
    now.light = first.light;
    now.line = first.line;
    if (first.light > 0.5) opened = 1;
    step(0);
    on(root, 'scroll', wake, { passive: true });
    on(root, 'resize', () => { collect(); survey(); paints(); wake(); });
    on(document, 'visibilitychange', wake);
    on(o.root, 'transitionrun', () => follow(700));
    on(calm, 'change', wake);
    on(root.matchMedia('(prefers-color-scheme: dark)'), 'change', () => { paints(); wake(); });
    const grown = new ResizeObserver(() => { survey(); wake(); }), themed = new MutationObserver(() => { paints(); wake(); });
    grown.observe(o.root);
    for (const f of faces) grown.observe(f.el);
    themed.observe(html, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
    undo.push(() => grown.disconnect(), () => themed.disconnect());
    for (const f of faces) {
      // 标签页开多了，浏览器会收回画布：那一面先露出底下的平底或照片，恢复了再接着画
      on(f.canvas, 'webglcontextlost', (e) => { e.preventDefault(); f.pen = { load() {}, draw() {} }; f.canvas.style.visibility = 'hidden'; delete f.el.dataset.lightReady; html.dataset.lightMode = 'flat'; });
      on(f.canvas, 'webglcontextrestored', () => { f.pen = shader(f.canvas) || f.pen; f.canvas.style.visibility = ''; f.el.dataset.lightReady = ''; if (faces.every((q) => 'lightReady' in q.el.dataset)) html.dataset.lightMode = 'drawn'; if (leafImage) f.pen.load('Leaf', leafImage); if (f.photo) { f.pen.load('A', f.shade); if (f.sun) f.pen.load('B', f.sun); } else if (wallImage) f.pen.load('A', wallImage); wake(); });
    }
    if (document.fonts) document.fonts.ready.then(() => { survey(); wake(); });
    wake();
    return api;
  }

  root.MusekitLight = { mount, shape, between, progress, pads };
})(typeof window === 'undefined' ? globalThis : window);
