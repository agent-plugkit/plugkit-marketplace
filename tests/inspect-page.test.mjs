import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import {
  environmentFailure,
  fontLabel,
  loadPlaywright,
  ofFamily,
  parseArgs,
  pdfPages,
  playwrightCacheDir,
  readFacts,
  readStyle,
  styleFonts,
  svgPage,
  svgSize,
  sweepSizes,
  tokensAt,
} from '../plugins/musekit/scripts/inspect_page.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = readFileSync(join(root, 'plugins/musekit/scripts/inspect_page.mjs'), 'utf8');

test('a canvas run and a web run take different options', () => {
  const poster = parseArgs(['poster.html', '--canvas', '1080x1440', '--facts', 'facts.txt']);
  assert.deepEqual(poster.canvas, { width: 1080, height: 1440 });
  assert.equal(poster.viewports, undefined);
  assert.equal(poster.scale, 1);

  const deck = parseArgs(['deck.html', '--canvas', '1920x1080', '--slides', '.slide']);
  assert.equal(deck.slides, '.slide');
  assert.deepEqual(deck.canvas, { width: 1920, height: 1080 });

  const web = parseArgs(['index.html']);
  assert.deepEqual(web.viewports.map((v) => `${v.width}x${v.height}`), ['1440x900', '768x1024', '375x812']);
  assert.equal(parseArgs(['index.html', '--viewports', '1280x800, 390x844']).viewports[1].height, 844);

  for (const bad of [
    [],
    ['--canvas', '10x10'],
    ['p.html', '--canvas', '1080'],
    ['p.html', '--canvas', '10x10', '--viewports', '10x10'],
    ['p.html', '--canvas', '10x10', '--flow', 'f.mjs'],
    ['p.html', '--slides', '.slide'],
    ['p.html', '--scale', '3'],
    ['p.html', '--browser', 'firefox'],
    ['p.html', '--unknown', 'x'],
    ['p.html', '--out'],
    ['figure.svg', '--canvas', '680x505'],
    ['figure.svg', '--viewports', '680x505'],
    ['index.html', '--margin', '40'],
    ['deck.html', '--canvas', '10x10', '--margin', '40,40'],
    ['deck.html', '--canvas', '10x10', '--margin', '-4'],
  ])
    assert.throws(() => parseArgs(bad), /Usage|expects|--scale|--flow|--slides|not both|Unknown|--margin/, bad.join(' '));
});

test('a margin is one length for every side or four in CSS order; 0 turns the check off', () => {
  assert.deepEqual(parseArgs(['deck.html', '--canvas', '1920x1080', '--margin', '96']).margin, [96, 96, 96, 96]);
  assert.deepEqual(parseArgs(['poster.html', '--canvas', '1080x1440', '--margin', '64, 48,80,48']).margin, [64, 48, 80, 48]);
  assert.deepEqual(parseArgs(['deck.html', '--canvas', '1920x1080', '--margin', '0']).margin, [0, 0, 0, 0]);
  assert.equal(parseArgs(['deck.html', '--canvas', '1920x1080']).margin, undefined);
});

test('an SVG figure is checked at its own size, shown inline in a page of that size', () => {
  const figure = parseArgs(['figure.svg', '--facts', 'facts.txt']);
  assert.equal(figure.svg, true);
  assert.equal(figure.canvas, undefined);
  assert.equal(figure.viewports, undefined);
  assert.equal(parseArgs(['https://example.org/a.svg']).svg, false);

  // matplotlib writes the size in pt (96 dpi design: 680 px = 510 pt); a figure may give only a viewBox.
  assert.deepEqual(svgSize('<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="510pt" height="378.75pt" viewBox="0 0 510 378.75">'), { width: 680, height: 505 });
  assert.deepEqual(svgSize('<svg stroke-width="3" viewBox="0 0 400 300">'), { width: 400, height: 300 });
  assert.deepEqual(svgSize('<svg width="100%" viewBox="0,0,400,300">'), { width: 400, height: 300 });
  assert.deepEqual(svgSize('<svg width="160mm" height="100mm">'), { width: 605, height: 378 });
  assert.throws(() => svgSize('<html></html>'), /Not an SVG/);
  assert.throws(() => svgSize('<svg width="auto">'), /no width and height/);

  const page = svgPage('<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN"\n  "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">\n<svg viewBox="0 0 10 10"/>', { width: 680, height: 505 }, 'file:///work/');
  assert.match(page, /^<!doctype html>/);
  assert.match(page, /<base href="file:\/\/\/work\/">/);
  assert.match(page, /width:680px;height:505px/);
  assert.doesNotMatch(page, /<\?xml|DOCTYPE svg/);
});

