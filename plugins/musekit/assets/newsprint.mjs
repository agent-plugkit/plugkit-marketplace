#!/usr/bin/env node
/*
 * Musekit 新闻照片：把一张照片印到新闻纸上，出一张带细网点的灰度图。
 *
 * 用法：把本文件复制进作品目录，在能解析 Playwright 的目录里运行（和检查脚本 inspect_page.mjs
 * 一样）：
 *
 *   node newsprint.mjs photo.jpg --width 984 --crop 0.08,0.03,0.89,0.95 --out photo-print.webp
 *
 * 选项：
 *   --width PX        照片在版面里的宽，按 CSS 像素；必填
 *   --crop X,Y,W,H    先裁再印，四个数都是占原图的比例 0-1（默认 0,0,1,1）
 *   --cell PX         网点的格距（默认 3.7），凑近看得见点，退后是一张清楚的照片
 *   --dots 0-1        网点占多重（默认 0.5）：0 是普通灰度照片，1 只剩网点，脸会碎
 *   --gamma N         中间调，小于 1 提亮（默认 0.92），暗的照片用 0.8
 *   --dpr N           出几倍像素（默认 1），网点的大小不变
 *   --out FILE        .webp、.png 或 .jpg（默认 <照片名>-print.webp，放在照片旁边）
 *
 * 出来的图里白的地方就是纸：页面里放在纸色上，写 mix-blend-mode: multiply。
 *
 * 印好的图不缩放，一缩网点就糊成波纹。版面有几种宽度就各印一张，中间的宽度用
 * object-fit: none 裁两边。file:// 打开的页面也能用，它只是一张图。
 *
 * 输出一行 JSON：图的像素尺寸和写出的文件。
 */
import { readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, extname, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { realpathSync } from "node:fs";

export const usage = "Usage: node newsprint.mjs <photo> --width PX [--crop X,Y,W,H] [--cell PX] [--dots 0-1] [--gamma N] [--dpr N] [--out FILE]";

const MIME = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

export function parseArgs(argv) {
  const [photo, ...args] = argv;
  if (!photo || photo.startsWith("--")) throw new Error(usage);
  const opts = { photo, width: 0, crop: "0,0,1,1", cell: 3.7, dots: 0.5, gamma: 0.92, dpr: 1 };
  while (args.length) {
    const key = args.shift();
    if (!["--width", "--crop", "--cell", "--dots", "--gamma", "--dpr", "--out"].includes(key) || !args.length) throw new Error(`Unknown or incomplete option ${key}\n${usage}`);
    opts[key.slice(2)] = args.shift();
  }
  for (const [key, min, max] of [["width", 40, 6000], ["cell", 2, 40], ["dots", 0, 1], ["gamma", 0.3, 3], ["dpr", 1, 3]]) {
    opts[key] = Number(opts[key]);
    if (!(opts[key] >= min && opts[key] <= max)) throw new Error(`--${key} must be ${min}-${max}\n${usage}`);
  }
  opts.crop = String(opts.crop).split(",").map(Number);
  const [x, y, w, h] = opts.crop;
  if (opts.crop.length !== 4 || !(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 1.0001 && y + h <= 1.0001)) throw new Error(`--crop must be four shares of the photo that stay inside it\n${usage}`);
  opts.out ||= join(dirname(photo), `${basename(photo, extname(photo))}-print.webp`);
  for (const file of [photo, opts.out]) if (!MIME[extname(file).toLowerCase()]) throw new Error(`${file}: use a JPEG, PNG or WebP image`);
  return opts;
}

// Runs in the page. The photo comes in as a data URL, so the canvas is never tainted.
async function press({ photo, crop, width, cell, dots, gamma, dpr, type }) {
  const img = new Image();
  await new Promise((ok, fail) => { img.onload = ok; img.onerror = () => fail(new Error("image failed to decode")); img.src = photo; });
  const [cx, cy, cw, ch] = crop, sw = img.naturalWidth * cw, sh = img.naturalHeight * ch;
  // Draw and screen at twice the output, then halve: the dots come out round, not stepped.
  const W = Math.round(width * dpr), H = Math.round((W * sh) / sw), w = W * 2, h = H * 2, k = 2 * dpr;
  const canvas = (a, b) => { const c = document.createElement("canvas"); c.width = a; c.height = b; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; return [c, g]; };
  const read = (filter) => { const [c, g] = canvas(w, h); g.filter = filter; g.drawImage(img, img.naturalWidth * cx, img.naturalHeight * cy, sw, sh, 0, 0, w, h); return g.getImageData(0, 0, w, h); };
  const sharp = read("none"), soft = read(`blur(${1.5 * k}px)`).data, d = sharp.data, tone = new Float32Array(w * h), count = new Uint32Array(256);
  const lum = (a, i) => 0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2];
  for (let i = 0; i < tone.length; i++) {
    const v = lum(d, i * 4);
    tone[i] = Math.min(255, Math.max(0, v + 0.7 * (v - lum(soft, i * 4))));
    count[tone[i] | 0]++;
  }
  // Stretch the tones so that the darkest and lightest hundredth reach ink and paper.
  const level = (share) => { let sum = 0; for (let v = 0; v < 256; v++) if ((sum += count[v]) >= share * tone.length) return v; return 255; };
  const lo = level(0.01), hi = Math.max(lo + 1, level(0.99));
  // The screen is a 45° dot pattern; ranked by area, so half ink prints as half the paper.
  const RANK = new Float32Array(1025), n = 256;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) RANK[Math.floor(((Math.cos((2 * Math.PI * i) / n) + Math.cos((2 * Math.PI * j) / n)) / 4 + 0.5) * 1024)] += 1 / (n * n);
  for (let i = 1; i < RANK.length; i++) RANK[i] += RANK[i - 1];
  const step = (2 * Math.PI * Math.SQRT1_2) / (cell * k), edge = 4;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const g = Math.min(1, Math.max(0, (tone[i] - lo) / (hi - lo))) ** gamma;
    const s = RANK[Math.floor(((Math.cos((x + y) * step) + Math.cos((y - x) * step)) / 4 + 0.5) * 1024)];
    const dot = Math.min(1, Math.max(0, (g - s) * edge + 0.5));
    // Newspaper ink never gets fully black.
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255 * (0.09 + 0.91 * (g * (1 - dots) + dot * dots));
    d[i * 4 + 3] = 255;
  }
  const [big, bg] = canvas(w, h), [out, og] = canvas(W, H);
  bg.putImageData(sharp, 0, 0);
  og.drawImage(big, 0, 0, W, H);
  return { width: W, height: H, image: out.toDataURL(type, 0.86) };
}

