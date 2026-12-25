#!/usr/bin/env node
// Shared render-and-check script for page-shaped artwork (posters, covers, slide decks, web pages) and for
// data figures exported as SVG.
// It exports and screenshots the real page, then reports what a machine can measure.
// It never judges the design: every finding is a lead for the visual review.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { realpathSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, extname, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

export const usage = `Usage: node inspect_page.mjs <page.html|URL> [options]
A local page may carry a query or a hash for a state: index.html?loading.

Poster or cover (fixed canvas):
  --canvas WxH          viewport equals the canvas; exports <name>.png next to the HTML
  --scale 1|2           pixel ratio of the exported PNG (default 1)
  --margin N|T,R,B,L    px every text's ink must stay inside (CSS order); text no larger than the size-meta token
                        and hanging punctuation may sit outside. 0 turns the check off
Slide deck (one HTML, every slide a fixed canvas):
  --canvas WxH --slides SELECTOR
                        checks each element matching SELECTOR (e.g. .slide) on its own, in the print layout;
                        exports <name>-slides/01.png…, <name>.pdf and an overview sheet in colour and grey;
                        reports blurred shadows and backdrop-filter, which the PDF does not show as the PNG does;
                        text is kept inside style.md's margin token unless --margin says otherwise
Data figure (an SVG with live text, such as matplotlib with svg.fonttype "none"):
  <figure.svg>          the canvas is the SVG's own size; the SVG is rendered inline in <name>-svg.html in --out and
                        shot there as <name>-svg.png, so nothing the plotting script wrote is replaced. Fonts are also
                        compared with the faces style.md names: any other face is reported as a substitute
Web page:
  --viewports LIST      e.g. 1440x900,768x1024,375x812 (the default)
  --flow FILE.mjs       optional task path, run at the first and last viewport; default export
                        async ({ page, viewport, shot, check, tabs, log }). check(label) looks for covered, clipped
                        and overflowing text, for facts broken where they should not be, and for colours
                        off the palette and fallback fonts the first screen did not show. tabs() also compares the
                        screen with and without focus, so a focus style a fill covers is reported. shot(name, selector)
                        shoots an element that fits the screen whole, scrolled into view
Both:
  --out DIR             screenshots and report.json (default: review/ next to the HTML; a file already in a
                        review/ folder writes there)
  --facts FILE          one exact fact per line; counted in the rendered text. A "|" marks where the fact may
                        break across lines (e.g. "河岸图书节 |2027"); a break anywhere else is reported.
                        A fact matches whole words and numbers, and runs into the next block only at a "|" or
                        when it takes that block whole; one the page spaces otherwise is reported with its reading
  --style FILE          style.md for breakpoints and palette (default: style.md next to the HTML, or next to
                        the review/ folder it sits in)
  --ready JS            extra condition to wait for, e.g. "document.body.dataset.ready === '1'"
  --browser NAME        chromium (default), chrome or msedge

When style.md follows the system light/dark setting (it has a prefers-color-scheme: dark block), each web viewport
is also opened in dark and shot as web-<WxH>-dark-fold.png and -dark-full.png; colours on the first viewport are
checked against the dark palette, and rules that name a colour (avoid, and backdrop against the dark ceiling) are
measured again. The sweep, keyboard, reduced-motion and flow runs stay in light.
The short screens the sweep visits (1366x768, 1280x720, 1024x768, 375x667) are also shot at the first screen
(web-<WxH>-fold.png) unless --viewports already lists them.
The sweep also visits both sides of every width the page's own @media rules switch at (container queries are not swept).
A font asked for first, or loaded with @font-face, that the page does not get is reported as not loaded.
Text is held to WCAG contrast, 4.5:1 or 3:1 for large text, against the ground just around its strokes (a halo or
shadow counts as ground); text on one flat style.md colour is left to its pairing table. Posters, each slide and each
web viewport are read in light, a screen at a time; disabled controls and reader-only text are skipped.
A position: sticky element that scrolls away (its box ends right after it, or an overflow holds it) is reported.
Layout rules listed under "机检" in style.md are measured on elements marked data-mk="<role>"; unmarked roles are
reported as not measured. sink and backdrop are read off screenshots: on posters, on each slide of a deck, and on web
pages at each viewport and in the sweep; in the dark run only backdrop is measured again, at each viewport.
Mark intentionally clipped or decorative text (a marquee strip) with data-inspect-ignore. Text the page folds on
purpose and lets the reader open (a result line collapsed to two lines) may carry it while folded; take it off when
opened and check the opened state in the flow. Never mark stickers or
other overlays with it: an ignored element is no longer checked for covering text.
Requires Playwright in the current working directory and an installed browser.
The report lists machine findings; visual review remains the author's job.`;

const DEFAULT_VIEWPORTS = "1440x900,768x1024,375x812";
const SWEEP_BASE = [320, 360, 375, 414, 600, 768, 900, 1024, 1280, 1440, 1680, 1920];
const SWEEP_HEIGHT = 900;
// Short screens (laptops, landscape tablets, small phones) where the first screen gets crowded.
const SHORT_VIEWPORTS = [[1366, 768], [1280, 720], [1024, 768], [375, 667]];
const THUMBS = [0.25, 0.35];

const size = (text, flag) => {
  const m = /^(\d+)x(\d+)$/.exec(text || "");
  if (!m) throw new Error(`${flag} expects WxH, got ${text}\n\n${usage}`);
  return { width: Number(m[1]), height: Number(m[2]) };
};

export function parseArgs(argv) {
  const args = [...argv];
  const input = args.shift();
  if (!input || input.startsWith("--")) throw new Error(usage);
  const opts = { input, browser: "chromium", scale: 1 };
  const known = ["--canvas", "--slides", "--scale", "--viewports", "--flow", "--out", "--facts", "--style", "--ready", "--browser", "--margin"];
  while (args.length) {
    const key = args.shift();
    if (!known.includes(key) || !args.length) throw new Error(`Unknown or incomplete option ${key}\n\n${usage}`);
    opts[key.slice(2)] = args.shift();
  }
  opts.svg = /\.svg$/i.test(input) && !/^https?:\/\//.test(input);
  if (opts.svg && (opts.canvas || opts.viewports || opts.slides || opts.flow))
    throw new Error(`An SVG figure is checked at its own size: --canvas, --viewports, --slides and --flow do not apply\n\n${usage}`);
  if (opts.canvas && opts.viewports) throw new Error(`Use --canvas or --viewports, not both\n\n${usage}`);
  if (opts.canvas && opts.flow) throw new Error(`--flow is for web pages\n\n${usage}`);
  if (opts.slides && !opts.canvas) throw new Error(`--slides needs --canvas WxH\n\n${usage}`);
  if (opts.margin !== undefined) {
    if (!opts.canvas) throw new Error(`--margin is for a fixed canvas (--canvas)\n\n${usage}`);
    const m = opts.margin.split(",").map((v) => Number(v.trim()));
    if (![1, 4].includes(m.length) || m.some((v) => !Number.isFinite(v) || v < 0)) throw new Error(`--margin expects N or T,R,B,L in px, got ${opts.margin}\n\n${usage}`);
    opts.margin = m.length === 1 ? [m[0], m[0], m[0], m[0]] : m;
  }
  if (!["chromium", "chrome", "msedge"].includes(opts.browser)) throw new Error(usage);
  opts.scale = Number(opts.scale);
  if (![1, 2].includes(opts.scale)) throw new Error(`--scale must be 1 or 2\n\n${usage}`);
  if (opts.canvas) opts.canvas = size(opts.canvas, "--canvas");
  else if (!opts.svg) opts.viewports = (opts.viewports || DEFAULT_VIEWPORTS).split(",").map((v) => size(v.trim(), "--viewports"));
  return opts;
}

// A style that follows the system light/dark setting redefines some tokens in this block.
const DARK_BLOCK = /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{([^}]*)\}\s*\}/;

// Colour tokens are hex or rgb()/rgba(); the page's colours are compared on r,g,b only, as the audit does.
function colourTokens(text) {
  const out = [];
  for (const m of text.matchAll(/--((?:color|data)-[\w-]+):\s*(#[0-9a-fA-F]{3,8})\b/g)) out.push([m[1], hexToRgb(m[2])]);
  for (const m of text.matchAll(/--((?:color|data)-[\w-]+):\s*rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/g))
    out.push([m[1], [m[2], m[3], m[4]].map((n) => Math.round(Number(n))).join(",")]);
  return out;
}

// The colours of the blurred layers in shadow tokens. A deck redraws those layers as blurred blocks in the same
// colour (see pdfRisks), so on slides they count as palette colours. A layer without blur stays a box-shadow
// and adds nothing: an inset white highlight does not put white on the palette.
function softShadowColours(text) {
  const out = [];
  for (const m of text.matchAll(/--[\w-]*(?:elevation|shadow)[\w-]*:\s*([^;]+);/g))
    for (const layer of m[1].split(/,(?![^(]*\))/)) {
      const colour = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/.exec(layer);
      if (!colour) continue;
      const lengths = layer.replace(colour[0], "").match(/-?[\d.]+(?:px)?/g) || [];
      if (!(parseFloat(lengths[2]) > 0)) continue;
      out.push(colour[0].startsWith("#") ? hexToRgb(colour[0]) : colour[0].match(/[\d.]+/g).slice(0, 3).map((n) => Math.round(Number(n))).join(","));
    }
  return [...new Set(out)];
}

// style.md: breakpoint edges become sweep widths; colour tokens become the palette, one per scheme.
export function readStyle(text) {
  const breakpoints = new Set();
  for (const m of text.matchAll(/\((min|max)-width:\s*(\d+)px\)/g)) {
    const n = Number(m[2]);
    if (m[1] === "min") breakpoints.add(n - 1).add(n);
    else breakpoints.add(n).add(n + 1);
  }
  const vars = (body) => Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const dark = DARK_BLOCK.exec(text);
  const light = colourTokens(dark ? text.replace(dark[0], "") : text);
  const unique = (entries) => [...new Set(entries.map(([, rgb]) => rgb))].filter(Boolean);
  const replaced = dark ? new Set(Object.keys(vars(dark[1]))) : new Set();
  const palette = unique(light);
  // In dark, the light colours the dark block does not replace are still in use.
  const darkPalette = dark ? unique([...light.filter(([name]) => !replaced.has(name)), ...colourTokens(dark[1])]) : [];
  // Token blocks in source order: the base :root, the dark block, then each @media block that redefines some of them.
  const css = (/```css\n([\s\S]*?)```/.exec(text) || [])[1] || "";
  const tokens = [];
  const base = /^:root\s*\{([^}]*)\}/m.exec(css);
  if (base) tokens.push({ vars: vars(base[1]) });
  const darkCss = DARK_BLOCK.exec(css);
  if (darkCss) tokens.push({ scheme: "dark", vars: vars(darkCss[1]) });
  for (const m of css.matchAll(/@media\s*\((min|max)-width:\s*(\d+)px\)\s*\{\s*:root\s*\{([^}]*)\}\s*\}/g))
    tokens.push({ [m[1]]: Number(m[2]), vars: vars(m[3]) });
  const block = /```json musekit-checks\n([\s\S]*?)```/.exec(text);
  const rules = block ? JSON.parse(block[1]).rules || [] : [];
  return { breakpoints: [...breakpoints].sort((a, b) => a - b), palette, softShadows: softShadowColours(text), dark: !!dark, darkPalette, tokens, rules };
}

// Token values in force at a given width and colour scheme, as the page's own media queries would apply them.
export function tokensAt(blocks, width, scheme = "light") {
  const out = {};
  for (const b of blocks || []) {
    if (b.scheme && b.scheme !== scheme) continue;
    if ((b.max === undefined || width <= b.max) && (b.min === undefined || width >= b.min)) Object.assign(out, b.vars);
  }
  return out;
}

// Rule thresholds name tokens; turn them into numbers (colours into rgb) for one width.
export function resolveRules(rules, blocks, width, scheme = "light") {
  const values = tokensAt(blocks, width, scheme);
  return rules.map((rule) => {
    const out = { ...rule, values: {} };
    for (const key of ["max", "min", "tolerance"]) {
      if (!(key in rule)) continue;
      const raw = typeof rule[key] === "number" ? rule[key] : values[rule[key]];
      const n = parseFloat(raw);
      if (Number.isFinite(n)) out.values[key] = n;
      else out.unresolved = `${rule[key]}`;
    }
    for (const key of ["avoid", "ceiling"]) {
      if (!rule[key]) continue;
      const rgb = values[`color-${rule[key]}`] && hexToRgb(values[`color-${rule[key]}`]);
      if (rgb) out.values[key] = rgb;
      else out.unresolved = `color-${rule[key]}`;
    }
    return out;
  });
}

// The faces style.md names: the first family of each font token. A figure drawn in any other face is a substitute.
export function styleFonts(blocks) {
  const vars = blocks?.[0]?.vars || {};
  const first = (stack) => stack.split(",")[0].trim().replace(/^["']|["']$/g, "");
  return [...new Set(Object.entries(vars).filter(([k]) => k.startsWith("font-")).map(([, v]) => first(v)).filter(Boolean))];
}

// The size an SVG is shown at, in CSS px: its width and height (px, pt, pc, in, cm, mm or unitless), else its viewBox.
export function svgSize(text) {
  const root = /<svg\b[^>]*>/i.exec(text)?.[0];
  if (!root) throw new Error("Not an SVG: no <svg> element");
  const attr = (n) => new RegExp(`\\s${n}\\s*=\\s*["']([^"']*)["']`).exec(root)?.[1];
  const unit = { "": 1, px: 1, pt: 4 / 3, pc: 16, in: 96, cm: 96 / 2.54, mm: 96 / 25.4 };
  const length = (v) => { const m = /^\s*([\d.]+)\s*(px|pt|pc|in|cm|mm)?\s*$/.exec(v || ""); return m ? Number(m[1]) * unit[m[2] || ""] : NaN; };
  const box = (attr("viewBox") || "").trim().split(/[\s,]+/).map(Number);
  const width = length(attr("width")) || box[2], height = length(attr("height")) || box[3];
  if (!(width > 0 && height > 0)) throw new Error("The SVG gives no width and height, nor a viewBox, to check it at");
  return { width: Math.round(width), height: Math.round(height) };
}

// An HTML page that shows the SVG inline at its size, so its text and paints are in the DOM the checks read.
// Relative links in the SVG still resolve from the SVG's own folder.
export function svgPage(text, { width, height }, folderUrl) {
  const svg = text.replace(/^\uFEFF?\s*(<\?xml[^>]*\?>\s*)?(<!DOCTYPE[^>]*>\s*)?/i, "");
  return `<!doctype html><meta charset="utf-8"><base href="${folderUrl}"><style>html,body{margin:0}body>svg{display:block;width:${width}px;height:${height}px}</style>\n${svg}`;
}

export function hexToRgb(hex) {
  let h = hex.slice(1);
  if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
  if (h.length !== 6 && h.length !== 8) return undefined;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(",");
}

export function sweepSizes(viewports, breakpoints) {
  const all = new Set([...SWEEP_BASE, ...breakpoints, ...viewports.map((v) => v.width)]);
  const widths = [...all].filter((w) => w >= 280 && w <= 2560).sort((a, b) => a - b);
  return [...widths.map((width) => ({ width, height: SWEEP_HEIGHT })), ...SHORT_VIEWPORTS.map(([width, height]) => ({ width, height }))];
}

// Pages and page sizes of a PDF written by Chromium, read from its page objects. Sizes are in CSS px.
export function pdfPages(buffer) {
  const text = Buffer.from(buffer).toString("latin1");
  const pages = (text.match(/\/Type\s*\/Page(?![A-Za-z])/g) || []).length;
  const sizes = [...text.matchAll(/\/MediaBox\s*\[\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s*\]/g)]
    .map((m) => `${Math.round((m[3] - m[1]) / 0.75)}x${Math.round((m[4] - m[2]) / 0.75)}`);
  return { pages, sizes: [...new Set(sizes)] };
}

export function readFacts(text) {
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

const SHARED_CACHE_SETUP =
  'mkdir -p "${XDG_CACHE_HOME:-$HOME/.cache}/musekit" && (cd "${XDG_CACHE_HOME:-$HOME/.cache}/musekit" && ([ -f package.json ] || npm init -y >/dev/null) && npm install --no-save playwright';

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

export function environmentFailure(message, browser = "chromium") {
  const where = `run in ${process.cwd()}`;
  if (/Playwright is unavailable/.test(message))
    return {
      cause: "playwright-missing",
      message: "Rendering needs Node.js, Playwright and a Chromium browser; Playwright is not installed in this working directory or the shared Musekit cache.",
      fix: browser === "chromium"
        ? `${SHARED_CACHE_SETUP} && npx playwright install chromium)   # one-time shared cache; or install in ${process.cwd()}`
        : `${SHARED_CACHE_SETUP})   # one-time shared cache; or install in ${process.cwd()}`,
    };
  if (/Executable doesn't exist|distribution.*not found/i.test(message))
    return browser === "chromium"
      ? { cause: "browser-missing", message: "Playwright is installed but its Chromium browser has not been downloaded.", fix: `npx playwright install chromium   # ${where}; or pass --browser chrome` }
      : { cause: "browser-missing", message: `--browser ${browser} is not installed.`, fix: `npx playwright install ${browser}   # ${where}; or use --browser chromium` };
  if (/Host system is missing dependencies|error while loading shared libraries/i.test(message))
    return { cause: "browser-dependencies-missing", message: "The system is missing libraries Chromium needs to start.", fix: `npx playwright install --with-deps chromium   # ${where}; needs sudo` };
  return undefined;
}

// ---------------------------------------------------------------------------
// In-page functions. Each runs inside the browser, so it must be self-contained.

function prepare() {
  // Lets hit-testing see every painted element, including pointer-events: none overlays.
  const style = document.createElement("style");
  style.id = "__inspect_pe";
  style.textContent = "*{pointer-events:auto!important}";
  document.head.append(style);
  // A page with scroll-behavior: smooth would still be gliding back to the top when the fold is
  // shot. Scrolling is instant for the whole inspection, task-path flows included.
  if (!document.getElementById("__inspect_scroll")) {
    const scroll = document.createElement("style");
    scroll.id = "__inspect_scroll";
    scroll.textContent = "html,body,*{scroll-behavior:auto!important}";
    document.head.append(scroll);
  }
}

async function settle(fullReveal) {
  await document.fonts.ready;
  const seen = new Set();
  const loads = [];
  for (const el of document.body.querySelectorAll("*")) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(el);
    const font = `${cs.fontStyle} ${cs.fontWeight} 16px ${cs.fontFamily}`;
    if (seen.has(font)) continue;
    seen.add(font);
    loads.push(document.fonts.load(font, el.textContent.trim().slice(0, 40)).catch(() => {}));
  }
  await Promise.all(loads);
  if (fullReveal) {
    const step = Math.max(200, Math.floor(innerHeight * 0.75));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    scrollTo(0, 0);
    // Scroll handlers and observers switch state (a nav's current item) a frame or two after the
    // scroll; let those transitions start, so finishing them below leaves the top-of-page state.
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 100))));
  }
  for (const a of document.getAnimations()) {
    const t = a.effect?.getComputedTiming?.();
    if (t && t.endTime !== Infinity) a.finish();
    else { a.pause(); a.currentTime = 0; }
  }
  await document.fonts.ready;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
}