test('the faces style.md names are the first family of each font token', () => {
  const style = readStyle(`\`\`\`css
:root {
  --color-ink: #111111;
  --font-text: "Inter", "Noto Sans SC", "Helvetica Neue", sans-serif;
  --font-display: "Inter", sans-serif;
  --font-cjk: 'Noto Sans SC', sans-serif;
  --font-mono: IBM Plex Mono, monospace;
}
\`\`\``);
  assert.deepEqual(styleFonts(style.tokens), ['Inter', 'Noto Sans SC', 'IBM Plex Mono']);
  assert.deepEqual(styleFonts([]), []);
});

test('a system face named with its weight or style still belongs to its family; another family that starts the same does not', () => {
  assert.equal(ofFamily('Source Han Sans CN Bold', 'Source Han Sans CN'), true);
  assert.equal(ofFamily('pingfang sc', 'PingFang SC'), true);
  assert.equal(ofFamily('Inter Semi Bold Italic', 'Inter'), true);
  assert.equal(ofFamily('Hiragino Sans W6', 'Hiragino Sans'), true);
  assert.equal(ofFamily('Source Han Sans CNX', 'Source Han Sans CN'), false);
  assert.equal(ofFamily('Helvetica Neue', 'Helvetica'), false);
  assert.equal(ofFamily('Noto Sans SC', 'Noto Sans'), false);
  assert.equal(ofFamily('Inter Tight', 'Inter'), false);
  assert.equal(ofFamily('Helvetica Neue', 'Inter'), false);
});

test('style.md gives breakpoint edges and the palette', () => {
  const style = readStyle(`
:root { --color-paper: #FFF8E7; --color-ink: #0a0a0a; --color-accent: #F2C;
  --space-1: 8px; --data-cat-1: #70318A; --color-glass: rgba(228, 228, 222, 0.62); --color-line: rgb(28 29 26 / 0.1); }
@media (min-width: 768px) { :root { --margin: 48px; } }
@media (max-width: 1100px) { :root { --columns: 8; } }`);
  assert.deepEqual(style.breakpoints, [767, 768, 1100, 1101]);
  assert.deepEqual(style.palette, ['255,248,231', '10,10,10', '255,34,204', '112,49,138', '228,228,222', '28,29,26']);
});

test('the colours of blurred shadow layers are kept apart for decks, which redraw them as blurred blocks; hard layers add nothing', () => {
  const style = readStyle(`
:root { --color-paper: #FFF8E7; --space-1: 8px;
  --elevation-raised: inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 12px 28px -14px rgba(40, 30, 20, 0.36);
  --shadow-press: 2px 2px 0 0 #0A0A0A; --well-shadow: inset 0 1px 1px rgb(0 0 0 / 0.22);
  --elevation-glow: 0 0 0 4px #FFFFFF, 0 0 22px 2px #EDEEEE; --elevation-dot: 0 0 8px 1px currentColor; }`);
  // The palette itself is not widened: a hardcoded white on a web page is still off it.
  assert.deepEqual(style.palette, ['255,248,231']);
  assert.deepEqual(style.softShadows, ['40,30,20', '0,0,0', '237,238,238']);
});

test('a style that follows the system keeps a dark palette and dark tokens apart from the light ones', () => {
  const style = readStyle(`## Tokens

\`\`\`css
:root {
  color-scheme: light dark;
  --color-paper: #FFFFFF;
  --color-ink: #111111;
  --color-glass: rgba(228, 228, 222, 0.62);
  --margin: 64px;
}
/* 深色：跟随系统 */
@media (prefers-color-scheme: dark) {
  :root {
    --color-paper: #121311;
    --color-glass: rgba(34, 35, 31, 0.64);
    --shadow: none;
  }
}
/* mobile */
@media (max-width: 767px) {
  :root {
    --margin: 24px;
  }
}
\`\`\`
`);
  assert.equal(style.dark, true);
  assert.deepEqual(style.breakpoints, [767, 768]);
  assert.deepEqual(style.palette, ['255,255,255', '17,17,17', '228,228,222']);
  // Dark keeps the light colours it does not replace (ink here) and swaps the rest.
  assert.deepEqual(style.darkPalette, ['17,17,17', '18,19,17', '34,35,31']);
  assert.equal(tokensAt(style.tokens, 1440)['color-paper'], '#FFFFFF');
  assert.deepEqual(tokensAt(style.tokens, 1440, 'dark'), { 'color-paper': '#121311', 'color-ink': '#111111', 'color-glass': 'rgba(34, 35, 31, 0.64)', margin: '64px', shadow: 'none' });
  assert.equal(tokensAt(style.tokens, 375, 'dark').margin, '24px');
  assert.equal(readStyle(':root { --color-paper: #FFF; }').dark, false);
});

