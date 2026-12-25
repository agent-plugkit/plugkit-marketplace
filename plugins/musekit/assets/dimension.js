/*
 * Musekit 尺寸线：线从东西的边上拉出来，拉到哪，格子就分到哪。换下一处时，旧的一对线缩回东西上，
 * 新的一对再拉出来；中间那段带箭头的线说的就是量了多少。
 *
 * 用法：把本文件复制进作品目录，用 src="dimension.js" 的 script 标签引入（经典脚本，file:// 下也能运行），
 * 得到全局对象 MusekitDimension。没有依赖，不访问网络。单文件交付时把全文原样放进页面。
 *
 * 先在东西上标点。点是空元素，按照片的百分比摆，跟着东西一起动：
 *   <div class="object"><img src="bike.webp" alt="…"><i id="saddle" style="left:37.4%;top:13.7%"></i>…</div>
 *
 * 一处标注就是说明它的那一格，写在真的内容上：
 *   <div data-dim="saddle" data-axis="y" data-from="#saddle" data-to="#ground"
 *        data-reach="@left @right" data-line="#cell@right" data-pull="from">95 cm 座垫离地</div>
 *   data-axis    y 量高低，两根线是横的；x 量左右，两根线是竖的
 *   data-from、data-to   量的两头，写选择器，取那个元素的正中
 *   data-reach   线拉到哪里为止：一个位置（只往一边拉）或两个位置（往两边拉）
 *   data-line    带箭头的那段画在哪里；不写就只拉两根线，用来把选中的一格接到下一步
 *   data-pull    两头都拉（both，不写就是它），只拉一头（from、to；另一头本来就有一根线，比如地面），或都不拉（none）
 *   位置写成「选择器@边」：left、right、top、bottom、x（横向正中）、y（纵向正中），后面可以加减像素，如 #cell@right-24；
 *   前面不写选择器就是整块画面。
 *
 *   const lines = MusekitDimension.mount('#stage', { move(t, from, to) {…} });
 *   lines.show('saddle')          换到这一处；show(['a', 'b']) 同时画两处；show(null) 都收起来；第二个参数 true 直接到位
 *   lines.open(row, plate)        把表里的一行展开成旁边的一块图版：两根线从行的两条边拉到图版的两个角；open(null) 收起来
 *   lines.refresh()               页面自己换了版面、挪了东西以后调一次
 *   lines.step(秒)                自己推时间：mount 时写 manual: true，录屏和测试用
 *   move 在每一帧画线之前调一次，t 从 0 到 1，东西要挪位置、放大时在这里挪，线会跟着它走。
 *
 * 那一格在线到位以后写上 data-on，并一直带着 --shown（0 到 1），淡入淡出由页面的 CSS 写。
 * 颜色和粗细取自 --color-accent、--color-ink、--color-paper、--rule-state。
 * 海报、幻灯片也用它画：mount 时写 still: true，全部标注直接画好。
 * 要求减少动态时直接到位。没有人动它，就什么都不画。
 */