async function audit({ facts, palette, canvas, scroll, margin, furniture }) {
  // The layout viewport: a phone that zooms out to fit wide content keeps its own width here.
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
  const ignored = (el) => !!el.closest("[data-inspect-ignore]");
  const desc = (el) => {
    if (!el || el.nodeType !== 1) return String(el);
    let s = el.tagName.toLowerCase();
    if (el.id) s += "#" + el.id;
    const cls = [...el.classList].filter((c) => !c.startsWith("__")).slice(0, 2);
    if (cls.length) s += "." + cls.join(".");
    return s;
  };
  const snippet = (t) => t.replace(/\s+/g, " ").trim().slice(0, 24);
  // SVG text is sized in user units; the reader sees that times the drawing's scale (a viewBox in pt shown in px).
  const fontPx = (el) => {
    const n = parseFloat(getComputedStyle(el).fontSize);
    const m = el instanceof SVGGraphicsElement && el.getScreenCTM();
    return m ? n * Math.hypot(m.a, m.b) : n;
  };
  const visible = (el) => el.checkVisibility ? el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true }) : !!el.offsetParent;
  const opacity = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  const fixed = (el) => { for (let e = el; e; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === "fixed" || p === "sticky") return true; } return false; };
  const box = (r) => [r.left, r.top + (scroll ? scrollY : 0), r.right, r.bottom + (scroll ? scrollY : 0)].map(Math.round);

  // Clipping: a line that sticks out of an ancestor with overflow other than visible.
  const clipOf = new Map();
  // Follows the containing-block chain, so an absolutely positioned box escapes a static
  // ancestor's overflow. The root and body are left to the canvas and viewport checks.
  const clips = (cs) => cs.overflowX !== "visible" || cs.overflowY !== "visible" || cs.clipPath !== "none" || cs.clip !== "auto";
  const clipAncestor = (el) => {
    if (clipOf.has(el)) return clipOf.get(el);
    let found = null;
    for (let a = el; a && a !== document.body && a !== document.documentElement; ) {
      const cs = getComputedStyle(a);
      if (clips(cs)) { found = a; break; }
      let n = a.parentElement;
      const skip = (x) => { const c = getComputedStyle(x); return cs.position === "fixed" ? c.transform === "none" : c.position === "static" && c.transform === "none"; };
      if (cs.position === "absolute" || cs.position === "fixed") while (n && n !== document.body && skip(n)) n = n.parentElement;
      a = n;
    }
    clipOf.set(el, found);
    return found;
  };
  // The screen-reader-only pattern: a one-pixel box, or a clip that removes everything.
  const srOnly = (a) => {
    const b = a.getBoundingClientRect(), cs = getComputedStyle(a);
    return (b.width <= 2 && b.height <= 2) || /^rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)$/.test(cs.clip) || cs.clipPath === "inset(50%)";
  };
  const hiddenByClip = (el) => {
    for (let a = clipAncestor(el); a; a = a.parentElement && clipAncestor(a.parentElement)) if (srOnly(a)) return true;
    return false;
  };

  // Visible text lines: one entry per line fragment of every text node.
  const lines = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const el = node.parentElement;
    if (!node.textContent.trim() || !el || ["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"].includes(el.tagName)) continue;
    if (!visible(el) || ignored(el) || hiddenByClip(el)) continue;
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1) lines.push({ node, el, r });
  }

  // Motion leftovers (web only). settle() has finished every entrance animation, so first-screen text
  // still at opacity 0 never arrived. Only in-flow blocks count: a closed menu or tooltip is positioned.
  const invisibleAtRest = [], transitionAll = new Map();
  if (scroll) {
    const holders = new Set();
    const tw0 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (tw0.nextNode()) {
      const n = tw0.currentNode, el = n.parentElement;
      if (!n.textContent.trim() || !el || ["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"].includes(el.tagName)) continue;
      if (!visible(el) || ignored(el) || hiddenByClip(el) || el.closest("[hidden],[aria-hidden='true'],[inert]")) continue;
      range.selectNodeContents(n);
      if (![...range.getClientRects()].some((q) => q.width > 1 && q.height > 1 && q.top < vh && q.bottom > 0 && q.left < vw && q.right > 0)) continue;
      let holder = null;
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) if (Number(getComputedStyle(e).opacity) < 0.05) { holder = e; break; }
      if (!holder || holders.has(holder) || !["static", "relative", "sticky"].includes(getComputedStyle(holder).position)) continue;
      holders.add(holder);
      invisibleAtRest.push({ text: snippet(el.textContent), element: desc(holder) });
    }
    // The computed default is "all 0s"; only a running duration makes it a real transition: all.
    for (const el of document.body.querySelectorAll("*")) {
      const cs = getComputedStyle(el);
      const props = cs.transitionProperty.split(/,\s*/), durs = cs.transitionDuration.split(/,\s*/);
      if (!props.some((p, i) => p === "all" && parseFloat(durs[i % durs.length]) > 0)) continue;
      const key = desc(el).replace(/#[^.]+/, "");
      transitionAll.set(key, (transitionAll.get(key) || 0) + 1);
    }
  }

  // A line's rect is its em box. A display glyph set at line-height 1, or pulled flush with a negative
  // margin, has an em box that pokes out while its ink stays inside; a line flagged on its em box is
  // measured again on its ink. A line stretched or squeezed along its own axes (scaleY to fill a board) is
  // measured at its shown size. Where the ink cannot be measured reliably (vertical text, a rotated or skewed
  // line, a font the canvas reads differently) the em box stands.
  const inkCtx = document.createElement("canvas").getContext("2d");
  // skip: characters left out at either end (whitespace; for the margin also punctuation, which may hang).
  // Returns undefined when the fragment has nothing but skipped characters.
  const inkOf = (node, el, r, skip = /\s/) => {
    const cs = getComputedStyle(el);
    if (cs.writingMode !== "horizontal-tb") return null;
    // SVG text is measured at its shown size: its own and its ancestors' transforms are in the CTM, which
    // may scale and move it but not rotate or skew it.
    const ctm = el instanceof SVGGraphicsElement && el.getScreenCTM();
    if (ctm && (Math.abs(ctm.b) > 1e-6 || Math.abs(ctm.c) > 1e-6 || ctm.a <= 0 || Math.abs(ctm.a - ctm.d) > 1e-6)) return null;
    let sx = 1, sy = 1;
    for (let e = el; e; e = e.parentElement) {
      const t = getComputedStyle(e).transform;
      if ((ctm && e instanceof SVGElement) || t === "none") continue;
      const m = new DOMMatrixReadOnly(t);
      if (ctm || !m.is2D || Math.abs(m.b) > 1e-6 || Math.abs(m.c) > 1e-6 || m.a <= 0 || m.d <= 0) return null;
      sx *= m.a; sy *= m.d;
    }
    // The characters on this fragment, not the whole node: a node may run over several lines.
    const rg = document.createRange();
    let first = -1, last = -1, x0 = 0, x1 = 0;
    for (let i = 0; i < node.length; i++) {
      if (skip.test(node.data[i])) continue;
      rg.setStart(node, i); rg.setEnd(node, i + 1);
      const q = rg.getBoundingClientRect();
      const cx = (q.left + q.right) / 2, cy = (q.top + q.bottom) / 2;
      if (!q.width || cy < r.top || cy > r.bottom || cx < r.left - 1 || cx > r.right + 1) continue;
      if (first < 0) { first = i; x0 = q.left; }
      last = i; x1 = q.right;
    }
    if (first < 0) return undefined;
    let text = node.data.slice(first, last + 1).replace(/\s+/g, " ");
    if (cs.textTransform === "uppercase") text = text.toUpperCase();
    else if (cs.textTransform === "lowercase") text = text.toLowerCase();
    inkCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${ctm ? fontPx(el) : parseFloat(cs.fontSize) * sx}px ${cs.fontFamily}`;
    inkCtx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : parseFloat(cs.letterSpacing) * (ctm ? ctm.a : sx) + "px";
    const m = inkCtx.measureText(text);
    // The canvas must lay the text out as the page did: same advance and same em box height. Both widths
    // carry the letter spacing after every character, the last one included.
    if (Math.abs(m.width - (x1 - x0)) > 2 + 0.02 * (x1 - x0)) return null;
    const tall = sy / sx;
    if (Math.abs((m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) * tall - r.height) > 2) return null;
    const baseline = r.top + m.fontBoundingBoxAscent * tall;
    return { left: x0 - m.actualBoundingBoxLeft, right: x0 + m.actualBoundingBoxRight, top: baseline - m.actualBoundingBoxAscent * tall, bottom: baseline + m.actualBoundingBoxDescent * tall };
  };

  const clipped = [], outside = [];
  for (const { node, el, r } of lines) {
    let ink;
    const inkRect = () => (ink === undefined ? (ink = inkOf(node, el, r)) : ink) || r;
    const a = clipAncestor(el);
    if (a) {
      const b = a.getBoundingClientRect();
      const cs = getComputedStyle(a);
      const inner = { l: b.left + parseFloat(cs.borderLeftWidth), t: b.top + parseFloat(cs.borderTopWidth), r: b.right - parseFloat(cs.borderRightWidth), b: b.bottom - parseFloat(cs.borderBottomWidth) };
      const scrolls = (k) => ["auto", "scroll"].includes(cs[k]);
      const out = (q) => (!scrolls("overflowX") && (q.left < inner.l - 1 || q.right > inner.r + 1)) || (!scrolls("overflowY") && (q.top < inner.t - 1 || q.bottom > inner.b + 1));
      if (out(r) && out(inkRect())) { clipped.push({ text: snippet(node.textContent), element: desc(el), by: desc(a), box: box(r) }); continue; }
    }
    const right = canvas ? canvas.width : vw;
    const past = (q) => q.left < -1 || q.right > right + 1 || (canvas && (q.top < -1 || q.bottom > canvas.height + 1));
    if (past(r) && past(inkRect())) outside.push({ text: snippet(node.textContent), element: desc(el), box: box(r) });
  }

  // Text past the margin of a fixed canvas (a deck's type area), measured on its ink, with a pixel or two (2% of
  // the size for display type) for the canvas metrics. Punctuation at either end of a line is left out: an opening
  // quote or a full stop may hang into the margin on purpose. So is text at the meta size or smaller (furniture):
  // a folio or a running head may sit in the margin. A side the text also runs past the canvas on is already
  // reported as outside.
  const pastMargin = [];
  if (canvas && margin) {
    const worst = new Map();
    const [mt, mr, mb, ml] = margin;
    for (const { node, el, r } of lines) {
      const size = fontPx(el);
      if (furniture && size <= furniture + 0.5) continue;
      const k = inkOf(node, el, r, /[\s\p{P}]/u);
      if (k === undefined) continue;
      const q = k || r;
      const sides = [["top", mt - q.top, q.top < -1], ["right", q.right - (canvas.width - mr), q.right > canvas.width + 1], ["bottom", q.bottom - (canvas.height - mb), q.bottom > canvas.height + 1], ["left", ml - q.left, q.left < -1]];
      for (const [side, px, off] of sides) {
        if (px <= Math.max(2, size * 0.02) || off) continue;
        const key = `${desc(el)}|${side}`;
        if (!worst.has(key) || worst.get(key).px < px) worst.set(key, { text: snippet(node.textContent), element: desc(el), side, px: Math.round(px), margin: { top: mt, right: mr, bottom: mb, left: ml }[side] });
      }
    }
    pastMargin.push(...worst.values());
  }

  // A number split over lines: a run of digits without spaces ("17", "2027.03.15", "+450") whose text node
  // has fragments on more than one line, as overflow-wrap: anywhere does to a big number in a narrow cell.
  const splitNumbers = [], rowsOf = new Map();
  for (const { node, el, r } of lines) {
    if (!/^[+\-−±]?\d[\d,.:/%‰]*$/.test(node.textContent.trim())) continue;
    if (!rowsOf.has(node)) rowsOf.set(node, { el, tops: new Set() });
    rowsOf.get(node).tops.add(Math.round(r.top));
  }
  for (const [node, { el, tops }] of rowsOf)
    if (tops.size > 1) splitNumbers.push({ text: node.textContent.trim(), element: desc(el), lines: tops.size });

  // A box poking out of its box: an in-flow element that paints (a background or a border) reaching past the
  // painted ancestor it sits in, while that ancestor lets it overflow. Text crossing a seam on purpose is
  // text, not a box; stickers are positioned or turned and stay out. Shared borders pulled over with a
  // negative margin reach no further than the ancestor's own border.
  const paints = (cs) => { const bg = cs.backgroundColor.match(/[\d.]+/g); return (bg && (bg.length < 4 || Number(bg[3]) > 0.05)) || cs.backgroundImage !== "none" || ["Top", "Right", "Bottom", "Left"].some((k) => parseFloat(cs[`border${k}Width`]) > 0 && cs[`border${k}Style`] !== "none"); };
  const overflowsBox = [];
  for (const el of document.body.querySelectorAll("*")) {
    if (el instanceof SVGElement || !visible(el) || ignored(el)) continue;
    const cs = getComputedStyle(el);
    if (!paints(cs) || !["static", "relative"].includes(cs.position) || cs.transform !== "none" || cs.display === "contents") continue;
    let host = el.parentElement;
    for (; host && host !== document.body && host !== document.documentElement; host = host.parentElement) if (paints(getComputedStyle(host))) break;
    if (!host || host === document.body || host === document.documentElement) continue;
    const hs = getComputedStyle(host);
    if (hs.overflowX !== "visible" || hs.overflowY !== "visible" || hs.transform !== "none") continue;
    const r = el.getBoundingClientRect(), h = host.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    // How far past the panel's outer edge, on the side it reaches furthest; up to the panel's border width is a shared line.
    const sides = [[h.left - r.left, hs.borderLeftWidth], [r.right - h.right, hs.borderRightWidth], [h.top - r.top, hs.borderTopWidth], [r.bottom - h.bottom, hs.borderBottomWidth]];
    const [past] = sides.filter(([d, w]) => d > parseFloat(w) + 1).map(([d]) => d).sort((p, q) => q - p);
    if (past) overflowsBox.push({ element: desc(el), by: desc(host), px: Math.round(past), text: snippet(el.textContent || "") });
  }

  // Occlusion: sample three points on each line; the first painted element above the text wins.
  // Without withText, only the element's surface counts (background, border, image), not its own text.
  const paintsAt = (el, x, y, withText = true) => {
    if (opacity(el) < 0.05) return false;
    if (el.tagName === "CANVAS") {
      // A canvas covers only where it has ink.
      try {
        const b = el.getBoundingClientRect();
        const px = el.getContext("2d")?.getImageData(Math.floor(((x - b.left) * el.width) / b.width), Math.floor(((y - b.top) * el.height) / b.height), 1, 1).data;
        return px ? px[3] > 10 : true;
      } catch { return true; }
    }
    if (["IMG", "SVG", "svg", "VIDEO", "IFRAME", "PICTURE", "OBJECT", "EMBED"].includes(el.tagName)) return true;
    if (el instanceof SVGElement) return true;
    const cs = getComputedStyle(el);
    const bg = cs.backgroundColor.match(/[\d.]+/g);
    if (bg && (bg.length < 4 || Number(bg[3]) > 0.05)) return true;
    if (cs.backgroundImage !== "none") return true;
    const b = el.getBoundingClientRect();
    const bw = { l: parseFloat(cs.borderLeftWidth), t: parseFloat(cs.borderTopWidth), r: parseFloat(cs.borderRightWidth), b: parseFloat(cs.borderBottomWidth) };
    if ((bw.l && x < b.left + bw.l) || (bw.r && x > b.right - bw.r) || (bw.t && y < b.top + bw.t) || (bw.b && y > b.bottom - bw.b)) return true;
    if (!withText) return false;
    const rg = document.createRange();
    for (const n of el.childNodes) {
      if (n.nodeType !== 3 || !n.textContent.trim()) continue;
      rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) {
        if (!(x >= q.left && x <= q.right && y >= q.top && y <= q.bottom)) continue;
        // Text covers where its ink is: at a tight line-height the next line's em box overlaps this one.
        const k = inkOf(n, el, q);
        if (!k || (x >= k.left && x <= k.right && y >= k.top && y <= k.bottom)) return true;
      }
    }
    return false;
  };
  const occlusions = [];
  const turned = new Map();
  const rotated = (el) => {
    if (turned.has(el)) return turned.get(el);
    let r = false;
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const m = getComputedStyle(e).transform.match(/^matrix\(([^)]+)\)/);
      if (m && Math.abs(Number(m[1].split(",")[1])) > 0.01) { r = true; break; }
    }
    turned.set(el, r);
    return r;
  };
  // A line's box at the current scroll position, or null when it is not wholly in the viewport.
  const liveRect = (line) => {
    range.selectNodeContents(line.node);
    const q = [...range.getClientRects()].find((q) => Math.abs(q.left - line.x0) < 1 && Math.abs(q.width - line.r.width) < 1 && Math.abs(q.top + scrollY - line.y0) < 1);
    return q && q.top >= 0 && q.bottom <= vh && q.left >= 0 && q.right <= vw ? q : null;
  };
  const tested = new Set();
  const testLines = () => {
    for (const line of lines) {
      if (tested.has(line)) continue;
      const q = liveRect(line);
      if (!q) continue;
      tested.add(line);
      if (rotated(line.el)) continue; // a tilted label's box corners are not text; the label sits on top anyway
      let hits = 0, by = null;
      // A grid over the glyph band (15–85% of the line box): a sticker that only clips the
      // corner of a display-size title still lands on some points. Small text keeps one row.
      const rows = q.height > 40 ? [0.15, 0.3, 0.5, 0.7, 0.85] : [0.5];
      const cols = q.height > 40 ? Math.ceil(q.width / Math.max(12, q.height / 6)) : Math.min(12, Math.max(3, Math.round(q.width / Math.max(q.height, 16))));
      const pts = [];
      for (const fy of rows) for (let c = 0; c < cols; c++) pts.push([q.left + (q.width * (c + 0.5)) / cols, q.top + q.height * fy]);
      for (const [x, y] of pts) {
        for (const top of document.elementsFromPoint(x, y)) {
          if (top === line.el || line.el.contains(top) || top.contains(line.el)) break;
          if (ignored(top) || fixed(top)) continue;
          if (paintsAt(top, x, y)) { hits++; by = top; break; }
        }
      }
      if (hits) {
        const blend = getComputedStyle(by).mixBlendMode;
        occlusions.push({ text: snippet(line.node.textContent), element: desc(line.el), by: desc(by) + (blend !== "normal" ? ` (${blend})` : ""), points: `${hits}/${pts.length}`, box: box(q) });
      }
    }
  };
  // Pinned header: a fixed or sticky bar across the top. Occlusion skips pinned elements, since an
  // opaque bar hiding the page as it scrolls by is normal; body text showing through the bar is not.
  // Only the bar's surface separates the two: its own links painted over body text are the collision.
  const underHeader = [];
  const shown = new Set();
  const pinned = (el) => ["fixed", "sticky"].includes(getComputedStyle(el).position);
  const testHeaders = () => {
    const bars = [...document.body.querySelectorAll("*")].filter((el) => {
      if (!pinned(el) || ignored(el) || !visible(el)) return false;
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) if (pinned(a)) return false;
      const b = el.getBoundingClientRect();
      return b.top <= 1 && b.bottom > 0 && b.width >= vw * 0.5 && b.height < vh * 0.5;
    });
    for (const bar of bars) {
      const b = bar.getBoundingClientRect();
      for (const line of lines) {
        if (shown.has(line) || fixed(line.el)) continue;
        const q = liveRect(line);
        if (!q) continue;
        const y = q.top + q.height / 2;
        if (y <= b.top || y >= b.bottom || q.right <= b.left || q.left >= b.right) continue;
        const l = Math.max(q.left, b.left), r = Math.min(q.right, b.right);
        const through = [0.2, 0.5, 0.8].some((f) => {
          const x = l + (r - l) * f;
          for (const top of document.elementsFromPoint(x, y)) {
            if (top === line.el || line.el.contains(top) || top.contains(line.el)) return true;
            if (bar.contains(top)) { if (paintsAt(top, x, y, false)) return false; continue; }
            if (!ignored(top) && paintsAt(top, x, y)) return false;
          }
          return false;
        });
        if (through) {
          shown.add(line);
          underHeader.push({ text: snippet(line.node.textContent), element: desc(line.el), header: desc(bar), scrollY: Math.round(scrollY), box: box(q) });
        }
      }
    }
  };
  for (const line of lines) { line.x0 = line.r.left; line.y0 = line.r.top + scrollY; }
  if (scroll) {
    const H = document.documentElement.scrollHeight;
    const step = Math.max(200, Math.floor(vh * 0.75));
    // A bar that gains its background in a scroll handler does so a frame after the scroll:
    // wait for it, and finish the transition it starts, before reading what shows through.
    const scrolled = async (top) => {
      scrollTo(0, top);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      for (const a of document.getAnimations()) if (a.effect?.getComputedTiming?.().endTime !== Infinity) a.finish();
    };
    for (let y = 0; ; y += step) {
      await scrolled(Math.min(y, H - vh));
      testLines();
      testHeaders();
      if (y >= H - vh) break;
    }
    await scrolled(0);
  } else testLines();

  // Pinned elements (position: sticky with a top) that do not stay pinned. Each is scrolled a quarter of the screen
  // past the point where it should start to stick, and read there. Sticking ends where the box that contains it
  // ends, and an ancestor with overflow other than visible holds it to that ancestor instead of the page; one that
  // scrolls on its own (a table in a scrolling frame) is its own frame and is left alone.
  const unpinned = [];
  if (scroll) {
    const H = document.documentElement.scrollHeight;
    for (const el of document.body.querySelectorAll("*")) {
      const cs = getComputedStyle(el);
      if (cs.position !== "sticky" || cs.top === "auto" || !visible(el) || ignored(el)) continue;
      let holder = null;
      for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
        const s = getComputedStyle(a);
        if (s.overflowX !== "visible" || s.overflowY !== "visible") { holder = a; break; }
      }
      if (holder && ["auto", "scroll"].includes(getComputedStyle(holder).overflowY) && holder.scrollHeight > holder.clientHeight + 1) continue;
      const top = parseFloat(cs.top);
      const start = el.getBoundingClientRect().top + scrollY - top;
      const y = Math.min(start + vh / 4, H - vh);
      if (y <= start + 1) continue;
      scrollTo(0, y);
      const now = el.getBoundingClientRect().top;
      if (Math.abs(now - top) > 1) unpinned.push({ element: desc(el), top, scrolled: Math.round(y - start), at: Math.round(now), ...(holder ? { overflow: desc(holder) } : { range: desc(el.parentElement) }) });
    }
    scrollTo(0, 0);
  }

  // Facts: a search over visible text with the whitespace taken out, with the lines each match spans.
  // Each character also keeps what stood before it: the whitespace (for the spacing check) and whether a new
  // block starts there. A block is an element laid out as a box (a paragraph, a grid cell, an inline-block)
  // or an SVG <text>, which is placed on its own.
  const chars = [], before = [];
  let flat = "", ws = "", lastBlock = null;
  const blocks = new Map();
  const blockOf = (el) => {
    if (blocks.has(el)) return blocks.get(el);
    let b = el.closest("text");
    if (!b) for (b = el; b.parentElement && /^(inline|contents)$/.test(getComputedStyle(b).display); b = b.parentElement);
    blocks.set(el, b);
    return b;
  };
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) {
    const n = tw.currentNode, el = n.parentElement;
    if (!el || ["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"].includes(el.tagName) || !visible(el) || hiddenByClip(el)) continue;
    const t = n.textContent, block = blockOf(el);
    for (let i = 0; i < t.length; i++) {
      if (/\s/.test(t[i])) { ws += t[i]; continue; }
      before.push({ ws, block: block !== lastBlock });
      chars.push([n, i]); flat += t[i]; ws = ""; lastBlock = block;
    }
  }
  before.push({ ws, block: true });
  // Whitespace as it shows: a run of spaces, tabs and newlines is one space; an ideographic or no-break space is itself.
  const shownSpace = (s) => s.replace(/[ \t\n\r\f]+/g, " ");
  // A Latin word or a number ends where no letter or digit follows without a space: "8%" is not in "38%", "Fair"
  // is not in "Fairy". Chinese has no such edge and is matched anywhere.
  const word = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Nd}]/u;
  const joined = (k) => k > 0 && k < flat.length && !before[k].ws && !before[k].block;
  const edges = (start, end) => !(word.test(flat[start]) && joined(start) && word.test(flat[start - 1])) && !(word.test(flat[end - 1]) && joined(end) && word.test(flat[end]));
  // A "|" in a fact marks where it may break (between a name and a year); it is not part of the text.
  const lineCount = (from, length) => {
    const [sn, so] = chars[from], [en, eo] = chars[from + length - 1];
    const rg = document.createRange();
    rg.setStart(sn, so); rg.setEnd(en, eo + 1);
    // Fragments in another font (a monospace digit in a Chinese line) sit at another top;
    // a new line starts only where a fragment no longer overlaps the current one by half.
    let bottom = -Infinity, n = 0;
    for (const q of [...rg.getClientRects()].filter((q) => q.width > 1).sort((a, b) => a.top - b.top)) {
      if (q.top > bottom - q.height / 2) { n++; bottom = q.bottom; } else bottom = Math.max(bottom, q.bottom);
    }
    return n;
  };
  const factReport = facts.map((fact) => {
    const parts = fact.split("|").map((part) => part.replace(/\s+/g, ""));
    const key = parts.join("");
    // The fact's own spacing before each of its characters, and the places a mark allows a break.
    const gaps = [], marks = new Set();
    let k = -1, pending = "";
    for (let i = 0; i < fact.length; i++) {
      if (fact[i] === "|" || /\s/.test(fact[i])) { pending += fact[i]; continue; }
      if (++k > 0) { gaps[k] = pending.replace(/\|/g, ""); if (pending.includes("|")) marks.add(k); }
      pending = "";
    }
    // A match may run from one block into the next only at a mark, or when it takes in a whole block at one end:
    // a title set as two block lines is the fact broken over them, "电动工具" above "借用人" is not "工具借用".
    const fits = (start) => {
      const end = start + key.length;
      if (!edges(start, end)) return false;
      let crosses = false;
      for (let k = 1; k < key.length; k++) if (before[start + k].block && !marks.has(k)) crosses = true;
      return !crosses || before[start].block || before[end].block;
    };
    // Two characters of the page on different lines (a <br>, a wrap, a new block).
    const apart = (a, b) => {
      const rect = ([n, o]) => { const rg = document.createRange(); rg.setStart(n, o); rg.setEnd(n, o + 1); return rg.getBoundingClientRect(); };
      const p = rect(chars[a]), q = rect(chars[b]);
      return Math.abs(q.top - p.top) > Math.min(p.height, q.height) / 2;
    };
    // Exact: spaced as written. Between each two characters the page shows the fact's own spacing; at a mark, and
    // wherever the line breaks, nothing and one space read the same.
    const spacing = (start) => {
      let same = true, shown = flat[start];
      for (let k = 1; k < key.length; k++) {
        const b = before[start + k], page = shownSpace(b.ws), own = shownSpace(gaps[k]);
        const ok = page === own || (["", " "].includes(page) && ["", " "].includes(own) && (marks.has(k) || b.block || apart(start + k - 1, start + k)));
        if (!ok) same = false;
        shown += (b.block && !page ? " " : page) + flat[start + k];
      }
      return { same, shown };
    };
    const at = [];
    for (let i = flat.indexOf(key); i >= 0 && key; i = flat.indexOf(key, i + 1)) if (fits(i)) at.push(i);
    const spaced = at.map(spacing);
    const out = { text: fact, count: at.length, exact: spaced.every((s) => s.same) };
    if (!out.exact) out.shown = spaced.find((s) => !s.same).shown;
    if (at.length) {
      // Every occurrence is measured: a fact that holds in the hero may still break in the footer.
      const runs = at.map((start) => {
        let from = start;
        // Broken inside a part, not only at a marked place.
        const unmarked = parts.some((part) => { const n = part && lineCount(from, part.length); from += part.length; return n > 1; });
        return { lines: lineCount(start, key.length), unmarked, element: chars[start][0].parentElement };
      });
      const worst = runs.find((r) => r.unmarked) || runs.reduce((a, b) => (b.lines > a.lines ? b : a));
      out.lines = worst.lines;
      out.unmarkedBreak = worst.unmarked;
      if (worst.unmarked) out.breaksIn = desc(worst.element);
      const sizeAt = (start) => Math.round(Math.max(...[chars[start][0], chars[start + key.length - 1][0]].map((n) => fontPx(n.parentElement))));
      out.fontSize = sizeAt(at[0]);
      // A wordmark repeats a fact as decoration (aria-hidden or data-inspect-ignore) at display size; the size
      // the fact is read at is that of its first occurrence as text.
      const decor = (start) => !!chars[start][0].parentElement.closest('[aria-hidden="true"],[data-inspect-ignore]');
      const asText = at.find((start) => !decor(start));
      if (decor(at[0]) && asText !== undefined) out.textSize = sizeAt(asText);
      if (canvas) out.shownAt = Object.fromEntries([0.25, 0.35].map((k) => [k, +(out.fontSize * k).toFixed(1)]));
    }
    return out;
  });

  // Type sizes and colours actually used by visible text.
  const sizes = new Map(), colors = new Map(), offPalette = new Map();
  const pal = new Set(palette);
  const note = (map, key, el) => { const v = map.get(key) || { count: 0, sample: desc(el) }; v.count++; map.set(key, v); };
  // Computed colours are rgb()/rgba(), or color(srgb r g b / a) with 0–1 channels when they come from color-mix().
  const rgb = (c) => {
    const m = c.match(/[\d.]+/g);
    if (!m) return null;
    const unit = c.startsWith("color(srgb") ? 255 : 1;
    return { key: m.slice(0, 3).map((n) => Math.round(Number(n) * unit)).join(","), alpha: m.length > 3 ? Number(m[3]) : 1 };
  };
  // A line or an SVG paint that shows and is not on the palette. none and url() (gradients, patterns) are not
  // colours; they are skipped before rgb() would read the digits of an id such as url("#g1").
  const off = (c) => {
    if (c === "none" || c.startsWith("url(")) return false;
    const v = rgb(c);
    return !!v && v.alpha > 0 && !pal.has(v.key);
  };
  // SVG paints from shapes, text and <use> only: containers inherit a black fill they never paint. Clip paths, masks,
  // symbols and the rest of defs are read where they are defined, not where they are drawn, so they are left out;
  // marker and pattern content paints in its own computed colours.
  const painted = (el) => {
    if (!(el instanceof SVGGeometryElement || el instanceof SVGTextContentElement || el instanceof SVGUseElement)) return false;
    for (let a = el.parentElement; a; a = a.parentElement) {
      if (a.localName === "marker" || a.localName === "pattern") return true;
      if (["clipPath", "mask", "symbol", "defs"].includes(a.localName)) return false;
    }
    return true;
  };
  for (const el of document.body.querySelectorAll("*")) {
    if (!visible(el) || ignored(el) || hiddenByClip(el)) continue;
    const cs = getComputedStyle(el);
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    // SVG text is painted by its fill, read below with the other SVG paints; its color is only inherited.
    const svgText = el instanceof SVGElement;
    if (ownText) {
      note(sizes, svgText ? `${+fontPx(el).toFixed(2)}px` : cs.fontSize, el);
      note(colors, svgText ? cs.fill : cs.color, el);
      const c = rgb(cs.color);
      if (!svgText && pal.size && c && c.alpha > 0 && !pal.has(c.key)) note(offPalette, `color ${cs.color}`, el);
    }
    const b = rgb(cs.backgroundColor);
    if (pal.size && b && b.alpha > 0.05 && !pal.has(b.key)) note(offPalette, `background ${cs.backgroundColor}`, el);
    if (!pal.size) continue;
    // A colour shared by several sides of one box is one finding.
    const sides = new Set();
    for (const s of ["Top", "Right", "Bottom", "Left"])
      if (!["none", "hidden"].includes(cs[`border${s}Style`]) && parseFloat(cs[`border${s}Width`]) > 0) sides.add(cs[`border${s}Color`]);
    for (const c of sides) if (off(c)) note(offPalette, `border ${c}`, el);
    // outline-width keeps its value under outline-style: none, so the style is read first.
    if (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0 && off(cs.outlineColor)) note(offPalette, `outline ${cs.outlineColor}`, el);
    if (painted(el)) {
      // A <use> draws its shape in the colours it sets itself (matplotlib's markers); what it only inherits is the shape's.
      const sets = (p) => !(el instanceof SVGUseElement) || !!(el.style[p] || el.hasAttribute(p));
      if (sets("fill") && el.localName !== "line" && Number(cs.fillOpacity) > 0 && off(cs.fill)) note(offPalette, `fill ${cs.fill}`, el);
      if (sets("stroke") && parseFloat(cs.strokeWidth) > 0 && Number(cs.strokeOpacity) > 0 && off(cs.stroke)) note(offPalette, `stroke ${cs.stroke}`, el);
    }
  }
  const list = (map) => [...map].map(([value, v]) => ({ value, ...v })).sort((a, b) => b.count - a.count);

  // Font samples: mark a few elements per font stack so the CDP pass can ask what rendered their own text.
  const samples = new Map();
  const textEls = [...document.body.querySelectorAll("*")].filter((el) => visible(el) && !hiddenByClip(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  for (const el of textEls) {
    const cs = getComputedStyle(el);
    const key = `${cs.fontFamily}|${cs.fontWeight}|${cs.fontStyle}`;
    // Each stack keeps the number it was given when first seen, so two stacks never share an id.
    const s = samples.get(key) || { n: samples.size, family: cs.fontFamily, weight: cs.fontWeight, style: cs.fontStyle, ids: [], kinds: { cjk: 0, latin: 0, other: 0 }, symbols: new Set() };
    // A mixed stack renders Chinese and Latin text in different faces: sample both, not only the first
    // few elements, which on a Chinese page would show the Latin face as never used.
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("");
    const kind = /[\u3400-\u9fff\uf900-\ufaff]/.test(own) ? "cjk" : /[A-Za-z0-9]/.test(own) ? "latin" : "other";
    // Symbols ("✓", "✕", "◆") are where a face most often lacks a glyph: an element bringing one not yet
    // sampled in this stack is sampled too, however many of its kind came before.
    const symbols = [...own.replace(/[\s\p{Script=Han}\p{Script=Latin}\p{Nd}\p{P}\u3000-\u303f\uff00-\uffef]/gu, "")].filter((c) => !s.symbols.has(c));
    if ((s.kinds[kind] < 2 || (symbols.length && s.symbols.size < 40)) && !el.hasAttribute("data-inspect-font")) {
      symbols.forEach((c) => s.symbols.add(c));
      const id = `f${s.n}-${s.ids.length}`;
      el.setAttribute("data-inspect-font", id);
      s.ids.push(id);
      s.kinds[kind]++;
    }
    samples.set(key, s);
  }

  return {
    viewport: `${vw}x${vh}`,
    pageHeight: document.documentElement.scrollHeight,
    overflowX: Math.max(0, document.documentElement.scrollWidth - vw),
    overflowCanvas: canvas ? { right: Math.max(0, document.documentElement.scrollWidth - canvas.width), bottom: Math.max(0, document.documentElement.scrollHeight - canvas.height) } : undefined,
    occlusions, clipped, outside, pastMargin, splitNumbers, overflowsBox, underHeader, invisibleAtRest, unpinned,
    transitionAll: [...transitionAll].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count),
    facts: factReport,
    fontSizes: list(sizes), textColors: list(colors), offPalette: list(offPalette),
    fontSamples: [...samples.values()].map(({ symbols, ...sample }) => sample),
  };
}

// Layout rules declared by the style (style.md "机检"). Elements carry their roles in data-mk.
function measureRules({ rules, judgeFill, canvas }) {
  const vw = canvas ? canvas.width : document.documentElement.clientWidth;
  const vh = canvas ? canvas.height : document.documentElement.clientHeight;
  const sel = (role) => `[data-mk~="${role}"]`;
  const shown = (el) => (el.checkVisibility ? el.checkVisibility() : !!el.offsetParent);
  const all = (role, root = document) => [...root.querySelectorAll(sel(role))].filter(shown);
  const own = (role, group, g) => all(role, g).filter((el) => el.closest(sel(group)) === g);
  const name = (el) => {
    let s = el.tagName.toLowerCase() + (el.id ? "#" + el.id : "");
    const cls = [...el.classList].slice(0, 2);
    if (cls.length) s += "." + cls.join(".");
    const t = (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 12);
    return t ? `${s} "${t}"` : s;
  };
  const rect = (el) => el.getBoundingClientRect();
  const area = (el) => { const r = rect(el); return r.width * r.height; };
  const r2 = (n) => Math.round(n * 100) / 100;
  // Text lines of an element: fragments that overlap vertically by half belong to one line.
  // A tag hung outside the line with position: absolute (a 「示例」 label at the end of a centred line)
  // is not part of the line: it neither moves the line's centre nor adds to its width.
  const hung = (n, el) => {
    for (let e = n.parentElement; e && e !== el; e = e.parentElement) if (["absolute", "fixed"].includes(getComputedStyle(e).position)) return true;
    return false;
  };
  const textLines = (el) => {
    const frags = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const rg = document.createRange();
    while (w.nextNode()) {
      const n = w.currentNode;
      if (!n.textContent.trim() || !shown(n.parentElement) || hung(n, el)) continue;
      rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) if (q.width > 1 && q.height > 1) frags.push(q);
    }
    frags.sort((a, b) => a.top - b.top);
    const lines = [];
    for (const q of frags) {
      const last = lines.at(-1);
      if (last && q.top <= last.bottom - q.height / 2) { last.left = Math.min(last.left, q.left); last.right = Math.max(last.right, q.right); last.bottom = Math.max(last.bottom, q.bottom); }
      else lines.push({ left: q.left, right: q.right, top: q.top, bottom: q.bottom });
    }
    return lines;
  };
  // The same lines by their ink: from the ink of the first character to that of the last, each read from the canvas
  // metrics of that character in its own font. A full-width colon or comma draws in one half of its box, so a
  // line that ends in one is centred where the reader sees it, and one hung by half a character reads as centred.
  // Where the canvas sets the character at another width than the page (a feature such as halt), its box stands.
  const inkCtx = document.createElement("canvas").getContext("2d");
  const inkLines = (el) => {
    const glyphs = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const rg = document.createRange();
    while (w.nextNode()) {
      const n = w.currentNode;
      if (!n.textContent.trim() || !shown(n.parentElement) || hung(n, el)) continue;
      const cs = getComputedStyle(n.parentElement);
      for (let i = 0; i < n.length; i++) {
        if (/\s/.test(n.data[i])) continue;
        rg.setStart(n, i); rg.setEnd(n, i + 1);
        const q = rg.getBoundingClientRect();
        if (q.width > 0 && q.height > 0) glyphs.push({ n, i, q, cs });
      }
    }
    const ink = ({ n, i, q, cs }) => {
      inkCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const ch = cs.textTransform === "uppercase" ? n.data[i].toUpperCase() : cs.textTransform === "lowercase" ? n.data[i].toLowerCase() : n.data[i];
      const m = inkCtx.measureText(ch);
      const spacing = cs.letterSpacing === "normal" ? 0 : parseFloat(cs.letterSpacing) || 0;
      if (Math.abs(m.width + spacing - q.width) > 1 + 0.05 * q.width) return { left: q.left, right: q.right };
      return { left: q.left - m.actualBoundingBoxLeft, right: q.left + m.actualBoundingBoxRight };
    };
    glyphs.sort((a, b) => a.q.top - b.q.top);
    const lines = [];
    for (const g of glyphs) {
      const last = lines.at(-1);
      if (last && g.q.top <= last.bottom - g.q.height / 2) { last.glyphs.push(g); last.bottom = Math.max(last.bottom, g.q.bottom); }
      else lines.push({ bottom: g.q.bottom, glyphs: [g] });
    }
    return lines.map(({ glyphs: gs }) => {
      gs.sort((a, b) => a.q.left - b.q.left);
      return { left: ink(gs[0]).left, right: ink(gs.at(-1)).right };
    });
  };
  const results = [];
  for (const rule of rules) {
    const out = { kind: rule.kind, status: "pass", items: [], threshold: rule.values?.min ?? rule.values?.max ?? rule.values?.tolerance ?? rule.count ?? null };
    results.push(out);
    if (rule.unresolved) { out.status = "error"; out.note = `token ${rule.unresolved} not found in style.md`; continue; }
    // An optional reference (a key figure a work may not have) may be missing from the whole page.
    const need = [rule.group, rule.item, rule.main, rule.text, rule.box, rule.over, rule.of, rule.optional ? null : rule.than].filter(Boolean);
    const missing = need.filter((role) => !all(role).length);
    if (missing.length) { out.status = "unmarked"; out.note = `no element marked data-mk="${missing.join('", "')}"`; continue; }
    const fail = (item) => { item.ok = false; out.status = "fail"; };
    const v = rule.values;

    if (rule.kind === "seams" || rule.kind === "dominant") {
      for (const g of all(rule.group)) {
        const panels = own(rule.item, rule.group, g);
        if (rule.kind === "seams") {
          const gaps = [];
          for (const a of panels) {
            const ra = rect(a);
            let right = null, down = null;
            for (const b of panels) {
              if (b === a || a.contains(b) || b.contains(a)) continue;
              const rb = rect(b);
              const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
              const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
              if (oy > 20 && rb.left > ra.left + ra.width / 2) { const gap = rb.left - ra.right; if (right === null || gap < right) right = gap; }
              if (ox > 20 && rb.top > ra.top + ra.height / 2) { const gap = rb.top - ra.bottom; if (down === null || gap < down) down = gap; }
            }
            for (const gap of [right, down]) if (gap !== null) gaps.push(Math.round(gap));
          }
          const item = { where: name(g), gaps: gaps.length ? [Math.min(...gaps), Math.max(...gaps)] : [], ok: true };
          out.items.push(item);
          if (gaps.length && Math.max(...gaps) > v.max + 1) fail(item);
        } else {
          const mains = panels.filter((p) => p.matches(sel(rule.main)));
          const others = panels.filter((p) => !mains.includes(p) && !(rule.exclude && p.matches(sel(rule.exclude))));
          const item = { where: name(g), ok: true };
          out.items.push(item);
          if (mains.length !== 1) { item.note = `${mains.length} elements marked ${rule.main}; mark exactly one`; fail(item); continue; }
          if (!others.length) { item.note = "no other panel to compare"; continue; }
          item.ratio = r2(area(mains[0]) / Math.max(...others.map(area)));
          if (item.ratio < v.min - 0.005) fail(item);
        }
      }
    } else if (rule.kind === "fill") {
      for (const t of all(rule.text)) {
        const box = t.closest(sel(rule.box));
        const item = { where: name(t), ok: true };
        out.items.push(item);
        if (!box) { item.note = `not inside data-mk="${rule.box}"`; fail(item); continue; }
        const cs = getComputedStyle(box);
        const inner = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const widest = Math.max(0, ...textLines(t).map((l) => l.right - l.left));
        item.ratio = r2(widest / inner);
        item.size = Math.round(parseFloat(getComputedStyle(t).fontSize));
        if (judgeFill && item.ratio < v.min - 0.005) fail(item);
      }
      if (!judgeFill && out.status === "pass") out.status = "info";
    } else if (rule.kind === "covers") {
      const y0 = scrollY;
      for (const st of all(rule.item)) {
        if (!canvas) { const r = rect(st); scrollTo(0, Math.max(0, r.top + scrollY - (vh - r.height) / 2)); }
        const r = rect(st);
        const under = new Set();
        // Fine enough that a thing reaching a twentieth of its size over a seam is seen to cross it.
        for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) {
          const x = r.left + (r.width * (i + 0.5)) / 24, y = r.top + (r.height * (j + 0.5)) / 24;
          if (x < 0 || y < 0 || x > vw || y > vh) continue;
          const stack = document.elementsFromPoint(x, y);
          if (!stack.length || !(stack[0] === st || st.contains(stack[0]))) continue; // the sticker is not on top here
          // The first thing under the sticker decides the panel, even when that panel is the sticker's own parent.
          const below = stack.find((el) => el !== st && !st.contains(el));
          const panel = below && (below === document.documentElement ? null : below.closest(sel(rule.over)));
          if (panel) under.add(panel);
        }
        const item = { where: name(st), covers: under.size, over: [...under].map(name), ok: true };
        if (v.avoid) {
          const hit = [...under].filter((p) => (getComputedStyle(p).backgroundColor.match(/\d+/g) || []).slice(0, 3).join(",") === v.avoid);
          if (hit.length) item.onAvoided = hit.map(name);
        }
        out.items.push(item);
        if (under.size !== rule.count || item.onAvoided) fail(item);
      }
      if (!canvas) scrollTo(0, y0);
    } else if (rule.kind === "axis") {
      for (const el of all(rule.item)) {
        const field = rule.field ? el.closest(sel(rule.field)) : null;
        const fr = field ? rect(field) : { left: 0, width: vw };
        const axis = fr.left + fr.width / 2;
        const lines = inkLines(el);
        if (!lines.length) { const q = rect(el); lines.push({ left: q.left, right: q.right }); }
        const dev = Math.max(...lines.map((l) => Math.abs((l.left + l.right) / 2 - axis) / fr.width));
        const item = { where: name(el), deviation: Math.round(dev * 1000) / 1000, ok: true };
        out.items.push(item);
        if (dev > v.tolerance + 0.0005) fail(item);
      }
    } else if (rule.kind === "area") {
      out.threshold = `${v.min}–${v.max}`;
      for (const el of all(rule.item)) {
        const of = el.parentElement?.closest(sel(rule.of));
        const item = { where: name(el), ok: true };
        out.items.push(item);
        if (!of) { item.note = `not inside data-mk="${rule.of}"`; fail(item); continue; }
        // Only the part inside its container counts: a strip that bleeds past the frame edge is cut there.
        const a = rect(el), b = rect(of);
        const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        const h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        item.ratio = r2((w * h) / (b.width * b.height));
        if (item.ratio < v.min - 0.005 || item.ratio > v.max + 0.005) fail(item);
      }
    } else if (rule.kind === "scale") {
      const size = (el) => parseFloat(getComputedStyle(el).fontSize);
      for (const g of all(rule.group)) {
        const refs = own(rule.than, rule.group, g);
        if (!refs.length) continue;
        const limit = Math.max(...refs.map(size));
        for (const el of own(rule.item, rule.group, g)) {
          const item = { where: name(el), size: Math.round(size(el)), than: Math.round(limit), ratio: r2(size(el) / limit), ok: true };
          out.items.push(item);
          if (item.ratio < v.min - 0.005) fail(item);
        }
      }
      if (!out.items.length) { out.status = "info"; out.note = `no ${rule.item} shares a ${rule.group} with data-mk="${rule.than}": nothing compared`; }
    } else if (rule.kind === "sink" || rule.kind === "backdrop") {
      // Measured on screenshots by the runner (shotRules); a run that cannot take them says so.
      out.status = "deferred";
    } else if (rule.kind === "max-size") {
      const limit = Math.max(...all(rule.than).map((el) => parseFloat(getComputedStyle(el).fontSize)));
      for (const el of all(rule.item)) {
        if (el.matches(sel(rule.than))) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        const item = { where: name(el), size: Math.round(size), limit: Math.round(limit), ok: true };
        out.items.push(item);
        if (size > limit + 0.5) fail(item);
      }
    }
  }
  return results;
}

// Presses Tab until the order comes back to its first stop. From the top, focus starts at the document;
// otherwise it starts where the page left it (a task path that just opened a menu).
// A walk stops here; a page with more stops is reported as walked only this far.
const TAB_LIMIT = 300;

async function walkTabs(page, fromTop) {
  if (fromTop) await page.evaluate(() => { scrollTo(0, 0); document.activeElement?.blur(); });
  const stops = [];
  // Past the last stop focus leaves the document; a walk that started mid-page lets it come round once.
  let wrapped = fromTop;
  for (let n = 0; n < TAB_LIMIT; n++) {
    await page.keyboard.press("Tab");
    const s = await page.evaluate(keyboardStop);
    if (!s && !wrapped) { wrapped = true; continue; }
    if (!s || (stops.length && s.element === stops[0].element && s.label === stops[0].label)) break;
    // The style changes; check that the screen does. A focus drawn under something opaque changes nothing.
    if (s.visibleFocus && s.region) {
      const shot = () => page.screenshot({ clip: s.region, animations: "disabled", caret: "hide" });
      const focused = await shot();
      await page.evaluate(quietFocus, false);
      const blurred = await shot();
      await page.evaluate(quietFocus, true);
      if (focused.equals(blurred)) { s.visibleFocus = false; s.covered = true; }
    }
    delete s.region;
    stops.push(s);
  }
  return stops;
}

// Takes focus off the element that has it (focus = false) or gives it back (true) without the page hearing of it.
function quietFocus(focus) {
  const swallow = (e) => e.stopImmediatePropagation();
  const kinds = ["blur", "focusout", "focus", "focusin"];
  for (const k of kinds) window.addEventListener(k, swallow, true);
  try {
    if (focus) { window.__inspectFocus?.focus(); delete window.__inspectFocus; }
    else { window.__inspectFocus = document.activeElement; document.activeElement?.blur(); }
  } finally {
    for (const k of kinds) window.removeEventListener(k, swallow, true);
  }
}

function keyboardStop() {
  const a = document.activeElement;
  if (!a || a === document.body) return null;
  const sig = (el) => {
    if (!el) return "";
    return [null, "::before", "::after"].map((pseudo) => {
      const cs = getComputedStyle(el, pseudo);
      return [pseudo ? cs.content : "", cs.outlineStyle, cs.outlineWidth, cs.outlineColor, cs.boxShadow, cs.backgroundColor, cs.borderColor, cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth, cs.color, cs.textDecorationLine].join("|");
    }).join("/");
  };
  // Focus may show on the element, its next sibling, its label, or a few ancestors (a frame drawn on
  // the row it sits in, often on a ::before). Ancestors stop short of body, whose focus-within would
  // make every stop look visible.
  const near = [a, a.nextElementSibling, a.closest("label")];
  for (let p = a.parentElement, i = 0; p && p !== document.body && p !== document.documentElement && i < 3; p = p.parentElement, i++) near.push(p);
  // The probe blurs and refocuses the element. Its focus events are swallowed so the page does not
  // react to them: a menu that folds once focus leaves would otherwise fold under the walk.
  const swallow = (e) => e.stopImmediatePropagation();
  const kinds = ["blur", "focusout", "focus", "focusin"];
  for (const k of kinds) window.addEventListener(k, swallow, true);
  let on, off;
  // A ring (outline) is cut where a scrolling or clipping ancestor ends. It reaches out by its width plus its
  // offset: a negative offset draws it inside the element, and one at least as deep as the width reaches out not at all.
  const ring = (() => {
    const cs = getComputedStyle(a);
    if (cs.outlineStyle === "none") return false;
    const reach = Math.max(0, parseFloat(cs.outlineWidth) + (parseFloat(cs.outlineOffset) || 0));
    const r = a.getBoundingClientRect();
    const box = { l: r.left - reach, t: r.top - reach, r: r.right + reach, b: r.bottom + reach };
    for (let p = a.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      const ps = getComputedStyle(p);
      if (ps.overflowX === "visible" && ps.overflowY === "visible" && ps.clipPath === "none") continue;
      const q = p.getBoundingClientRect();
      const inner = { l: q.left + p.clientLeft, t: q.top + p.clientTop, r: q.left + p.clientLeft + p.clientWidth, b: q.top + p.clientTop + p.clientHeight };
      if (box.l < inner.l - 0.5 || box.t < inner.t - 0.5 || box.r > inner.r + 0.5 || box.b > inner.b + 0.5) return true;
    }
    return false;
  })();
  try {
    on = near.map(sig);
    a.blur();
    off = near.map(sig);
    a.focus();
  } finally {
    for (const k of kinds) window.removeEventListener(k, swallow, true);
  }
  const r = a.getBoundingClientRect();
  // Where the change shows: the boxes whose style changed, with room for a ring drawn outside them, within the
  // viewport. The walk shoots it focused and not, to see that the change is not covered (a row's inset shadow
  // under its cells' fill).
  let region = null;
  for (const [i, el] of near.entries()) {
    if (!el || on[i] === off[i]) continue;
    const q = el.getBoundingClientRect(), cs = getComputedStyle(el);
    const pad = 4 + (cs.outlineStyle === "none" ? 0 : parseFloat(cs.outlineWidth) + Math.abs(parseFloat(cs.outlineOffset) || 0));
    const b = { l: q.left - pad, t: q.top - pad, r: q.right + pad, b: q.bottom + pad };
    region = region ? { l: Math.min(region.l, b.l), t: Math.min(region.t, b.t), r: Math.max(region.r, b.r), b: Math.max(region.b, b.b) } : b;
  }
  if (region) {
    const l = Math.max(0, Math.floor(region.l)), t = Math.max(0, Math.floor(region.t));
    const w = Math.min(innerWidth, Math.ceil(region.r)) - l, h = Math.min(innerHeight, Math.ceil(region.b)) - t;
    region = w > 0 && h > 0 ? { x: l, y: t, width: w, height: h } : null;
  }
  on = on.join("#"); off = off.join("#");
  const text = (el) => (el?.textContent || "").replace(/\s+/g, " ").trim();
  const labelledBy = (a.getAttribute("aria-labelledby") || "").split(/\s+/).filter(Boolean).map((id) => text(document.getElementById(id))).join(" ");
  let label = a.getAttribute("aria-label") || labelledBy || text(a.labels?.[0]) || text(a) || a.getAttribute("name") || a.id || "";
  // A radio or checkbox with no label of its own is told apart by name and value.
  if ((a.type === "radio" || a.type === "checkbox") && !a.getAttribute("aria-label") && !labelledBy && !a.labels?.length)
    label = a.value && a.value !== "on" ? `${a.name}=${a.value}` : a.name || a.id;
  return { element: `${a.tagName.toLowerCase()}${a.id ? "#" + a.id : ""}`, label: label.slice(0, 24), visibleFocus: on !== off, ringClipped: ring, inView: r.bottom > 0 && r.top < innerHeight, region };
}

// Widths at which the page's own stylesheets switch layout, read in the page. A breakpoint the page adds
// beyond style.md gets both of its sides swept too. Container queries depend on a box, not the
// viewport, and are left out; a cross-origin sheet (a font service's CSS) cannot be read and is skipped.
function pageBreakpoints() {
  const out = new Set();
  const read = (text) => {
    for (const m of text.matchAll(/\((min|max)-width:\s*(\d+(?:\.\d+)?)px\)/g)) {
      const n = Math.round(Number(m[2]));
      if (m[1] === "min") out.add(n - 1).add(n);
      else out.add(n).add(n + 1);
    }
    for (const m of text.matchAll(/width\s*(<=|<|>=|>)\s*(\d+(?:\.\d+)?)px/g)) {
      const n = Math.round(Number(m[2]));
      out.add(n - 1).add(n).add(n + 1);
    }
  };
  const walk = (rules) => {
    for (const r of rules) {
      if (r instanceof CSSMediaRule) read(r.media.mediaText);
      if (r instanceof CSSContainerRule) continue;
      if (r.cssRules) walk(r.cssRules);
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      read(sheet.media?.mediaText || "");
      walk(sheet.cssRules);
    } catch {}
  }
  return [...out];
}

function runningAnimations() {
  return document.getAnimations()
    .filter((a) => a.playState === "running")
    .map((a) => {
      const t = a.effect?.target;
      const name = a.animationName || a.transitionProperty || "animation";
      return `${t ? t.tagName.toLowerCase() + (t.id ? "#" + t.id : "") + (t.classList?.[0] ? "." + t.classList[0] : "") : "?"} ${name}${a.effect?.getComputedTiming?.().endTime === Infinity ? " (infinite)" : ""}`;
    });
}

// ---------------------------------------------------------------------------

// A system font may report its face ("Source Han Sans CN Bold"): the family followed by weight and style words only.
// Any other word makes another family ("Helvetica Neue" is not "Helvetica", "Noto Sans SC" is not "Noto Sans").
const FACE_WORDS = /^(thin|hairline|extralight|ultralight|light|book|regular|normal|medium|semibold|demibold|bold|extrabold|ultrabold|heavy|black|italic|oblique|extra|ultra|semi|demi|w\d)$/;
export function ofFamily(face, family) {
  const f = face.toLowerCase().trim(), n = family.toLowerCase().trim();
  if (f === n) return true;
  if (!f.startsWith(`${n} `)) return false;
  return f.slice(n.length).trim().split(/[\s-]+/).every((w) => FACE_WORDS.test(w));
}

// A variable webfont reports its default instance ("Noto Sans SC Thin"); name it by the family that asked for it.
export function fontLabel(name, custom, stack) {
  if (!custom) return name;
  const families = stack.split(",").map((f) => f.trim().replace(/^["']|["']$/g, ""));
  const match = families.filter((f) => name.toLowerCase().startsWith(f.toLowerCase())).sort((a, b) => b.length - a.length)[0];
  return match || name;
}

// Rules read off screenshots. measureRules leaves them "deferred"; this takes the shots and fills them in.
//   sink      how deep a foreground layer cuts into a wordmark: a shot of the wordmark alone, white on
//             black, and one with the foreground over it; per character, the deepest covered column,
//             as a share of the word's ink height.
//   backdrop  how bright the photo is under the text of a frame: the frame's text made transparent,
//             then the 95th-percentile luminance under each line, against a colour token.
// The page is put back exactly as it was: a poster is exported after its rules are measured.
async function shotRules(page, rules, results, { canvas }) {
  for (const [i, rule] of rules.entries()) {
    const out = results[i];
    if (!out || out.status !== "deferred") continue;
    out.status = "pass";
    const count = await page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.checkVisibility()).length, `[data-mk~="${rule.item}"]`);
    for (let k = 0; k < count; k++) {
      const item = rule.kind === "sink" ? await sinkOne(page, rule, k, canvas) : await backdropOne(page, rule, k, canvas);
      if (!item) continue;
      out.items.push(item);
      if (!item.ok) out.status = "fail";
    }
    if (rule.kind === "backdrop") out.threshold = `≤ ${rule.ceiling}`;
    else out.threshold = `${rule.values.min}–${rule.values.max}`;
  }
}

// Isolates one element for a shot: marks it, injects a style, optionally scrolls it into view and hides
// what is pinned to the viewport outside it. Returns the shot as base64 and a function that undoes all of it.
async function isolate(page, { role, k, css, canvas, pinned }) {
  await page.evaluate(({ role, k, css, canvas, pinned }) => {
    const el = [...document.querySelectorAll(`[data-mk~="${role}"]`)].filter((e) => e.checkVisibility())[k];
    el.setAttribute("data-inspect-target", "");
    const st = document.createElement("style");
    st.id = "__inspect_shot";
    st.textContent = css;
    document.head.append(st);
    window.__inspectRestore = { y: scrollY, hidden: [] };
    if (!canvas) {
      // Bring into view what is measured: the element itself, or for a frame taller than the screen, the
      // text in it (a chapter title pinned to the frame's bottom edge).
      let r = el.getBoundingClientRect();
      if (r.height > innerHeight) {
        const rg = document.createRange(), boxes = [];
        const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (tw.nextNode()) if (tw.currentNode.textContent.trim() && tw.currentNode.parentElement.checkVisibility()) { rg.selectNodeContents(tw.currentNode); boxes.push(...rg.getClientRects()); }
        if (boxes.length) r = { top: Math.min(...boxes.map((b) => b.top)), bottom: Math.max(...boxes.map((b) => b.bottom)) };
      }
      if (r.top < 0 || r.bottom > innerHeight) {
        const tall = r.bottom - r.top > innerHeight;
        scrollTo(0, Math.max(0, scrollY + (tall ? r.top : r.bottom - innerHeight)));
      }
    }
    if (pinned) for (const e of document.body.querySelectorAll("*")) {
      const p = getComputedStyle(e).position;
      if ((p === "fixed" || p === "sticky") && !e.contains(el) && !el.contains(e)) { window.__inspectRestore.hidden.push([e, e.style.visibility]); e.style.visibility = "hidden"; }
    }
  }, { role, k, css, canvas, pinned });
  const clip = canvas ? { x: 0, y: 0, ...canvas } : undefined;
  const shot = async () => (await page.screenshot({ clip, animations: "disabled" })).toString("base64");
  const restore = () => page.evaluate(() => {
    document.getElementById("__inspect_shot")?.remove();
    document.querySelector("[data-inspect-target]")?.removeAttribute("data-inspect-target");
    document.documentElement.classList.remove("__inspect_nofront");
    const r = window.__inspectRestore;
    for (const [e, v] of r.hidden) e.style.visibility = v;
    scrollTo(0, r.y);
    delete window.__inspectRestore;
  });
  return { shot, restore };
}

async function sinkOne(page, rule, k, canvas) {
  const quiet = "transition:none!important;animation:none!important";
  const css = `html,body{background:#000!important}*{visibility:hidden!important;${quiet}}` +
    `[data-inspect-target],[data-inspect-target] *{visibility:visible!important;color:#fff!important;-webkit-text-fill-color:#fff!important;text-shadow:none!important;background:transparent!important}` +
    `[data-mk~="${rule.over}"],[data-mk~="${rule.over}"] *{visibility:visible!important}` +
    `html.__inspect_nofront [data-mk~="${rule.over}"],html.__inspect_nofront [data-mk~="${rule.over}"] *{visibility:hidden!important}`;
  const { shot, restore } = await isolate(page, { role: rule.item, k, css, canvas, pinned: false });
  try {
    await page.evaluate(() => document.documentElement.classList.add("__inspect_nofront"));
    const alone = await shot();
    await page.evaluate(() => document.documentElement.classList.remove("__inspect_nofront"));
    const covered = await shot();
    return await page.evaluate(async ({ alone, covered, rule }) => {
      const load = (s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = "data:image/png;base64," + s; });
      const pixels = async (s) => { const i = await load(s); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d"); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
      const [A, B] = [await pixels(alone), await pixels(covered)];
      const W = (await load(alone)).width, H = A.length / 4 / W, scale = W / innerWidth;
      const ink = (x, y) => { const i = (y * W + x) * 4; return A[i] > 200 && A[i + 1] > 200 && A[i + 2] > 200; };
      const hidden = (x, y) => { const i = (y * W + x) * 4; return Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60; };
      const el = document.querySelector("[data-inspect-target]");
      const chars = [], rg = document.createRange(), tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (tw.nextNode()) for (let j = 0; j < tw.currentNode.length; j++) {
        if (/\s/.test(tw.currentNode.data[j])) continue;
        rg.setStart(tw.currentNode, j); rg.setEnd(tw.currentNode, j + 1);
        const q = rg.getBoundingClientRect();
        chars.push({ ch: tw.currentNode.data[j], x0: Math.max(0, Math.floor(q.left * scale)), x1: Math.min(W - 1, Math.ceil(q.right * scale) - 1) });
      }
      // The word's ink height is the denominator: an o and an N cut by the same edge read the same.
      let top = H, bottom = -1;
      for (const c of chars) for (let x = c.x0; x <= c.x1; x++) for (let y = 0; y < H; y++) if (ink(x, y)) { if (y < top) top = y; if (y > bottom) bottom = y; }
      const word = bottom - top + 1;
      for (const c of chars) {
        let deepest = 0, seen = false;
        for (let x = c.x0; x <= c.x1; x++) {
          let low = -1;
          for (let y = bottom; y >= top; y--) if (ink(x, y)) { low = y; break; }
          if (low < 0) continue;
          seen = true;
          let run = 0;
          for (let y = low; y >= top; y--) { if (!ink(x, y)) continue; if (!hidden(x, y)) break; run = low - y + 1; }
          deepest = Math.max(deepest, run);
        }
        c.depth = seen && word > 0 ? Math.round((deepest / word) * 100) / 100 : null;
      }
      const r = el.getBoundingClientRect();
      const fronts = [...document.querySelectorAll(`[data-mk~="${rule.over}"]`)].filter((f) => { const q = f.getBoundingClientRect(); return q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom; });
      const every = !!rule.every && fronts.some((f) => f.matches(`[data-mk~="${rule.every}"]`));
      const measured = chars.filter((c) => c.depth !== null);
      const max = Math.max(0, ...measured.map((c) => c.depth));
      const v = rule.values, over = (d) => d > v.max + 0.005, under = (d) => d < v.min - 0.005;
      const ok = measured.length > 0 && !measured.some((c) => over(c.depth)) && (every ? !measured.some((c) => under(c.depth)) : !under(max));
      const t = (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 12);
      return { where: `${el.tagName.toLowerCase()}${t ? ` "${t}"` : ""}`, every, depths: measured.map((c) => `${c.ch} ${c.depth}`).join(", "), max, ok };
    }, { alone, covered, rule });
  } finally {
    await restore();
  }
}

async function backdropOne(page, rule, k, canvas) {
  const css = `*{transition:none!important;animation:none!important}` +
    `[data-inspect-target] *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;caret-color:transparent!important}`;
  const { shot, restore } = await isolate(page, { role: rule.item, k, css, canvas, pinned: true });
  try {
    const image = await shot();
    return await page.evaluate(async ({ image, ceiling }) => {
      const img = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = "data:image/png;base64," + image; });
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      const g = c.getContext("2d"); g.drawImage(img, 0, 0);
      const D = g.getImageData(0, 0, img.width, img.height).data, W = img.width, H = img.height, scale = W / innerWidth;
      const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const lum = (r, gg, b) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
      const ceil = lum(...ceiling.split(",").map(Number));
      const frame = document.querySelector("[data-inspect-target]");
      // Text on its own surface (a button, a chip) is read against that surface, not the photo.
      const onSurface = (e) => {
        for (let a = e; a && a !== frame; a = a.parentElement) {
          const cs = getComputedStyle(a), bg = (cs.backgroundColor.match(/[\d.]+/g) || []).map(Number);
          if ((bg.length === 4 ? bg[3] : bg.length ? 1 : 0) > 0.5 || cs.backgroundImage !== "none") return true;
        }
        return false;
      };
      let worst = null, skipped = 0;
      const tw = document.createTreeWalker(frame, NodeFilter.SHOW_TEXT), rg = document.createRange();
      while (tw.nextNode()) {
        const n = tw.currentNode, e = n.parentElement;
        if (!n.textContent.trim() || !e.checkVisibility() || e.closest('[aria-hidden="true"],[data-inspect-ignore]') || onSurface(e)) continue;
        rg.selectNodeContents(n);
        for (const q of rg.getClientRects()) {
          const x0 = Math.max(0, Math.floor(q.left * scale)), x1 = Math.min(W - 1, Math.ceil(q.right * scale) - 1);
          const y0 = Math.max(0, Math.floor(q.top * scale)), y1 = Math.min(H - 1, Math.ceil(q.bottom * scale) - 1);
          if (x1 <= x0 || y1 <= y0) { skipped++; continue; }
          const ls = [];
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (y * W + x) * 4; ls.push(lum(D[i], D[i + 1], D[i + 2])); }
          ls.sort((a, b) => a - b);
          const p95 = ls[Math.floor(ls.length * 0.95)];
          if (!worst || p95 > worst.p95) worst = { p95, text: n.textContent.replace(/\s+/g, " ").trim().slice(0, 16) };
        }
      }
      const t = frame.tagName.toLowerCase() + (frame.id ? "#" + frame.id : "") + ([...frame.classList].slice(0, 2).map((x) => "." + x).join(""));
      if (!worst) return { where: t, note: skipped ? "its text is outside the shot" : "no text in it", ok: true };
      const ratio = Math.round((worst.p95 / ceil) * 100) / 100;
      return { where: t, ratio, line: worst.text, ok: worst.p95 <= ceil * 1.02 };
    }, { image, ceiling: rule.values.ceiling });
  } finally {
    await restore();
  }
}