test('the sweep covers fixed widths, breakpoint edges, the requested viewports and short screens', () => {
  const sizes = sweepSizes([{ width: 1366, height: 768 }], [767, 768]);
  const tall = sizes.filter((s) => s.height === 900).map((s) => s.width);
  for (const w of [320, 375, 767, 768, 1366, 1920]) assert.ok(tall.includes(w), String(w));
  assert.deepEqual(tall, [...tall].sort((a, b) => a - b));
  assert.equal(new Set(tall).size, tall.length);
  const short = sizes.filter((s) => s.height !== 900).map((s) => `${s.width}x${s.height}`);
  assert.deepEqual(short, ['1366x768', '1280x720', '1024x768', '375x667']);
});

test('a PDF is read for its page count and page sizes in CSS px', () => {
  const page = (w, h) => `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] >>`;
  const pdf = Buffer.from(`%PDF-1.4\n<< /Type /Pages /Count 3 >>\n${page(1440, 810)}\n${page(1440, 810)}\n${page(612, 792)}\n`, 'latin1');
  assert.deepEqual(pdfPages(pdf), { pages: 3, sizes: ['1920x1080', '816x1056'] });
});

test('facts are one per line, trimmed, blank lines dropped', () => {
  assert.deepEqual(readFacts('  城市里的植物 \n\n2027.03.06 14:30\r\n'), ['城市里的植物', '2027.03.06 14:30']);
});

test('environment failures name the fix', () => {
  assert.equal(environmentFailure('Playwright is unavailable in this working directory.').cause, 'playwright-missing');
  assert.match(environmentFailure("Executable doesn't exist at /x").fix, /playwright install chromium/);
  assert.match(environmentFailure("Executable doesn't exist at /x", 'chrome').fix, /install chrome/);
  assert.equal(environmentFailure('something else'), undefined);
});

test('the script stays portable: no machine paths, no network, resolves Playwright from the working directory', () => {
  assert.doesNotMatch(source, /\/Users\/|\/home\/|C:\\\\/);
  assert.doesNotMatch(source, /\bfetch\s*\(|XMLHttpRequest/);
  assert.match(source, /createRequire\(join\(process\.cwd\(\), "package\.json"\)\)/);
  assert.match(source, /visualReview: "not-performed"/);
});

test('playwrightCacheDir and loadPlaywright fall back to the shared user cache', () => {
  assert.equal(playwrightCacheDir({ MUSEKIT_CACHE_DIR: '' }), '');
  assert.equal(playwrightCacheDir({ MUSEKIT_CACHE_DIR: 'custom-cache' }), 'custom-cache');
  assert.equal(playwrightCacheDir({ XDG_CACHE_HOME: 'xdg-root' }, 'linux'), join('xdg-root', 'musekit'));
  assert.equal(playwrightCacheDir({ LOCALAPPDATA: 'appdata' }, 'win32'), join('appdata', 'musekit', 'Cache'));

  const emptyDir = mkdtempSync(join(tmpdir(), 'musekit-empty-cwd-'));
  const cacheDir = mkdtempSync(join(tmpdir(), 'musekit-cache-pw-'));
  const prevCwd = process.cwd();
  try {
    const pkg = join(cacheDir, 'node_modules', 'playwright');
    mkdirSync(pkg, { recursive: true });
    writeFileSync(join(pkg, 'package.json'), '{"name":"playwright","main":"index.js"}');
    writeFileSync(join(pkg, 'index.js'), 'exports.chromium = { marker: "from-shared-cache" };\n');
    process.chdir(emptyDir);
    assert.equal(loadPlaywright({ MUSEKIT_CACHE_DIR: cacheDir }).chromium.marker, 'from-shared-cache');
    assert.throws(() => loadPlaywright({ MUSEKIT_CACHE_DIR: '' }), /Playwright is unavailable/);
  } finally {
    process.chdir(prevCwd);
    rmSync(emptyDir, { recursive: true, force: true });
    rmSync(cacheDir, { recursive: true, force: true });
  }
});

test('a webfont is listed by the family that asked for it, not by its default instance name', () => {
  const stack = '"Noto Sans SC", "PingFang SC", sans-serif';
  assert.equal(fontLabel('Noto Sans SC Thin', true, stack), 'Noto Sans SC');
  assert.equal(fontLabel('IBM Plex Mono Medium', true, '"IBM Plex Mono", "Noto Sans SC", monospace'), 'IBM Plex Mono');
  // A system font keeps its own name, so a fallback is still visible.
  assert.equal(fontLabel('PingFang SC', false, stack), 'PingFang SC');
  assert.equal(fontLabel('Some Other Face', true, stack), 'Some Other Face');
});