(function (root) {
  'use strict';

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  const part = (t, a, b) => ease(clamp((t - a) / (b - a)));
  const SECONDS = 1.05, HEAD = 26;

  /*
   * 一处标注走到 p（0 到 1）时画什么。main 是量的方向，cross 是另一个方向。
   *   from、to：{ main, cross } 量的两头；reach：[拉到哪] 或 [这边, 那边]；line：带箭头的那段在 cross 的哪里，null 就只拉线
   * 返回 rules（拉出来的线）、bars（尺寸线）和 heads（箭头，尖在 main 上，dir 是尖朝哪边）。
   */
  function dimension({ from, to, reach, line, pull = 'both', p = 1, head = HEAD }) {
    const rules = [], bars = [], heads = [];
    if (p <= 0) return { rules, bars, heads };
    const out = part(p, 0, 0.75);
    for (const [name, end] of [['from', from], ['to', to]]) {
      if (pull !== 'both' && pull !== name) continue;
      const far = reach.length > 1 ? reach : [end.cross, reach[0]];
      rules.push({ main: end.main, a: mix(end.cross, far[0], out), b: mix(end.cross, far[1], out) });
    }
    if (line == null) return { rules, bars, heads };
    const grown = part(p, 0.5, 1), lo = Math.min(from.main, to.main), hi = Math.max(from.main, to.main), mid = (lo + hi) / 2;
    if (grown <= 0) return { rules, bars, heads };
    if (hi - lo >= head * 2.6) {
      bars.push({ cross: line, a: mix(mid, lo, grown), b: mix(mid, hi, grown) });
      if (grown > 0.96) heads.push({ cross: line, main: lo, dir: -1 }, { cross: line, main: hi, dir: 1 });
    } else {
      // 夹不下两个箭头：箭头挪到外面，从两边往里指
      const tail = head * 2.6 * grown;
      bars.push({ cross: line, a: lo - tail, b: lo }, { cross: line, a: hi, b: hi + tail });
      heads.push({ cross: line, main: lo, dir: 1 }, { cross: line, main: hi, dir: -1 });
    }
    return { rules, bars, heads };
  }

  // 一行展开成图版：四个角按图版在右边还是在下面取，线先沿着行的两条边走，再拉到图版的角上
  function callout(row, plate) {
    const side = plate.left >= row.right - 1;
    return side
      ? { fill: [[row.right, row.top], [plate.left, plate.top], [plate.left, plate.bottom], [row.right, row.bottom]],
        lines: [[[row.left, row.top], [row.right, row.top], [plate.left, plate.top], [plate.right, plate.top]], [[row.left, row.bottom], [row.right, row.bottom], [plate.left, plate.bottom]]] }
      : { fill: [[row.left, row.bottom], [plate.left, plate.top], [plate.right, plate.top], [row.right, row.bottom]],
        lines: [[[row.left, row.top], [row.left, row.bottom], [plate.left, plate.top], [plate.left, plate.bottom]], [[row.right, row.top], [row.right, row.bottom], [plate.right, plate.top], [plate.right, plate.bottom]]] };
  }

  // 「#cell@right-24」→ { selector, side, shift }
  function place(text) {
    const m = /^(.*?)@(left|right|top|bottom|x|y)\s*([+-]\d+(?:\.\d+)?)?$/.exec(String(text).trim());
    if (!m) throw new Error(`尺寸线的位置「${text}」读不懂，写成 #cell@right 或 @left 这样`);
    return { selector: m[1].trim(), side: m[2], shift: Number(m[3] || 0) };
  }

  const NS = 'http://www.w3.org/2000/svg';
  const n1 = (v) => Math.round(v * 10) / 10;

  function mount(where, options = {}) {
    const stage = typeof where === 'string' ? document.querySelector(where) : where;
    const seconds = options.seconds || SECONDS, calm = matchMedia('(prefers-reduced-motion: reduce)');
    if (getComputedStyle(stage).position === 'static') stage.style.position = 'relative';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none';
    if (options.layer !== undefined) svg.style.zIndex = options.layer;
    stage.append(svg);
    stage.dataset.measured = '';   // 台面里可以再套一个台面，各管各的尺寸

    const dims = new Map([...stage.querySelectorAll('[data-dim]')].map((el) => [el.dataset.dim, el]));
    const names = (v) => (v == null ? [] : [].concat(v)).filter((k) => dims.has(k));
    let now = options.still ? [...dims.keys()] : [], before = [], want = now, t = 1;
    let call = null;   // { row, plate, box: 画着的那一行 }
    let frame = 0, last = 0;

    const find = (q) => (q ? document.querySelector(q) : stage);
    let base;
    const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left - base.left, right: r.right - base.left, top: r.top - base.top, bottom: r.bottom - base.top, x: (r.left + r.right) / 2 - base.left, y: (r.top + r.bottom) / 2 - base.top }; };
    const at = (text) => { const q = place(text); return box(find(q.selector))[q.side] + q.shift; };
    const read = (el) => {
      const d = el.dataset, up = d.axis !== 'x', a = box(find(d.from)), b = box(find(d.to));
      const end = (r) => (up ? { main: r.y, cross: r.x } : { main: r.x, cross: r.y });
      return { up, pull: d.pull || 'both', from: end(a), to: end(b), reach: d.reach.trim().split(/\s+/).map(at), line: d.line ? at(d.line) : null, head: Number(d.head) || HEAD };
    };
    const shown = (k) => (now.includes(k) ? (before.includes(k) ? 1 : clamp((t - 0.42) / 0.58)) : before.includes(k) ? 1 - clamp(t / 0.42) : 0);

    function draw() {
      if (options.move) options.move(ease(t), before, now);
      base = stage.getBoundingClientRect();
      const out = [], line = (x1, y1, x2, y2) => out.push(`<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}"/>`);
      for (const [k, el] of dims) {
        if (el.closest('[data-measured]') !== stage) continue;
        const p = shown(k);
        el.style.setProperty('--shown', String(Math.round(part(p, 0.55, 1) * 1000) / 1000));
        if (p > 0.98 && now.includes(k)) el.dataset.on = ''; else delete el.dataset.on;
        if (p <= 0) continue;
        const d = read(el), g = dimension({ ...d, p }), s = d.head / HEAD;
        for (const r of g.rules) d.up ? line(r.a, r.main, r.b, r.main) : line(r.main, r.a, r.main, r.b);
        for (const r of g.bars) d.up ? line(r.cross, r.a, r.cross, r.b) : line(r.a, r.cross, r.b, r.cross);
        for (const h of g.heads) out.push(`<path d="M0 0L-26 -4.8L-26 4.8Z" transform="translate(${n1(d.up ? h.cross : h.main)} ${n1(d.up ? h.main : h.cross)}) rotate(${d.up ? 90 * h.dir : h.dir > 0 ? 0 : 180}) scale(${n1(s)})"/>`);
      }
      let sheet = '';
      if (call) {
        const r = call.box, c = callout({ left: r.left, right: r.right, top: r.y - r.h / 2, bottom: r.y + r.h / 2 }, box(call.plate)), path = (ps) => ps.map((q) => q.map(n1).join(' ')).join('L');
        sheet = `<path d="M${path(c.fill)}Z" fill="var(--color-paper)"/>`;
        out.push(`<path d="${c.lines.map((l) => `M${path(l)}`).join('')}" fill="none" stroke-linejoin="round"/>`);
      }
      svg.innerHTML = `${sheet}<g stroke="var(--color-accent)" stroke-width="var(--rule-state, 2.5px)" fill="var(--color-accent)">${out.join('').replace(/<path d="M0 0/g, '<path stroke="none" d="M0 0')}</g>`;
    }

    const aim = () => { base = stage.getBoundingClientRect(); const r = box(call.row); return { left: r.left, right: r.right, y: r.y, h: r.bottom - r.top }; };
    function step(dt) {
      let busy = false;
      if (t < 1) { t = calm.matches ? 1 : Math.min(1, t + (dt / seconds) * (want === now ? 1 : 1.8)); busy = true; }
      if (t >= 1 && want !== now) { before = now; now = want; t = calm.matches ? 1 : 0; busy = true; }
      if (call) {
        const to = aim(), g = calm.matches ? 1 : 1 - Math.exp(-dt * 10);
        for (const k of Object.keys(to)) if (Math.abs(call.box[k] - to[k]) > 0.3) { call.box[k] = mix(call.box[k], to[k], g); busy = true; } else call.box[k] = to[k];
      }
      draw();
      return busy;
    }
    const loop = (ms) => { frame = 0; if (step(Math.min(0.05, (ms - last) / 1000))) { last = ms; frame = requestAnimationFrame(loop); } };
    const wake = () => { if (!frame && !options.manual) { last = performance.now(); frame = requestAnimationFrame(loop); } };

    const api = {
      get now() { return now; },
      show(v, instant) {
        const next = names(v), same = (a, b) => a.length === b.length && a.every((k) => b.includes(k));
        if (instant || options.still) { before = now = want = next; t = 1; draw(); return; }
        if (same(next, want)) return;
        want = same(next, now) ? now : next;
        wake();
      },
      open(row, plate, instant) {
        if (!row) { call = null; draw(); return; }
        const old = call && call.box;
        call = { row, plate };
        call.box = old && !instant ? old : aim();
        draw();
        wake();
      },
      refresh() { if (call) call.box = aim(); draw(); },
      step,
      destroy() { cancelAnimationFrame(frame); watch.disconnect(); svg.remove(); delete stage.dataset.measured; },
    };
    const watch = new ResizeObserver(() => api.refresh());
    watch.observe(stage);
    document.fonts.ready.then(() => api.refresh());
    draw();
    return api;
  }

  root.MusekitDimension = { mount, dimension, callout, place };
})(typeof globalThis === 'undefined' ? this : globalThis);