// Contrast of text on a ground that is not one of the style's colours: a photo, a gradient, glass, a field of shapes.
// Text on a style.md colour is left to its pairing table. Each screen is shot with the text's fill made transparent,
// black and white; its shadow and outline stay, since text on a photo leans on them as a halo (an outline in the
// text's own colour is fill, and goes too). The pixels where black and white differ are the ink, whatever colour the
// text has; the ground is the thin ring just outside it in the transparent shot, and the line is held to WCAG (4.5:1,
// 3:1 for large text) at the worst 5% of that ring. Disabled controls
// and text hidden for screen readers are skipped; text whose colour a blend, a filter or a gradient decides, text the
// fill does not reach (SVG) and text under or against a pinned bar are counted as not read. A web page is read a
// screen at a time from the top, so a pinned bar is read where it sits, and is scrolled back to the top.
const CONTRAST_CSS = (fill) => `*,*::before,*::after{-webkit-text-fill-color:${fill}!important;text-decoration-color:transparent!important;` +
  "text-emphasis-color:transparent!important;transition:none!important}[data-inspect-stroke]{-webkit-text-stroke-color:transparent!important}";
const RING_SCREENS = 40;

async function contrastOn(page, { canvas, palette }) {
  const vp = canvas || page.viewportSize();
  const clip = { x: 0, y: 0, width: vp.width, height: vp.height };
  const out = { read: 0, paired: 0, unread: 0, pinned: 0 };
  let tops = [0];
  if (!canvas) {
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    tops = Array.from({ length: Math.min(RING_SCREENS, Math.ceil(height / vp.height)) }, (_, i) => i * vp.height);
    if (height > RING_SCREENS * vp.height) out.cut = height - RING_SCREENS * vp.height;
  }
  const low = new Map();
  try {
    for (const top of tops) {
      if (!canvas) await page.evaluate((y) => { scrollTo({ top: y, behavior: "instant" }); return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); }, top);
      const { lines, unread, pinned } = await page.evaluate(contrastLines);
      out.unread += unread;
      out.pinned += pinned;
      if (!lines.length) continue;
      const shots = {};
      for (const fill of ["transparent", "black", "white"]) {
        const css = await page.addStyleTag({ content: CONTRAST_CSS(fill) });
        shots[fill] = (await page.screenshot({ clip, animations: "disabled" })).toString("base64");
        await css.evaluate((s) => s.remove());
      }
      const res = await page.evaluate(contrastRead, { ...shots, lines, palette });
      for (const r of res) {
        out[r.state]++;
        if (r.state !== "read" || r.ratio >= r.need) continue;
        const key = `${r.element}|${r.text}`;
        if (!low.has(key) || low.get(key).ratio > r.ratio) low.set(key, { ...r, ...(!canvas && { scrollY: top }) });
      }
    }
  } finally {
    await page.evaluate(() => { document.querySelectorAll("[data-inspect-stroke]").forEach((el) => el.removeAttribute("data-inspect-stroke")); scrollTo({ top: 0, behavior: "instant" }); });
  }
  out.low = [...low.values()].map(({ text, element, ratio, need, scrollY, box }) => ({ text, element, ratio, need, box, ...(scrollY !== undefined && { scrollY }) }));
  return out;
}

