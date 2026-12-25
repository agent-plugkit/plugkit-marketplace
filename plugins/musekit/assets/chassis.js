/*
 * Musekit 精密机身模块：页面里标了零件的元素，按真实的高低画成一台机器。左上角一束光照出倒角、
 * 凹窗的内壁和落下的影子；键按得下去，旋钮拧得动，指针一格一格走到位；橙色只有一处，交到哪一件，
 * 下一步就动哪一件。
 *
 * 用法：把本文件和 chassis.css 复制进作品目录，用 src="chassis.js" 的 script 标签引入（经典脚本，
 * file:// 下也能运行），得到全局对象 MusekitChassis。没有依赖，不访问网络。单文件交付时，把两个文件
 * 的全文原样放进页面；文件里没有会提前结束标签的字样。
 *
 * 面板：零件装在哪一块面上。每块面里插进一张装饰用的画布（读屏看不到，不接鼠标），跟着这块面滚。
 *   <main data-chassis>…</main>                  一整块金属
 *   <div data-chassis="plate" data-plate="18">   叠在上面的一块板（对话框、菜单），数字是板有多厚
 *   <div data-chassis="well">                    一块凹槽的底，里面的内容自己会滚的时候用
 *   停住不动的（position: sticky、fixed）要自成一块面，不然滚的时候零件会和字错开一点。
 *
 * 零件：写在真的元素上。数都是像素；写在凹窗里面的零件，高低从那扇窗的底算起。
 *   data-part="well"   data-depth="24" data-floor="photo"    凹进去的窗；底是 well（读数，不写就是它）、
 *                                                            tray（面板上装键的槽）、slot（窗里再挖的槽）、
 *                                                            black（滑轨）、dial（表盘）、photo（照片）、metal
 *   data-part="fan"    data-apex="x y" data-r="内 外" data-half="度"   扇形的窗；数按元素的宽 data-w 算
 *   data-part="key"    data-rise="9"                          凸起的键
 *   data-part="tip"    data-tip="28" data-dir="right|down"    一头尖的滑块，尖指着刻度
 *   data-part="knob"   data-turn="度"                         旋钮，0 度朝右
 *   data-part="needle" data-pivot="x y" data-turn="度" data-lift="40"   浮在窗里的指针，绕 pivot 转
 *   data-mat="metal|dark"  零件的材料；data-hot 标出现在是橙色的那一件，整页只有一件
 *   data-bevel、data-socket 倒角多宽、键和机身之间的缝多宽；圆角取元素自己的 border-radius
 *   data-low="3"          选中以后停在多高；data-lift="40" 整件悬空多少（指针、叠起来的零件）
 *   data-base="-25"       从多高算起。零件看着在窗里、在 HTML 里却不是那扇窗的子元素时，用它补上：
 *                         窗深 9、窗里的槽再深 16，落在槽底的块就写 -25
 *   data-body             写在 <main data-chassis> 上：机身露出边和圆角，外面是台面（海报、封面）
 * 键是 button、a、label 或者 role="button" 时，按下去会自己落下去；aria-pressed、aria-selected、
 * aria-current、里面的 input 选中了，或者写了 data-down，就停在低处；停用的键和机身齐平。
 *
 * 窗里的照片：<img data-view="from">、<img data-view="to">，另有 data-mix="0–1" 是走到了哪。从一张变到
 * 另一张时，两张差得少的地方先变，所以像水漫上来，不像整张淡过去。data-view="via" 是中途换上的一张
 * （同一处、没有人）；窗上写 data-water 时交界处带一点浪花。照片用 data URL 引入，或者经服务器打开。
 *
 * 刻字：data-engrave="1"（小字）、data-engrave="2"（大字，笔画两头磨圆）把真的字刻进金属、填上漆；字仍能
 * 选中和朗读。<svg data-ticks> 里的 line 是刻度，刻法相同。刻在表盘上的另写 data-on="floor"。
 *
 *   const chassis = await MusekitChassis.mount();
 *   chassis.hand(el);                              橙色交给这一件，原来那件变回去
 *   const clock = chassis.travel(10.7, { notch: 1/6, seconds: .9, draw(v, arrived) {…} });
 *   clock.to(9.5); clock.set(9.5); clock.value     走过去；直接放在那里（拖的时候）；现在在哪
 *   chassis.set(el, { turn, mix, rise });          直接改一件零件的数，不写回属性
 *   chassis.refresh();                             页面自己换了版面、换了字以后调一次
 *   chassis.settle();                              马上画到最清楚，截图、导出图片之前调
 *   chassis.mode                                   'drawn' 是画布在画，'flat' 是 chassis.css 在画
 *
 * 颜色取自页面的 --color-paper、--color-metal-edge、--color-key、--color-key-hover、--color-key-chosen、
 * --color-key-dark、--color-on-key-dark、--color-accent、--color-on-accent、--color-well、--color-tray、
 * --color-slot、--color-table、--color-ink。
 * 没有 WebGL2、画布被浏览器收回时，html 上写 data-chassis-mode="flat"，零件由 chassis.css 画。
 * 要求减少动态时，走和拧都直接到位。没有人动它，就什么都不画。
 */