export function playwrightCacheDir(env = process.env, platform = process.platform) {
  if (env.MUSEKIT_CACHE_DIR !== undefined) return env.MUSEKIT_CACHE_DIR;
  if (env.XDG_CACHE_HOME) return join(env.XDG_CACHE_HOME, "musekit");
  if (platform === "win32" && env.LOCALAPPDATA) return join(env.LOCALAPPDATA, "musekit", "Cache");
  return join(homedir(), ".cache", "musekit");
}

export function loadPlaywright(env = process.env) {
  try {
    return createRequire(join(process.cwd(), "package.json"))("playwright");
  } catch {}
  const cache = playwrightCacheDir(env);
  if (cache) {
    try {
      return createRequire(join(cache, "package.json"))("playwright");
    } catch {}
  }
  throw new Error("Playwright is unavailable in this working directory or the shared Musekit cache.");
}

export async function newsprint(opts) {
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(), { crop, width, cell, dots, gamma, dpr } = opts;
    const photo = `data:${MIME[extname(opts.photo).toLowerCase()]};base64,${(await readFile(opts.photo)).toString("base64")}`;
    const r = await page.evaluate(press, { photo, crop, width, cell, dots, gamma, dpr, type: MIME[extname(opts.out).toLowerCase()] });
    const out = resolve(opts.out);
    await writeFile(out, Buffer.from(r.image.split(",")[1], "base64"));
    return { width: r.width, height: r.height, out };
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    console.log(JSON.stringify(await newsprint(parseArgs(process.argv.slice(2)))));
  } catch (error) {
    console.error(error.message);
    if (/Playwright is unavailable/.test(error.message))
      console.error('Fix: mkdir -p "${XDG_CACHE_HOME:-$HOME/.cache}/musekit" && (cd "${XDG_CACHE_HOME:-$HOME/.cache}/musekit" && ([ -f package.json ] || npm init -y >/dev/null) && npm install --no-save playwright && npx playwright install chromium)');
    process.exitCode = 1;
  }
}