// The text lines in the viewport whose contrast can be read, with their colour and size. Runs in the page.
function contrastLines() {
  const vw = innerWidth, vh = innerHeight;
  const desc = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + [...el.classList].slice(0, 2).map((c) => "." + c).join("");
  const rgba = (c) => { const m = (c.match(/[\d.]+/g) || []).map(Number); return m.length >= 3 ? [m[0], m[1], m[2], m.length > 3 ? m[3] : 1] : null; };
  // The screen-reader-only pattern on the element or an ancestor: a one-pixel box, or a clip that removes everything.
  const readerOnly = (el) => {
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.display === "contents") continue;
      const b = a.getBoundingClientRect();
      if ((b.width <= 2 && b.height <= 2) || /^rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)$/.test(cs.clip) || cs.clipPath === "inset(50%)") return true;
    }
    return false;
  };
  // A pinned bar the line has scrolled under or up against: its edge is not the ground the line was set on, and the
  // covering is a finding of its own. Hit-testing sees layers that let clicks through too.
  const through = document.createElement("style");
  through.textContent = "*,*::before,*::after{pointer-events:auto!important}";
  document.head.append(through);
  const pinnedOther = (h, el) => { for (let a = h; a && a !== document.body; a = a.parentElement) if (["fixed", "sticky"].includes(getComputedStyle(a).position)) return !a.contains(el); return false; };
  const at = (x, y) => document.elementFromPoint(Math.min(vw - 1, Math.max(0, x)), Math.min(vh - 1, Math.max(0, y)));
  const lines = [];
  let unread = 0, pinned = 0;
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
  while (tw.nextNode()) {
    const node = tw.currentNode, el = node.parentElement;
    if (!node.textContent.trim() || !el || ["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"].includes(el.tagName)) continue;
    if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    if (el.closest('[aria-hidden="true"],[data-inspect-ignore],:disabled,[aria-disabled="true"]') || readerOnly(el)) continue;
    range.selectNodeContents(node);
    const cs = getComputedStyle(el), size = parseFloat(cs.fontSize), reach = Math.max(2, 0.04 * size) + 1;
    const free = ([x0, y0, x1, y1]) => {
      const xs = [x0 + 1, (x0 + x1) / 2, x1 - 1], ys = [y0 + 1, (y0 + y1) / 2, y1 - 1];
      const points = [...xs.flatMap((x) => ys.map((y) => [x, y])), ...xs.flatMap((x) => [[x, y0 - reach], [x, y1 + reach]]), [x0 - reach, (y0 + y1) / 2], [x1 + reach, (y0 + y1) / 2]];
      return !points.some(([x, y]) => pinnedOther(at(x, y), el));
    };
    const shown = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1 && r.right > 0 && r.bottom > 0 && r.left < vw && r.top < vh)
      .map((r) => [Math.max(0, r.left), Math.max(0, r.top), Math.min(vw, r.right), Math.min(vh, r.bottom)]);
    if (!shown.length) continue;
    const rects = shown.filter(free);
    if (!rects.length) { pinned++; continue; }
    const fill = rgba(cs.webkitTextFillColor);
    let opacity = 1, mixed = el instanceof SVGElement;
    for (let a = el; a; a = a.parentElement) {
      const c = getComputedStyle(a);
      opacity *= Number(c.opacity);
      if (c.mixBlendMode !== "normal" || c.filter !== "none") mixed = true;
    }
    if (mixed || !fill || fill[3] === 0) { unread++; continue; }
    const stroke = rgba(cs.webkitTextStrokeColor);
    if (parseFloat(cs.webkitTextStrokeWidth) > 0 && stroke && stroke.slice(0, 3).join() === fill.slice(0, 3).join()) el.setAttribute("data-inspect-stroke", "");
    const weight = Number(cs.fontWeight);
    lines.push({ text: node.textContent.replace(/\s+/g, " ").trim().slice(0, 24), element: desc(el), color: fill.slice(0, 3), alpha: fill[3] * opacity, size,
      need: size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5, rects });
  }
  through.remove();
  return { lines, unread, pinned };
}