(function (root) {
  'use strict';
  const ROWS = 512, NEAR = 32, TEXELS = 6, SIZE = TEXELS * 4;   // 一块面上最多几个零件，一小块画面里最多算几个
  const KIND = { key: 0, well: 1, fan: 2, tip: 3, needle: 4, knob: 5 };
  const FLOOR = { metal: 0, black: 1, photo: 10, dial: 11, well: 12, tray: 14, dark: 13, slot: 15 }, MAT = { metal: 0, dark: 1 };

  const VERTEX = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;
  const FRAGMENT = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
out vec4 o;
uniform vec2 R, org, view, home, eye, jit;   // 这一片多大（设备像素）；它、窗口、这块面在哪（CSS 像素）；眼睛；抖动
uniform float dpr, night, focal; uniform int N, ground, many, ids[32];
uniform sampler2D P, Txt; uniform sampler2DArray Pic; uniform vec4 sheet;
uniform vec3 paperC, edgeC, keyC, overC, lowC, slotC, darkC, accentC, wellC, trayC, tableC, inkC, onDark, onAccent;
uniform vec4 body, bodyK;                    // bodyK：圆角、多厚、倒角、0 没有边 1 放在桌面上 2 叠在页面上
const int KEY = 0, WELL = 1, FAN = 2, TIP = 3, NEEDLE = 4, KNOB = 5;
struct Part { vec2 c, h; float r, z0, z1, bev, turn; int kind, mat; float heat; vec4 x; };
Part part(int k) {
  int i = ids[k];
  vec4 a = texelFetch(P, ivec2(0, i), 0), b = texelFetch(P, ivec2(1, i), 0), c = texelFetch(P, ivec2(2, i), 0), d = texelFetch(P, ivec2(3, i), 0);
  return Part(a.xy, a.zw, b.x, b.y, b.z, b.w, c.x, int(c.y + .5), int(c.z + .5), c.w, d);
}
float hash(vec2 p) { uvec2 v = uvec2(ivec2(floor(p)) + 32768); v = v * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; return float(v.x) / 4294967295.; }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
float rrect(vec2 p, vec2 h, float r) { r = min(r, min(h.x, h.y)); vec2 q = abs(p) - h + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
float sd(Part t, vec2 p) {
  if (t.kind == FAN) {
    vec2 q = p - t.c; float k = t.r; q.x = abs(q.x); q.y = -q.y;
    float l = length(q), side = q.x * cos(t.turn) - q.y * sin(t.turn);
    vec2 d = vec2(max(l - t.h.y, t.h.x - l), side) + k;
    return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - k;
  }
  p -= t.c;
  if (t.kind == KNOB) { float a = atan(p.y, p.x) - t.turn; return length(p) - t.h.x + t.x.x * (.5 + .5 * cos(a * t.x.y)); }
  if (t.kind == NEEDLE) p = rot(t.turn) * (p + t.x.xy) - t.x.xy;
  if (t.kind == TIP) { if (t.turn != 0.) p = rot(-t.turn) * p; return max(rrect(p, t.h, t.r), dot(vec2(p.x - t.h.x, abs(p.y)), normalize(vec2(t.h.y, t.x.x)))); }
  return rrect(p, t.h, t.r);
}
vec2 nrm(Part t, vec2 p) { vec2 e = vec2(.6, 0); return normalize(vec2(sd(t, p + e.xy) - sd(t, p - e.xy), sd(t, p + e.yx) - sd(t, p - e.yx)) + 1e-5); }
// 从眼睛穿过面板上 p 的那条线，在高度 z 落在哪：滚动时凹窗的内壁会跟着露出来
vec2 at(vec2 p, float z) { return eye + (p - eye) * (1. - z / focal); }
const vec2 LD = vec2(.62, .78);              // 影子往右下落，每高 1 落多远
const vec3 L = vec3(-.52, -.62, .59);
// 屋子：左上一只大柔光箱，右下很弱的反光，其余是暗的
float room(vec3 r, float rough) {
  r = normalize(r);
  float box = smoothstep(.42 - rough, .88 + rough * .3, dot(r, normalize(vec3(-.55, -.72, .5))));
  return .13 + box * 1.25 + .16 * smoothstep(.2, .95, dot(r, normalize(vec3(.7, .6, .35)))) + .26 * max(r.z, 0.);
}
const float E0 = .936;                       // 平着的面看到的屋子有多亮：平面正好是 token 的颜色
vec2 GRAIN; vec3 BASE; float FALL = 1.;
vec3 metal1(vec3 n, int mat, float rough) {
  float g = min(1., .16 + .42 * dpr), s = g * (.85 * (hash(floor(GRAIN * dpr)) - .5) + .35 * (noise(GRAIN * 1.9) - .5));
  n = normalize(n + vec3((hash(floor(GRAIN * dpr) + vec2(9113., 3307.)) - .5) * .16 * g, s * .16, 0.));
  float e = room(reflect(vec3(0, 0, -1), n), rough), df = max(dot(n, L), 0.) / .59;
  if (mat == 2) return accentC * (.26 + .74 * df) * mix(1., FALL, .5) + vec3(1., .75, .6) * .11 * pow(clamp(e - .55, 0., 1.), 2.) + s * .008;
  if (mat == 1) return darkC * (.42 + .58 * df) * mix(1., FALL, .4) + vec3(.9, .95, 1.) * mix(.030, .055, night) * (e - E0) + s * .003;
  vec3 c = mix(edgeC, BASE, clamp(.25 + .75 * df, 0., 1.6));
  return c * (.30 + .72 * e) / (.30 + .72 * E0) * FALL + c * s * .05;
}
vec3 metal(vec3 n, int mat, float rough, float heat) {
  if (heat > 0. && heat < 1.) return mix(metal1(n, mat, rough), metal1(n, 2, rough), heat);
  return metal1(n, heat >= 1. ? 2 : mat, rough);
}
vec3 pic(float k, vec2 u) { return pow(texture(Pic, vec3(u, k)).rgb, vec3(2.2)); }
// 窗里的照片：差得少的地方先变；带水的，交界处有一条浪花
vec3 photo(vec2 p, int i, Part t) {
  vec4 k = texelFetch(P, ivec2(4, ids[i]), 0), m = texelFetch(P, ivec2(5, ids[i]), 0);
  if (k.x < 0.) return vec3(.02);
  vec2 u = (p - t.c) / (t.h * 2.08) + .5; float a = t.h.x / t.h.y;
  if (a < m.y) u.x = (u.x - .5) * a / m.y + .5 + (t.x.z - .5) * (1. - a / m.y); else u.y = (u.y - .5) * m.y / a + .5 + (t.x.w - .5) * (1. - m.y / a);
  if (k.z < 0. || m.x <= 0.) return pic(k.x, u);
  float mx = m.x, w = m.z;
  vec2 rip = w * (vec2(noise(p * .05 + mx * 6.), noise(p * .05 + 40. - mx * 5.)) - .5);
  float h = texture(Pic, vec3(u, k.w)).r + ((noise(p * .09) - .5) * .05 + (noise(p * .4) - .5) * .02), lv = mx * 1.2 - .1;
  float over = smoothstep(-.03, .05, lv - h), deep = smoothstep(0., .4, lv - h);
  vec3 lo = pic(k.x, u + rip * .004 * over); if (k.y >= 0.) lo = mix(lo, pic(k.y, u + rip * .004 * over), smoothstep(.24, .42, mx));
  vec3 hi = pic(k.z, u + rip * .003), c = mix(lo, mix(lo * mix(vec3(1.), vec3(.62, .78, .76), w), hi, mix(1., .5 + .5 * deep, w)), over);
  float edge = smoothstep(.055, 0., abs(lv - h - .012)) * smoothstep(.28, .6, noise(p * .22 + 9.)) * smoothstep(1., .9, mx);
  return mix(c, vec3(.82, .86, .86), w * edge * .7 * smoothstep(.12, .34, mx));
}
float soft(float d, float w) { return smoothstep(-w, w, d); }
float light(vec2 p, float z, int self) {     // p 在高度 z 处受多少光
  float s = 1.;
  for (int i = 0; i < N; i++) {
    Part t = part(i); if (i == self) continue;
    vec2 k = abs(p - t.c) - (t.kind == FAN ? vec2(t.h.y) : t.kind == NEEDLE ? vec2(length(t.x.xy) * 2.1) : t.h) - 260.; if (max(k.x, k.y) > 0.) continue;
    if (t.kind == WELL || t.kind == FAN) {
      if (z < t.z1 - .5 && sd(t, p) < 1.) { float h = t.z1 - z; s *= 1. - .9 * soft(sd(t, p - LD * h), .6 + h * .24); }
    } else if (t.z1 > z + .5) {
      float zz = max(t.z0, z), m = 1.;
      for (int j = 0; j < 4; j++) { float h = (t.kind == NEEDLE ? t.z1 : mix(zz, t.z1 - t.bev * .4, float(j) / 3.)) - z; m = min(m, soft(sd(t, p - LD * h), .7 + h * .2)); }
      s *= mix(1., m, .86);
    }
  }
  return s;
}
float occ(vec2 p, float z, int self) {       // 角落里暗一点
  float a = 1.;
  for (int i = 0; i < N; i++) {
    Part t = part(i); if (i == self) continue;
    if (t.kind == WELL || t.kind == FAN) { if (z < t.z1 - .5) { float d = -sd(t, p), k = t.z1 - z; if (d > -1.) a *= 1. - .5 * exp(-max(d, 0.) / (k * .42 + 1.)); } }
    else if (t.z1 > z + .5) { float d = max(sd(t, p), 0.), k = min(t.z1 - z, 60.); a *= t.z0 > z + 2. ? 1. - .16 * exp(-d / (k * .5)) : 1. - .42 * exp(-d / (k * .34 + .8)); }
  }
  return a;
}
float edgeOf(vec2 p) { return rrect(p - body.xy, body.zw, bodyK.x); }
vec2 edgeN(vec2 p) { vec2 e = vec2(.6, 0); return normalize(vec2(edgeOf(p + e.xy) - edgeOf(p - e.xy), edgeOf(p + e.yx) - edgeOf(p - e.yx)) + 1e-5); }
float ALPHA;
vec3 shade(vec2 s) {
  ALPHA = 1.; BASE = paperC;
  vec2 q0 = s / view; FALL = mix(1.12, .84, smoothstep(0., 1.5, q0.x * .75 + q0.y * .85));
  if (bodyK.w > .5) {
    float d = edgeOf(s);
    if (d > 0.) {
      vec2 b = at(s, -bodyK.y); float k = edgeOf(b);
      if (k < 0.) { vec2 p = at(s, -bodyK.y * d / (d - k)); return metal(vec3(edgeN(p), .1), 0, .3, -1.) * .8; }
      float sh = 1.; for (int j = 0; j < 5; j++) { float h = bodyK.y * float(j + 1) / 5.; sh = min(sh, smoothstep(-3. - h * .28, 3. + h * .28, edgeOf(b - LD * h * .8))); }
      sh = (.24 + .76 * sh) * (1. - .4 * exp(-k / (bodyK.y * .3)));
      if (bodyK.w > 1.5) { ALPHA = (1. - sh) * mix(.62, .9, night); return vec3(0.); }
      return tableC * FALL * (1. + (noise(b * .9) * .5 + noise(b * .23) * .3 + hash(floor(GRAIN * dpr)) * .2 - .5) * .10) * sh;
    }
    if (d > -bodyK.z) { float k = 1. + d / bodyK.z; return metal(normalize(vec3(edgeN(s) * mix(.8, 1.15, k), 1.)), 0, .12, -1.); }
  }
  // 1. 面板，或者一层层的窗
  float z = 0., rough = .34, lift = 0., heat = -1.; vec2 p = s; vec3 n = vec3(0, 0, 1); int mat = 0, self = -1, fk = ground, win = -1; bool wall = false;
  for (int i = 0; i < N; i++) {
    Part t = part(i); if ((t.kind != WELL && t.kind != FAN) || abs(t.z1 - z) > .5) continue; if (wall) break;
    vec2 a = at(s, t.z1); float d = sd(t, a);
    if (d > 0.) { if (d < t.bev) { n = normalize(vec3(-nrm(t, a), 1.)); rough = .1; } continue; }
    vec2 b = at(s, t.z0); float e = sd(t, b); n = vec3(0, 0, 1); rough = .34; mat = t.mat; fk = t.mat; win = i;
    if (e < 0.) { z = t.z0; p = b; }
    else { z = mix(t.z1, t.z0, d / (d - e)); p = at(s, z); n = vec3(-nrm(t, p), .06); wall = true; self = i; mat = night > .5 || fk >= 10 ? 0 : t.mat; rough = .3; }
  }
  // 2. 凸起的零件
  for (int i = 0; i < N; i++) {
    Part t = part(i); if (t.kind == WELL || t.kind == FAN || t.z1 <= z) continue;
    vec2 a = at(s, t.z1); float d = sd(t, a);
    if (d < 0.) {
      lift = t.z1 - z; z = t.z1; p = a; self = i; mat = t.mat; heat = t.heat; wall = false; fk = 0; n = vec3(0, 0, 1); rough = .34;
      if (d > -t.bev) { float k = 1. + d / t.bev; n = normalize(vec3(nrm(t, a) * mix(.55, 1.25, k), 1.)); z -= t.bev * k * .7; rough = .12; }
      else if (t.kind == TIP) { vec2 v = rot(-t.turn) * (a - t.c); float q = (v.x + t.h.x) / t.h.y; if (q > .32 && q < 1.12 && abs(v.y) < t.h.y * .62) { n = normalize(vec3(rot(t.turn) * vec2(-sin((q - .32) * 31.4159) * .75, 0.), 1.)); rough = .2; } }
      else if (t.kind == KNOB) { vec2 q = a - t.c; rough = -1.; if (rrect(rot(t.turn) * q - vec2(t.h.x * .68, 0.), vec2(t.h.x * .2, max(1.2, t.h.x * .02)), 3.) < 0.) { mat = 1; rough = .34; } }
      continue;
    }
    vec2 b = at(s, max(t.z0, z)); float e = sd(t, b);
    if (e < 0.) { z = mix(t.z1, max(t.z0, z), d / (d - e)); p = at(s, z); self = i; mat = t.mat; heat = t.heat; wall = true; fk = 0; n = vec3(nrm(t, p), .12); rough = .3; }
  }
  float lit = light(p, z, wall ? -1 : self), ao = occ(p, z, self); if (wall) lit = min(lit, light(p + n.xy * 1.5, z, self));
  vec3 c; bool flatTop = !wall && self < 0;
  if (!wall && fk == 10) c = photo(p, win, part(win));
  else if (!wall && fk == 11) { BASE = wellC; c = metal(n, 0, .34, -1.); }
  else if (!wall && fk == 12) { c = wellC; lit = mix(1., lit, .42); ao = mix(1., ao, .5); }
  else if (!wall && (fk == 14 || fk == 15)) { c = fk == 15 ? slotC : trayC; lit = mix(1., lit, .6); ao = mix(1., ao, .6); }
  else if (!wall && fk == 13) c = mix(vec3(.05, .054, .06), vec3(.006, .007, .008), night);
  else if (rough < -.5) {                    // 车出来的圆纹：亮的两瓣总朝着光，拧的时候不跟着转
    vec2 q = p - part(self).c; float an = atan(q.y, q.x) - atan(-.78, -.62);
    c = metal(vec3(0, 0, 1), mat, .34, heat) * (.62 + .85 * pow(abs(cos(an)), 7.) - .1 * pow(abs(sin(an)), 5.) + (hash(vec2(floor(length(q) * dpr * .9), 3.)) - .5) * .09);
  } else {
    if (self >= 0 && fk == 0 && mat == 0) BASE = wall ? paperC : mix(mix(paperC, keyC, smoothstep(.5, 6., lift)), lowC, part(self).kind == KEY ? part(self).x.x : 0.);   // 选中的停在低处，暗一档
    c = metal(n, mat >= 10 ? 0 : mat, rough, heat);
    if (!wall && self >= 0 && fk == 0) c *= mix(vec3(1.), mat == 0 && heat <= 0. ? overC / keyC : vec3(1.22), texelFetch(P, ivec2(5, ids[self]), 0).w);   // 手在上面
  }
  float amb = fk == 10 || fk == 11 ? .34 : .30;
  c *= (amb + (1. - amb) * lit) * mix(1., ao, .85);
  // 3. 刻字：面板上、键上、表盘上。左上边背光，右下边接光，底上填漆
  if (!wall && (fk < 10 || fk == 11) && sheet.z > 1.) {
    vec2 u = ((fk == 11 ? p : s) - home - sheet.xy) / sheet.zw, px = 1. / sheet.zw; vec4 t = texture(Txt, u);
    vec2 dg = px * LD * mix(.45, 2.5, smoothstep(.55, 1., t.g + texture(Txt, u - px * 1.5).g));
    vec4 ta = texture(Txt, u - dg), tb = texture(Txt, u + dg), m = max(t, max(ta, tb)); float k = ta.r - tb.r, lv = m.b / max(m.r, .01), want = fk == 11 ? .5 : self >= 0 ? 1. : 0.;
    if (abs(k) + t.r > .004 && abs(lv - want) < .25) {
      vec3 paint = self >= 0 && heat > .5 ? onAccent : self >= 0 && mat == 1 ? onDark : inkC; float in_ = smoothstep(.3, .7, t.r); if (fk == 11) k = 0.;
      c += max(k, 0.) * (1. - in_) * mix(.42, .05, night);
      c = mix(c, mix(c, paint, in_) * mix(1., .35, max(-k, 0.) * in_) + max(k, 0.) * mix(.10, .02, night) * in_, step(.001, in_));
    }
  }
  // 4. 照片上面有一层玻璃：左上角一道很淡的反光
  if (!wall && fk == 10) { Part t = part(win); vec2 q = (s - t.c) / (t.h * 2.); c += vec3(.9, .95, 1.) * mix(.03, .006, night) * smoothstep(.02, .0, abs(q.x * .9 + q.y * .42 + .43) - .1); }
  return c;
}
const vec2 J[6] = vec2[6](vec2(-.4, -.1), vec2(.1, -.4), vec2(.4, .1), vec2(-.1, .4), vec2(-.2, .15), vec2(.2, -.15));
void main() {
  vec2 f = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y), s0 = org + f / dpr; vec4 sum = vec4(0.);
  for (int i = 0; i < many; i++) {
    GRAIN = s0 - home; vec3 c = max(shade(s0 + (many > 1 ? J[i] : jit) / dpr), 0.);
    c = pow(c / (1. + .10 * c), vec3(1. / 2.2)); sum += vec4(c * ALPHA, ALPHA);
  }
  o = sum / float(many); o.rgb += (hash(gl_FragCoord.xy + 3.) - .5) / 255. * o.a;
}`;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  /** 像落进一格：离格子近的时候几乎不动，过了中间很快落进下一格。size 是一格多大，0 是没有格子。 */
  function detent(v, size) {
    if (!size) return v;
    const q = v / size, k = Math.floor(q + 1e-9), f = q - k;
    return (k + f * 0.25 + smooth((f - 0.3) / 0.4) * 0.75) * size;
  }
  /** 两张照片差多少，就当那里有多高：差得多的最后才变。返回 0–1 的一格格数，w × h。 */
  function heights(a, b, w, h) {
    let s = new Float32Array(w * h);
    for (let i = 0; i < s.length; i++) { const k = i * 4; s[i] = clamp((Math.abs(a[k] - b[k]) * 1.3 + Math.abs(a[k + 1] - b[k + 1])) / 210, 0, 1); }
    for (let n = 0; n < 4; n++) {
      const q = new Float32Array(s.length);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let t = 0, m = 0;
        for (let j = -2; j <= 2; j++) for (let l = -5; l <= 5; l++) { const yy = y + j, xx = x + l; if (yy < 0 || xx < 0 || yy >= h || xx >= w) continue; t += s[yy * w + xx]; m++; }
        q[y * w + x] = t / m;
      }
      s = q;
    }
    const top = Float32Array.from(s).sort()[Math.floor(s.length * 0.985)] || 1;
    return s.map((v) => Math.pow(Math.min(1, v / top), 0.9) * 0.92);
  }
  const pair = (text) => String(text || '0 0').trim().split(/[\s,]+/).map(Number);
  /** 键停在哪一高：停用的和面板齐平，选中的停在低处，其余是 data-rise。 */
  function rest(el, rise) {
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return 0.8;
    return chosen(el) ? Number(el.dataset.low || Math.max(1.6, rise * 0.24)) : rise;
  }
  function chosen(el) {
    const on = (k) => { const v = el.getAttribute(k); return v !== null && v !== 'false'; };
    return el.dataset.down !== undefined || on('aria-pressed') || on('aria-selected') || on('aria-current') || (el.matches('label') && !!el.querySelector('input:checked'));
  }

  const pen2d = () => pen2d.x || (pen2d.x = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }));
  function linear(text, fallback) {
    const x = pen2d();
    x.fillStyle = fallback;
    if (text && text.trim()) x.fillStyle = text.trim();
    x.fillRect(0, 0, 1, 1);
    return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => { const c = (v / 255) ** 2.2; return c / (1 - 0.1 * c); });   // 着色器末尾会压一点高光，这里先补回来
  }
  const loaded = (img) => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise((ok) => { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', ok, { once: true }); }));

  /** 一块面一张画布。停下来以后每帧错开一点再画一遍，和前面几遍平均，边就不毛了，所以画布要留住上一遍。 */
  function painter(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
    if (!gl) return null;
    gl.getExtension('EXT_color_buffer_float');
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn('精密机身：着色器没有编译成功，零件改由 chassis.css 画', gl.getProgramInfoLog(program), gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s)).join('\n')); return null; }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, 'a'), at = {}, u = (n) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(program, n)));
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const edges = (target, min, mag) => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(target, k, v); };
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); edges(gl.TEXTURE_2D, gl.NEAREST, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TEXELS, ROWS, 0, gl.RGBA, gl.FLOAT, null);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture()); edges(gl.TEXTURE_2D_ARRAY, gl.LINEAR, gl.LINEAR);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, 1, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.uniform1i(u('P'), 0); gl.uniform1i(u('Txt'), 1); gl.uniform1i(u('Pic'), 2);
    const data = new Float32Array(ROWS * SIZE), limit = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); edges(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    return {
      limit,
      gone: () => gl.isContextLost(),
      words(source) { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); },
      pictures(w, h, layers) {
        gl.activeTexture(gl.TEXTURE2);
        gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, w, h, layers.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        layers.forEach((c, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, c));
        gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      },
      /** 分成一小块一小块画，每块只算碰得到它的零件；被停住的窗盖住的块不画。share 是这一遍占几成。 */
      draw(uniforms, parts, covers, share) {
        const w = canvas.width, h = canvas.height, d = uniforms.dpr, [ox, oy] = uniforms.org, nx = Math.max(1, Math.round(w / d / 120)), ny = Math.max(1, Math.round(h / d / 120));
        gl.viewport(0, 0, w, h);
        for (const k in uniforms) { const v = uniforms[k]; if (k === 'ground' || k === 'many') gl.uniform1i(u(k), v); else if (typeof v === 'number') gl.uniform1f(u(k), v); else gl['uniform' + v.length + 'fv'](u(k), v); }
        parts.length = Math.min(parts.length, ROWS);
        parts.forEach((p, i) => data.set(p.v, i * SIZE));
        gl.activeTexture(gl.TEXTURE0);
        if (parts.length) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TEXELS, parts.length, gl.RGBA, gl.FLOAT, data);
        gl.enable(gl.SCISSOR_TEST);
        if (share < 1) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, share); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); } else gl.disable(gl.BLEND);
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
          const x0 = Math.round((w * i) / nx), x1 = Math.round((w * (i + 1)) / nx), y0 = Math.round((h * j) / ny), y1 = Math.round((h * (j + 1)) / ny);
          const X0 = ox + x0 / d, X1 = ox + x1 / d, Y0 = oy + y0 / d, Y1 = oy + y1 / d;
          if (covers.some((c) => c.left <= X0 && c.right >= X1 && c.top <= Y0 && c.bottom >= Y1)) continue;
          const ids = [];
          for (let k = 0; k < parts.length && ids.length < NEAR; k++) { const p = parts[k]; if (p.x1 > X0 && p.x0 < X1 && p.y1 > Y0 && p.y0 < Y1) ids.push(k); }
          if (ids.length) gl.uniform1iv(u('ids'), ids);
          gl.uniform1i(u('N'), ids.length);
          gl.scissor(x0, h - y1, x1 - x0, y1 - y0);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
      },
    };
  }

  const JITTER = [[0, 0], [0.25, -0.38], [-0.38, -0.12], [0.12, 0.38], [-0.12, -0.25], [0.38, 0.12], [-0.25, 0.25], [0.44, -0.06]];
  const OVER = 140;                          // 画布上下多画一截：浏览器先滚、后重画，快滚时不露底
  const COLOURS = { paperC: ['paper', '#cccfd3'], edgeC: ['metal-edge', '#a6abb1'], keyC: ['key', '#d6d9dc'], overC: ['key-hover', '#eceef0'], lowC: ['key-chosen', '#c3c7cc'], slotC: ['slot', '#c2c6cb'], darkC: ['key-dark', '#36383c'], accentC: ['accent', '#ff5a1a'], wellC: ['well', '#e5e8ea'], trayC: ['tray', '#c4c8cc'], tableC: ['table', '#6e747b'], inkC: ['ink', '#15181c'], onDark: ['on-key-dark', '#f1f3f5'], onAccent: ['on-accent', '#17110d'] };
  const SHEET = `[data-chassis-ready]{background:none!important;box-shadow:none!important;border-color:transparent!important}[data-chassis-ready] [data-part]:not([data-chassis-ready] [data-chassis]:not([data-chassis-ready]) *){background:none!important;box-shadow:none!important;border-color:transparent!important;filter:none!important}
[data-chassis-ready] [data-part]::before,[data-chassis-ready] [data-part]::after,[data-chassis-ready]::before{content:none!important}
[data-chassis-ready] img[data-view]{visibility:hidden!important}[data-chassis-ready] [data-engrave]{color:transparent!important;text-shadow:none!important}[data-chassis-ready] svg[data-ticks] line{stroke:transparent!important}`;

  async function mount(options) {
    const o = Object.assign({ root: document, webgl: true, manual: false, dpr: 2, focal: 2600 }, options);
    const html = document.documentElement, calm = root.matchMedia('(prefers-reduced-motion: reduce)');
    const undo = [], on = (target, type, f, how) => { target.addEventListener(type, f, how); undo.push(() => target.removeEventListener(type, f, how)); };
    const sheet = document.createElement('style');
    sheet.textContent = SHEET;
    document.head.append(sheet);
    let drawn = o.webgl, faces = [], frame = 0, last = 0, quality = 1, slow = 0, rolled = -1e4;

    /* ---------- 会动的数 ---------- */
    const moving = new Set(), live = new WeakMap();
    /** 一个从这里走到那里的数。notch 是一格多大：路上一格一格落，到了正好停住。 */
    function travel(value, how) {
      const m = Object.assign({ notch: 0, seconds: 0.6, draw() {}, end() {} }, how), t = { value, target: value, from: value, k: 1, long: m.seconds };
      const show = (v, done) => { t.value = v; m.draw(done ? v : detent(v, m.notch), done); };
      t.set = (v) => { moving.delete(t); t.target = t.from = v; t.k = 1; show(v, true); wake(); };
      t.to = (v, seconds) => {
        if (v === t.target && t.k >= 1 && v === t.value) return t;
        if (calm.matches) { t.set(v); m.end(v); return t; }
        t.from = t.value; t.target = v; t.k = 0; t.long = seconds || m.seconds;
        moving.add(t); wake();
        return t;
      };
      t.step = (dt) => {
        t.k = Math.min(1, t.k + dt / t.long);
        if (t.k < 1) return show(t.from + (t.target - t.from) * ease(t.k), false);
        moving.delete(t); show(t.target, true); m.end(t.target);
      };
      show(value, true);
      return t;
    }
    const own = (el) => { if (!live.has(el)) live.set(el, {}); return live.get(el); };
    /** 一件零件的一个数：动画里的、直接改过的，最后才是属性上写的。 */
    const num = (el, k, d) => { const v = live.get(el); if (v && v[k] !== undefined) return v[k]; const t = el.dataset[k]; return t === undefined || t === '' ? d : Number(t); };
    const glide = (el, k, to, seconds, from) => { const s = own(el), id = k + 'Travel'; if (!s[id]) s[id] = travel(s[k] !== undefined ? s[k] : from, { draw: (v) => { s[k] = v; } }); s[id].to(to, seconds); };

    /* ---------- 面和零件 ---------- */
    function sheetOf(f) {
      const c = f.canvas = document.createElement('canvas'), s = getComputedStyle(f.el);
      c.setAttribute('aria-hidden', 'true');
      c.dataset.chassisCanvas = '';
      c.style.cssText = 'position:absolute;left:0;top:0;z-index:-1;pointer-events:none;max-width:none;margin:0;will-change:transform';
      f.pen = painter(c);
      if (!f.pen) return;
      if (s.position === 'static') f.el.style.position = 'relative';
      if (s.zIndex === 'auto') f.el.style.isolation = 'isolate';
      f.el.prepend(c);
      c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); f.pen = null; c.style.visibility = 'hidden'; flat(f); });
      c.addEventListener('webglcontextrestored', () => { f.pen = painter(c); if (!f.pen) return; f.key = f.shown = ''; c.style.visibility = ''; html.dataset.chassisMode = 'drawn'; pictures().then(() => wake()); });
    }
    const mine = (el) => el.parentElement && el.parentElement.closest('[data-chassis]');
    function build() {
      const old = new Map(faces.map((f) => [f.el, f]));
      faces = [...(o.root === document ? document : o.root).querySelectorAll('[data-chassis]')].map((el) => {
        const f = old.get(el) || { el, pass: 0, canvas: null, pen: null, key: '' };
        old.delete(el);
        if (drawn && !f.canvas) sheetOf(f);
        f.plate = el.dataset.chassis === 'plate';
        f.ground = FLOOR[el.dataset.chassis] >= 10 ? FLOOR[el.dataset.chassis] : 0;
        f.parts = [...el.querySelectorAll('[data-part]')].filter((e) => mine(e) === el && e.dataset.part in KIND).map((e) => {
          const up = e.parentElement.closest('[data-part]'), kind = KIND[e.dataset.part];
          return { el: e, kind, cut: kind === 1 || kind === 2, up: up && mine(up) === el ? up : null, r: e.dataset.radius ? Number(e.dataset.radius) : parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0 };
        });
        f.marks = [...el.querySelectorAll('[data-engrave], svg[data-ticks]')].filter((e) => mine(e) === el);
        f.body = [...el.querySelectorAll('[data-body]')].find((e) => mine(e) === el) || null;
        f.pass = 0;
        return f;
      });
      for (const f of old.values()) { f.canvas?.remove(); delete f.el.dataset.chassisReady; }
      for (const f of faces) for (const p of f.parts) if (p.kind === 0) { const h = rest(p.el, Number(p.el.dataset.rise || 9)), s = own(p.el); if (s.rise === undefined) s.rise = h; else if (s.held === undefined && (s.riseTravel ? s.riseTravel.target : s.rise) !== h) glide(p.el, 'rise', h, 0.18); }
      for (const f of faces) paint(f);
    }
    function paint(f) {
      const css = getComputedStyle(f.el);
      f.look = {};
      for (const k in COLOURS) f.look[k] = linear(css.getPropertyValue('--color-' + COLOURS[k][0]), COLOURS[k][1]);
      f.look.night = f.look.paperC[1] < 0.18 ? 1 : 0;
      f.pass = 0;
    }

    /* ---------- 窗里的照片 ---------- */
    const shots = new Map();
    let film = null;
    async function pictures() {
      const all = [...document.querySelectorAll('[data-part] > img[data-view]')], key = all.map((i) => (i.currentSrc || i.src).slice(-64) + i.naturalWidth).join('|');
      if (!all.length || !faces.some((f) => f.pen)) return;
      if (!film || film.key !== key) {
        await Promise.all(all.map(loaded));
        const good = all.filter((i) => i.naturalWidth);
        if (!good.length) return;
        const w = Math.min(2048, Math.max(...good.map((i) => i.naturalWidth))), h = Math.min(2048, Math.max(...good.map((i) => i.naturalHeight)));
        const flatten = (img, a, b) => { const c = document.createElement('canvas'); c.width = a; c.height = b; const x = c.getContext('2d', { willReadFrequently: a < 400 }); if (a < 400) x.filter = 'blur(1.2px)'; x.drawImage(img, 0, 0, a, b); return c; };
        const layers = [], add = (c) => layers.push(c) - 1;
        film = { key: all.map((i) => (i.currentSrc || i.src).slice(-64) + i.naturalWidth).join('|'), w, h, layers };
        shots.clear();
        try {
          for (const well of new Set(good.map((i) => i.parentElement))) {
            const pick = (k) => good.find((i) => i.parentElement === well && i.dataset.view === k), from = pick('from') || good.find((i) => i.parentElement === well), via = pick('via'), to = pick('to');
            const s = { from: add(flatten(from, w, h)), via: via ? add(flatten(via, w, h)) : -1, to: to ? add(flatten(to, w, h)) : -1, high: -1, aspect: from.naturalWidth / from.naturalHeight, img: from };
            if (to) {
              const a = 192, b = Math.round((a * from.naturalHeight) / from.naturalWidth), read = (img) => flatten(img, a, b).getContext('2d').getImageData(0, 0, a, b), out = read(from), map = heights(out.data, read(to).data, a, b);
              map.forEach((v, i) => { out.data[i * 4] = out.data[i * 4 + 1] = out.data[i * 4 + 2] = v * 255; out.data[i * 4 + 3] = 255; });
              const c = document.createElement('canvas'); c.width = a; c.height = b; c.getContext('2d').putImageData(out, 0, 0); s.high = add(flatten(c, w, h));
            }
            shots.set(well, s);
          }
        } catch (e) { shots.clear(); film.layers = []; console.warn('精密机身：窗里的照片读不出像素，换成 data URL 或者经服务器打开', e.message); }
      }
      for (const f of faces) if (f.pen && film.layers.length && f.shown !== film.key && f.parts.some((p) => shots.has(p.el))) { f.pen.pictures(film.w, film.h, film.layers); f.shown = film.key; f.pass = 0; }
    }

    /* ---------- 刻字 ---------- */
    /** 把真的字按原位画进一张贴图：红是字，绿是刻得多深，蓝是刻在哪一层。只有字变了、滚远了才重画。 */
    function engrave(f, box, D) {
      // 只管窗口附近的几处，贴图刚好装下它们：长页面滚起来不用每次重画一大张
      const near = f.marks.map((e) => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width && r.bottom > -2 * OVER && r.top < root.innerHeight + 2 * OVER);
      if (!near.length) { f.sheet = [0, 0, 0, 0]; f.key = ''; return; }
      let key = String(D);
      for (const [e, r] of near) key += '|' + (r.left - box.left).toFixed(1) + ',' + (r.top - box.top).toFixed(1) + ',' + r.width.toFixed(1) + (e.dataset.engrave !== undefined ? e.textContent : e.childElementCount);
      if (key === f.key) return;
      f.key = key;
      const l0 = Math.max(0, Math.min(...near.map(([, r]) => r.left)) - box.left - 40), l1 = Math.min(box.width, Math.max(...near.map(([, r]) => r.right)) - box.left + 40);
      const t0 = Math.max(0, Math.min(...near.map(([, r]) => r.top)) - box.top - 30), t1 = Math.min(box.height, Math.max(...near.map(([, r]) => r.bottom)) - box.top + 30);
      const W = Math.max(1, l1 - l0), H = Math.max(1, t1 - t0), q = Math.min(3, D, f.pen.limit / W, f.pen.limit / H);
      const make = () => { const c = document.createElement('canvas'); c.width = Math.ceil(W * q); c.height = Math.ceil(H * q); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); return x; };
      const x = make(), X = box.left + l0, Y = box.top + t0;
      const letters = (pen, e, ink) => {
        const s = getComputedStyle(e), walk = document.createTreeWalker(e, 4), range = document.createRange();
        let t;
        while ((t = walk.nextNode())) {
          if (!t.data.trim()) continue;
          const c = t.parentElement === e ? s : getComputedStyle(t.parentElement);
          pen.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; pen.fillStyle = ink; pen.textBaseline = 'alphabetic';
          if (c.fontVariantNumeric.includes('tabular')) pen.fontVariantCaps = 'normal';
          for (let i = 0; i < t.length; i++) {
            const g = t.data[i]; if (!g.trim()) continue;
            range.setStart(t, i); range.setEnd(t, i + 1);
            const r = range.getBoundingClientRect(), m = pen.measureText(g);
            if (r.width) pen.fillText(g, r.left - X + (r.width - (parseFloat(c.letterSpacing) || 0) - m.width) / 2, r.top - Y + r.height / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
          }
        }
      };
      x.globalCompositeOperation = 'lighter'; x.setTransform(q, 0, 0, q, 0, 0);
      for (const [e, r] of near) {
        const level = { floor: 128, key: 255 }[e.dataset.on] || 0;
        if (e.dataset.engrave === undefined) {
          x.strokeStyle = `rgb(255,90,${level})`; x.lineCap = 'round';
          for (const l of e.querySelectorAll('line')) { const m = l.getScreenCTM(), pt = (a, b) => new DOMPoint(l[a].baseVal.value, l[b].baseVal.value).matrixTransform(m), a = pt('x1', 'y1'), b = pt('x2', 'y2'); x.lineWidth = parseFloat(getComputedStyle(l).strokeWidth) || 1.5; x.beginPath(); x.moveTo(a.x - X, a.y - Y); x.lineTo(b.x - X, b.y - Y); x.stroke(); }
        } else if (Number(e.dataset.engrave) >= 2) {   // 大字：先糊一点再收紧，笔画的头和内角都像铣刀走出来的
          const y = make(); y.setTransform(q, 0, 0, q, 0, 0); letters(y, e, '#fff');
          const cut = Number(e.dataset.cutter || parseFloat(getComputedStyle(e).fontSize) * 0.019) * q, z = make();
          z.filter = `blur(${cut}px) contrast(${Math.max(3, cut * 1.6)})`; z.drawImage(y.canvas, 0, 0); z.filter = 'none'; z.globalCompositeOperation = 'multiply'; z.fillStyle = `rgb(255,255,${level})`; z.fillRect(0, 0, z.canvas.width, z.canvas.height);
          x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(z.canvas, 0, 0); x.restore();
        } else letters(x, e, `rgb(255,128,${level})`);
      }
      f.pen.words(x.canvas);
      f.sheet = [l0, t0, W, H];
    }

    /* ---------- 画 ---------- */
    function list(f) {
      const depth = new Map(), out = [];
      for (const p of f.parts) {
        const e = p.el, r = e.getBoundingClientRect();
        const base = e.dataset.base !== undefined ? Number(e.dataset.base) : p.up && depth.has(p.up) ? depth.get(p.up) : 0;
        const z1 = p.cut ? base : base + num(e, 'lift', 0) + Math.max(1, num(e, 'rise', { 3: 22, 4: 14, 5: 40 }[p.kind] || 9)), z0 = p.cut ? base - num(e, 'depth', 10) : base + num(e, 'lift', 0);
        depth.set(e, p.cut ? z0 : z1);
        if (!r.width || r.bottom < -OVER - 300 || r.top > root.innerHeight + OVER + 300 || !(e.checkVisibility ? e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) : true)) continue;
        let cx = r.left + r.width / 2, cy = r.top + r.height / 2, hx = r.width / 2, hy = r.height / 2, rad = p.r, turn = (num(e, 'turn', 0) * Math.PI) / 180, x = [0, 0, 0, 0], reachX = hx, reachY = hy;
        let top = z1;
        if (p.kind === 0) {   // 选中的键越低越暗；手移上去，键抬起来一点
          const high = Number(e.dataset.rise || 9), now = num(e, 'rise', 9);
          if (chosen(e)) x[0] = clamp((high - now) / Math.max(1, high - rest(e, high)), 0, 1);
          else if (!own(e).held) top += num(e, 'hover', 0) * high * 0.4;
        }
        if (p.kind === 2) { const k = r.width / Number(e.dataset.w || r.width), [ax, ay] = pair(e.dataset.apex), [r1, r2] = pair(e.dataset.r); cx = r.left + ax * k; cy = r.top + ay * k; hx = r1 * k; hy = r2 * k; rad *= k; turn = (Number(e.dataset.half || 40) * Math.PI) / 180; reachX = reachY = hy; }
        else if (p.kind === 4) { const k = r.width / Number(e.dataset.w || r.width), [px, py] = pair(e.dataset.pivot); x = [hx - px * k, hy - py * k, 0, 0]; reachX = reachY = Math.hypot(x[0], x[1]) * 2 + 10; }
        else if (p.kind === 5) { x = [num(e, 'knurl', 3), num(e, 'teeth', 96), 0, 0]; }
        else if (p.kind === 3) { if (e.dataset.dir === 'down') { [hx, hy] = [hy, hx]; turn = -Math.PI / 2; } x = [num(e, 'tip', hy), 0, 0, 0]; reachX = reachY = Math.max(hx, hy); }
        if (p.kind === 1 && shots.has(e)) { const [ox, oy] = getComputedStyle(shots.get(e).img).objectPosition.split(' ').map((v) => parseFloat(v) / 100); x = [0, 0, ox, oy]; }
        const floor = p.cut ? FLOOR[e.dataset.floor || (p.kind === 2 ? 'dial' : 'well')] || 0 : MAT[e.dataset.mat || 'metal'] || 0, s = shots.get(e), pics = floor === 10 ? (s ? [s.from, s.via, s.to, s.high] : [-1, -1, -1, -1]) : [0, 0, 0, 0];
        const m = p.cut ? Math.max(num(e, 'bevel', 1.8), 2) + 6 : (z1 - Math.min(0, z0) + 70) * 0.9 + 24, box = { x0: cx - reachX - m, x1: cx + reachX + m, y0: cy - reachY - m, y1: cy + reachY + m };
        const gap = p.kind === 0 && num(e, 'socket', p.up ? 0 : 2.5);
        if (gap) out.push({ ...box, v: [cx, cy, hx + gap, hy + gap, rad + gap, base - 9, base, 1.4, 0, 1, 13, -1, 0, 0, 0, 0, -1, -1, -1, -1, 0, 1, 0, 0] });
        out.push({ ...box, v: [cx, cy, hx, hy, rad, gap ? z0 - 9 : z0, top, num(e, 'bevel', p.cut ? 1.8 : { 3: 4, 5: 5 }[p.kind] || 2), turn, p.kind, floor, num(e, 'heat', e.dataset.hot !== undefined ? 1 : -1), ...x, ...pics, num(e, 'mix', 0), s ? s.aspect : 1, e.dataset.water !== undefined ? 1 : 0, num(e, 'hover', 0) * (p.kind === 0 ? 1 - x[0] : 1)] });   // 选中的键手移上去也不变亮，不然看着像没选中
      }
      return out;
    }
    function draw(f, still) {
      const box = f.el.getBoundingClientRect(), vw = root.innerWidth, vh = root.innerHeight, pad = f.plate ? 90 : 0;
      if (!box.width || !box.height || box.bottom + pad < 0 || box.top - pad > vh) { f.pass = 9; return; }
      const full = Math.min(root.devicePixelRatio || 1, o.dpr), D = full * (still ? 1 : quality), left = box.left - pad;
      // 画布一直一样高，贴着窗口上下各多出一截；整块面不够高时就是这块面
      const tall = f.plate ? box.height + pad * 2 : Math.min(box.height, vh + OVER * 2), w = Math.floor((box.width + pad * 2) * D + 0.01), h = Math.floor(tall * D + 0.01);
      if (w < 1 || h < 1) return;
      const top = f.plate ? box.top - pad : box.top + Math.round(clamp(-OVER - box.top, 0, box.height - tall) * D) / D;
      engrave(f, box, full);
      const c = f.canvas, s = c.style, css = getComputedStyle(f.el), edge = f.plate ? box : f.body && f.body.getBoundingClientRect();
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; f.pass = 0; }
      const covers = f.plate ? [] : faces.filter((g) => g !== f && !g.plate && g.pen && f.el.contains(g.el) && g.el.dataset.chassisReady !== undefined).map((g) => g.el.getBoundingClientRect());
      f.pen.draw(Object.assign({
        R: [w, h], org: [left, top], view: [vw, vh], home: [box.left, box.top], eye: [vw / 2, vh / 2], jit: f.plate || !still ? [0, 0] : JITTER[f.pass % 8], dpr: D, focal: o.focal, ground: f.ground, many: f.plate ? (still ? 6 : 2) : 1, sheet: f.sheet || [0, 0, 0, 0],
        body: edge ? [edge.left + edge.width / 2, edge.top + edge.height / 2, edge.width / 2, edge.height / 2] : [0, 0, 1, 1],
        bodyK: edge ? [parseFloat(f.plate ? css.borderTopLeftRadius : getComputedStyle(f.body).borderTopLeftRadius) || 0, Number(f.plate ? f.el.dataset.plate || 16 : f.body.dataset.body || 60), f.plate ? 2.2 : Number(f.body.dataset.bevel || 8), f.plate ? 2 : 1] : [0, 1, 1, 0],
      }, f.look), list(f), covers, still && !f.plate ? 1 / (f.pass + 1) : 1);
      s.transform = `translate(${left - box.left - (f.el.clientLeft || 0)}px, ${top - box.top - (f.el.clientTop || 0)}px)`; s.width = w / D + 'px'; s.height = h / D + 'px';
      f.pass = !still ? 0 : f.plate ? 9 : f.pass + 1;
      if (f.el.dataset.chassisReady === undefined) f.el.dataset.chassisReady = '';
    }
    function flat(f) {
      delete f.el.dataset.chassisReady;
      for (const p of f.parts) level(p.el);
      if (!faces.some((g) => g.pen)) html.dataset.chassisMode = 'flat';
    }
    /** 平的画法里也要看得出按下、走到哪：数写成 CSS 变量。 */
    function level(el) { const s = el.style; s.setProperty('--rise', num(el, 'rise', 9)); s.setProperty('--turn', num(el, 'turn', 0) + 'deg'); if (el.dataset.mix !== undefined || own(el).mix !== undefined) s.setProperty('--mix', num(el, 'mix', 0)); }

    function step(dt) {
      for (const t of [...moving]) t.step(dt);
      const still = !moving.size && (o.manual || root.performance.now() - rolled > 140);
      for (const f of faces) {
        if (!f.pen) { for (const p of f.parts) level(p.el); f.pass = 9; continue; }
        if (!still) f.pass = 0;
        if (f.pass < 8) draw(f, still);
      }
      return still && faces.every((f) => f.pass >= 8);
    }
    function tick(time) {
      frame = 0;
      const gap = time - last;
      last = time;
      if (gap > 0 && gap < 200 && (moving.size || time - rolled < 140)) { slow = slow * 0.85 + (gap > 24 ? 0.15 : 0); if (slow > 0.6 && quality > 0.5) { quality -= 0.25; slow = 0; } }   // 跟不上时，走动的那几帧画粗一点，停下来仍是清楚的
      if (!step(clamp(gap / 1000, 0.001, 0.2)) && !frame) frame = root.requestAnimationFrame(tick);   // 画的时候别处可能已经叫过 wake，不能排两份
    }
    function wake(all) {
      if (all !== false) for (const f of faces) f.pass = 0;
      if (o.manual || frame || root.document.hidden) return;
      last = root.performance.now();
      frame = root.requestAnimationFrame(tick);
    }

    /* ---------- 手 ---------- */
    const KEYS = 'button[data-part=key],a[data-part=key],label[data-part=key],summary[data-part=key],[role=button][data-part=key],[role=tab][data-part=key],[role=radio][data-part=key],[role=option][data-part=key]';
    const inFace = (e) => e.closest('[data-chassis]');
    const keyOf = (e) => { const k = e.target.closest && e.target.closest(KEYS); return k && !k.disabled && k.getAttribute('aria-disabled') !== 'true' ? k : null; };
    let held = null;
    const press = (el) => { if (held === el) return; release(); held = el; own(el).held = 1; el.dataset.pressing = ''; glide(el, 'rise', 1.2, 0.09); };
    const release = () => { if (!held) return; const el = held; held = null; delete own(el).held; delete el.dataset.pressing; glide(el, 'rise', rest(el, Number(el.dataset.rise || 9)), 0.2); };
    on(root, 'pointerdown', (e) => { const k = e.button ? null : keyOf(e); if (k) press(k); });
    for (const t of ['pointerup', 'pointercancel', 'blur', 'dragend']) on(root, t, release);
    on(root, 'keydown', (e) => { const k = (e.key === ' ' || e.key === 'Enter') && keyOf(e); if (k && !e.repeat && (e.key === 'Enter' || !k.matches('a'))) press(k); });
    on(root, 'keyup', release);
    let over = null;
    on(document, 'pointerover', (e) => { const k = e.pointerType === 'touch' ? null : keyOf(e); if (k === over) return; if (over) glide(over, 'hover', 0, 0.16, 0); over = k; if (k) glide(k, 'hover', 1, 0.12, 0); });

    let hot = document.querySelector('[data-hot]');
    /** 橙色从一件交到另一件：先前那件凉下去，这一件热起来。 */
    function hand(target) {
      const el = typeof target === 'string' ? document.querySelector(target) : target;
      if (el === hot) return;
      const was = hot;
      hot = el;
      for (const [e, to] of [[was, 0], [el, 1]]) {
        if (!e) continue;
        const s = own(e);
        if (s.heat === undefined) s.heat = 1 - to;
        if (!s.heatTravel) s.heatTravel = travel(s.heat, { draw: (v) => { s.heat = v; const yes = v > 0.5; if (yes !== (e.dataset.hot !== undefined)) { if (yes) e.dataset.hot = ''; else delete e.dataset.hot; } } });
        s.heatTravel.to(to, 0.32);
      }
    }

    /* ---------- 页面自己变了 ---------- */
    const watch = new root.MutationObserver((records) => {
      let again = false, any = false;
      for (const r of records) {
        if (r.target.dataset && r.target.dataset.chassisCanvas !== undefined) continue;
        if (r.type === 'childList' && [...r.addedNodes, ...r.removedNodes].every((n) => n.dataset && n.dataset.chassisCanvas !== undefined)) continue;
        any = true;
        if (r.type === 'childList' || !['style', 'class', 'hidden', 'open'].includes(r.attributeName)) again = true;
      }
      if (again) refresh(); else if (any) wake();
    });
    const attributes = ['style', 'class', 'hidden', 'open', 'disabled', 'aria-disabled', 'aria-pressed', 'aria-selected', 'aria-current', 'data-down', 'data-rise', 'data-depth', 'data-base', 'data-lift', 'data-turn', 'data-mix', 'data-part', 'data-floor', 'data-mat', 'data-chassis', 'data-engrave'];
    function refresh() { build(); pictures(); wake(); }
    const size = new root.ResizeObserver(() => wake());
    const theme = () => { for (const f of faces) paint(f); wake(); };

    build();
    drawn = faces.some((f) => f.pen);
    html.dataset.chassisMode = drawn ? 'drawn' : 'flat';
    if (drawn && document.fonts) await document.fonts.ready;
    await pictures();
    watch.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes });
    const looks = new root.MutationObserver(theme);
    looks.observe(html, { attributes: true, attributeFilter: ['data-theme', 'data-variant', 'class', 'style'] });
    for (const f of faces) size.observe(f.el);
    on(root, 'scroll', () => { rolled = root.performance.now(); wake(); }, { capture: true, passive: true });
    on(root, 'resize', () => { for (const f of faces) f.key = ''; refresh(); });
    if (document.fonts) on(document.fonts, 'loadingdone', () => { for (const f of faces) f.key = ''; wake(); });
    on(root, 'change', () => refresh());
    on(root, 'transitionrun', (e) => { if (/^(transform|translate|scale|rotate|left|right|top|bottom|inset|width|height|min-|max-|margin|padding|opacity|grid)/.test(e.propertyName)) travel(0, { seconds: Math.max(0.45, ...e.target.getAnimations().map((a) => a.effect.getComputedTiming().endTime / 1000 + 0.05)) }).to(1); });   // 位置在变，跟着画到停
    on(root.matchMedia('(prefers-color-scheme: dark)'), 'change', theme);
    on(document, 'visibilitychange', () => { if (!document.hidden) wake(); });
    const api = {
      hand, travel, refresh, wake,
      set(el, values) { Object.assign(own(el), values); wake(); },
      get mode() { return html.dataset.chassisMode; },
      get hot() { return hot; },
      /** 自己掌握时间：录屏和测试用，配合 mount({ manual: true })。 */
      step,
      /** 马上画到最清楚，截图和导出图片之前用。 */
      settle() { for (const f of faces) f.pass = 0; for (let i = 0; i < 12 && !step(moving.size ? 10 : 0); i++); },
      destroy() {
        root.cancelAnimationFrame(frame); watch.disconnect(); looks.disconnect(); size.disconnect(); for (const f of undo) f();
        for (const f of faces) { f.canvas?.remove(); delete f.el.dataset.chassisReady; }
        sheet.remove(); delete html.dataset.chassisMode; faces = []; o.manual = true;
      },
    };
    api.settle();
    if (!o.manual) wake();
    return api;
  }

  root.MusekitChassis = { mount, detent, heights, rest };
})(globalThis);
