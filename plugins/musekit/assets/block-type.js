/*
 * Musekit 撑满的大字：一行字按墨迹的宽和高撑满一块板。
 *
 * 用法：把本文件复制进作品目录，用带 src="block-type.js" 的 script 标签引入（经典脚本，
 * file:// 下也能运行），得到全局对象 MusekitBlockType。没有依赖，不访问网络。
 *
 *   <h1 class="board" aria-label="造物集市"><span data-fill="40">造物</span></h1>
 *   MusekitBlockType.start()
 *
 *   fill   一个元素撑满它的父元素。父元素要有确定的宽高，并且是定位元素；父元素是行内元素时设成 block。
 *          data-fill 写四边留多少（像素，照 CSS 的次序写一到四个数）。宽靠字号到位，高靠上下拉伸到位，
 *          页面里仍然是真的文字，能选、能读屏。返回 { size, stretch }。
 *   start  等字体到了把页面里所有 data-fill 都撑一遍，父元素变宽变高时再撑；返回停止监听的函数。
 *   place  只算不碰页面：给墨迹在 1000px 字号下的四个量和板的内框，返回字号、拉伸和位置。
 *
 * 拉伸只在 0.72 到 1.4 之间：再压就矮得像踩扁了，再拉横画会粗过竖画。超出时停在边上，字在板里上下居中，
 * 并把 data-short="yes" 写在元素上：该改的是板的高矮或分几行，不是字。横画本来就细的宋体能拉得更长，
 * 用 data-stretch="0.72 1.9" 给这一行另写一个范围。
 * 版面固定的成品（海报、幻灯片）撑好以后，把写在元素上的 style 留在 HTML 里，成品就不用带这个脚本。
 */
(function (root) {
  'use strict';

  const LOW = 0.72, HIGH = 1.4, EM = 1000;
  const r2 = (v) => Math.round(v * 100) / 100;

  // ink: { left, right, ascent, descent } 从起笔点和基线量出的墨迹，font: { ascent, descent } 是字体自己的上下高，都按 1000px 字号
  function place(ink, font, box, [low, high] = [LOW, HIGH]) {
    const size = (box.width / (ink.left + ink.right)) * EM, k = size / EM;
    const want = box.height / ((ink.ascent + ink.descent) * k);
    const stretch = Math.min(high, Math.max(low, want));
    const tall = (ink.ascent + ink.descent) * k * stretch;
    // line-height 为 1 的行里，基线离行顶多远
    const base = ((EM - font.ascent - font.descent) / 2 + font.ascent) * k;
    return {
      size: r2(size),
      stretch: Math.round(stretch * 1000) / 1000,
      left: r2(box.left + ink.left * k),
      top: r2(box.top + (box.height - tall) / 2 - (base - ink.ascent * k) * stretch),
      short: want < low || want > high,
    };
  }

  function sides(text) {
    const [t, r = t, b = t, l = r] = String(text || '0').trim().split(/[\s,]+/).map(Number);
    return { t, r, b, l };
  }

  function fill(el) {
    const board = el.parentElement, pad = sides(el.dataset.fill), css = getComputedStyle(el);
    if (getComputedStyle(board).position === 'static') board.style.position = 'relative';
    const g = document.createElement('canvas').getContext('2d');
    g.font = `${css.fontWeight} ${EM}px ${css.fontFamily}`;
    const m = g.measureText(el.textContent);
    const at = place(
      { left: m.actualBoundingBoxLeft, right: m.actualBoundingBoxRight, ascent: m.actualBoundingBoxAscent, descent: m.actualBoundingBoxDescent },
      { ascent: m.fontBoundingBoxAscent, descent: m.fontBoundingBoxDescent },
      { left: pad.l, top: pad.t, width: board.clientWidth - pad.l - pad.r, height: board.clientHeight - pad.t - pad.b },
      el.dataset.stretch ? el.dataset.stretch.trim().split(/[\s,]+/).map(Number) : undefined,
    );
    Object.assign(el.style, {
      position: 'absolute', left: `${at.left}px`, top: `${at.top}px`, margin: '0', whiteSpace: 'nowrap', letterSpacing: '0',
      fontSize: `${at.size}px`, lineHeight: '1', transformOrigin: '0 0', transform: `scaleY(${at.stretch})`,
    });
    if (at.short) el.dataset.short = 'yes'; else delete el.dataset.short;
    return at;
  }

  function start(scope) {
    const all = [...(scope || document).querySelectorAll('[data-fill]')];
    const run = () => all.forEach(fill);
    const watch = new ResizeObserver(run);
    const load = all.map((el) => { const css = getComputedStyle(el); return document.fonts.load(`${css.fontWeight} 100px ${css.fontFamily}`, `${el.textContent}A`); });
    run();
    Promise.all(load).then(run, run);
    // 基线由排在最前面的字体定，哪怕这行字里没有它的字：晚到的字体也要再撑一遍
    document.fonts.addEventListener('loadingdone', run);
    all.forEach((el) => watch.observe(el.parentElement));
    return () => { watch.disconnect(); document.fonts.removeEventListener('loadingdone', run); };
  }

  root.MusekitBlockType = { fill, start, place };
})(typeof globalThis === 'undefined' ? this : globalThis);