// Reads each line off the shots: ink where black and white differ, the ground in a ring around it. Runs in the page.
async function contrastRead({ transparent, black, white, lines, palette }) {
  const style = (palette || []).map((c) => c.split(",").map(Number));
  const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = "data:image/png;base64," + src; });
  const [ig, ik, iw] = await Promise.all([load(transparent), load(black), load(white)]);
  const W = ig.width, H = ig.height, scale = W / innerWidth;
  const pixels = (img) => { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.drawImage(img, 0, 0); return g.getImageData(0, 0, W, H).data; };
  const B = pixels(ig), K = pixels(ik), L = pixels(iw);
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const lum = (r, g, bl) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(bl);
  return lines.map((l) => {
    const r = Math.max(2, Math.round(0.04 * l.size * scale));
    const ground = [], contrast = [];
    for (const [x0, y0, x1, y1] of l.rects) {
      const X0 = Math.max(0, Math.floor(x0 * scale) - r), X1 = Math.min(W, Math.ceil(x1 * scale) + r);
      const Y0 = Math.max(0, Math.floor(y0 * scale) - r), Y1 = Math.min(H, Math.ceil(y1 * scale) + r);
      const w = X1 - X0, h = Y1 - Y0;
      if (w <= 0 || h <= 0) continue;
      // How far white text is from black text at each pixel: the glyph's coverage (times its opacity).
      // 2: ink; 1: its anti-aliased edge, neither ink nor ground; 0: ground.
      const d = new Uint8Array(w * h), mark = new Uint8Array(w * h);
      let most = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = ((Y0 + y) * W + X0 + x) * 4;
        d[y * w + x] = Math.max(L[i] - K[i], L[i + 1] - K[i + 1], L[i + 2] - K[i + 2], 0);
        most = Math.max(most, d[y * w + x]);
      }
      if (most < 24) continue;
      for (let k = 0; k < w * h; k++) mark[k] = d[k] > 0.4 * most ? 2 : d[k] > Math.max(6, 0.04 * most) ? 1 : 0;
      // The ring: ground pixels within r of the ink (a square reach, dilated row-wise then column-wise).
      const row = new Uint8Array(w * h), near = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) if (mark[y * w + k] === 2) { row[y * w + x] = 1; break; }
      }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) if (row[k * w + x]) { near[y * w + x] = 1; break; }
      }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!near[y * w + x] || mark[y * w + x]) continue;
        const i = ((Y0 + y) * W + X0 + x) * 4, g = [B[i], B[i + 1], B[i + 2]];
        const t = l.color.map((c, j) => c * l.alpha + g[j] * (1 - l.alpha));
        const lg = lum(...g), lt = lum(...t);
        ground.push([lg, g]);
        contrast.push((Math.max(lg, lt) + 0.05) / (Math.min(lg, lt) + 0.05));
      }
    }
    const base = { text: l.text, element: l.element, need: l.need, box: l.rects[0].map(Math.round) };
    if (ground.length < 12) return { ...base, state: "unread" };
    // One flat colour that style.md names: its pairing table already holds it to contrast.
    ground.sort((p, q) => p[0] - q[0]);
    const flat = ground[Math.floor(ground.length * 0.95)][0] - ground[Math.floor(ground.length * 0.05)][0] < 0.03;
    const mid = ground[Math.floor(ground.length / 2)][1];
    if (flat && style.some((c) => c.every((v, j) => Math.abs(v - mid[j]) <= 4))) return { ...base, state: "paired" };
    contrast.sort((p, q) => p - q);
    return { ...base, state: "read", ratio: Math.round(contrast[Math.floor(contrast.length * 0.05)] * 100) / 100 };
  });
}

// Generic families and system aliases: always there, never "not loaded".
const GENERIC_FONT = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace|ui-rounded|emoji|math|fangsong|-apple-system|BlinkMacSystemFont)$/i;
const families = (stack) => stack.split(",").map((f) => f.trim().replace(/^["']|["']$/g, "")).filter(Boolean);

// Which named families of each sampled stack the page can draw with at all: a webfont that loaded or a face the system
// has. A family draws a probe when text set in it measures differently from both monospace and serif; the probes are
// the stack's own text, Latin and Chinese, so a Latin face counts as there though it has no Chinese glyph. Runs in the page.
async function fontsAvailable({ stacks, generic }) {
  const isGeneric = new RegExp(generic, "i");
  const ctx = document.createElement("canvas").getContext("2d");
  const out = {};
  for (const { family, style, ids } of stacks) {
    const own = ids.map((id) => document.querySelector(`[data-inspect-font="${id}"]`)).filter(Boolean)
      .map((el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim()).join("").slice(0, 60);
    const probes = [own, "abcdefghijklmnopqrstuvwxyz0123456789", "中文字体永国的"].filter(Boolean);
    for (const f of family.split(",").map((x) => x.trim().replace(/^["']|["']$/g, "")).filter(Boolean)) {
      if (isGeneric.test(f) || f in out) continue;
      // A webfont the page loaded is there, whatever it draws (an icon font draws none of the probes).
      if ([...document.fonts].some((face) => face.status === "loaded" && face.family.replace(/^["']|["']$/g, "").toLowerCase() === f.toLowerCase())) { out[f] = true; continue; }
      const font = (rest) => `${style} 400 40px ${JSON.stringify(f)}${rest}`;
      await Promise.all(probes.map((t) => document.fonts.load(font(""), t).catch(() => {})));
      out[f] = probes.some((t) => ["monospace", "serif"].every((g) => {
        ctx.font = `${style} 400 40px ${g}`;
        const plain = ctx.measureText(t).width;
        ctx.font = font(`, ${g}`);
        return Math.abs(ctx.measureText(t).width - plain) > 0.01;
      }));
    }
  }
  return { available: out, declared: [...new Set([...document.fonts].map((f) => f.family.replace(/^["']|["']$/g, "").toLowerCase()))] };
}

async function renderedFonts(page, samples) {
  const { available, declared } = await page.evaluate(fontsAvailable, { stacks: samples.map(({ family, style, ids }) => ({ family, style, ids })), generic: GENERIC_FONT.source });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
  const byId = new Map();
  const index = (n) => { byId.set(n.nodeId, n); (n.children || []).forEach(index); };
  index(root);
  // A webfont's own name says little: a variable file reports its default instance ("Noto Sans SC Thin").
  // What the page loaded for the family does: the weights of its faces that finished loading.
  const loaded = await page.evaluate(() => {
    const m = {};
    for (const f of document.fonts) if (f.status === "loaded") (m[f.family.replace(/^["']|["']$/g, "").toLowerCase()] ||= new Set()).add(f.weight);
    return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, [...v].sort((a, b) => parseFloat(a) - parseFloat(b))]));
  });
  const out = [];
  for (const s of samples) {
    const used = new Map();
    // A self-hosted file may carry another name inside ("codicon" declared as "Icons"); when the stack
    // has a single webfont the page loaded, a webfont rendering this stack can only be that one.
    const webfonts = s.family.split(",").map((f) => f.trim().replace(/^["']|["']$/g, "")).filter((f) => loaded[f.toLowerCase()]);
    for (const id of s.ids) {
      const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: `[data-inspect-font="${id}"]` });
      if (!nodeId) continue;
      // Asked of the element, the query also counts the text of its child elements, set in other stacks;
      // asked of each of its own text nodes, it answers for this stack only.
      const texts = (byId.get(nodeId)?.children || []).filter((c) => c.nodeType === 3 && c.nodeValue.trim());
      for (const t of texts) {
        const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId: t.nodeId });
        for (const f of fonts) {
          let name = fontLabel(f.familyName, f.isCustomFont, s.family);
          if (f.isCustomFont && !loaded[name.toLowerCase()] && webfonts.length === 1) name = webfonts[0];
          const v = used.get(name) || { name, custom: f.isCustomFont, glyphs: 0, ...(f.isCustomFont ? { loadedWeights: loaded[name.toLowerCase()] || [] } : { faces: [] }) };
          v.glyphs += f.glyphCount;
          // A system font's face name is reliable: a fallback to a lighter or bolder face shows here.
          if (v.faces && !v.faces.includes(f.familyName)) v.faces.push(f.familyName);
          used.set(name, v);
        }
      }
    }
    const stack = families(s.family);
    const rendered = [...used.values()];
    // Where each face sits in the stack, and why the families before it were passed over: they lack the glyphs
    // (Chinese text in a stack that starts with a Latin face, as intended) or they are not there at all.
    const rank = (f) => stack.findIndex((n) => (f.custom ? n.toLowerCase() === f.name.toLowerCase() : ofFamily(f.name, n)));
    const missing = (i) => stack.slice(0, i < 0 ? stack.length : i).filter((n) => !GENERIC_FONT.test(n) && available[n] === false);
    for (const f of rendered) {
      const i = rank(f);
      if (i < 0) f.role = "fallback";
      else if (i > 0) { const m = missing(i); f.role = m.length ? "unloaded" : "later"; if (m.length) f.unloaded = m; }
    }
    const fallback = rendered.filter((f) => f.role === "fallback" && !f.custom).map((f) => f.name);
    // The face a role asks for first, or one the page declares with @font-face, that is not there while text in
    // this stack was set: style.md's choice is lost, though the stack may still end in a face it names.
    const notLoaded = [...new Set(rendered.flatMap((f) => (f.role === "unloaded" || f.role === "fallback" ? missing(rank(f)) : [])))]
      .filter((n) => n === stack[0] || declared.includes(n.toLowerCase()));
    out.push({ stack: s.family, weight: s.weight, style: s.style, rendered, fallback, notLoaded });
  }
  await page.evaluate(() => document.querySelectorAll("[data-inspect-font]").forEach((e) => e.removeAttribute("data-inspect-font")));
  await cdp.detach();
  return out;
}

async function openPage(browser, url, viewport, opts, extra = {}) {
  const mobile = !opts.canvas && viewport.width < 600;
  const context = await browser.newContext({ viewport, deviceScaleFactor: opts.scale, isMobile: mobile, hasTouch: mobile, colorScheme: "light", ...extra });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message || e)));
  // CSS.enable (used to read rendered fonts) refetches the document itself; a file:// page
  // refuses that, which is noise rather than a problem with the artwork. The document is the one open now:
  // a flow may have gone to another address of the page (index.html?loading).
  const docs = () => [url, page.url()];
  const self = (text) => docs().some((d) => text.includes(d)) && /Unsafe attempt to load URL|origin/.test(text);
  page.on("console", (m) => { if (m.type() === "error" && !self(m.text())) errors.push(m.text()); });
  page.on("requestfailed", (r) => { if (!docs().includes(r.url())) errors.push(`request failed: ${r.url()} ${r.failure()?.errorText || ""}`); });
  // A deck is checked in its print layout; scripts that measure at load see that layout too.
  if (opts.slides) await page.emulateMedia({ media: "print" });
  await page.goto(url, { waitUntil: "load" });
  if (opts.ready) await page.waitForFunction(opts.ready, null, { timeout: 15000 });
  await page.evaluate(prepare);
  await page.evaluate(settle, !opts.canvas);
  return { page, context, errors };
}

const gray = (page) => page.addStyleTag({ content: "html{filter:grayscale(1)!important}" });
const ungray = (page) => page.evaluate(() => document.querySelectorAll("style").forEach((s) => { if (s.textContent.startsWith("html{filter:grayscale(1)")) s.remove(); }));

// One-line readings of a rule result, for the summary and the sweep.
function itemDetail(r, item) {
  if (item.note) return item.note;
  if (r.kind === "seams") return `gaps ${item.gaps.join("–")}px (max ${r.threshold}px)`;
  if (r.kind === "dominant") return `area ratio ${item.ratio} (min ${r.threshold})`;
  if (r.kind === "fill") return `fill ${item.ratio} at ${item.size}px (min ${r.threshold})`;
  if (r.kind === "covers") return `covers ${item.covers} panels (want ${r.threshold})${item.onAvoided ? `, sits on ${item.onAvoided.join(", ")}` : ""}`;
  if (r.kind === "axis") return `off axis by ${item.deviation} (max ${r.threshold})`;
  if (r.kind === "max-size") return `${item.size}px (limit ${item.limit}px)`;
  if (r.kind === "area") return `area ${item.ratio} (${r.threshold})`;
  if (r.kind === "scale") return `${item.size}px, ${item.ratio}× ${item.than}px (min ${r.threshold}×)`;
  if (r.kind === "sink") return `cut ${item.depths} (${r.threshold}${item.every ? ", every character" : ""})`;
  if (r.kind === "backdrop") return `under "${item.line}" ${item.ratio}× the ${r.threshold.replace("≤ ", "")} luminance (max 1×)`;
  return "";
}
function ruleDetail(r, failingOnly = false) {
  if (r.status === "unmarked" || r.status === "error" || (r.note && !r.items.length)) return r.note;
  const items = failingOnly ? r.items.filter((x) => !x.ok) : r.items;
  const val = (x) => x.note || (r.kind === "seams" ? `${x.gaps.join("–")}px` : r.kind === "covers" ? `${x.covers}${x.onAvoided ? "!" : ""}` : r.kind === "axis" ? x.deviation : r.kind === "max-size" ? `${x.size}px` : r.kind === "scale" ? `${x.ratio}×` : r.kind === "sink" ? x.max : r.kind === "backdrop" ? `${x.ratio}×` : x.ratio);
  const limit = { seams: `≤${r.threshold}px`, dominant: `≥${r.threshold}`, fill: `≥${r.threshold}`, covers: `=${r.threshold}`, axis: `≤${r.threshold}`, "max-size": "≤ limit", area: r.threshold, scale: `≥${r.threshold}×`, sink: r.threshold, backdrop: `${r.threshold} = 1×` }[r.kind];
  const mark = { pass: "ok", fail: "FAIL", info: "values only" }[r.status];
  return `${items.map(val).join(", ")} (${limit}) ${mark}`;
}

// A focus whose style changes under something opaque: the walk shot it focused and not, and nothing differed.
const coveredNote = (stop) => (stop.covered ? " (its style changes, but the screen does not: the change is covered, or drawn in the colour behind it)" : "");

// A face asked for and not there: neither the page loaded it nor does this machine have it.
const notLoadedNote = (f, n, where = "") => `font not loaded${where}: "${n}" ${f.weight}${f.style === "normal" ? "" : ` ${f.style}`} is neither installed nor loaded by the page; text in the stack ${families(f.stack)[0]} ${f.weight} rendered with ${f.rendered.filter((r) => r.role === "unloaded" || r.role === "fallback").map((r) => r.name).join(", ")} instead`;

// The same characters with other spacing: a space dropped or added, or a full-width space written as a plain one.
const spacedNote = (f) => `fact spaced differently: "${f.text}" reads "${f.shown}" on the page`;

function summarize(report) {
  const p = [];
  const unmarked = new Map();
  const at = (v) => (report.mode === "canvas" ? "" : report.mode === "slides" ? ` @slide ${v.slide}` : ` @${v.viewport}`);
  const slides = report.mode === "slides";
  // An effect the PDF will not show as the PNG does is usually on many slides: one finding, with the slides it is on.
  const effects = new Map();
  for (const v of report.views) {
    if (v.frame && (v.frame.x || v.frame.y || v.frame.width !== report.canvas.width || v.frame.height !== report.canvas.height))
      p.push(`slide ${v.slide} sits at ${v.frame.x},${v.frame.y} as ${v.frame.width}x${v.frame.height} in the print layout, not at 0,0 as ${report.canvas.width}x${report.canvas.height}`);
    for (const f of v.small || []) p.push(`text below size-meta (${report.minSize}px)${at(v)}: ${f.value} ×${f.count} (e.g. ${f.sample})`);
    if (v.overflowX) p.push(`horizontal overflow ${v.overflowX}px${at(v)}`);
    if (v.overflowCanvas && (v.overflowCanvas.right || v.overflowCanvas.bottom)) p.push(`content runs past the canvas (right ${v.overflowCanvas.right}px, bottom ${v.overflowCanvas.bottom}px)`);
    for (const o of v.occlusions) p.push(`text covered${at(v)}: "${o.text}" (${o.element}) under ${o.by}, ${o.points} points`);
    const byHeader = new Map();
    for (const u of v.underHeader || []) byHeader.set(u.header, [...(byHeader.get(u.header) || []), u]);
    for (const [header, items] of byHeader)
      p.push(`text shows through the pinned header${at(v)}: "${items[0].text}" (${items[0].element}) at scroll ${items[0].scrollY}px${items.length > 1 ? ` and ${items.length - 1} more lines` : ""}, under ${header} (give the bar a background or a rule once scrolled)`);
    for (const u of v.unpinned || []) p.push(`pinned element scrolls away${at(v)}: ${u.element} (top: ${u.top}px) sits at ${u.at}px after ${u.scrolled}px of scrolling past where it should pin; ${u.overflow ? `${u.overflow} has overflow other than visible, which holds it` : `its sticky range ends with ${u.range}, the box around it: put what it should stay over inside that box`}`);
    for (const u of v.invisibleAtRest || []) p.push(`first-screen text invisible after motion settled${at(v)}: "${u.text}" (${u.element} at opacity 0)`);
    for (const c of v.clipped) p.push(`text clipped${at(v)}: "${c.text}" (${c.element}) by ${c.by}`);
    for (const c of v.outside) p.push(`text outside the ${report.mode === "web" ? "viewport" : "canvas"}${at(v)}: "${c.text}" (${c.element})`);
    for (const c of v.pastMargin || []) p.push(`text past the margin${at(v)}: "${c.text}" (${c.element}) ${c.px}px past the ${c.side} margin (${c.margin}px from the edge)`);
    for (const c of v.contrast?.low || []) p.push(`low contrast against the ground${at(v)}: "${c.text}" (${c.element}) ${c.ratio}:1 against the ground around its strokes, at the worst 5%; WCAG asks ${c.need}:1${c.need === 3 ? " for large text" : ""}`);
    for (const o of v.overflowsBox || []) p.push(`box runs ${o.px}px past its panel${at(v)}: ${o.element} out of ${o.by}${o.text ? ` ("${o.text}")` : ""}`);
    for (const n of v.splitNumbers || []) p.push(`number split over ${n.lines} lines${at(v)}: "${n.text}" (${n.element}; keep it on one line with white-space: nowrap)`);
    for (const r of v.pdfRisks || []) {
      const seen = effects.get(`${r.kind}|${r.value}`) || { ...r, slides: [] };
      seen.slides.push(v.slide);
      effects.set(`${r.kind}|${r.value}`, seen);
    }
    for (const r of v.rules || []) {
      // A deck carries a device on some slides only; a role is missing when no slide has it.
      // A role left unmarked is unmarked at every viewport: one line names them all.
      if (r.status === "unmarked" && !slides) {
        const key = `${r.kind}|${r.note}`;
        if (!unmarked.has(key)) unmarked.set(key, { kind: r.kind, note: r.note, at: [] });
        unmarked.get(key).at.push(v.viewport);
      }
      if (r.status === "error") p.push(`layout rule ${r.kind} not measured${at(v)}: ${r.note}`);
      if (r.status === "fail") for (const item of r.items.filter((x) => !x.ok)) p.push(`layout rule ${r.kind} fails${at(v)}: ${item.where} ${itemDetail(r, item)}`);
    }
    // Not one fact on the page: most likely another page answered (a busy port, a stale server).
    if (!slides && v.facts.length > 1 && v.facts.every((f) => !f.count))
      p.push(`none of the ${v.facts.length} facts is on the page${at(v)}: check that this is the page you meant (${report.page?.title ? `"${report.page.title}" ` : ""}${report.page?.url || ""})`);
    for (const f of v.facts) {
      if (!f.count) p.push(`fact missing${at(v)}: "${f.text}"`);
      else if (f.unmarkedBreak) p.push(`fact breaks across ${f.lines} lines${at(v)}: "${f.text}" in ${f.breaksIn} (fine only at a semantic boundary; mark it with | in the facts file)`);
      if (f.count && !f.exact) p.push(spacedNote(f));
    }
  }
  for (const u of unmarked.values()) p.push(`layout rule ${u.kind} not measured${u.at.filter(Boolean).length ? ` @${u.at.join(", ")}` : ""}: ${u.note}`);
  if ((report.keyboard?.stops || []).length >= TAB_LIMIT) p.push(`keyboard walk stopped after ${TAB_LIMIT} stops; the rest of the tab order was not checked`);
  for (const m of report.keyboard?.more || []) if (m.stops.length >= TAB_LIMIT) p.push(`keyboard walk stopped after ${TAB_LIMIT} stops @${m.viewport}; the rest of the tab order was not checked`);
  // A stylesheet choice, not a layout one: read once, from the first viewport.
  const ta = report.views[0]?.transitionAll || [];
  if (ta.length) p.push(`transition: all on ${ta.reduce((n, t) => n + t.count, 0)} elements (${ta.slice(0, 4).map((t) => `${t.value} ×${t.count}`).join(", ")}${ta.length > 4 ? ", …" : ""}): name the properties that change`);
  // Sweep: consecutive widths with the same kinds of finding collapse into one range.
  let run = null;
  const flush = () => {
    if (!run) return;
    const bits = [run.overflow ? `overflow up to ${run.overflow}px` : "", run.key].filter(Boolean).join(", ");
    const span = run.from === run.to ? `${run.from}` : `${run.from}–${run.to}`;
    p.push(`sweep ${span}px${run.height === SWEEP_HEIGHT ? "" : ` × ${run.height}px high`}: ${bits}${run.example ? ` (e.g. ${run.example})` : ""}`);
    run = null;
  };
  for (const s of report.sweep || []) {
    const kinds = [...new Set((s.ruleFails || []).map((f) => f.split(" ")[0]))];
    const counts = [s.occlusions && `${s.occlusions} covered`, s.underHeader && `${s.underHeader} under the pinned header`, s.clipped && `${s.clipped} clipped`, s.outside && `${s.outside} outside`, s.splitNumbers && `${s.splitNumbers} split numbers`, ...kinds.map((k) => `rule ${k} fails`)].filter(Boolean).join(", ");
    const key = `${s.height}|${s.overflowX ? "overflow" : ""}|${counts}`;
    if (run && run.id === key) { run.to = s.width; run.overflow = Math.max(run.overflow, s.overflowX); continue; }
    flush();
    if (s.overflowX || counts) run = { id: key, key: counts, height: s.height, from: s.width, to: s.width, overflow: s.overflowX, example: (s.ruleFails || [])[0] || s.examples[0] };
  }
  flush();
  if (slides) {
    for (const r of effects.values()) {
      const what = `@slide ${r.slides.join(", ")}: ${r.value} (e.g. ${r.sample})`;
      if (r.kind === "backdrop-filter") p.push(`backdrop-filter ${what}: the PDF is printed without it; paint what shows through inside the element instead`);
      else p.push(`blurred ${r.kind} ${what}: the macOS system renderer (Preview, Quick Look; iOS shares it) can paint it as a solid block in the PDF; draw the blur as filter: blur() on a pseudo-element or an empty element that holds no text`);
    }
    report.views[0]?.rules?.forEach((r, i) => {
      const notes = report.views.map((v) => v.rules[i]);
      if (notes.every((x) => x.status === "unmarked")) p.push(`layout rule ${r.kind} not measured on any slide: ${notes.reduce((a, b) => (b.note.length < a.note.length ? b : a)).note}`);
    });
    for (const f of report.facts) {
      if (!f.count) p.push(`fact missing from every slide: "${f.text}"`);
      else if (!f.exact) p.push(spacedNote(f));
      for (const a of (f.at || []).filter((x) => x.unmarkedBreak)) p.push(`fact breaks across ${a.lines} lines @slide ${a.slide}: "${f.text}" in ${a.breaksIn} (fine only at a semantic boundary; mark it with | in the facts file)`);
    }
    if (report.pdf.pages !== report.views.length) p.push(`PDF has ${report.pdf.pages} pages for ${report.views.length} slides: give each slide break-after: page and @page the canvas size`);
    // PDF sizes are whole points, so a canvas side can read 1px off.
    const want = `${report.canvas.width}x${report.canvas.height}`;
    const near = (size) => size.split("x").every((v, i) => Math.abs(v - [report.canvas.width, report.canvas.height][i]) <= 1);
    for (const s of report.pdf.sizes) if (!near(s)) p.push(`PDF page size ${s} is not the canvas ${want}: set @page { size: ${report.canvas.width}px ${report.canvas.height}px; margin: 0 }`);
  }
  for (const f of report.fonts) if (f.fallback.length) p.push(`font fallback: ${f.stack} ${f.weight} rendered with ${f.fallback.join(", ")}`);
  for (const f of report.fonts) for (const n of f.notLoaded || []) p.push(notLoadedNote(f, n));
  if (report.svg && !report.svg.liveText)
    p.push(`the SVG has no live text (svg.fonttype "path"?): facts, text colours and fonts were not checked; check an export with svg.fonttype "none"`);
  // A data figure is drawn by a plotting tool with the fonts it found; any face style.md does not name is a substitute.
  const named = report.svg?.styleFonts || [];
  if (named.length)
    for (const f of report.fonts) {
      const others = f.rendered.map((r) => r.name).filter((r) => !named.some((n) => ofFamily(r, n)));
      if (others.length) p.push(`font not named in style.md: ${f.stack.split(",")[0]} ${f.weight} rendered with ${others.join(", ")} (style.md names ${report.svg.styleFonts.join(", ")}); a substitute: the PNG must use the same face, and the delivery says so`);
    }
  for (const o of report.offPalette) p.push(`colour not in style.md: ${o.value} (${o.count}×, e.g. ${o.sample})`);
  for (const d of report.dark || []) {
    if (d.same) p.push(`dark scheme looks the same as light @${d.viewport}: style.md follows the system, so the page should switch with prefers-color-scheme`);
    for (const o of d.offPalette || []) p.push(`colour not in style.md (dark) @${d.viewport}: ${o.value} (${o.count}×, e.g. ${o.sample})`);
    for (const r of d.rules || []) {
      if (r.status === "error") p.push(`layout rule ${r.kind} not measured @${d.viewport} dark: ${r.note}`);
      if (r.status === "fail") for (const item of r.items.filter((x) => !x.ok)) p.push(`layout rule ${r.kind} fails @${d.viewport} dark: ${item.where} ${itemDetail(r, item)}`);
    }
  }
  for (const k of report.keyboard?.stops || []) if (!k.visibleFocus) p.push(`no visible focus change: ${k.element} "${k.label}"${coveredNote(k)}`);
  for (const k of report.keyboard?.stops || []) if (k.ringClipped) p.push(`focus ring clipped by a scrolling or clipping box: ${k.element} "${k.label}"`);
  for (const m of report.keyboard?.more || []) for (const k of m.stops) if (k.ringClipped) p.push(`focus ring clipped by a scrolling or clipping box @${m.viewport}: ${k.element} "${k.label}"`);
  for (const m of report.keyboard?.more || []) for (const k of m.stops) if (!k.visibleFocus) p.push(`no visible focus change @${m.viewport}: ${k.element} "${k.label}"${coveredNote(k)}`);
  if (report.reducedMotion?.running.length) p.push(`still animating under reduced motion: ${report.reducedMotion.running.join("; ")}`);
  for (const [k, v] of Object.entries(report.flow || {})) if (v.error) p.push(`flow failed @${k}: ${v.error}`);
  for (const e of report.errors) p.push(`page error: ${e}`);
  return [...new Set(p)];
}

const strip = (v) => {
  const { fontSamples, ...rest } = v;
  return rest;
};

// Effects on the slide in view that the PDF will not show as the PNG does. Chromium prints a blurred box-shadow or
// text-shadow as a fill under a soft mask, which the macOS system renderer (Preview, Quick Look; iOS shares it) can paint as
// a solid block; it prints no backdrop-filter at all. A shadow without blur is plain geometry and is left alone.
// Runs in the page; pseudo-elements are read too, since that is where a veil or a glow usually sits.
function pdfRisks() {
  const found = new Map();
  const note = (kind, value, el, pseudo) => {
    const key = `${kind}|${value}`;
    const v = found.get(key) || { kind, value, count: 0, sample: `${el.tagName.toLowerCase()}${el.classList[0] ? `.${el.classList[0]}` : ""}${pseudo}` };
    v.count++;
    found.set(key, v);
  };
  // A computed shadow list: "rgba(40, 30, 20, 0.36) 0px 12px 28px -14px, rgb(255, 255, 255) 0px 1px 0px 0px inset".
  // The third length is the blur. A layer whose colour is fully transparent paints nothing.
  const blurred = (list) => list.split(/,(?![^(]*\))/).map((s) => s.trim()).filter((layer) => {
    const colour = (layer.match(/[a-z-]+\([^)]*\)/) || [""])[0];
    const alpha = colour.match(/[\d.]+/g);
    if (alpha && alpha.length > 3 && Number(alpha[3]) === 0) return false;
    const lengths = layer.replace(colour, "").match(/-?[\d.]+px/g) || [];
    return parseFloat(lengths[2]) > 0;
  }).map((layer) => layer.replace(/^([a-z-]+\([^)]*\))\s*(.*)$/, "$2 $1"));
  const read = (el, pseudo) => {
    const cs = getComputedStyle(el, pseudo || null);
    if (pseudo && (cs.content === "none" || cs.display === "none")) return;
    if (cs.boxShadow !== "none") for (const layer of blurred(cs.boxShadow)) note("box-shadow", layer, el, pseudo);
    // text-shadow is inherited: it is counted where there is text of the element's own to cast it.
    const ownText = pseudo ? !/^(none|normal|"")$/.test(cs.content) : [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (ownText && cs.textShadow !== "none") for (const layer of blurred(cs.textShadow)) note("text-shadow", layer, el, pseudo);
    const backdrop = cs.backdropFilter || cs.webkitBackdropFilter;
    if (backdrop && backdrop !== "none") note("backdrop-filter", backdrop, el, pseudo);
  };
  for (const el of document.body.querySelectorAll("*")) {
    if (!(el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true }) : el.offsetParent)) continue;
    for (const pseudo of ["", "::before", "::after"]) read(el, pseudo);
  }
  return [...found.values()];
}

// A deck is checked one slide at a time in its print layout, where the slides stack in normal flow
// at the canvas size. With the other slides hidden, the current one sits at the top-left of a
// canvas-sized viewport, so the poster checks apply unchanged. Facts are counted over the deck.
async function inspectSlides({ browser, url, opts, out, at, name, facts, style, report, file, margin }) {
  const { page, context, errors } = await openPage(browser, url, opts.canvas, opts);
  const count = await page.evaluate((selector) => {
    const all = [...document.querySelectorAll(selector)];
    all.forEach((el, i) => el.setAttribute("data-inspect-slide", String(i + 1)));
    const css = document.createElement("style");
    css.textContent = "[data-inspect-off]{display:none!important}";
    document.head.append(css);
    return all.length;
  }, opts.slides);
  if (!count) throw new Error(`--slides ${opts.slides} matches no element`);
  const { width, height } = opts.canvas;
  const clip = { x: 0, y: 0, width, height };
  const dir = at(`${name}-slides`);
  await mkdir(dir, { recursive: true });
  const rules = style.rules.length ? resolveRules(style.rules, style.tokens, width) : [];
  const meta = parseFloat(tokensAt(style.tokens, width)["size-meta"]);
  if (Number.isFinite(meta)) report.minSize = meta;
  const fonts = new Map(), offPalette = new Map(), pngs = [];
  // A soft shadow redrawn as a blurred block for the PDF keeps the shadow's own colour.
  const palette = style.palette.length ? [...style.palette, ...(style.softShadows || [])] : [];
  report.facts = facts.map((text) => ({ text, count: 0, slides: [] }));
  for (let n = 1; n <= count; n++) {
    await page.evaluate((k) => {
      for (const el of document.querySelectorAll("[data-inspect-slide]")) el.toggleAttribute("data-inspect-off", el.dataset.inspectSlide !== String(k));
      scrollTo(0, 0);
    }, n);
    await page.evaluate(settle, false);
    const view = await page.evaluate(audit, { facts, palette, canvas: opts.canvas, scroll: false, margin, furniture: report.minSize });
    view.slide = n;
    view.frame = await page.evaluate((k) => {
      const r = document.querySelector(`[data-inspect-slide="${k}"]`).getBoundingClientRect();
      return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) };
    }, n);
    if (rules.length) {
      view.rules = await page.evaluate(measureRules, { rules, judgeFill: true, canvas: opts.canvas });
      // The slide sits alone at the top-left of a canvas-sized viewport, so the poster shots apply.
      await shotRules(page, rules, view.rules, { canvas: opts.canvas });
    }
    if (report.minSize) view.small = view.fontSizes.filter((f) => parseFloat(f.value) < report.minSize - 0.5);
    view.pdfRisks = await page.evaluate(pdfRisks);
    // The slide is exported before the contrast shots, which repaint its text in other fills.
    const png = file(`slide-${n}`, join(dir, `${String(n).padStart(2, "0")}.png`));
    await page.screenshot({ path: png, clip });
    pngs.push(png);
    view.contrast = await contrastOn(page, { canvas: opts.canvas, palette });
    for (const f of await renderedFonts(page, view.fontSamples)) {
      const key = `${f.stack}|${f.weight}|${f.style}`;
      const seen = fonts.get(key) || { ...f, rendered: [], fallback: [], notLoaded: [] };
      for (const r of f.rendered) if (!seen.rendered.some((x) => x.name === r.name)) seen.rendered.push(r);
      seen.fallback = [...new Set([...seen.fallback, ...f.fallback])];
      seen.notLoaded = [...new Set([...seen.notLoaded, ...f.notLoaded])];
      fonts.set(key, seen);
    }
    // Detaching the font query's CDP session drops the emulated media; put print back.
    await page.emulateMedia({ media: "print" });
    for (const o of view.offPalette) {
      const seen = offPalette.get(o.value) || { ...o, count: 0 };
      seen.count += o.count;
      offPalette.set(o.value, seen);
    }
    view.facts.forEach((f, i) => {
      if (!f.count) return;
      const total = report.facts[i];
      total.count += f.count;
      total.slides.push(n);
      total.exact = (total.exact ?? true) && f.exact;
      if (!f.exact) total.shown ||= f.shown;
      // Each slide keeps its own reading: a fact can be a broken title on one slide and a footer on the next.
      (total.at ||= []).push({ slide: n, lines: f.lines, unmarkedBreak: f.unmarkedBreak, ...(f.breaksIn && { breaksIn: f.breaksIn }), fontSize: f.fontSize, ...(f.textSize && { textSize: f.textSize }) });
    });
    view.facts = [];
    report.views.push(strip(view));
  }
  report.fonts = [...fonts.values()];
  report.offPalette = [...offPalette.values()].sort((a, b) => b.count - a.count);

  // The PDF is printed from the same layout, so what was checked is what ships.
  await page.evaluate(() => document.querySelectorAll("[data-inspect-off]").forEach((el) => el.removeAttribute("data-inspect-off")));
  const pdf = await page.pdf({ path: file("pdf", at(`${name}.pdf`)), width: `${width}px`, height: `${height}px`, printBackground: true, preferCSSPageSize: true });
  report.pdf = pdfPages(pdf);

  // Overview sheet: every slide at a quarter size, for the rhythm of the deck and the grey check.
  const k = 0.25, gap = 16, w = Math.round(width * k), h = Math.round(height * k);
  const cols = count <= 4 ? count : count <= 9 ? 3 : 4;
  const tiles = (await Promise.all(pngs.map((path) => readFile(path))))
    .map((b, i) => `<figure><img src="data:image/png;base64,${b.toString("base64")}"><figcaption>${i + 1}</figcaption></figure>`).join("");
  const sheet = await context.newPage();
  await sheet.setViewportSize({ width: cols * w + (cols + 1) * gap, height: h + 2 * gap });
  await sheet.setContent(`<style>body{margin:0;padding:${gap}px;background:#808080;display:grid;grid-template-columns:repeat(${cols},${w}px);gap:${gap}px;font:14px/20px sans-serif;color:#fff}figure{margin:0}img{display:block;width:${w}px;height:${h}px}</style>${tiles}`);
  await sheet.screenshot({ path: file("sheet", join(out, `${name}-sheet.png`)), fullPage: true });
  await sheet.addStyleTag({ content: "img{filter:grayscale(1)}" });
  await sheet.screenshot({ path: file("sheet-gray", join(out, `${name}-sheet-gray.png`)), fullPage: true });
  report.errors.push(...errors);
  await context.close();
}

export async function inspectPage(opts) {
  const remote = /^https?:\/\//.test(opts.input);
  // A local page may carry a query or a hash for a state (index.html?loading, file:///…/index.html#empty).
  const [, path = "", suffix = ""] = /^([^?#]*)([?#].*)?$/.exec(opts.input) || [];
  const source = remote ? opts.input : resolve(path.startsWith("file://") ? fileURLToPath(path) : path);
  let url = remote ? source : pathToFileURL(source).href + suffix;
  const base = remote ? process.cwd() : dirname(source);
  // A file already in a review folder (a data figure's check SVG) belongs to the work one level up.
  const home = basename(base) === "review" && !remote ? dirname(base) : base;
  const name = remote ? "page" : basename(source, extname(source));
  const out = resolve(opts.out || join(home, "review"));
  await mkdir(out, { recursive: true });

  let style = { breakpoints: [], palette: [], dark: false, darkPalette: [], tokens: [], rules: [] }, stylePath = opts.style ? resolve(opts.style) : join(home, "style.md");
  try { style = readStyle(await readFile(stylePath, "utf8")); } catch { if (opts.style) throw new Error(`Cannot read --style ${opts.style}`); stylePath = null; }
  let facts = opts.facts ? readFacts(await readFile(resolve(opts.facts), "utf8")) : [];
  // A data figure: the SVG is shown inline in a page of its own size in the review folder, and checked as a canvas.
  let svg = null;
  if (opts.svg) {
    const text = await readFile(source, "utf8");
    opts = { ...opts, canvas: svgSize(text) };
    svg = { page: join(out, `${name}-svg.html`), liveText: /<text\b/i.test(text), styleFonts: styleFonts(style.tokens) };
    await writeFile(svg.page, svgPage(text, opts.canvas, pathToFileURL(base).href + "/"));
    url = pathToFileURL(svg.page).href;
    // Outlined text cannot be read back: one finding says so instead of every fact reading as missing.
    if (!svg.liveText) facts = [];
  }

  const { chromium } = loadPlaywright();
  const browser = await chromium.launch(opts.browser === "chromium" ? {} : { channel: opts.browser });

  const report = {
    schemaVersion: 1,
    input: source,
    mode: opts.slides ? "slides" : opts.canvas ? "canvas" : "web",
    canvas: opts.canvas,
    ...(svg && { svg: { liveText: svg.liveText, styleFonts: svg.styleFonts } }),
    style: stylePath,
    visualReview: "not-performed",
    files: {},
    views: [],
    fonts: [],
    offPalette: [],
    errors: [],
  };
  const file = (key, path) => { report.files[key] = path; return path; };
  if (svg) file("page", svg.page);
  // The margin a fixed canvas keeps its text inside: --margin, or for a deck the margin token of style.md.
  let margin = null;
  if (opts.margin) margin = opts.margin.some((v) => v > 0) ? opts.margin : null;
  else if (opts.slides) {
    const m = parseFloat(tokensAt(style.tokens, opts.canvas.width).margin);
    if (m > 0) margin = [m, m, m, m];
  }
  if (margin) report.margin = { top: margin[0], right: margin[1], bottom: margin[2], left: margin[3], from: opts.margin ? "--margin" : "style.md" };
  const auditArgs = (canvas, scroll) => ({ facts, palette: style.palette, canvas, scroll, margin: canvas ? margin : null, furniture: canvas ? parseFloat(tokensAt(style.tokens, canvas.width)["size-meta"]) || null : null });

  try {
    if (opts.slides) {
      await inspectSlides({ browser, url, opts, out, at: (f) => (remote ? join(out, f) : join(base, f)), name, facts, style, report, file, margin });
    } else if (opts.canvas) {
      const { page, context, errors } = await openPage(browser, url, opts.canvas, opts);
      const view = await page.evaluate(audit, auditArgs(opts.canvas, false));
      if (style.rules.length) {
        const rules = resolveRules(style.rules, style.tokens, opts.canvas.width);
        view.rules = await page.evaluate(measureRules, { rules, judgeFill: true, canvas: opts.canvas });
        await shotRules(page, rules, view.rules, { canvas: opts.canvas });
      }
      const clip = { x: 0, y: 0, ...opts.canvas };
      const png = file("png", svg ? join(out, `${name}-svg.png`) : remote ? join(out, `${name}.png`) : join(base, `${name}.png`));
      const exported = await page.screenshot({ path: png, clip });
      // After the export: repainting text in other fills can leave its edges rasterised a little differently.
      // A data figure's text is SVG text, which the contrast shots cannot lift off its ground.
      if (!svg) view.contrast = await contrastOn(page, { canvas: opts.canvas, palette: style.palette });
      report.page = { url: page.url(), title: await page.title() };
      report.fonts = await renderedFonts(page, view.fontSamples);
      report.offPalette = view.offPalette;
      report.views.push(strip(view));
      await gray(page);
      await page.screenshot({ path: file("gray", join(out, `${name}-gray.png`)), clip });
      // Decode the colour export once in a blank page, away from the artwork's scripts.
      // Canvas pixels give the requested sizes regardless of --scale, without further screenshots.
      const blank = await context.newPage();
      const thumbs = await blank.evaluate(async ({ data, width, height, scales }) => {
        const img = new Image();
        img.src = "data:image/png;base64," + data;
        await img.decode();
        return scales.map((k) => {
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(width * k));
          canvas.height = Math.max(1, Math.round(height * k));
          const ctx = canvas.getContext("2d");
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          return [k, canvas.toDataURL("image/png").split(",")[1]];
        });
      }, { data: exported.toString("base64"), ...opts.canvas, scales: THUMBS });
      for (const [k, data] of thumbs) {
        await writeFile(file(`at-${k}`, join(out, `${name}-at-${k}.png`)), data, "base64");
      }
      report.errors.push(...errors);
      await context.close();
    } else {
      let sweepPage = null;
      for (const [i, vp] of opts.viewports.entries()) {
        const { page, context, errors } = await openPage(browser, url, vp, opts);
        const tag = `${vp.width}x${vp.height}`;
        await page.screenshot({ path: file(`${tag}-fold`, join(out, `web-${tag}-fold.png`)) });
        await page.screenshot({ path: file(`${tag}-full`, join(out, `web-${tag}-full.png`)), fullPage: true });
        await gray(page);
        await page.screenshot({ path: file(`${tag}-full-gray`, join(out, `web-${tag}-full-gray.png`)), fullPage: true });
        await ungray(page);
        const view = await page.evaluate(audit, auditArgs(null, true));
        view.contrast = await contrastOn(page, { canvas: null, palette: style.palette });
        if (style.rules.length) {
          const rules = resolveRules(style.rules, style.tokens, vp.width);
          view.rules = await page.evaluate(measureRules, { rules, judgeFill: i === 0, canvas: null });
          await shotRules(page, rules, view.rules, { canvas: null });
        }
        if (i === 0) {
          report.page = { url: page.url(), title: await page.title() };
          report.fonts = await renderedFonts(page, view.fontSamples);
          report.offPalette = view.offPalette;
        }
        report.views.push(strip(view));
        report.errors.push(...errors);
        if (style.dark) {
          // The same viewport in dark: screenshots, the dark palette and the rules that name a colour.
          report.dark ||= [];
          const dark = await openPage(browser, url, vp, opts, { colorScheme: "dark" });
          const fold = file(`${tag}-dark-fold`, join(out, `web-${tag}-dark-fold.png`));
          await dark.page.screenshot({ path: fold });
          await dark.page.screenshot({ path: file(`${tag}-dark-full`, join(out, `web-${tag}-dark-full.png`)), fullPage: true });
          const entry = { viewport: tag, same: (await readFile(fold)).equals(await readFile(report.files[`${tag}-fold`])) };
          if (i === 0) entry.offPalette = (await dark.page.evaluate(audit, { ...auditArgs(null, true), facts: [], palette: style.darkPalette })).offPalette;
          // Rules that name a colour: what text may sit on (avoid) and how bright its ground may be (ceiling,
          // read off a screenshot: the dark page swaps its photos, so the light reading says nothing about it).
          const coloured = resolveRules(style.rules.filter((r) => r.avoid || r.ceiling), style.tokens, vp.width, "dark");
          if (coloured.length) {
            entry.rules = await dark.page.evaluate(measureRules, { rules: coloured, judgeFill: false, canvas: null });
            await shotRules(dark.page, coloured, entry.rules, { canvas: null });
          }
          report.dark.push(entry);
          report.errors.push(...dark.errors);
          await dark.context.close();
        }
        // Keyboard: walk the tab order from the top of the page, on the first viewport and on the last one
        // (a phone layout swaps the navigation for a menu button).
        if (i === 0) report.keyboard = { viewport: tag, stops: await walkTabs(page, true), more: [] };
        else if (i === opts.viewports.length - 1) report.keyboard.more.push({ viewport: tag, stops: await walkTabs(page, true) });
        if (i === 0) sweepPage = { page, context };
        else await context.close();
      }

      // Width sweep: one page, resized in place.
      report.sweep = [];
      const { page } = sweepPage;
      report.pageBreakpoints = (await page.evaluate(pageBreakpoints)).filter((w) => !style.breakpoints.includes(w)).sort((a, b) => a - b);
      for (const { width, height } of sweepSizes(opts.viewports, [...style.breakpoints, ...report.pageBreakpoints])) {
        await page.setViewportSize({ width, height });
        await page.evaluate(settle, false);
        const v = await page.evaluate(audit, { ...auditArgs(null, true), facts: [] });
        const resolved = resolveRules(style.rules, style.tokens, width);
        const rules = style.rules.length ? await page.evaluate(measureRules, { rules: resolved, judgeFill: false, canvas: null }) : [];
        await shotRules(page, resolved, rules, { canvas: null });
        const ruleFails = rules.filter((r) => r.status === "fail").map((r) => `${r.kind} ${ruleDetail(r, true)}`);
        report.sweep.push({ width, height, ruleFails, overflowX: v.overflowX, occlusions: v.occlusions.length, underHeader: v.underHeader.length, clipped: v.clipped.length, outside: v.outside.length, splitNumbers: v.splitNumbers.length, examples: [...v.occlusions, ...v.underHeader.map((u) => ({ ...u, by: u.header })), ...v.clipped, ...v.outside, ...v.splitNumbers].slice(0, 3).map((x) => `${x.text} (${x.element}${x.by ? " / " + x.by : ""})`) });
      }
      await sweepPage.context.close();

      // The short screens get a first-screen shot of their own, opened fresh as the listed viewports are;
      // one already listed in --viewports has it.
      for (const [width, height] of SHORT_VIEWPORTS) {
        const tag = `${width}x${height}`;
        if (report.files[`${tag}-fold`]) continue;
        const { page, context, errors } = await openPage(browser, url, { width, height }, opts);
        await page.screenshot({ path: file(`${tag}-fold`, join(out, `web-${tag}-fold.png`)) });
        report.errors.push(...errors);
        await context.close();
      }

      // Reduced motion.
      {
        const vp = opts.viewports[0];
        const context = await browser.newContext({ viewport: vp, reducedMotion: "reduce" });
        const page = await context.newPage();
        await page.goto(url, { waitUntil: "load" });
        if (opts.ready) await page.waitForFunction(opts.ready, null, { timeout: 15000 });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(300);
        report.reducedMotion = { running: await page.evaluate(runningAnimations) };
        await context.close();
      }

      // Optional task path, at the first and last viewport.
      if (opts.flow) {
        const flow = (await import(pathToFileURL(resolve(opts.flow)).href)).default;
        report.flow = {};
        const ends = [...new Set([opts.viewports[0], opts.viewports.at(-1)])];
        for (const vp of ends) {
          const tag = `${vp.width}x${vp.height}`;
          const { page, context, errors } = await openPage(browser, url, vp, opts);
          await page.evaluate(() => document.getElementById("__inspect_pe")?.remove());
          const entry = { log: [], shots: [], checks: [], keyboard: {} };
          report.flow[tag] = entry;
          const shot = async (label, { fullPage = false, selector } = {}) => {
            const path = join(out, `flow-${tag}-${label}.png`);
            // Finite animations and transitions are run to their end state, so a shot taken right after a
            // click shows where the page settles, not a frame halfway there.
            // An element that fits the screen is scrolled wholly into view and shot from the screen: Playwright
            // scrolls only until some of it shows, and where the page sets scroll-padding-top Chrome may leave its
            // foot below the screen, which then comes out blank. A larger one is shot by Playwright, in pieces.
            const box = selector && await page.locator(selector).first().evaluate((el) => {
              const r = el.getBoundingClientRect();
              if (r.height > innerHeight || r.left < 0 || r.right > innerWidth) return null;
              if (r.top < 0 || r.bottom > innerHeight) scrollBy(0, r.top < 0 ? r.top : r.bottom - innerHeight);
              const q = el.getBoundingClientRect();
              return { x: q.left, y: q.top, width: q.width, height: q.height };
            });
            if (box) await page.screenshot({ path, clip: box, animations: "disabled" });
            else if (selector) await page.locator(selector).first().screenshot({ path, animations: "disabled" });
            else await page.screenshot({ path, fullPage, animations: "disabled" });
            entry.shots.push(path);
            return path;
          };
          const check = async (label) => {
            await page.evaluate(prepare);
            // Facts are read here for their breaks only: a result line or an error assembled by the page
            // splits a name or a status word the first screen never showed. A fact absent here is not news.
            const raw = await page.evaluate(audit, auditArgs(null, false));
            // Colours and fonts are read again: an error outline, a tick or a marker drawn only after a
            // click never reached the first-screen checks.
            const fonts = await renderedFonts(page, raw.fontSamples);
            const v = strip(raw);
            await page.evaluate(() => document.getElementById("__inspect_pe")?.remove());
            const breaks = v.facts.filter((f) => f.count && f.unmarkedBreak).map(({ text, lines, breaksIn }) => ({ text, lines, breaksIn }));
            const fallback = fonts.filter((f) => f.fallback.length || f.notLoaded.length).map(({ stack, weight, style, rendered, fallback, notLoaded }) => ({ stack, weight, style, rendered, fallback, notLoaded }));
            entry.checks.push({ label, overflowX: v.overflowX, occlusions: v.occlusions, clipped: v.clipped, outside: v.outside, splitNumbers: v.splitNumbers, breaks, offPalette: v.offPalette, fallback });
            return v;
          };
          try {
            // tabs(label): the tab order in the state the path has reached (a menu just opened, a form submitted).
            const tabs = async (label) => (entry.keyboard[label] = await walkTabs(page, false));
            await flow({ page, viewport: { ...vp, tag }, shot, check, tabs, log: (...m) => entry.log.push(m.join(" ")) });
          } catch (e) {
            entry.error = String(e.message || e).split("\n")[0];
          }
          entry.errors = errors;
          await context.close();
        }
      }
    }
  } finally {
    await browser.close();
  }

  report.problems = summarize(report);
  for (const [k, v] of Object.entries(report.flow || {})) for (const c of v.checks) {
    for (const o of c.occlusions) report.problems.push(`text covered in flow @${k} "${c.label}": "${o.text}" under ${o.by}`);
    for (const o of c.clipped) report.problems.push(`text clipped in flow @${k} "${c.label}": "${o.text}" by ${o.by}`);
    for (const n of c.splitNumbers || []) report.problems.push(`number split over ${n.lines} lines in flow @${k} "${c.label}": "${n.text}" (${n.element})`);
    if (c.overflowX) report.problems.push(`horizontal overflow in flow @${k} "${c.label}": ${c.overflowX}px`);
    for (const f of c.breaks || []) report.problems.push(`fact breaks across ${f.lines} lines in flow @${k} "${c.label}": "${f.text}" in ${f.breaksIn}`);
    // Only what the first screen did not already report.
    const seenColours = new Set(report.offPalette.map((o) => o.value));
    for (const o of c.offPalette || []) if (!seenColours.has(o.value)) report.problems.push(`colour not in style.md in flow @${k} "${c.label}": ${o.value} (${o.count}×, e.g. ${o.sample})`);
    const seenFonts = new Set(report.fonts.flatMap((f) => f.fallback.map((n) => `${f.stack}|${f.weight}|${n}`)));
    for (const f of c.fallback || []) {
      const fresh = f.fallback.filter((n) => !seenFonts.has(`${f.stack}|${f.weight}|${n}`));
      if (fresh.length) report.problems.push(`font fallback in flow @${k} "${c.label}": ${f.stack} ${f.weight} rendered with ${fresh.join(", ")}`);
      const first = report.fonts.find((x) => x.stack === f.stack && x.weight === f.weight && x.style === f.style);
      for (const n of f.notLoaded || []) if (!first?.notLoaded?.includes(n)) report.problems.push(notLoadedNote(f, n, ` in flow @${k} "${c.label}"`));
    }
  }
  for (const [k, v] of Object.entries(report.flow || {})) for (const [label, stops] of Object.entries(v.keyboard || {})) {
    for (const s of stops) if (!s.visibleFocus) report.problems.push(`no visible focus change in flow @${k} "${label}": ${s.element} "${s.label}"${coveredNote(s)}`);
    for (const s of stops) if (s.ringClipped) report.problems.push(`focus ring clipped by a scrolling or clipping box in flow @${k} "${label}": ${s.element} "${s.label}"`);
  }
  report.problems = [...new Set(report.problems)];
  await writeFile(file("report", join(out, "report.json")), JSON.stringify(report, null, 2) + "\n");
  return report;
}

function printSummary(report) {
  const lines = [`report: ${report.files.report}`];
  if (report.page) lines.push(`page: ${report.page.title ? `"${report.page.title}" ` : ""}${report.page.url}`);
  for (const [k, v] of Object.entries(report.files)) if (k !== "report" && !k.startsWith("slide-")) lines.push(`${k}: ${v}`);
  if (report.mode === "slides") lines.push(`slides: ${report.views.length} PNG in ${dirname(report.files["slide-1"])}; PDF ${report.pdf.pages} pages`);
  if (report.margin) { const m = report.margin; lines.push(`margin checked: ${new Set([m.top, m.right, m.bottom, m.left]).size === 1 ? `${m.top}px` : `${m.top},${m.right},${m.bottom},${m.left}px`} from the canvas edge, text at size-meta or smaller left out (${m.from === "style.md" ? "margin in style.md; --margin 0 turns it off" : "--margin"})`); }
  // Each face says why it is there when it is not the first family: glyphs the faces before it lack (as the stack
  // intends), a face before it that is not loaded, or a face outside the stack.
  const why = (r) => ({ later: " (glyphs the faces before it lack)", unloaded: ` (${r.unloaded?.join(", ")} not loaded)`, fallback: " (fallback: not in the stack)" })[r.role] || "";
  lines.push(`fonts (requested → rendered): ${report.fonts.map((f) => `${f.stack.split(",")[0]} ${f.weight} → ${f.rendered.map((r) => `${r.name}${r.custom ? ` [webfont${r.loadedWeights?.length ? ` ${r.loadedWeights.join("/")}` : ""}]` : " [system]"}${why(r)}`).join(" + ") || "none"}`).join("; ")}`);
  const sum = (k) => report.views.reduce((n, v) => n + (v.contrast?.[k] || 0), 0);
  if (report.views.some((v) => v.contrast)) {
    const cut = report.views.filter((v) => v.contrast?.cut).map((v) => `${v.contrast.cut}px @${v.viewport}`);
    lines.push(`contrast against the ground: ${sum("read")} lines read; ${sum("paired")} on a style.md colour, left to its pairing table; ${sum("unread")} not read (a blend, filter or gradient sets their colour, or SVG text); ${sum("pinned")} under or against a pinned bar${cut.length ? `; past the first ${RING_SCREENS} screens, not read: ${cut.join(", ")}` : ""}`);
  }
  const facts = report.facts || report.views[0]?.facts || [];
  // On a deck each slide where a fact appears is listed with its size there.
  const where = (f) => (f.at ? ` on ${f.at.map((a) => `${a.slide} (${a.fontSize}px)`).join(", ")}` : f.fontSize ? ` ${f.fontSize}px${f.textSize ? ` (as text ${f.textSize}px)` : ""}` : "");
  if (facts.length) lines.push(`facts: ${facts.map((f) => `"${f.text}" ×${f.count}${where(f)}${f.shownAt ? ` (${f.shownAt["0.35"]}px at 0.35)` : ""}`).join("; ")}`);
  for (const v of report.views) {
    // On a deck, a rule whose roles are not on this slide is left out of the slide's line.
    const rules = (v.rules || []).filter((r) => report.mode !== "slides" || r.status !== "unmarked");
    const label = report.mode === "canvas" ? "" : report.mode === "slides" ? ` @slide ${v.slide}` : ` @${v.viewport}`;
    if (rules.length) lines.push(`layout rules${label}: ${rules.map((r) => `${r.kind} ${ruleDetail(r)}`).join("; ")}`);
  }
  const shown = report.problems.slice(0, 40);
  lines.push(report.problems.length ? `findings (${report.problems.length}, leads for review, not verdicts):` : "findings: none");
  for (const p of shown) lines.push(`- ${p}`);
  if (report.problems.length > shown.length) lines.push(`- … ${report.problems.length - shown.length} more in report.json`);
  lines.push("visual review: not performed by this script");
  console.log(lines.join("\n"));
}

async function main(argv) {
  if (argv.includes("--help") || !argv.length) { console.log(usage); return; }
  const opts = parseArgs(argv);
  try {
    printSummary(await inspectPage(opts));
  } catch (error) {
    const env = environmentFailure(error.message, opts.browser);
    if (env) { console.error(`${env.message}\nFix: ${env.fix}`); process.exitCode = 2; return; }
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href)
  main(process.argv.slice(2)).catch((error) => { console.error(error.message); process.exitCode = 1; });
