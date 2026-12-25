import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { parse } from 'yaml';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const plugin = join(root, 'plugins/musekit');
const musepool = join(plugin, 'skills/musepool');
const library = join(musepool, 'library');
const script = join(musepool, 'scripts/muse.py');
const skillNames = ['musepool', 'style-builder', 'web-design', 'graphic-design', 'slides-design', 'diagram-design', 'data-figure', 'article-illustration'];
const precedentIds = [
  'rvyjrbzh', 'ljwyqi6u', 'vy3ktwac', 'at5oq8hx', 'b3lygtwe', 'mc1nkp2t',
  'g26lbsoo', 'c4aztwoh', 'haych1wi', 'pibxrzsg', 'nv0j2qbt', '1jlusoip',
  'yoiov5el', 'nb7kq2mx', 'u0w5k7uv', '8fwk52fi', '50nz9co2',
];

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

function frontmatter(path) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(readFileSync(path, 'utf8'));
  assert.ok(match, `Missing frontmatter: ${relative(root, path)}`);
  return parse(match[1]);
}

// Run outside the skill directory to verify script-relative library discovery.
function run(...args) {
  return spawnSync('python3', [script, ...args], { cwd: root, encoding: 'utf8' });
}

function cli(...args) {
  return execFileSync('python3', [script, ...args], { cwd: root, encoding: 'utf8' });
}

// Every library style now writes every scene it declares, so the missing-adaptation path runs on a copy
// with one scene section taken out.
function withoutAdaptation(id, scene, fn) {
  const copy = mkdtempSync(join(tmpdir(), 'musepool-missing-'));
  try {
    cpSync(plugin, copy, { recursive: true });
    const path = join(copy, `skills/musepool/library/templates/${id}.md`);
    const text = readFileSync(path, 'utf8');
    const stripped = text.replace(new RegExp(`### ${scene}\\n[\\s\\S]*?(?=\\n##)`), '');
    assert.notEqual(stripped, text, `${id} has no ${scene} adaptation to remove`);
    writeFileSync(path, stripped);
    const muse = join(copy, 'skills/musepool/scripts/muse.py');
    return fn((...args) => execFileSync('python3', [muse, ...args], { cwd: root, encoding: 'utf8' }));
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}

function scratch(files) {
  const dir = mkdtempSync(join(tmpdir(), 'musepool-test-'));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return dir;
}

const userSeed = (id, extra) => `---
id: ${id}
category: color
nature: value
name: 测试配色
status: draft
scenes: [web]
affinity: [test]
conflicts: []
tokens:
  paper:
    value: "#FFFFFF"
  ink:
    value: "#111111"
  accent:
    value: "#2050D0"
${extra}
---

## 要点

- 测试用。
`;

const userTemplate = (color) => `---
id: user-test
kind: template
name: 用户风格
family: test
status: draft
source: user
scenes: [web]
seeds:
  color: ${color}
  typography: grotesk-cjk
  grid: asymmetric-modular
  spacing: baseline-8
  shape: zero-radius-hairline
---

## 精神

测试。

## 文法

- 测试。
`;

test('the bundled YAML subset parser agrees with a full YAML parser on every library file', () => {
  const files = [join(library, 'fonts.yaml'), ...walk(join(library, 'seeds')), ...walk(join(library, 'templates'))]
    .filter((path) => /\.(md|yaml)$/.test(path));
  assert.ok(files.length >= 10);
  for (const path of files) {
    const expected = path.endsWith('.yaml') ? parse(readFileSync(path, 'utf8')) : frontmatter(path);
    assert.deepEqual(JSON.parse(cli('frontmatter', path)), expected, relative(root, path));
  }
});

test('the library passes its own checks and every seed category matches its folder', () => {
  const result = run('check');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /检查通过/);
  for (const path of walk(join(library, 'seeds'))) {
    const meta = frontmatter(path);
    assert.equal(relative(join(library, 'seeds'), dirname(path)), meta.category);
  }
});

test('precedents are flat lowercase records that a template uses or that say why they stay', () => {
  const dir = join(library, 'precedents');
  const files = readdirSync(dir);
  assert.ok(!existsSync(join(dir, 'index.json')));
  const records = files.map((name) => ({ name, meta: frontmatter(join(dir, name)) }));
  assert.deepEqual(new Set(records.map(({ meta }) => meta.id)), new Set(precedentIds));
  const used = new Set(readdirSync(join(library, 'templates')).filter((name) => name.endsWith('.md'))
    .flatMap((name) => frontmatter(join(library, 'templates', name)).exemplars || []));
  for (const { name, meta } of records) {
    assert.match(meta.id, /^[a-z0-9]{8}$/, name);
    assert.ok(name.endsWith(`-${meta.id}.md`), name);
    assert.equal(meta.scenario, undefined, name);
    assert.ok(used.has(meta.id) || meta.retained_for, name);
  }
  assert.equal(cli('show', 'ljwyqi6u'), readFileSync(join(dir, 'sustainability-manifesto-ljwyqi6u.md'), 'utf8'));
  assert.match(cli('list', 'precedents'), /^haych1wi {2}fashion archive {2}— {2}An independent European menswear/m);
});

test('show gives a template summary for choosing it, and the full text only with --full', () => {
  const summary = cli('show', 'japanese-ma');
  assert.match(summary, /^场景：.*graphic（已写适配）.*data（已写适配）$/m);
  assert.match(cli('show', 'neo-brutalism'), /^场景：.*graphic（已写适配）.*data（已写适配）$/m);
  assert.match(summary, /^变体：shu, ai（默认 shu）$/m);
  // Each variant's choosing note follows the variant line, before the scheme line.
  assert.match(summary, /^变体：shu, ai（默认 shu）\n  shu：.+\n  ai：.+\n深浅：/m);
  assert.match(cli('show', 'light-field'), /^变体：cool, warm（默认 cool）\n  cool：.+\n  warm：.+\n深浅：/m);
  assert.match(cli('resolve', 'japanese-ma', '--scene', 'web', '--variant', 'ai'), /变体 ai（.+），深浅跟随系统切换。/);
  assert.match(summary, /^样张：library\/templates\/japanese-ma\.webp$/m);
  assert.doesNotMatch(summary, /^seeds:|## 文法|overrides/m);
  assert.match(cli('show', 'light-field'), /^深浅：light, dark$/m);
  assert.equal(cli('show', 'japanese-ma', '--full'), readFileSync(join(library, 'templates', 'japanese-ma.md'), 'utf8'));
});

test('check rejects a variant note for a variant the template cannot select', () => {
  const copy = mkdtempSync(join(tmpdir(), 'musepool-notes-'));
  try {
    cpSync(plugin, copy, { recursive: true });
    const path = join(copy, 'skills/musepool/library/templates/japanese-ma.md');
    writeFileSync(path, readFileSync(path, 'utf8').replace('    ai: ', '    kon: '));
    const result = spawnSync('python3', [join(copy, 'skills/musepool/scripts/muse.py'), 'check'], { encoding: 'utf8' });
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stdout, /template japanese-ma：variants\.notes 的 kon 不是能选的变体/);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});

test('check rejects a precedent with a dead reference, a broken id, or no reason to stay', () => {
  const copy = mkdtempSync(join(tmpdir(), 'musepool-precedents-'));
  try {
    cpSync(plugin, copy, { recursive: true });
    const dir = join(copy, 'skills/musepool/library/precedents');
    const kept = join(dir, 'fashion-archive-haych1wi.md');
    writeFileSync(kept, readFileSync(kept, 'utf8').replace(/^retained_for:.*\n/m, '')
      .replace('# Layout', 'See references/motion.md for details.\n\n# Layout'));
    const named = join(dir, 'art-book-fair-event-vy3ktwac.md');
    writeFileSync(named, readFileSync(named, 'utf8').replace('id: vy3ktwac', 'id: Vy3KTWAC'));
    const shaped = join(dir, 'arts-center-b3lygtwe.md');
    writeFileSync(shaped, readFileSync(shaped, 'utf8').replace(/^modality: .*$/m, 'modality: poster'));
    const result = spawnSync('python3', [join(copy, 'skills/musepool/scripts/muse.py'), 'check'], { encoding: 'utf8' });
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stdout, /precedent haych1wi：正文引用了不存在的 references\/motion\.md/);
    assert.match(result.stdout, /precedent haych1wi：没有 Template 引用，需要写 retained_for/);
    assert.match(result.stdout, /precedent Vy3KTWAC：id 应为 8 位小写字母或数字/);
    assert.match(result.stdout, /precedent b3lygtwe：modality 应为 web、design-system 或 print/);
    assert.match(result.stdout, /template neo-swiss：范例 vy3ktwac 不存在/);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});

test('neo-brutalism lays out two boards that meet on one line, with checkable layout rules', () => {
  const graphic = cli('resolve', 'neo-brutalism', '--scene', 'graphic');
  assert.match(graphic, /### 两块大板（grid）/);
  assert.match(graphic, /panel-gap: "0px"/);
  assert.match(graphic, /dominant-ratio: 1\.1/);
  assert.match(graphic, /fill-ratio: 0\.9/);
  assert.match(graphic, /sticker-tilt: "6deg"/);
  // 撑满的字和描边的东西各有工具。
  assert.match(graphic, /assets\/block-type\.js/);
  assert.match(graphic, /assets\/cutout\.mjs/);
  assert.match(graphic, /radius-control: 0\n/);
  assert.match(graphic, /control-border: "8px"/);
  assert.doesNotMatch(graphic, /堆叠块面/);
  for (const scene of ['graphic', 'web']) {
    const adaptation = cli('resolve', 'neo-brutalism', '--scene', scene).split('## 本场景适配')[1].split('## Seed 要点')[0];
    assert.doesNotMatch(adaptation, /卡片/, scene);
  }
  const brutal = frontmatter(join(library, 'templates/neo-brutalism.md'));
  assert.equal(brutal.seeds.grid, 'panel-wall');
  assert.ok(brutal.exemplars.includes('nb7kq2mx'));
  const swiss = 'paper-ink-signal,grotesk-cjk,baseline-8';
  for (const clash of ['ma-interval', 'zero-radius-hairline']) {
    assert.equal(run('compose', '--id', 'x', '--name', 'x', '--family', 'neo-brutalism',
      '--seeds', `${swiss},panel-wall,${clash}`).status, 3, clash);
  }
});

test('resolve keeps what each exemplar is borrowed for', () => {
  const style = cli('resolve', 'neo-swiss', '--scene', 'web');
  const examples = style.split('## 范例')[1];
  assert.match(examples, /`ljwyqi6u` 可持续设计宣言：.*看它怎样用位移做出节奏/);
  assert.match(examples, /muse\.py show ljwyqi6u/);
});

test('templates link workflow examples per scene and resolve points to the current one', () => {
  const expected = {
    'neo-brutalism': ['graphic', 'web'],
    'editorial-serif': ['data', 'graphic', 'web'],
    'japanese-ma': ['graphic', 'web'],
    'neo-swiss': ['data', 'diagram', 'graphic', 'web'],
    'mono-print': ['graphic', 'slides', 'web'],
    'veiled-frame': ['graphic', 'web'],
    'light-field': ['graphic', 'web'],
    'tactile-chassis': ['graphic', 'web'],
    'datasheet-ledger': ['graphic', 'web'],
    'broadsheet': ['graphic', 'web'],
    'frosted-grid': ['graphic', 'web'],
  };
  for (const [id, scenes] of Object.entries(expected)) {
    const { examples } = frontmatter(join(library, `templates/${id}.md`));
    assert.deepEqual(Object.keys(examples).sort(), scenes, id);
    for (const [scene, path] of Object.entries(examples)) {
      assert.ok(existsSync(join(plugin, path)), path);
      const tail = cli('resolve', id, '--scene', scene).split('## 范例')[1];
      assert.match(tail, new RegExp(`制作示例：插件内的 \`${path}\``));
      assert.match(tail, /不照搬构图/);
    }
  }
  assert.doesNotMatch(cli('resolve', 'neo-brutalism', '--scene', 'slides'), /制作示例：/);
  const withExamples = (examples) => userTemplate('brand.md').replace('seeds:', `examples:\n${examples}\nseeds:`);
  const dir = scratch({
    'brand.md': userSeed('brand', 'pairs:\n  - [ink, paper, body]'),
    'scene.md': withExamples('  graphic: skills/graphic-design/references/examples.md'),
    'missing.md': withExamples('  web: skills/web-design/references/examples/none.md'),
    'escape.md': withExamples('  web: ../../package.json'),
  });
  try {
    assert.match(run('check', join(dir, 'scene.md')).stdout, /examples 的场景 graphic 不在 scenes 里/);
    assert.match(run('check', join(dir, 'missing.md')).stdout, /制作示例 skills\/web-design\/references\/examples\/none\.md 不是插件内存在的 Markdown 文件/);
    assert.match(run('check', join(dir, 'escape.md')).stdout, /制作示例 \.\.\/\.\.\/package\.json 不是/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('seeds declare shared production tools and resolve says to copy them into the work', () => {
  const { tools, tokens } = frontmatter(join(library, 'seeds/texture/halftone-plate.md'));
  assert.deepEqual(tools, ['assets/halftone.js']);
  assert.ok(existsSync(join(plugin, 'assets/halftone.js')));
  for (const name of ['halftone-cell', 'halftone-body', 'halftone-fine', 'halftone-tile', 'halftone-angle', 'halftone-angle-accent']) {
    assert.ok(tokens[name], name);
  }
  for (const scene of ['graphic', 'web']) {
    const style = cli('resolve', 'mono-print', '--scene', scene);
    const section = style.split('### 看得见的网点')[1].split('\n### ')[0];
    assert.match(section, /制作工具：插件内的 `assets\/halftone\.js`/);
    assert.match(section, /复制进作品目录/);
    assert.match(style, /^  halftone-angle: "45deg"$/m);
  }
  const figure = cli('resolve', 'neo-swiss', '--scene', 'web').split('### 构成图形')[1].split('\n### ')[0];
  assert.match(figure, /制作工具：插件内的 `assets\/construct\.js`/);
  assert.doesNotMatch(cli('resolve', 'editorial-serif', '--scene', 'web'), /制作工具：/);
  const withTools = (tools) => userSeed('brand', `tools: ${tools}`);
  const dir = scratch({
    'ok.md': withTools('[assets/halftone.js]'),
    'missing.md': withTools('[assets/none.js]'),
    'outside.md': withTools('[skills/musepool/scripts/muse.py]'),
    'escape.md': withTools('[../../package.json]'),
    'shape.md': withTools('assets/halftone.js'),
  });
  try {
    assert.equal(run('check', join(dir, 'ok.md')).status, 0);
    assert.match(run('check', join(dir, 'missing.md')).stdout, /制作工具 assets\/none\.js 不是插件 assets\/ 里存在的文件/);
    assert.match(run('check', join(dir, 'outside.md')).stdout, /制作工具 skills\/musepool\/scripts\/muse\.py 不是插件 assets\/ 里/);
    assert.match(run('check', join(dir, 'escape.md')).stdout, /制作工具 \.\.\/\.\.\/package\.json 不是/);
    assert.match(run('check', join(dir, 'shape.md')).stdout, /tools 必须是插件 assets\/ 内的路径列表/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('layout rules declared by seeds and templates reach style.md as roles, rules and a machine block', () => {
  const block = (style) => JSON.parse(/```json musekit-checks\n([\s\S]*?)```/.exec(style)[1]).rules;
  const web = cli('resolve', 'neo-brutalism', '--scene', 'web');
  assert.match(web, /^## 机检$/m);
  for (const role of ['wall', 'panel', 'main', 'title', 'thing']) assert.match(web, new RegExp('^- `' + role + '`：', 'm'));
  assert.deepEqual(block(web).map((r) => r.kind), ['seams', 'dominant', 'fill', 'covers']);
  // Thresholds stay token names, so the mobile breakpoint's dominant-ratio applies on phones, where the thing stacks on the facts.
  assert.equal(block(web)[1].min, 'dominant-ratio');
  assert.match(web, /--dominant-ratio: 0\.75;/);
  assert.deepEqual(block(cli('resolve', 'neo-brutalism', '--scene', 'graphic')).map((r) => r.kind), ['seams', 'dominant', 'fill', 'covers']);
  assert.deepEqual(block(cli('resolve', 'editorial-serif', '--scene', 'graphic')), [{ kind: 'fill', text: 'title', box: 'cover', min: 'title-fill' }]);
  // Veiled frame: words on the bare photo stay legible; how the cloth and the glyph sit is left to the eye.
  assert.deepEqual(block(cli('resolve', 'veiled-frame', '--scene', 'web', '--variant', 'bright')), [{ kind: 'backdrop', item: 'bare', ceiling: 'photo-ceiling' }]);
  // A slab inside a frame: its share between two tokens, and one item's scale over others in the same group.
  const slab = scratch({
    'slab.md': userSeed('slab', 'checks:\n  roles:\n    frame: 画框\n    slab: 板\n    glyph: 大字\n    title: 标题\n    figure: 数\n  rules:\n'
      + '    - kind: scale\n      group: slab\n      item: glyph\n      than: title\n      min: 6\n'
      + '    - kind: scale\n      group: slab\n      item: glyph\n      than: figure\n      min: 2\n      optional: true\n'
      + '    - kind: area\n      item: slab\n      of: frame\n      min: slab-min\n      max: slab-max')
      .replace('tokens:\n', 'tokens:\n  slab-min:\n    value: 0.2\n  slab-max:\n    value: 0.45\n'),
    'style.md': userTemplate('slab.md'),
  });
  try {
    const text = cli('resolve', join(slab, 'style.md'), '--scene', 'web');
    assert.deepEqual(block(text), [
      { kind: 'scale', group: 'slab', item: 'glyph', than: 'title', min: 6 },
      { kind: 'scale', group: 'slab', item: 'glyph', than: 'figure', min: 2, optional: true },
      { kind: 'area', item: 'slab', of: 'frame', min: 'slab-min', max: 'slab-max' },
    ]);
    assert.match(text, /每块 `slab` 落在所在 `frame` 里的面积，占 `frame` 的 `slab-min` 到 `slab-max`/);
    assert.match(text, /组里没有 `figure` 时不比较；整件作品没有 `figure` 时这条不适用/);
    assert.doesNotMatch(text, /整件作品没有 `title`/);
  } finally {
    rmSync(slab, { recursive: true, force: true });
  }
  // Light field: the text on a photo is read off a screenshot, against the quiet tone its colour seed allows.
  const field = cli('resolve', 'light-field', '--scene', 'web', '--scheme', 'light');
  assert.deepEqual(block(field), [{ kind: 'backdrop', item: 'photo', ceiling: 'photo-quiet' }]);
  // A foreground pressed into a wordmark: a cut running across the frame has to press every letter.
  const sunk = scratch({
    'stage.md': userSeed('stage', 'checks:\n  roles:\n    mark: 字标\n    front: 前景\n    across: 横贯画框的前景\n  rules:\n'
      + '    - kind: sink\n      item: mark\n      over: front\n      every: across\n      min: 0.2\n      max: 0.33'),
    'style.md': userTemplate('stage.md'),
  });
  try {
    const stage = cli('resolve', join(sunk, 'style.md'), '--scene', 'web');
    assert.deepEqual(block(stage).map((r) => r.kind), ['sink']);
    assert.match(stage, /同时标了 `across` 的前景（横贯画框）要压住每一个字/);
  } finally {
    rmSync(sunk, { recursive: true, force: true });
  }
  // Only the scenes the page inspector serves get the section.
  assert.doesNotMatch(cli('resolve', 'neo-brutalism', '--scene', 'diagram'), /## 机检/);
  assert.doesNotMatch(cli('resolve', 'neo-swiss', '--scene', 'web'), /## 机检/);

  const rules = (body) => userSeed('brand', `checks:\n  roles:\n    box: 一块板\n  rules:\n${body}`);
  const dir = scratch({
    'ok.md': rules('    - kind: seams\n      group: box\n      item: box\n      max: 3'),
    'kind.md': rules('    - kind: wobble\n      item: box'),
    'param.md': rules('    - kind: seams\n      group: box\n      item: box'),
    'extra.md': rules('    - kind: seams\n      group: box\n      item: box\n      max: 3\n      side: left'),
    'count.md': rules('    - kind: covers\n      item: box\n      over: box\n      count: two'),
    'area.md': rules('    - kind: area\n      item: box\n      of: box\n      min: 0.2'),
    'ceiling.md': rules('    - kind: backdrop\n      item: box'),
    'flag.md': rules('    - kind: scale\n      group: box\n      item: box\n      than: box\n      min: 2\n      optional: yes please'),
    'shape.md': userSeed('brand', 'checks:\n  rules: []'),
  });
  try {
    assert.equal(run('check', join(dir, 'ok.md')).status, 0);
    assert.match(run('check', join(dir, 'kind.md')).stdout, /未知的规则种类 wobble/);
    assert.match(run('check', join(dir, 'param.md')).stdout, /seams 缺少参数 max/);
    assert.match(run('check', join(dir, 'extra.md')).stdout, /seams 不认识参数 side/);
    assert.match(run('check', join(dir, 'count.md')).stdout, /covers 的 count 必须是整数/);
    assert.match(run('check', join(dir, 'area.md')).stdout, /area 缺少参数 max/);
    assert.match(run('check', join(dir, 'flag.md')).stdout, /scale 的 optional 必须是 true 或 false/);
    assert.match(run('check', join(dir, 'ceiling.md')).stdout, /backdrop 缺少参数 ceiling/);
    assert.match(run('check', join(dir, 'shape.md')).stdout, /checks 必须有 roles/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  // Templates: undeclared roles, unknown tokens and scenes the page inspector does not serve are refused.
  const template = readFileSync(join(library, 'templates/neo-brutalism.md'), 'utf8')
    .replace('\nexemplars:', '\nchecks:\n  web:\n    roles:\n      hero: 首屏标题\n    rules:\n      - kind: max-size\n        item: title\n        than: hero\nexemplars:');
  const bad = scratch({
    'role.md': template.replace('than: hero', 'than: banner'),
    'token.md': template.replace('kind: max-size', 'kind: fill\n        text: hero\n        box: panel\n        min: fill-ratoi\n      - kind: max-size'),
    'scene.md': template.replace('checks:\n  web:', 'checks:\n  diagram:'),
  });
  try {
    assert.match(run('check', join(bad, 'role.md')).stdout, /web 的 max-size 规则用了没有声明的角色 banner/);
    assert.match(run('check', join(bad, 'token.md')).stdout, /web 的 fill 规则引用了不存在的 token fill-ratoi/);
    assert.match(run('check', join(bad, 'scene.md')).stdout, /checks 的场景 diagram 必须是 graphic、web、slides 之一/);
  } finally {
    rmSync(bad, { recursive: true, force: true });
  }
});

test('every template has a slides adaptation on a 1920 × 1080 canvas, and its layout rules reach slides', () => {
  const block = (style) => JSON.parse(/```json musekit-checks\n([\s\S]*?)```/.exec(style)[1]).rules;
  for (const id of ['neo-swiss', 'neo-brutalism', 'editorial-serif', 'japanese-ma', 'mono-print', 'broadsheet']) {
    const out = cli('resolve', id, '--scene', 'slides');
    assert.match(out, /^adaptation: provided$/m, id);
    const { tokens } = parse(/^---\n([\s\S]*?)\n---/.exec(out)[1]);
    assert.equal(tokens['canvas-width'], '1920px', id);
    assert.equal(tokens['canvas-height'], '1080px', id);
    // Projected text: what must be read is at least 36px, notes at least 24px on a 1920 canvas.
    assert.ok(parseFloat(tokens['size-body']) >= 36, id);
    assert.ok(parseFloat(tokens['size-meta']) >= 24, id);
    const adaptation = out.split('## 本场景适配')[1].split('## Seed 要点')[0];
    for (const page of ['封面', '章节页', '要点页', '数据页', '引文页', '对比页', '结尾页']) assert.match(adaptation, new RegExp(page), `${id} ${page}`);
  }
  assert.deepEqual(block(cli('resolve', 'neo-brutalism', '--scene', 'slides')).map((r) => r.kind), ['seams', 'dominant', 'fill', 'covers']);
  assert.deepEqual(block(cli('resolve', 'editorial-serif', '--scene', 'slides')).map((r) => r.kind), ['fill']);
  assert.match(cli('resolve', 'neo-brutalism', '--scene', 'slides'), /一页只说一件事，那件事撑满一块板/);
  assert.match(cli('resolve', 'mono-print', '--scene', 'slides'), /制作工具：插件内的 `assets\/halftone\.js`/);
  assert.match(cli('fit', 'neo-swiss', '--scene', 'slides', '--chars', '6', '--span', '12'), /参照画布 1920px/);
  assert.match(cli('fit', 'japanese-ma', '--scene', 'slides', '--chars', '4', '--vertical'), /参照画布高 1080px/);
});

test('fit names the declared breakpoints when it is given one the scene does not have', () => {
  const pixels = run('fit', 'neo-brutalism', '--scene', 'diagram', '--chars', '8', '--span', '9', '--breakpoint', '816');
  assert.equal(pixels.status, 2);
  assert.match(pixels.stderr, /--breakpoint 816 不是 neo-brutalism 在 diagram 场景声明的断点（已声明：没有）/);
  assert.doesNotMatch(pixels.stderr, /Traceback/);
  assert.match(run('fit', 'neo-brutalism', '--scene', 'web', '--chars', '8', '--span', '12', '--breakpoint', 'phone').stderr, /已声明：tablet、mobile/);
  assert.match(cli('fit', 'neo-brutalism', '--scene', 'web', '--chars', '8', '--span', '12', '--breakpoint', 'tablet'), /断点上沿 1100px/);
});

test('tablet breakpoints narrow the margins that blocked line length, and narrow walls relax the area ratio', () => {
  // 768 宽时原来的 128px / 96px 外边距让正文栏放不下规定的行长。
  for (const [id, margin] of [['japanese-ma', '40px'], ['editorial-serif', '48px'], ['mono-print', '48px']]) {
    const meta = parse(/^---\n([\s\S]*?)\n---/.exec(cli('resolve', id, '--scene', 'web'))[1]);
    assert.equal(meta.breakpoints.tablet.margin, margin, id);
  }
  const nb = parse(/^---\n([\s\S]*?)\n---/.exec(cli('resolve', 'neo-brutalism', '--scene', 'web'))[1]);
  assert.equal(nb.breakpoints.mobile['dominant-ratio'], 0.75);
});

test('rules that collided across styles in the tracer rerun are settled in the resolved text', () => {
  // 等宽字体不排中文和长破折号。
  assert.match(cli('resolve', 'editorial-serif', '--scene', 'web'), /含中文或长破折号「—」的值改用正文字体/);
  // 双色印版、新粗野和新瑞士不用等宽字体：编号和日期用正文字体的等宽数字。
  assert.doesNotMatch(cli('resolve', 'neo-brutalism', '--scene', 'web'), /--font-mono|Space Mono/);
  assert.doesNotMatch(cli('resolve', 'neo-swiss', '--scene', 'web'), /--font-mono|Plex Mono/);
  assert.doesNotMatch(cli('resolve', 'mono-print', '--scene', 'web'), /--font-mono|Space Mono/);
  // 同一份 style.md 里不能再留「中文回退到等宽栈是预期的」这类相反说法。
  assert.doesNotMatch(cli('resolve', 'editorial-serif', '--scene', 'graphic'), /中文回退到宋体，这是预期的|书眉放一行等宽小字/);
  // 日式留白的 Seed 与 Template 对朱色、章节间隔说法一致。
  const ma = cli('resolve', 'japanese-ma', '--scene', 'web');
  assert.doesNotMatch(ma, /交互的当前与选中状态|例如半屏或一屏/);
  // 新粗野主义只有能按的键有厚度，彩色只说选中和要处理，抢眼的只留一样。
  const nbWeb = cli('resolve', 'neo-brutalism', '--scene', 'web');
  assert.match(nbWeb, /能按的有厚度，放内容的没有/);
  assert.match(nbWeb, /黄的是选中和主按钮，粉的是要处理的/);
  assert.match(nbWeb, /箭头、星爆、手绘圈、跑马灯条带都不用/);
  // 状态反馈不占强调色的次数；没有后端时不盖「已登记」。
  assert.match(cli('resolve', 'editorial-serif', '--scene', 'web'), /强调色只染东西、不染字[\s\S]*?状态色只染字和线、不铺底：`error`、`warning` 只在出事时出现，`info` 只写说明，`success` 只给后端确认过的结果/);
  assert.match(cli('resolve', 'japanese-ma', '--scene', 'web'), /出错说明用 `error`，它和朱同色，但写成字、加傍点，不做成色块/);
  // 报纸大版的应用界面没有报红的刊名，红留给冲突和出错；处理完一件，头条换成下一件。
  const news = cli('resolve', 'broadsheet', '--scene', 'web');
  assert.match(news, /红只给冲突：状态的词、波浪线/);
  assert.match(news, /头条换成下一件要紧的事/);
  // 双色印版的两种墨没有浅色：要淡只靠网点变小；叠出的第三色只说定下来的事，没真的发出就照实写。
  const mono = cli('resolve', 'mono-print', '--scene', 'web');
  assert.match(mono, /没有浅色/);
  assert.match(mono, /提交的结果替换表单，标题写清有没有真的发出去/);
  assert.match(mono, /没有真的保存或发出时照实写/);
  // 海报上的关键事实不用 size-meta。
  for (const id of ['japanese-ma', 'mono-print', 'editorial-serif']) {
    assert.match(cli('resolve', id, '--scene', 'graphic'), /`size-body`/, id);
  }
  const shared = (path) => readFileSync(join(plugin, path), 'utf8');
  assert.match(shared('references/critique.md'), /声明和「示例」小标是制作附注，不算风格元素/);
  assert.match(shared('skills/graphic-design/SKILL.md'), /约按 0\.25 倍显示/);
  for (const skill of ['graphic-design', 'web-design', 'slides-design']) {
    assert.match(shared(`skills/${skill}/SKILL.md`), /Brief 写完后再取，用户点名了风格也一样/);
  }
  assert.match(shared('skills/web-design/references/methods.md'), /行长优先于栏数/);
  // Brief 先于风格写成：评审按 style.md 判颜色、措辞和画法，Brief 的成功标准不写这些。
  assert.match(shared('references/critique.md'), /和 style\.md 冲突时按 style\.md 判，记成 Brief 要改/);
  assert.match(shared('skills/web-design/SKILL.md'), /不写颜色、措辞和画法/);
  // 注册作品目录的字体后删掉系统里的同名字体；交付的 SVG 默认转路径。
  const methods = shared('skills/data-figure/references/methods.md');
  assert.match(methods, /和作品目录字体同名、文件却不在作品目录的条目删掉/);
  assert.match(methods, /交付的 SVG 默认转路径/);
  for (const example of ['editorial-serif-rides/plot_rides.py', 'neo-swiss-responses/plot_responses.py']) {
    assert.match(shared(`skills/data-figure/references/examples/${example}`), /fontManager\.ttflist = \[/, example);
  }
  assert.match(shared('skills/diagram-design/references/structures.md'), /没有出边的节点不一定是落点/);
});

test('resolve applies variants, scene overrides and reports missing adaptations', () => {
  const graphic = cli('resolve', 'neo-swiss', '--scene', 'graphic');
  assert.match(graphic, /^adaptation: provided$/m);
  assert.match(graphic, /size-display: "140px"/);
  assert.match(graphic, /--color-accent: #E8210F;/);
  assert.match(graphic, /--font-display: "Inter", "Noto Sans SC"/);
  assert.match(graphic, /### graphic|## 本场景适配\n\n单页平面/);
  const web = cli('resolve', 'neo-swiss', '--scene', 'web', '--variant', 'cobalt');
  assert.match(web, /size-display: "112px"/);
  assert.match(cli('resolve', 'neo-swiss', '--scene', 'slides'), /size-display: "224px"/);
  assert.match(web, /--color-accent: #2B54F2;/);
  withoutAdaptation('editorial-serif', 'diagram', (copied) => {
    const missing = copied('resolve', 'editorial-serif', '--scene', 'diagram');
    assert.match(missing, /^adaptation: missing$/m);
    assert.match(missing, /未验证适配/);
    assert.match(copied('search', '--scene', 'diagram', 'serif'), /editorial-serif .*diagram 适配：缺失/);
  });
  const parsed = parse(/^---\n([\s\S]*?)\n---/.exec(web)[1]);
  assert.equal(parsed.tokens.accent, '#2B54F2');
  assert.equal(run('resolve', 'neo-swiss', '--scene', 'web', '--variant', 'pink').status, 2);
});

test('mono-print is two transparent inks: the third colour is their product in every variant', () => {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  for (const variant of frontmatter(join(library, 'templates/mono-print.md')).variants.options) {
    const { tokens } = parse(/^---\n([\s\S]*?)\n---/.exec(cli('resolve', 'mono-print', '--scene', 'web', '--variant', variant))[1]);
    const plate = rgb(tokens.plate), accent = rgb(tokens.accent);
    rgb(tokens.ink).forEach((value, i) => assert.ok(Math.abs(value - (plate[i] * accent[i]) / 255) <= 1, `${variant} ${tokens.ink}`));
    // Paper is not an ink, and no interface colour is a tint: hover and selected stay paper, marked by the plates.
    for (const role of ['hover', 'selected', 'surface', 'field']) assert.equal(tokens[role], tokens.paper, `${variant} ${role}`);
  }
});

test('broadsheet headlines fill their columns: one serif, one stretch range, tools for both the type and the photo', () => {
  for (const scene of ['graphic', 'web', 'slides']) {
    const out = cli('resolve', 'broadsheet', '--scene', scene), { tokens } = parse(/^---\n([\s\S]*?)\n---/.exec(out)[1]);
    assert.match(out, /制作工具：插件内的 `assets\/block-type\.js`/, scene);
    assert.match(out, /制作工具：插件内的 `assets\/newsprint\.mjs`/, scene);
    // The page writes the range into data-stretch, so the tokens and the module's own example must agree.
    assert.match(readFileSync(join(plugin, 'assets/block-type.js'), 'utf8'), new RegExp(`data-stretch="${tokens['stretch-min']} ${tokens['stretch-max']}"`), scene);
    // The masthead is a low strip: the headline is at least three times as tall.
    assert.ok(parseFloat(tokens['size-display']) >= parseFloat(tokens['size-masthead']) * 2.8, scene);
    // Four weights of rule, thin to heavy, and the heavy one is only for the masthead.
    const rules = ['rule-hair', 'rule-width', 'rule-state', 'rule-heavy'].map((name) => parseFloat(tokens[name]));
    assert.deepEqual(rules, [...rules].sort((x, y) => x - y), scene);
    assert.doesNotMatch(out, /Source Serif|Plex Mono/, scene);
  }
  const style = readFileSync(join(library, 'templates/broadsheet.md'), 'utf8');
  for (const law of ['**撑满**', '**压顶**', '**印上去**']) assert.ok(style.includes(law), law);
  assert.match(style, /编「A1 版」「第二版」「本报讯」、天气、报价、栏目名来凑一份报纸的样子/);
});

test('every template that declares diagrams resolves for them with a written adaptation', () => {
  for (const id of ['neo-swiss', 'neo-brutalism', 'japanese-ma', 'editorial-serif', 'mono-print', 'broadsheet']) {
    assert.ok(frontmatter(join(library, `templates/${id}.md`)).scenes.includes('diagram'), id);
    assert.match(cli('resolve', id, '--scene', 'diagram'), /^adaptation: provided$/m, id);
  }
  // Thickness says "press me", so nothing in a diagram has it, and stage rules stay clear of the edges.
  const brutal = cli('resolve', 'neo-brutalism', '--scene', 'diagram').split('## 本场景适配')[1].split('## Seed 要点')[0];
  assert.match(brutal, /节点没有厚度/);
  assert.match(brutal, /粗线不往右画，免得和连线搅在一起/);
  const diagram = join(plugin, 'skills/diagram-design');
  for (const gone of ['references/image.md', 'references/styles.md', 'references/composition.md']) {
    assert.ok(!existsSync(join(diagram, gone)), gone);
  }
  // Equal scores rank styles with a written adaptation first, so "take the first" is not alphabetical.
  const ranked = cli('search', '--scene', 'diagram').split('\n').filter((line) => line && !line.startsWith(' '));
  assert.deepEqual(ranked.slice(0, 3).map((line) => /适配：有/.test(line)), [true, true, true]);
  const skill = readFileSync(join(diagram, 'SKILL.md'), 'utf8');
  for (const command of ['prepare_diagram.py', 'inspect_diagram.mjs', 'deliver_diagram.mjs']) assert.match(skill, new RegExp(command));
  assert.doesNotMatch(skill, /生图/);
});

test('color seeds carry checked data palettes that the data scene takes by default and other works add on request', () => {
  const metaOf = (text) => parse(/^---\n([\s\S]*?)\n---/.exec(text)[1]);
  for (const [id, first] of [['neo-swiss', '#2A6BC4'], ['editorial-serif', '#30609F'], ['japanese-ma', '#74726D'],
    ['mono-print', '#09806F'], ['neo-brutalism', '#1F4FE0'], ['broadsheet', '#151514']]) {
    const data = cli('resolve', id, '--scene', 'data');
    const meta = metaOf(data);
    assert.deepEqual(meta['color-groups'], ['base', 'data'], id);
    assert.equal(meta.data.categorical[0], first, id);
    assert.equal(meta.data.diverging.length % 2, 1, id);
    assert.match(data, new RegExp(`--data-cat-1: ${first};`), id);
    assert.match(data, /--data-seq-1: /, id);
    assert.match(data, /## 数据色板/, id);
    const web = cli('resolve', id, '--scene', 'web');
    assert.doesNotMatch(web, /--data-|## 数据色板/, id);
    assert.equal(metaOf(web).data, undefined, id);
    // A dashboard is a web page with charts: the brief adds the data palette on top of the web groups.
    const dashboard = cli('resolve', id, '--scene', 'web', '--with', 'data');
    assert.deepEqual(metaOf(dashboard)['color-groups'], ['base', 'interface', 'data'], id);
    assert.equal(metaOf(dashboard).data.categorical[0], first, id);
    assert.match(dashboard, new RegExp(`--data-cat-1: ${first};`), id);
    assert.match(dashboard, /## 数据色板/, id);
  }
  // An infographic poster takes the palette without the interface colours.
  const poster = cli('resolve', 'neo-swiss', '--scene', 'graphic', '--with', 'data');
  assert.deepEqual(metaOf(poster)['color-groups'], ['base', 'data']);
  assert.match(poster, /--data-cat-1: #2A6BC4;/);
  assert.doesNotMatch(poster, /--color-hover/);
  // Every library style has a data palette (ADR 0005), so a dashboard can take one from any style that declares web.
  // Dark grounds carry their own palette; a page that follows the system rewrites --data-* in the dark block.
  for (const id of readdirSync(join(library, 'templates')).filter((name) => name.endsWith('.md')).map((name) => name.slice(0, -3))) {
    const dashboard = cli('resolve', id, '--scene', 'web', '--with', 'data');
    assert.equal(metaOf(dashboard).data.categorical.length, 6, id);
  }
  const followed = cli('resolve', 'frosted-grid', '--scene', 'web', '--with', 'data');
  assert.equal(metaOf(followed).variant, 'auto');
  assert.match(followed.split('/* 深色：跟随系统 */')[1].split('@media (max-width')[0], /--data-cat-1: #88B2FF;/);
  // A combination patch has its own palette: cool light at dusk starts from the cool light colour.
  assert.match(cli('resolve', 'light-field', '--scene', 'web', '--scheme', 'dark', '--variant', 'cool', '--with', 'data'), /--data-cat-1: #B4D0EC;/);
  // Only a user's colour seed can lack a palette: asking for the data group says to add one, not to switch styles.
  const bare = scratch({ 'bare.md': userSeed('bare', 'pairs:\n  - [ink, paper, body]'), 'style.md': userTemplate('bare.md') });
  try {
    const result = run('resolve', join(bare, 'style.md'), '--scene', 'web', '--with', 'data');
    assert.equal(result.status, 2);
    assert.match(result.stderr, /没有数据色板，取不了 data 组。在这个颜色 Seed 里补上 `data`/);
    assert.doesNotMatch(result.stderr, /换用/);
  } finally {
    rmSync(bare, { recursive: true, force: true });
  }
  // mono-print's variants are different ink pairs, so each one carries its own palette, opening with its own
  // two printed colours: the type plate, then the overprint.
  for (const [variant, plate, ink] of [['pine', '#09806F', '#093D2C'], ['leaf', '#2468E0', '#245617'],
    ['indigo', '#2670C8', '#263D8C'], ['wine', '#CF3A2A', '#702E28']]) {
    const { categorical } = metaOf(cli('resolve', 'mono-print', '--scene', 'data', '--variant', variant)).data;
    assert.deepEqual(categorical.slice(0, 2), [plate, ink], variant);
    assert.equal(categorical.length, 6, variant);
  }
  const palette = (categorical, sequential, diverging) =>
    `data:\n  categorical: [${categorical}]\n  sequential: [${sequential}]\n  diverging: [${diverging}]\npairs:\n  - [ink, paper, body]`;
  const seq = '"#CEDFF8", "#93B5E5", "#598AD0", "#1D5FB7", "#00368B"';
  const div = '"#00489E", "#7393C0", "#DEDBD3", "#BA8168", "#8E1E00"';
  const cat = '"#2A6BC4", "#C9581A", "#13906A", "#94468F", "#831826"';
  const dataTemplate = (color) => userTemplate(color).replace('scenes: [web]', 'scenes: [web, data]');
  const dir = scratch({
    'good.md': userSeed('good', palette(cat, seq, div)).replace('scenes: [web]', 'scenes: [web, data]'),
    'pale.md': userSeed('pale', palette('"#2A6BC4", "#F0C8A0", "#13906A"', seq, div)),
    'twins.md': userSeed('twins', palette('"#2A6BC4", "#2D6EC8", "#13906A"', seq, div)),
    'cvd.md': userSeed('cvd', palette('"#C2457E", "#16936A", "#2A6BC4"', seq, div)),
    // 按顺序取色时前 n 个颜色会同框，不相邻的两色也要分得开。
    'apart.md': userSeed('apart', palette('"#2A6BC4", "#C9581A", "#13906A", "#8257C9", "#A67A1E"', seq, div)),
    'order.md': userSeed('order', palette(cat, '"#598AD0", "#CEDFF8", "#00368B"', div)),
    'even.md': userSeed('even', palette(cat, seq, '"#00489E", "#7393C0", "#BA8168", "#8E1E00"')),
    'hue.md': userSeed('hue', palette(cat, seq, '"#00489E", "#7393C0", "#E0C040", "#BA8168", "#8E1E00"')),
    'style.md': dataTemplate('good.md'),
    'bare.md': userSeed('bare', 'pairs:\n  - [ink, paper, body]'),
    'no-palette.md': dataTemplate('bare.md'),
  });
  try {
    assert.equal(run('check', join(dir, 'style.md')).status, 0, run('check', join(dir, 'style.md')).stdout);
    assert.match(cli('resolve', join(dir, 'style.md'), '--scene', 'data'), /--data-div-3: #DEDBD3;/);
    const expect = { 'pale.md': /#F0C8A0 对纸面只有 1\.\d+:1/, 'twins.md': /#2A6BC4 与 #2D6EC8 太接近/,
      'cvd.md': /#C2457E 与 #16936A 在色盲模拟下太接近/, 'apart.md': /#C9581A 与 #A67A1E 在色盲模拟下太接近/, 'order.md': /sequential 必须由浅到深/,
      'even.md': /diverging 必须是奇数个颜色/, 'hue.md': /diverging 的中点必须是中性色/,
      'no-palette.md': /声明了 data 场景，但颜色 Seed bare 没有数据色板/ };
    for (const [file, pattern] of Object.entries(expect)) {
      const result = run('check', join(dir, file));
      assert.equal(result.status, 1, file);
      assert.match(result.stdout, pattern, file);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('every library colour seed carries a data palette with six categorical colours, variant palettes included', () => {
  const seeds = walk(join(library, 'seeds/color')).filter((path) => path.endsWith('.md'));
  assert.equal(seeds.length, 11);
  for (const path of seeds) {
    const { data } = frontmatter(path);
    assert.ok(data, relative(root, path));
    for (const palette of [data, ...Object.values(data.variants || {})]) assert.equal(palette.categorical.length, 6, relative(root, path));
  }
});

test('on a dark ground the sequential and diverging ramps start near the paper and grow lighter', () => {
  const night = (id, sequential, diverging) => userSeed(id, `data:\n  categorical: ["#F2924C", "#3E91D3", "#DD6799"]\n  sequential: [${sequential}]\n  diverging: [${diverging}]\npairs:\n  - [ink, paper, body]`)
    .replace('value: "#FFFFFF"', 'value: "#0D0C0B"').replace('value: "#111111"', 'value: "#EFE9E1"');
  const dir = scratch({
    'outward.md': night('outward', '"#472C19", "#774827", "#AC6735", "#DF894C", "#FFB98A"', '"#87C4FA", "#4F8CBF", "#312D2A", "#B57549", "#F0AC7F"'),
    // The light-paper order on a dark ground puts the strongest colour next to the paper and the lowest value in the brightest one.
    'inward.md': night('inward', '"#FFB98A", "#DF894C", "#AC6735", "#774827", "#472C19"', '"#4F8CBF", "#87C4FA", "#D8D8D8", "#F0AC7F", "#B57549"'),
    // The paper may be written as rgb() or short hex; the direction is read from the colour, not the spelling.
    'spelled.md': night('spelled', '"#472C19", "#774827", "#AC6735", "#DF894C", "#FFB98A"', '"#87C4FA", "#4F8CBF", "#312D2A", "#B57549", "#F0AC7F"')
      .replace('value: "#0D0C0B"', 'value: "rgb(13, 12, 11)"'),
  });
  try {
    for (const file of ['outward.md', 'spelled.md']) {
      const outward = run('check', join(dir, file));
      assert.equal(outward.status, 0, outward.stdout);
    }
    const inward = run('check', join(dir, 'inward.md'));
    assert.equal(inward.status, 1);
    assert.match(inward.stdout, /sequential 必须由深到浅排列：深色纸面上从接近纸面的暗色排起/);
    assert.match(inward.stdout, /diverging 从中点向两端必须逐级变浅/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a color variant can replace the whole data palette, and each variant palette is checked', () => {
  const seq = '["#CEDFF8", "#93B5E5", "#598AD0", "#1D5FB7", "#00368B"]';
  const div = '["#00489E", "#7393C0", "#DEDBD3", "#BA8168", "#8E1E00"]';
  const seed = (warm) => userSeed('plates', `variants:
  cool:
    accent: "#2050D0"
  warm:
    accent: "#A03010"
data:
  categorical: ["#2A6BC4", "#C9581A", "#13906A"]
  sequential: ${seq}
  diverging: ${div}
  variants:
    warm:
      categorical: ${warm}
      sequential: ${seq}
      diverging: ${div}
pairs:
  - [ink, paper, body]`);
  const template = userTemplate('plates.md').replace('scenes: [web]', 'scenes: [web, data]')
    .replace('seeds:', 'variants:\n  default: cool\n  options: [cool, warm]\nseeds:');
  const dir = scratch({
    'plates.md': seed('["#A03010", "#2A6BC4", "#13906A"]'),
    'style.md': template,
    'twins.md': seed('["#A03010", "#2A6BC4", "#2D6EC8"]').replace('id: plates', 'id: twins'),
    'stray.md': seed('["#A03010", "#2A6BC4", "#13906A"]').replace('id: plates', 'id: stray').replace('    warm:\n      categorical', '    hot:\n      categorical'),
    'listed.md': userSeed('listed', `data:\n  categorical: ["#2A6BC4", "#C9581A", "#13906A"]\n  sequential: ${seq}\n  diverging: ${div}\n  variants: [warm]\npairs:\n  - [ink, paper, body]`),
  });
  try {
    assert.equal(run('check', join(dir, 'style.md')).status, 0, run('check', join(dir, 'style.md')).stdout);
    const twins = run('check', join(dir, 'twins.md'));
    assert.equal(twins.status, 1);
    assert.match(twins.stdout, /变体 warm 的数据色板 categorical 的 #2A6BC4 与 #2D6EC8 太接近/);
    const stray = run('check', join(dir, 'stray.md'));
    assert.equal(stray.status, 1);
    assert.match(stray.stdout, /数据色板给了不存在的变体 hot/);
    const listed = run('check', join(dir, 'listed.md'));
    assert.equal(listed.status, 1);
    assert.match(listed.stdout, /data\.variants 必须是按变体名给出的色板映射/);
    const first = (variant) => {
      const text = cli('resolve', join(dir, 'style.md'), '--scene', 'data', ...(variant ? ['--variant', variant] : []));
      return parse(/^---\n([\s\S]*?)\n---/.exec(text)[1]).data.categorical[0];
    };
    assert.equal(first(), '#2A6BC4');
    assert.equal(first('cool'), '#2A6BC4');
    assert.equal(first('warm'), '#A03010');
    const warm = cli('resolve', join(dir, 'style.md'), '--scene', 'data', '--variant', 'warm');
    assert.match(warm, /--data-cat-1: #A03010;/);
    // The usage note follows the palette: here accent doubles as the first series and there is no ink-muted token.
    const note = (text) => text.split('## 数据色板')[1].split('## 字体')[0];
    assert.match(note(warm), /`accent` 也是分类色的第 1 色/);
    assert.doesNotMatch(note(warm), /ink-muted|不在分类色里/);
    // The fixture's blue accent sits within the state distance of the first series, so it reads as that colour.
    assert.match(note(cli('resolve', join(dir, 'style.md'), '--scene', 'data')), /`accent` 和分类色第 1 色 #2A6BC4 相近.*其余用 `ink` 的浅色调/);
    // A categorical colour within the state distance of the accent reads as the accent too: neo-swiss's cobalt and its
    // first series, signal red and its orange second. The note says so instead of calling the accent absent.
    assert.match(note(cli('resolve', 'neo-swiss', '--scene', 'data', '--variant', 'cobalt')), /`accent` 和分类色第 1 色 #2A6BC4 相近，读起来是同一个颜色.*其余用 `ink-muted`；按分类色区分多个序列时，不再另用 `accent` 强调/);
    assert.doesNotMatch(note(cli('resolve', 'neo-swiss', '--scene', 'data', '--variant', 'cobalt')), /不在分类色里/);
    // A page that follows the system gets the dark palette's own reading too.
    assert.match(note(cli('resolve', 'neo-swiss', '--scene', 'web', '--variant', 'cobalt', '--with', 'data')), /深色下强调色 `accent` 和分类色第 1 色 #3273CD 相近/);
    assert.match(note(cli('resolve', 'editorial-serif', '--scene', 'data')), /`accent` 不在分类色里.*其余用 `ink-muted`/);
    // neo-brutalism's yellow accent is under 3:1 on white paper, so it may not be offered as a line or dot colour.
    const brutal = note(cli('resolve', 'neo-brutalism', '--scene', 'data'));
    assert.match(brutal, /`accent` 对纸面不到 3:1.*只能做带 `ink` 边框的填充/);
    assert.doesNotMatch(brutal, /用 `accent` 标那一项/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('web takes the interface colours: unwritten roles are derived from paper and ink, other scenes leave them out', () => {
  const metaOf = (text) => parse(/^---\n([\s\S]*?)\n---/.exec(text)[1]);
  // A user style that writes no interface colours, on white paper: every role below is worked out.
  const dir = scratch({
    'plain.md': userSeed('plain', '  ink-muted:\n    value: "#5A5A5A"\npairs:\n  - [ink, paper, body]\n  - [ink-muted, paper, body]'),
    'style.md': userTemplate('plain.md'),
  });
  let web;
  try {
    web = cli('resolve', join(dir, 'style.md'), '--scene', 'web');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const tokens = metaOf(web).tokens;
  assert.deepEqual(metaOf(web)['color-groups'], ['base', 'interface']);
  const derived = ['surface', 'field', 'overlay', 'rule', 'field-border', 'hover', 'selected', 'focus', 'disabled'];
  assert.deepEqual(Object.fromEntries(derived.map((name) => [name, tokens[name]])), {
    surface: '#FFFFFF', field: '#FFFFFF', overlay: 'rgba(17, 17, 17, 0.5)', rule: 'rgba(17, 17, 17, 0.16)',
    'field-border': 'rgba(17, 17, 17, 0.5)', hover: 'rgba(17, 17, 17, 0.04)', selected: 'rgba(17, 17, 17, 0.08)',
    focus: '#111111', disabled: 'rgba(17, 17, 17, 0.4)',
  });
  assert.match(web, /--color-hover: rgba\(17, 17, 17, 0\.04\);/);
  assert.match(web, /\| `hover` \| 悬停底（推导：`ink` 4%） \|/);
  assert.match(web, /未列出的组合不要使用。`disabled` 不在表里：它写停用控件的文字、输入框的占位字/);
  // Which colour an empty cell's dash takes is the style's own call, written under its components.
  assert.match(web, /表格空格里的「—」这类字用哪个颜色，照「组件」一节。/);
  assert.doesNotMatch(cli('resolve', 'neo-swiss', '--scene', 'slides'), /`disabled` 不在表里/);
  // The checklist adds its own pairs; translucent backgrounds are laid on paper before the ratio is taken.
  assert.match(web, /\| `ink-muted` \| `selected` \| 5\.84:1 \| 任意字号 \|/);
  assert.match(web, /## 非文字配对\n[\s\S]*?\| `field-border` \| `paper` \| 3\.54:1 \| 控件边界与焦点，3:1 \|/);
  assert.match(web, /\| `focus` \| `surface` \| 18\.88:1 \| 控件边界与焦点，3:1 \|/);
  // A style that writes a role keeps its own value: neo-swiss turns a row into a white surface and hinges a field in ink.
  const swiss = metaOf(cli('resolve', 'neo-swiss', '--scene', 'web', '--scheme', 'light')).tokens;
  assert.deepEqual([swiss.hover, swiss.selected, swiss['field-border']], ['#FFFFFF', '#FFFFFF', '#111111']);
  // A dark page is already as dark as its paper, so its overlay is black and heavier, or the flat paper would not dim.
  assert.equal(metaOf(cli('resolve', 'neo-swiss', '--scene', 'web', '--scheme', 'dark')).tokens.overlay, 'rgba(0, 0, 0, 0.6)');
  // field-border is the lowest 5% step that reaches 3:1 on paper and on a selected row, so a coloured ink needs more of it.
  const border = (id, variant) => metaOf(cli('resolve', id, '--scene', 'web', '--variant', variant)).tokens['field-border'];
  assert.equal(border('editorial-serif', 'burgundy'), 'rgba(27, 25, 22, 0.5)');
  assert.equal(border('light-field', 'warm'), 'rgba(37, 34, 30, 0.55)');
  // japanese-ma stamps the selected row with 印泥, and the row takes a faint wash of the same 朱.
  assert.equal(metaOf(cli('resolve', 'japanese-ma', '--scene', 'web')).tokens.selected, 'rgba(181, 48, 31, 0.08)');
  // Other scenes take the base colours only, unless the brief asks for the interface group.
  const graphic = cli('resolve', 'neo-swiss', '--scene', 'graphic');
  assert.deepEqual(metaOf(graphic)['color-groups'], ['base']);
  assert.doesNotMatch(graphic, /--color-hover|控件边界与焦点|控件的边界/);
  // What is left of the non-text pairs on a poster is the figure's own colours; a style without any has no table.
  assert.match(graphic, /## 非文字配对\n\n图形只按下表放在对应背景上。/);
  assert.match(graphic, /\| `opening` \| `figure` \| 18\.88:1 \| 图形与底色，3:1 \|/);
  assert.doesNotMatch(cli('resolve', 'mono-print', '--scene', 'graphic'), /## 非文字配对/);
  const mockup = cli('resolve', 'neo-swiss', '--scene', 'slides', '--with', 'interface');
  assert.deepEqual(metaOf(mockup)['color-groups'], ['base', 'interface']);
  assert.match(mockup, /--color-overlay: rgba\(17, 17, 17, 0\.5\);/);
  assert.equal(run('resolve', 'neo-swiss', '--scene', 'web', '--with', 'base').status, 2);
});

test('interface roles point at base colours by name, follow the variant, and are checked as pairs', () => {
  const metaOf = (text) => parse(/^---\n([\s\S]*?)\n---/.exec(text)[1]);
  const panel = userSeed('panel', `interface:
  surface:
    value: "#E8E8E8"
    role: 面板
  error:
    ref: accent
    role: 出错说明
variants:
  cool:
    accent: "#2050D0"
  warm:
    accent: "#A03010"
  plain:
    accent: "#2050D0"
    error:
      ref: ink
pairs:
  - [ink, paper, body]`);
  const dir = scratch({
    'panel.md': panel,
    'style.md': userTemplate('panel.md').replace('seeds:', 'variants:\n  default: cool\n  options: [cool, warm, plain]\nseeds:'),
    'grey.md': userSeed('grey', 'pairs: []').replace('value: "#111111"', 'value: "#999999"'),
    'slate.md': userSeed('slate', 'interface:\n  surface:\n    value: "#C8C8C8"\npairs: []'),
    'slate-style.md': userTemplate('slate.md'),
    'stray.md': userSeed('stray', 'interface:\n  shadow:\n    value: "#000000"\n  hover:\n    ref: nope\npairs: []'),
    'twice.md': userSeed('twice', '  surface:\n    value: "#EEEEEE"\ninterface:\n  surface:\n    value: "#E8E8E8"\npairs: []'),
    'bent.md': userSeed('bent', 'interface:\n  error:\n    ref: accent\nvariants:\n  x:\n    accent:\n      ref: ink\n    error:\n      ref: nope\npairs: []'),
    'loose.md': userSeed('loose', 'interface:\n  focus:\n    value: "#2050D0"\n    ref: ink\npairs: []'),
    'redish.md': userSeed('redish', 'pairs: []').replace('value: "#2050D0"', 'value: "#C0392B"'),
    'redish-style.md': userTemplate('redish.md'),
  });
  try {
    const checked = run('check', join(dir, 'style.md'));
    assert.equal(checked.status, 0, checked.stdout);
    // A user seed that leaves the state colours out still passes: they are derived, never left to ink.
    // Pointing error at a blue accent lands it on the derived info blue: only a note, since the seed is the user's.
    assert.match(checked.stdout, /检查通过[^\n]*\n提示：\n- template user-test：cool 中 状态色 info 和 error 分不开（ΔE \d+\.\d，至少 10）/);
    assert.equal(run('check', join(dir, 'panel.md')).status, 0, run('check', join(dir, 'panel.md')).stdout);
    // A derived state colour that lands on a user seed's own red is only a note: the seed lives in the user's project.
    const redish = run('check', join(dir, 'redish.md'));
    assert.equal(redish.status, 0, redish.stdout);
    assert.match(redish.stdout, /检查通过[^\n]*\n提示：\n- seed redish：default 中 状态色 error 和 `accent` 分不开（ΔE \d+\.\d，至少 10）/);
    // Users usually check the template, so the same note shows up there.
    const redishStyle = run('check', join(dir, 'redish-style.md'));
    assert.equal(redishStyle.status, 0, redishStyle.stdout);
    assert.match(redishStyle.stdout, /检查通过[^\n]*\n提示：\n- template user-test：default 中 状态色 error 和 `accent` 分不开（ΔE \d+\.\d，至少 10）/);
    const tokens = (...variant) => metaOf(cli('resolve', join(dir, 'style.md'), '--scene', 'web', ...variant)).tokens;
    // error points at accent, so it follows each variant's accent until a variant points it elsewhere.
    assert.equal(tokens().error, '#2050D0');
    assert.equal(tokens('--variant', 'warm').error, '#A03010');
    assert.equal(tokens('--variant', 'plain').error, '#111111');
    assert.match(tokens().warning, /^#[0-9A-F]{6}$/);
    assert.notEqual(tokens().warning, '#111111');
    // field-border has to reach 3:1 on white paper with its selected rows (50%), and on a darker panel too (55%).
    assert.equal(tokens()['field-border'], 'rgba(17, 17, 17, 0.5)');
    assert.equal(metaOf(cli('resolve', join(dir, 'slate-style.md'), '--scene', 'web')).tokens['field-border'], 'rgba(17, 17, 17, 0.55)');
    assert.equal(tokens().field, '#FFFFFF');
    const web = cli('resolve', join(dir, 'style.md'), '--scene', 'web');
    assert.match(web, /\| `error` \| 出错说明（同 `accent`） \|/);
    assert.match(web, /\| `warning` \| 待注意状态的文字、图标和边线（推导：OKLCH 色相 75°、彩度 0\.13，亮度取对纸面和浅底够 4\.5:1 的值） \|/);
    assert.match(web, /\| `ink` \| `hover` \| 1\d\.\d\d:1 \| 任意字号 \|/);
    const expect = {
      // An ink under 3:1 on its paper cannot draw a control border at any opacity.
      'grey.md': [/default 中 field-border\/paper 对比 2\.85 低于 ui 要求 3/],
      'stray.md': [/界面色 shadow 不在角色清单里/, /界面色 hover 指向的 nope 不是基础色/],
      'twice.md': [/surface 同时写在基础色和界面色里/],
      'bent.md': [/变体 x 的 accent 只能写一个颜色值；只有界面色角色能用 ref 改指向/, /变体 x 让 error 指向的 nope 不是基础色/],
      'loose.md': [/界面色 focus 要写 value 或 ref 中的一个/],
    };
    for (const [file, patterns] of Object.entries(expect)) {
      const result = run('check', join(dir, file));
      assert.equal(result.status, 1, file);
      for (const pattern of patterns) assert.match(result.stdout, pattern, file);
      assert.doesNotMatch(result.stderr, /Traceback/, file);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('library colour seeds keep their state colours apart, and no other seed may take a role name', () => {
  const copy = mkdtempSync(join(tmpdir(), 'musepool-roles-'));
  try {
    cpSync(plugin, copy, { recursive: true });
    const seeds = join(copy, 'skills/musepool/library/seeds');
    const spacing = join(seeds, 'spacing/baseline-8.md');
    writeFileSync(spacing, readFileSync(spacing, 'utf8').replace('tokens:\n', 'tokens:\n  hover:\n    value: 4px\n'));
    // Library seeds ship with the plugin, so a state colour that cannot be told apart is an error, not a note.
    const color = join(seeds, 'color/paper-ink-signal.md');
    const text = readFileSync(color, 'utf8');
    assert.match(text, / {2}warning:\n {4}value: "#7E5300"\n/);
    writeFileSync(color, text.replace('  warning:\n    value: "#7E5300"\n', '  warning:\n    value: "#A0143C"\n'));
    // A style's own state drawing takes its colours from the variables, so the specimen follows the values.
    writeFileSync(join(copy, 'skills/musepool/library/templates/frosted-grid.states.html'), '<p style="color: #FFF; background: rgb(0, 0, 0)">x</p>');
    // So does its cover.
    writeFileSync(join(copy, 'skills/musepool/library/templates/frosted-grid.cover.html'), '<p style="color: #ABC">x</p>');
    const result = spawnSync('python3', [join(copy, 'skills/musepool/scripts/muse.py'), 'check'], { encoding: 'utf8' });
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stdout, /template frosted-grid：样张的状态示意 frosted-grid\.states\.html 写了字面色值 #FFF, rgb\(，颜色只用 var\(--color-\*\)/);
    assert.match(result.stdout, /template frosted-grid：样张的封面写了字面色值 #ABC，颜色只用 var\(--color-\*\)/);
    assert.match(result.stdout, /template neo-swiss：baseline-8 的 token hover 和界面色角色重名，换一个名字/);
    assert.match(result.stdout, /template neo-swiss：web：token hover 同时来自 spacing 和界面色/);
    assert.match(result.stdout, /seed paper-ink-signal：default 中 状态色 warning 和 error 分不开（ΔE 0\.0，至少 10）/);
    assert.doesNotMatch(result.stdout, /提示：\n-/);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});

test('style.md marks the categorical colours that sit close to the error colour, the one case where the order may skip', () => {
  // neo-swiss cobalt: its crimson sits within 10 of the error red.
  const cobalt = cli('resolve', 'neo-swiss', '--scene', 'web', '--variant', 'cobalt', '--with', 'data');
  assert.match(cobalt, /颜色按顺序取用，不循环；只有下面写明的近出错色可以跳过；/);
  assert.match(cobalt, /分类色第 5 色 #97182B 和出错色 `error`（#B3261E）相近：页面同时出现出错状态时跳过它，后面的颜色依次前移，并在交付说明里写明跳过了哪一色。/);
  // An error red between the orange and the crimson is close to both.
  const both = mkdtempSync(join(tmpdir(), 'musepool-near-'));
  try {
    cpSync(plugin, both, { recursive: true });
    const color = join(both, 'skills/musepool/library/seeds/color/paper-ink-signal.md');
    writeFileSync(color, readFileSync(color, 'utf8').replace('    error: "#B3261E"', '    error: "#B13636"'));
    const text = execFileSync('python3', [join(both, 'skills/musepool/scripts/muse.py'), 'resolve', 'neo-swiss', '--scene', 'web', '--variant', 'cobalt', '--with', 'data'], { encoding: 'utf8' });
    assert.match(text, /分类色第 2 色 #C9581A、第 5 色 #97182B 和出错色 `error`（#B13636）相近：页面同时出现出错状态时跳过它们，后面的颜色依次前移/);
  } finally {
    rmSync(both, { recursive: true, force: true });
  }
  // The data scene takes no interface colours, but the error colour is still worked out for the mark.
  const ma = cli('resolve', 'japanese-ma', '--scene', 'data');
  assert.doesNotMatch(ma, /--color-error/);
  assert.match(ma, /分类色第 3 色 #B83A2E 和出错色 `error`（#B5301F）相近：页面同时出现出错状态时跳过它，/);
  // Palettes with nothing near the error colour keep the plain rule, following the system or not,
  // and say so, so a maker can tell "worked out, none close" from "not worked out".
  for (const id of ['veiled-frame', 'frosted-grid']) {
    const text = cli('resolve', id, '--scene', 'web', '--with', 'data');
    assert.match(text, /颜色按顺序取用，不循环、不跳号；/, id);
    assert.doesNotMatch(text, /分类色第 \d 色.*和出错色 `error`（#[0-9A-Fa-f]{6}）相近/, id);
    assert.match(text, /分类色里没有和出错色 `error`（#[0-9A-Fa-f]{6}）相近的颜色/, id);
  }
});

test('editorial-serif tells a cover from a contents page and an inner page, and keeps running text off the first two', () => {
  const graphic = cli('resolve', 'editorial-serif', '--scene', 'graphic'), web = cli('resolve', 'editorial-serif', '--scene', 'web');
  // The user rejected a poster that carried a book's inner page: a cover holds a title, one object and one line.
  assert.match(graphic, /它是封面，不是内页：没有正文段落、首字下沉、脚注和图注/);
  assert.match(web, /\*\*首屏是封面\*\*[\s\S]*?没有正文段落/);
  assert.match(web, /\*\*应用界面\*\*[\s\S]*?首屏、照片、绕排几条不用/);
  assert.match(cli('resolve', 'editorial-serif', '--scene', 'diagram'), /连线不从分区名上经过/);
  // Buttons are solid, so what can be clicked is plain without reading the bracket convention.
  assert.match(web, /主按钮是一块 `accent` 的实底/);
});

test('state colours and control borders hold on translucent selected and hovered rows; solid fills are left to the grammar', () => {
  // editorial-serif tints its rows and lists the pairs, so a table can put a state label or a checkbox on a selected row.
  const serif = cli('resolve', 'editorial-serif', '--scene', 'web');
  assert.match(serif, /\| `error` \| `selected` \| 4\.\d\d:1 \| 任意字号 \|/);
  // A focused checkbox on a selected row: the focus ring is checked on the row grounds too.
  assert.match(serif, /\| `focus` \| `selected` \| \d+\.\d\d:1 \| 控件边界与焦点，3:1 \|/);
  // neo-swiss turns the row into a solid white surface; the same pairs are checked on it.
  assert.match(cli('resolve', 'neo-swiss', '--scene', 'web', '--scheme', 'light'), /\| `error` \| `selected` \| 7\.\d\d:1 \| 任意字号 \|/);
  // light-field marks a selected row with the light colour, and declares that pair itself.
  const field = cli('resolve', 'light-field', '--scene', 'web', '--scheme', 'light');
  assert.match(field, /\| `accent` \| `selected` \| \d\.\d\d:1 \| 任意字号 \|/);
  assert.match(serif, /\| `field-border` \| `selected` \| 3\.\d\d:1 \| 控件边界与焦点，3:1 \|/);
  // neo-brutalism fills a selected row with the primary colour; its grammar keeps every word on a colour in ink,
  // so nothing requires those pairs, they fall short and are not listed, and the library still passes.
  // Its black control border does hold on the fill, so that pair is listed.
  const brutal = cli('resolve', 'neo-brutalism', '--scene', 'web');
  assert.doesNotMatch(brutal, /\| `(info|success|warning|error)` \| `selected` \|/);
  assert.match(brutal, /\| `field-border` \| `selected` \| 13\.\d\d:1 \| 控件边界与焦点，3:1 \|/);
  assert.match(brutal, /\| `selected` \| [^|\n]*上面的字都是墨色/);
  assert.match(brutal, /--color-hover: #EDEDED;\n\s*--color-selected: #FFD21F;/);
  // japanese-ma writes a conflict in 朱 on a row already washed with 朱, so that pair has to hold.
  assert.match(cli('resolve', 'japanese-ma', '--scene', 'web'), /\| `error` \| `selected` \| 4\.\d\d:1 \| 5\.\d\d:1 \| 任意字号 \|/);
  // A user's state colour tuned only against the paper gets a note, and resolve leaves the pair out.
  const dir = scratch({
    'amber.md': userSeed('amber', 'interface:\n  warning:\n    value: "#9A6700"\npairs: []'),
    'amber-style.md': userTemplate('amber.md'),
  });
  try {
    for (const file of ['amber.md', 'amber-style.md']) {
      const result = run('check', join(dir, file));
      assert.equal(result.status, 0, result.stdout);
      assert.match(result.stdout, /提示：[\s\S]*default 中 warning\/selected（叠在 paper 上）对比 4\.12 低于 body 要求 4\.5：选中行、悬停行上不要放这个颜色/);
    }
    const web = cli('resolve', join(dir, 'amber-style.md'), '--scene', 'web');
    assert.doesNotMatch(web, /\| `warning` \| `(selected|hover)` \|/);
    // The state colours left to derivation are worked out to hold on the selected row as well.
    assert.match(web, /\| `info` \| `selected` \| 4\.\d\d:1 \| 任意字号 \|/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  // A library seed ships with the plugin, so the same shortfall is an error.
  const copy = mkdtempSync(join(tmpdir(), 'musepool-rows-'));
  try {
    cpSync(plugin, copy, { recursive: true });
    const color = join(copy, 'skills/musepool/library/seeds/color/ivory-burgundy.md');
    const text = readFileSync(color, 'utf8');
    assert.match(text, / {4}value: "#8A5F18"\n/);
    writeFileSync(color, text.replace('    value: "#8A5F18"', '    value: "#8D6118"'));
    const result = spawnSync('python3', [join(copy, 'skills/musepool/scripts/muse.py'), 'check'], { encoding: 'utf8' });
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stdout, /seed ivory-burgundy：default 中 warning\/selected（叠在 paper 上）对比 4\.38 低于 body 要求 4\.5/);
    assert.doesNotMatch(result.stdout, /提示：\n-/);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});

test('every style has four state colours told apart, each with a tint and a colour for text on the solid', () => {
  const metaOf = (text) => parse(/^---\n([\s\S]*?)\n---/.exec(text)[1]);
  // neo-swiss writes its own state colours; the tint and the text on the solid are derived from them.
  const swiss = metaOf(cli('resolve', 'neo-swiss', '--scene', 'web')).tokens;
  assert.deepEqual([swiss.info, swiss.success, swiss.warning, swiss.error], ['#2458A6', '#0A6B32', '#7E5300', '#A0143C']);
  assert.equal(swiss['error-surface'], 'rgba(160, 20, 60, 0.1)');
  assert.equal(swiss['on-error'], '#EFEFEF');
  // A state may borrow the style's own colour: 朱 is the error colour, and 朱 still reads on its own tint, on paper and on ink.
  const ma = cli('resolve', 'japanese-ma', '--scene', 'web');
  assert.equal(metaOf(ma).tokens.error, '#B5301F');
  assert.equal(metaOf(ma).tokens['error-surface'], 'rgba(181, 48, 31, 0.1)');
  assert.match(ma, /\| `error` \| `error-surface` \| 4\.\d\d:1 \| 4\.\d\d:1 \| 任意字号 \|/);
  assert.match(ma, /\| `ink` \| `error-surface` \| \d+\.\d\d:1 \| \d+\.\d\d:1 \| 任意字号 \|/);
  assert.match(ma, /\| `on-error` \| `error` \| \d+\.\d\d:1 \| \d+\.\d\d:1 \| 任意字号 \|/);
  // The 藍 variant points info at its own accent and keeps 朱 for errors.
  const ai = metaOf(cli('resolve', 'japanese-ma', '--scene', 'web', '--variant', 'ai')).tokens;
  assert.deepEqual([ai.info, ai.error], ['#2A4674', '#B5301F']);
  // On a dark paper the surface sits one step up, so a dialog stands off the page.
  const dark = metaOf(cli('resolve', 'neo-swiss', '--scene', 'web', '--scheme', 'dark')).tokens;
  assert.equal(dark.surface, '#212121');
  assert.equal(dark['on-error'], '#111111');
  // Other scenes leave the state colours out.
  assert.doesNotMatch(cli('resolve', 'neo-swiss', '--scene', 'graphic'), /--color-error/);
});

const glowSeed = (variants) => `---
id: glow
category: depth
nature: value
name: 测试阴影
status: draft
scenes: [web, graphic]
affinity: [test]
conflicts: []
tokens:
  elevation-raised:
    value: "0 8px 24px rgba(0, 0, 0, 0.2)"
  highlight:
    value: "inset 0 1px 0 rgba(255, 255, 255, 0.66)"
${variants}
---

## 要点

- 测试用。
`;

test('light and dark stack on top of accent variants: the accent is chosen, then the scheme, and every pair is checked', () => {
  // An accent axis (red, blue) and a scheme axis (light, dark). Blue tunes the info colour for the light paper;
  // dark comes after the accent, so on the dark paper its own info wins.
  const axes = (darkInfo) => userSeed('axes', `interface:
  info:
    value: "#2763AB"
variants:
  red:
    accent: "#D02020"
  blue:
    accent: "#4A7BF0"
    info: "#106992"
  dark:
    paper: "#121311"
    ink: "#ECEBE5"
    info: "${darkInfo}"
pairs:
  - [ink, paper, body]
  - [accent, paper, large]`).replace('value: "#2050D0"', 'value: "#D02020"').replace('scenes: [web]', 'scenes: [web, graphic]');
  const template = (color, schemes = true) => userTemplate(color).replace('scenes: [web]', 'scenes: [web, graphic]')
    .replace('seeds:', `variants:\n  default: red\n  options: [red, blue]\n${schemes ? '  schemes: [light, dark]\n' : ''}seeds:`);
  const dir = scratch({
    'axes.md': axes('#8ABDFF'),
    'style.md': template('axes.md'),
    // The same seed in a template that never asked for dark: it keeps one appearance.
    'plain-style.md': template('axes.md', false),
    // Dark's info lands on blue's accent: only the blue + dark combination shows it.
    'clash.md': axes('#4A7BF0').replace('id: axes', 'id: clash'),
    // A scene override of a token dark changes would win in dark too, on the scheme axis as on the old pair.
    'pinned-style.md': template('axes.md').replace('seeds:', 'overrides:\n  web:\n    paper: "#FAFAFA"\nseeds:'),
    // The scheme axis is light and dark only, and the accents stay in options.
    'mixed-style.md': template('axes.md').replace('options: [red, blue]', 'options: [red, blue, dark]'),
  });
  const meta = (text) => parse(/^---\n([\s\S]*?)\n---/.exec(text)[1]);
  try {
    const checked = run('check', join(dir, 'style.md'));
    assert.equal(checked.status, 0, checked.stdout);
    const red = cli('resolve', join(dir, 'style.md'), '--scene', 'web');
    assert.equal(meta(red).variant, 'red');
    assert.equal(meta(red).scheme, 'auto');
    assert.equal(meta(red).tokens.accent, '#D02020');
    assert.equal(meta(red).dark.paper, '#121311');
    assert.equal(meta(red).dark.info, '#8ABDFF');
    assert.match(red, /:root \{\n  color-scheme: light dark;\n/);
    const blue = cli('resolve', join(dir, 'style.md'), '--scene', 'web', '--variant', 'blue');
    assert.equal(meta(blue).variant, 'blue');
    assert.equal(meta(blue).scheme, 'auto');
    assert.equal(meta(blue).tokens.accent, '#4A7BF0');
    assert.equal(meta(blue).tokens.info, '#106992');
    assert.equal(meta(blue).dark.info, '#8ABDFF');
    assert.equal(meta(blue).dark.accent, undefined);
    // One appearance: the scheme is named on its own, the accent stays the chosen one.
    const blueDark = cli('resolve', join(dir, 'style.md'), '--scene', 'web', '--variant', 'blue', '--scheme', 'dark');
    assert.equal(meta(blueDark).scheme, 'dark');
    assert.deepEqual([meta(blueDark).tokens.paper, meta(blueDark).tokens.accent, meta(blueDark).tokens.info], ['#121311', '#4A7BF0', '#8ABDFF']);
    assert.match(blueDark, /:root \{\n  color-scheme: dark;\n/);
    assert.doesNotMatch(blueDark, /prefers-color-scheme/);
    const light = cli('resolve', join(dir, 'style.md'), '--scene', 'web', '--scheme', 'light');
    assert.equal(meta(light).tokens.paper, '#FFFFFF');
    assert.doesNotMatch(light, /prefers-color-scheme|color-scheme/);
    // Other scenes take the light scheme unless asked.
    const graphic = cli('resolve', join(dir, 'style.md'), '--scene', 'graphic');
    assert.equal(meta(graphic).scheme, 'light');
    assert.doesNotMatch(graphic, /prefers-color-scheme|color-scheme/);
    assert.equal(meta(cli('resolve', join(dir, 'style.md'), '--scene', 'graphic', '--scheme', 'dark')).tokens.paper, '#121311');
    // A template that did not declare the scheme axis is untouched by the seed's dark values.
    const plain = cli('resolve', join(dir, 'plain-style.md'), '--scene', 'web');
    assert.doesNotMatch(plain, /prefers-color-scheme|color-scheme|^scheme:/m);
    assert.equal(meta(plain).tokens.paper, '#FFFFFF');
    const refused = run('resolve', join(dir, 'plain-style.md'), '--scene', 'web', '--scheme', 'dark');
    assert.notEqual(refused.status, 0);
    assert.match(refused.stderr + refused.stdout, /没有声明深浅/);
    // Each accent is checked in each scheme: the clash shows only where blue meets dark.
    const clash = run('check', join(dir, 'clash.md'));
    assert.equal(clash.status, 1, clash.stdout);
    assert.match(clash.stdout, /blue\+dark 中 状态色 info 和 `accent` 分不开/);
    assert.doesNotMatch(clash.stdout, /red\+dark 中 状态色 info/);
    assert.match(run('check', join(dir, 'pinned-style.md')).stdout, /web 的覆盖值 paper 也被 dark 变体改写/);
    assert.match(run('check', join(dir, 'mixed-style.md')).stdout, /options 只列强调色变体，dark 写在 schemes 里/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a seed may patch one accent in one scheme: accent first, then the scheme, then the accent+scheme patch', () => {
  // Dark brings its own accent for the dark paper; blue in the dark also cools the paper and the info colour,
  // which the scheme alone would overwrite.
  const patched = (patch) => userSeed('patched', `interface:
  info:
    value: "#2763AB"
variants:
  red:
    accent: "#D02020"
  blue:
    accent: "#4A7BF0"
  dark:
    paper: "#121311"
    ink: "#ECEBE5"
    accent: "#F2924C"
    info: "#8ABDFF"
${patch}
data:
  categorical: ["#2A6BC4", "#C9581A", "#13906A"]
  sequential: ["#CEDFF8", "#93B5E5", "#598AD0", "#1D5FB7", "#00368B"]
  diverging: ["#00489E", "#7393C0", "#DEDBD3", "#BA8168", "#8E1E00"]
  variants:
    dark:
      categorical: ["#F2924C", "#3E91D3", "#DD6799", "#74C18D", "#E6D481", "#B5A2E3"]
      sequential: ["#472C19", "#774827", "#AC6735", "#DF894C", "#FFB98A"]
      diverging: ["#87C4FA", "#4F8CBF", "#312D2A", "#B57549", "#F0AC7F"]
    blue+dark:
      categorical: ["#A9C4E6", "#F2924C", "#DD6799", "#61C890", "#E7D47C", "#A78BEE"]
      sequential: ["#253447", "#3E5776", "#5D7DA3", "#84A4CD", "#B0CDF2"]
      diverging: ["#A5C7F1", "#6A8FBC", "#2C2E31", "#B27F5D", "#E9B999"]
pairs:
  - [ink, paper, body]
  - [accent, paper, large]`).replace('value: "#2050D0"', 'value: "#D02020"');
  const cool = `  blue+dark:
    paper: "#0B0C0F"
    accent: "#A9C4E6"
    info:
      ref: accent`;
  const template = (color) => userTemplate(color)
    .replace('seeds:', 'variants:\n  default: red\n  options: [red, blue]\n  schemes: [light, dark]\nseeds:');
  const dir = scratch({
    'patched.md': patched(cool),
    'style.md': template('patched.md'),
    // A patch names an accent and a scheme the seed has; green is neither.
    'stray.md': patched(`${cool}\n  green+dark:\n    paper: "#000000"`).replace('id: patched', 'id: stray'),
    // Written scheme-first, a data palette patch could never be looked up, so it counts as a stray.
    'reversed.md': patched(cool).replace('id: patched', 'id: reversed').replace('    blue+dark:\n      categorical', '    dark+blue:\n      categorical'),
    // A patch is applied by the resolver, never chosen as a variant.
    'chosen-style.md': template('patched.md').replace('options: [red, blue]', 'options: [red, blue, blue+dark]'),
    // A scene override of a token the patch changes would win in the dark, as with the scheme itself.
    'pinned-style.md': template('patched.md').replace('seeds:', 'overrides:\n  web:\n    accent: "#2050D0"\nseeds:'),
  });
  const meta = (text) => parse(/^---\n([\s\S]*?)\n---/.exec(text)[1]);
  try {
    const checked = run('check', join(dir, 'style.md'));
    assert.equal(checked.status, 0, checked.stdout);
    assert.equal(run('check', join(dir, 'patched.md')).status, 0);
    const blueDark = meta(cli('resolve', join(dir, 'style.md'), '--scene', 'web', '--variant', 'blue', '--scheme', 'dark'));
    assert.deepEqual([blueDark.tokens.paper, blueDark.tokens.ink, blueDark.tokens.accent, blueDark.tokens.info],
      ['#0B0C0F', '#ECEBE5', '#A9C4E6', '#A9C4E6']);
    // Red in the dark has no patch: the scheme's values stand.
    const redDark = meta(cli('resolve', join(dir, 'style.md'), '--scene', 'web', '--variant', 'red', '--scheme', 'dark'));
    assert.deepEqual([redDark.tokens.paper, redDark.tokens.accent, redDark.tokens.info], ['#121311', '#F2924C', '#8ABDFF']);
    // Following the system, the dark block of blue carries the patch.
    const auto = meta(cli('resolve', join(dir, 'style.md'), '--scene', 'web', '--variant', 'blue'));
    assert.equal(auto.tokens.accent, '#4A7BF0');
    assert.deepEqual([auto.dark.paper, auto.dark.accent], ['#0B0C0F', '#A9C4E6']);
    // The data palette is looked up by the patch name first, then the scheme, then the accent.
    const chart = cli('resolve', join(dir, 'style.md'), '--scene', 'web', '--variant', 'blue', '--scheme', 'dark', '--with', 'data');
    assert.match(chart, /--data-cat-1: #A9C4E6;/);
    assert.match(cli('resolve', join(dir, 'style.md'), '--scene', 'web', '--variant', 'red', '--scheme', 'dark', '--with', 'data'),
      /--data-cat-1: #F2924C;/);
    assert.match(run('check', join(dir, 'stray.md')).stdout, /组合补丁 green\+dark 要写成「强调色变体\+深浅变体」/);
    assert.match(run('check', join(dir, 'reversed.md')).stdout, /数据色板给了不存在的变体 dark\+blue/);
    assert.match(run('check', join(dir, 'chosen-style.md')).stdout, /组合补丁 blue\+dark 由解析自动套用，不能单独选/);
    assert.match(run('check', join(dir, 'pinned-style.md')).stdout, /web 的覆盖值 accent 也被 dark 变体改写/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('shape roles are derived where no seed writes them, and a follower moves with the role it follows', () => {
  const shapeSeed = (id, tokens, category = 'shape') => `---
id: ${id}
category: ${category}
nature: value
name: 测试形态
status: draft
scenes: [web, graphic]
affinity: [test]
conflicts: []
tokens:
${tokens}
---

## 要点

- 测试用。
`;
  const template = (shape, extra = '') => userTemplate('soft-color.md').replace('scenes: [web]', 'scenes: [web, graphic]')
    .replace('  shape: zero-radius-hairline', `  shape: ${shape}${extra}`);
  const dir = scratch({
    'soft-color.md': userSeed('soft-color', 'pairs:\n  - [ink, paper, body]'),
    // Only the control radius is written: panels, overlays and badges follow it.
    'soft.md': shapeSeed('soft', '  radius-control:\n    value: 8px\n    role: 按钮'),
    'style.md': template('soft.md', `\noverrides:
  web:
    radius-container: 12px
    breakpoints:
      mobile:
        max-width: 767px
        radius-control: 4px`),
    'old.md': shapeSeed('old', '  radius:\n    value: 4px\n  shadow:\n    value: none'),
    'squat.md': shapeSeed('squat', '  row-height:\n    value: 32px', 'spacing'),
    // Components use the roles straight as corners, widths and heights, so a role that is not a length draws nothing.
    'smudged.md': shapeSeed('smudged', '  radius-control:\n    value: blue\n  elevation-raised:\n    value: 0 2px 0 var(--color-ink)'),
  });
  const meta = (text) => parse(/^---\n([\s\S]*?)\n---/.exec(text)[1]);
  try {
    const checked = run('check', join(dir, 'style.md'));
    assert.equal(checked.status, 0, checked.stdout);
    const graphic = meta(cli('resolve', join(dir, 'style.md'), '--scene', 'graphic')).tokens;
    assert.deepEqual(
      ['radius-control', 'radius-container', 'radius-overlay', 'radius-badge', 'rule-width', 'control-border', 'rule-state',
        'elevation-raised', 'elevation-overlay', 'control-height', 'row-height'].map((name) => graphic[name]),
      ['8px', '8px', '8px', '8px', '1px', '1px', '2px', 'none', 'none', '40px', '40px']);
    // A scene override of a followed role carries its followers; a breakpoint does too, in its own block.
    const web = cli('resolve', join(dir, 'style.md'), '--scene', 'web');
    assert.deepEqual([meta(web).tokens['radius-container'], meta(web).tokens['radius-overlay'], meta(web).tokens['radius-badge']],
      ['12px', '12px', '8px']);
    const mobile = web.split('/* mobile */')[1];
    assert.match(mobile, /--radius-control: 4px;/);
    assert.match(mobile, /--radius-badge: 4px;/);
    assert.doesNotMatch(mobile, /--radius-container|--radius-overlay/);
    assert.match(web, /\| `radius-overlay` \| 弹层的圆角（推导：同 `radius-container`） \|/);
    // The old names no longer feed any role, so check names the new ones instead of drawing square corners quietly.
    const old = run('check', join(dir, 'old.md'));
    assert.equal(old.status, 1);
    assert.match(old.stdout, /token radius 已改成形态角色，按钮、输入框写 `radius-control`/);
    assert.match(old.stdout, /token shadow 已改成形态角色，抬起的面板或按钮写 `elevation-raised`/);
    assert.match(run('check', join(dir, 'squat.md')).stdout, /token row-height 是形态角色，只能由形态或深度 Seed 给值/);
    const smudged = run('check', join(dir, 'smudged.md')).stdout;
    assert.match(smudged, /形态角色 radius-control 的值 blue 不是长度/);
    assert.doesNotMatch(smudged, /elevation-raised/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('components: a template writes each listed component its own way, and its specimen draws them with roles only', () => {
  const names = ['按钮', '输入框', '选择控件', '分段控件与标签页', '导航', '表格行', '徽标与状态标签', '提示', '弹层', '面板与卡片', '加载与空状态', '操作结果'];
  const section = (list) => `\n## 组件\n\n${list.map((name) => `- **${name}**：${name}照风格画。`).join('\n')}\n`;
  const base = userTemplate('plain.md').replace('scenes: [web]', 'scenes: [web, graphic]');
  // The baseline fragment keeps every rule a style's own specimen must keep, so it stands in for one here.
  const drawn = readFileSync(join(musepool, 'assets/components.html'), 'utf8');
  const dir = scratch({
    'plain.md': userSeed('plain', 'pairs:\n  - [ink, paper, body]'),
    'bare-style.md': base,
    'written-style.md': base + section(names),
    'written-style.components.html': drawn,
    'shuffled-style.md': base + section([...names.slice(1), '按钮']).replace('**导航**', '**侧栏**'),
    'hard-style.md': base + section(names),
    'hard-style.components.html': drawn.replace('var(--radius-control)', '6px').replace('var(--color-ink)', '#111')
      .replace('<style>', '<style>\n.x { border-top-left-radius: 3px; border-inline: 1px solid var(--color-rule); border-spacing: 4px; }'),
    // Layout is the style's own, but the blocks, their text and their states come from the skeleton.
    'loose-style.md': base + section(names),
    'loose-style.components.html': drawn.replace('<div data-component="导航">', '<div data-component="侧栏">')
      .replace('>批量确认只对待确认的志愿者起作用。<', '>只对待确认的起作用。<').replace(' data-state="error"><span class="label">05.04', '><span class="label">05.04'),
    'twice-style.md': base + section(names),
    'twice-style.components.html': drawn,
    'twice-style.states.html': '<div class="sx"></div>',
    'shapeless-style.md': base.replace('  shape: zero-radius-hairline\n', ''),
    // A library template is held to the whole standard.
    'fresh-style.md': base.replace('id: user-test', 'id: fresh').replace('source: user', 'source: library'),
  });
  try {
    // A user template that declares web is told what is missing, and style.md says the components are unverified.
    const bare = run('check', join(dir, 'bare-style.md'));
    assert.equal(bare.status, 0, bare.stdout);
    // The page is found by the template's file name, not its id: musekit/<id>/template.md pairs with template.components.html.
    assert.match(bare.stdout, /声明了 web，建议补上组件的写法：正文缺少「## 组件」；缺少组件样张 bare-style\.components\.html（放在 Template 旁边）/);
    assert.match(cli('resolve', join(dir, 'bare-style.md'), '--scene', 'web'), /## 组件\n\n未验证：本风格还没有写组件的做法/);
    // Components come with the interface colours: web takes them, a poster does not unless it asks.
    assert.doesNotMatch(cli('resolve', join(dir, 'bare-style.md'), '--scene', 'graphic'), /## 组件/);
    assert.match(cli('resolve', join(dir, 'bare-style.md'), '--scene', 'graphic', '--with', 'interface'), /## 组件/);
    const written = run('check', join(dir, 'written-style.md'));
    assert.equal(written.status, 0, written.stdout);
    assert.doesNotMatch(written.stdout, /组件/);
    assert.match(cli('resolve', join(dir, 'written-style.md'), '--scene', 'web'), /## 组件\n\n- \*\*按钮\*\*：按钮照风格画。[\s\S]*- \*\*操作结果\*\*/);
    // The components page travels with style.md as a path: a maker borrows its CSS drawing, not its sizes, copy or layout.
    // A user's page is named relative to style.md, so the machine's own folders stay out of the work.
    mkdirSync(join(dir, 'work'));
    cli('resolve', join(dir, 'written-style.md'), '--scene', 'web', '--out', join(dir, 'work/style.md'));
    const pointed = readFileSync(join(dir, 'work/style.md'), 'utf8');
    assert.match(pointed, /组件样张：相对本文件的 `\.\.\/written-style\.components\.html` 画出了上面每个组件和它的状态/);
    assert.ok(!pointed.includes(dir), 'style.md names no absolute path');
    assert.match(cli('resolve', join(dir, 'written-style.md'), '--scene', 'web'), /组件样张：相对运行命令的目录的 `[^`/][^`]*\/written-style\.components\.html`/);
    assert.doesNotMatch(cli('resolve', join(dir, 'bare-style.md'), '--scene', 'web'), /组件样张/);
    // show names a user template's components page by a path too.
    assert.match(cli('show', join(dir, 'written-style.md')), /^组件样张：\S*written-style\.components\.html$/m);
    assert.match(cli('resolve', 'mono-print', '--scene', 'web'), /组件样张：插件内的 `skills\/musepool\/library\/templates\/mono-print\.components\.html` 画出了上面每个组件和它的状态。取它的 CSS 画法[^\n]*字号是缩小的示意[^\n]*内容和布局不照抄[^\n]*以文字为准/);
    assert.match(run('check', join(dir, 'shuffled-style.md')).stdout, /「## 组件」要按组件清单的顺序写 12 条粗体条目[^\n]*：缺少 导航；清单外的 侧栏/);
    const hard = run('check', join(dir, 'hard-style.md'));
    assert.equal(hard.status, 1);
    assert.match(hard.stdout, /组件样张 hard-style\.components\.html 写了字面色值 #111/);
    assert.match(hard.stdout, /组件样张 hard-style\.components\.html 写死了形态 border-inline: 1px solid var\(--color-rule\)；border-radius: 6px；border-top-left-radius: 3px，/);
    // Lengths inside var() and spacing such as border-spacing are not shapes.
    assert.doesNotMatch(hard.stdout, /outline|border-top:|border-spacing/);
    const loose = run('check', join(dir, 'loose-style.md'));
    assert.equal(loose.status, 1);
    assert.match(loose.stdout, /组件样张 loose-style\.components\.html 区块要按组件清单的顺序写 12 个 data-component：缺少 导航；清单外的 侧栏/);
    writeFileSync(join(dir, 'loose-style.components.html'), drawn.replace('>批量确认只对待确认的志愿者起作用。<', '>只对待确认的起作用。<')
      .replace(/<label class="field" data-state="error">(<span class="label">05\.04 岗位<\/span><select class="input"><option>物资搬运<\/option><\/select><span class="hint">吕逗号报名时说 05\.04 来不了<\/span><\/label>\n    <label class="field" data-state="disabled">)/, '<label class="field">$1'));
    const lost = run('check', join(dir, 'loose-style.md')).stdout;
    assert.match(lost, /「提示」缺少骨架里的文字 「批量确认只对待确认的志愿者起作用。」/);
    assert.match(lost, /「输入框」没有画出状态 error（用 data-state 标出）/);
    // A self-closed element beside the blocks opens and closes at once; it does not wrap them.
    writeFileSync(join(dir, 'loose-style.components.html'), `<svg/>${drawn}`);
    assert.doesNotMatch(run('check', join(dir, 'loose-style.md')).stdout, /loose-style/);
    // Wrapped in a root element, as the old state drawings were, the blocks would miss the specimen's frame.
    writeFileSync(join(dir, 'loose-style.components.html'), `<div class="sx">${drawn}</div>`);
    assert.match(run('check', join(dir, 'loose-style.md')).stdout, /区块 按钮、[^\n]*操作结果 包在别的元素里，data-component 要写在片段最外层/);
    // Once the components specimen exists, the old state drawing has been folded into it and must go.
    assert.match(run('check', join(dir, 'twice-style.md')).stdout, /有了组件样张，状态示意 twice-style\.states\.html 已并进去，删掉它/);
    assert.match(run('check', join(dir, 'shapeless-style.md')).stdout, /缺少必需类别 shape/);
    const fresh = run('check', join(dir, 'fresh-style.md'));
    assert.equal(fresh.status, 1);
    for (const shortfall of [/没有声明场景 slides, diagram, data/, /「## 场景适配」缺少/, /正文缺少「## 组件」/, /缺少组件样张 fresh-style\.components\.html/]) {
      assert.match(fresh.stdout, shortfall);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a light and dark variant pair lets a web page follow the system, and any seed may change with the variant', () => {
  const duo = (dark) => userSeed('duo', `variants:
  light:
    paper: "#FFFFFF"
  dark:
${dark}
pairs:
  - [ink, paper, body]
  - [accent, paper, large]`).replace('scenes: [web]', 'scenes: [web, graphic]');
  const glow = glowSeed(`variants:
  dark:
    elevation-raised: "0 8px 24px rgba(0, 0, 0, 0.6)"
    highlight: "inset 0 1px 0 rgba(255, 255, 255, 0.06)"`);
  const template = (color, depth) => userTemplate(color).replace('scenes: [web]', 'scenes: [web, graphic]')
    .replace('seeds:', 'variants:\n  default: light\n  options: [light, dark]\nseeds:')
    .replace('  shape: zero-radius-hairline', `  shape: zero-radius-hairline\n  depth: ${depth}\noverrides:\n  web:\n    breakpoints:\n      mobile:\n        max-width: 767px\n        columns: 4`);
  const dir = scratch({
    'duo.md': duo('    paper: "#121311"\n    ink: "#ECEBE5"\n    accent: "#8FB0FF"'),
    'glow.md': glow,
    'style.md': template('duo.md', 'glow.md'),
    'dim.md': duo('    paper: "#121311"\n    ink: "#3A3A3A"').replace('id: duo', 'id: dim'),
    'dusk.md': glowSeed('variants:\n  dusk:\n    elevation-raised: "none"').replace('id: glow', 'id: dusk'),
    'dusk-style.md': template('duo.md', 'dusk.md'),
    'glare.md': glowSeed('variants:\n  dark:\n    glare: "none"').replace('id: glow', 'id: glare'),
    // The template offers a variant its colour seed does not have.
    'dawn-style.md': template('duo.md', 'glow.md').replace('options: [light, dark]', 'options: [light, dark, dawn]'),
    // A scene override or breakpoint that sets a token the dark variant changes would win in dark too.
    'pinned-style.md': template('duo.md', 'glow.md').replace('  web:\n', '  web:\n    elevation-raised: none\n'),
    'narrow-style.md': template('duo.md', 'glow.md').replace('        columns: 4', '        columns: 4\n        highlight: none'),
    // A dashboard that follows the system: the dark variant brings its own data palette for the dark paper,
    // its ramps starting near that paper and growing lighter.
    'chart.md': duo('    paper: "#121311"\n    ink: "#ECEBE5"\n    accent: "#8FB0FF"').replace('id: duo', 'id: chart').replace('pairs:', `data:
  categorical: ["#2A6BC4", "#C9581A", "#13906A"]
  sequential: ["#CEDFF8", "#93B5E5", "#598AD0", "#1D5FB7", "#00368B"]
  diverging: ["#00489E", "#7393C0", "#DEDBD3", "#BA8168", "#8E1E00"]
  variants:
    dark:
      categorical: ["#8FB0FF", "#F2924C", "#7DC2A1"]
      sequential: ["#2E3A52", "#4A5D82", "#6F87B8", "#9DB7E4"]
      diverging: ["#A9C2F2", "#5B8DEF", "#2A2A2A", "#E07B39", "#F2B58C"]
pairs:`),
    'chart-style.md': template('chart.md', 'glow.md'),
  });
  try {
    assert.equal(run('check', join(dir, 'style.md')).status, 0, run('check', join(dir, 'style.md')).stdout);
    const web = cli('resolve', join(dir, 'style.md'), '--scene', 'web');
    const meta = parse(/^---\n([\s\S]*?)\n---/.exec(web)[1]);
    assert.equal(meta.variant, 'auto');
    assert.equal(meta.tokens.paper, '#FFFFFF');
    assert.equal(meta.tokens['elevation-raised'], '0 8px 24px rgba(0, 0, 0, 0.2)');
    // Only what the dark variant changes goes into the dark block, colour and non-colour alike;
    // the derived interface colours are worked out again from the dark paper and ink.
    // White paper alone needs 45%; a selected row is a shade darker, so the border takes 50%.
    assert.equal(meta.tokens['field-border'], 'rgba(17, 17, 17, 0.5)');
    assert.deepEqual(meta.dark, { paper: '#121311', ink: '#ECEBE5', accent: '#8FB0FF',
      'elevation-raised': '0 8px 24px rgba(0, 0, 0, 0.6)', highlight: 'inset 0 1px 0 rgba(255, 255, 255, 0.06)',
      // On the dark paper the surface is lifted one step, and the state colours are solved again, lighter.
      surface: '#1F201E', field: '#121311', overlay: 'rgba(0, 0, 0, 0.6)', rule: 'rgba(236, 235, 229, 0.16)',
      'field-border': 'rgba(236, 235, 229, 0.4)', hover: 'rgba(236, 235, 229, 0.04)', selected: 'rgba(236, 235, 229, 0.08)',
      focus: '#ECEBE5', disabled: 'rgba(236, 235, 229, 0.4)',
      info: '#8ABDFF', 'info-surface': 'rgba(138, 189, 255, 0.16)', 'on-info': '#121311',
      success: '#74CD89', 'success-surface': 'rgba(116, 205, 137, 0.16)', 'on-success': '#121311',
      warning: '#ECAF52', 'warning-surface': 'rgba(236, 175, 82, 0.16)', 'on-warning': '#121311',
      error: '#FF9F97', 'error-surface': 'rgba(255, 159, 151, 0.16)', 'on-error': '#121311' });
    assert.match(web, /\| `field-border` \| `paper` \| 3\.\d\d:1 \| 3\.\d\d:1 \| 控件边界与焦点，3:1 \|/);
    assert.match(web, /:root \{\n  color-scheme: light dark;\n/);
    assert.match(web, /@media \(prefers-color-scheme: dark\) \{\n  :root \{\n    --color-paper: #121311;\n    --color-ink: #ECEBE5;\n    --color-accent: #8FB0FF;\n    --elevation-raised: 0 8px 24px rgba\(0, 0, 0, 0\.6\);/);
    // Breakpoints come after the dark block, so on a phone they win as they do for a single variant.
    assert.ok(web.indexOf('prefers-color-scheme: dark') < web.indexOf('@media (max-width: 767px)'));
    assert.match(web, /\| 文字 \| 背景 \| 浅色对比 \| 深色对比 \| 可用字号 \|/);
    assert.match(web, /\| `ink` \| `paper` \| 18\.\d\d:1 \| 1\d\.\d\d:1 \| 任意字号 \|/);
    assert.match(web, /跟随系统/);
    // A named variant still pins one appearance, and other scenes resolve the default as before.
    const dark = cli('resolve', join(dir, 'style.md'), '--scene', 'web', '--variant', 'dark');
    assert.doesNotMatch(dark, /prefers-color-scheme/);
    assert.match(dark, /:root \{\n  color-scheme: dark;\n/);
    assert.match(dark, /--color-paper: #121311;/);
    assert.match(dark, /--highlight: inset 0 1px 0 rgba\(255, 255, 255, 0\.06\);/);
    const light = cli('resolve', join(dir, 'style.md'), '--scene', 'web', '--variant', 'light');
    assert.doesNotMatch(light, /prefers-color-scheme|color-scheme/);
    assert.equal(run('check', join(dir, 'chart.md')).status, 0, run('check', join(dir, 'chart.md')).stdout);
    const chart = cli('resolve', join(dir, 'chart-style.md'), '--scene', 'web', '--with', 'data');
    const [lightCss, darkCss] = chart.split('/* 深色：跟随系统 */');
    assert.match(lightCss, /--data-cat-1: #2A6BC4;/);
    assert.match(darkCss.split('/* mobile */')[0], /--color-paper: #121311;[\s\S]*--data-cat-1: #8FB0FF;/);
    assert.match(chart, /深色下换用另一组，CSS 的深色块已经改写 `--data-\*`：categorical #8FB0FF、#F2924C、#7DC2A1/);
    // Light and dark each mark the categorical colour that sits near their own error colour.
    assert.match(chart, /浅色下分类色第 2 色 #C9581A 和出错色 `error`（#[0-9A-F]{6}）相近：页面同时出现出错状态时跳过它/);
    assert.match(chart, /深色下分类色第 2 色 #F2924C 和出错色 `error`（#FF9F97）相近：页面同时出现出错状态时跳过它/);
    const graphic = cli('resolve', join(dir, 'style.md'), '--scene', 'graphic');
    assert.equal(parse(/^---\n([\s\S]*?)\n---/.exec(graphic)[1]).variant, 'light');
    assert.doesNotMatch(graphic, /prefers-color-scheme|color-scheme/);
    assert.match(graphic, /--elevation-raised: 0 8px 24px rgba\(0, 0, 0, 0\.2\);/);
    const expect = {
      'dim.md': /dark 中 ink\/paper 对比 1\.\d+ 低于 body 要求 4\.5/,
      'dusk-style.md': /dusk 的变体 dusk 不是颜色 Seed duo 的变体/,
      'glare.md': /变体 dark 改写了不存在的 token glare/,
      'dawn-style.md': /变体 dawn 不是颜色 Seed duo 的变体/,
      'pinned-style.md': /web 的覆盖值 elevation-raised 也被 dark 变体改写/,
      'narrow-style.md': /web\/mobile 的覆盖值 highlight 也被 dark 变体改写/,
    };
    for (const [file, pattern] of Object.entries(expect)) {
      const result = run('check', join(dir, file));
      assert.equal(result.status, 1, file);
      assert.match(result.stdout, pattern, file);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('scene overrides carry breakpoints, derived column width and text pairs into style.md', () => {
  const web = cli('resolve', 'neo-swiss', '--scene', 'web', '--scheme', 'light');
  const meta = parse(/^---\n([\s\S]*?)\n---/.exec(web)[1]);
  assert.equal(meta.breakpoints.mobile['max-width'], '767px');
  assert.equal(meta.breakpoints.mobile['size-display'], '56px');
  assert.match(web, /@media \(max-width: 767px\) \{\n  :root \{\n    --gutter: 8px;/);
  assert.match(cli('resolve', 'japanese-ma', '--scene', 'web'), /@media \(max-width: 767px\) \{\n  :root \{\n    --margin: 24px;/);
  assert.match(web, /\| `accent` \| `paper` \| 3\.92:1 \| 仅大字 \|/);
  assert.match(web, /\| `on-accent` \| `accent` \| 4\.51:1 \| 任意字号 \|/);
  assert.match(web, /\| `ink` \| `paper` \| 16\.42:1 \| 任意字号 \|/);
  assert.match(web, /\| `paper` \| `ink` \| 16\.42:1 \| 任意字号 \|/);
  const graphic = cli('resolve', 'neo-swiss', '--scene', 'graphic');
  assert.match(graphic, /--column-width: 64\.67px;/);
  assert.match(graphic, /--canvas-width: 1080px;/);
  assert.match(graphic, /\*\*适用与边界\*\*：/);
  assert.match(cli('resolve', 'editorial-serif', '--scene', 'web'), /--font-mono: "IBM Plex Mono", "Noto Serif SC"/);
  assert.doesNotMatch(graphic, /@media/);
});

test('fit takes a measured line width in em for mixed Chinese and Latin titles', () => {
  // neo-swiss's poster spans 952px across all 12 columns; a line measured at 6.8em fits at 140px.
  const mixed = cli('fit', 'neo-swiss', '--scene', 'graphic', '--em', '6.8', '--span', '12');
  assert.match(mixed, /可用宽度 952px，展示字号 140\.0px/);
  assert.match(mixed, /实测宽 6\.8em/);
  assert.match(mixed, /\/ 6\.8\)/);
  assert.doesNotMatch(mixed, /按全角汉字等宽计算/);
  for (const bad of [['--chars', '5', '--em', '6'], [], ['--em', '0']]) {
    const result = run('fit', 'neo-swiss', '--scene', 'graphic', '--span', '12', ...bad);
    assert.equal(result.status, 2, bad.join(' '));
  }
});

test('fit derives display size from character count and span', () => {
  assert.match(cli('fit', 'neo-swiss', '--scene', 'graphic', '--chars', '5', '--span', '12'), /展示字号 192\.7px/);
  // 流式表达式用容器宽度，不含滚动条；输出提醒在根容器上声明 container-type。
  const mobile = cli('fit', 'neo-swiss', '--scene', 'web', '--chars', '5', '--span', '12', '--breakpoint', 'mobile');
  assert.match(mobile, /calc\(\(100cqi - 48px\) \/ 4\.94\)/);
  assert.match(mobile, /container-type: inline-size/);
  assert.doesNotMatch(mobile, /100vw/);
  // 内边距可以左右不同；靠接缝一侧和靠视口一侧常常不一样。
  const uneven = cli('fit', 'neo-brutalism', '--scene', 'graphic', '--chars', '4', '--span', '12', '--padding', '48,24');
  assert.match(uneven, /内边距左 48px、右 24px/);
  assert.match(uneven, /可用宽度 912px，展示字号 235\.1px/);
  assert.match(uneven, / - 72px\) \/ 3\.88\)/);
  for (const bad of ['1,2,3', 'abc', '-20,10', 'nan']) {
    const result = run('fit', 'neo-brutalism', '--scene', 'graphic', '--chars', '4', '--span', '12', `--padding=${bad}`);
    assert.equal(result.status, 2, bad);
    assert.match(result.stderr, /--padding/, bad);
  }
  assert.match(cli('fit', 'japanese-ma', '--scene', 'graphic', '--chars', '3', '--vertical', '--padding', '40,0'), /内边距上 40px、下 0px/);
  // 断点版面的流式字号在断点上沿最大，输出这个值，避免窄一档的标题比宽一档还大。
  const tablet = cli('fit', 'neo-brutalism', '--scene', 'web', '--chars', '4', '--span', '12', '--breakpoint', 'tablet');
  assert.match(tablet, /断点上沿 1100px 时为 267\.0px/);
  assert.match(tablet, /min\(/);
  assert.equal(run('fit', 'neo-swiss', '--scene', 'graphic', '--chars', '5', '--span', '13').status, 2);
  // 默认字距取 tracking-display-cjk，缺省时取 tracking-display；--tracking 显式覆盖。
  assert.match(cli('fit', 'neo-brutalism', '--scene', 'graphic', '--chars', '4', '--span', '12', '--padding', '32'), /字距 -0\.04em.*\n.*可用宽度 920px，展示字号 237\.1px/);
  assert.match(cli('fit', 'neo-brutalism', '--scene', 'graphic', '--chars', '4', '--span', '12', '--padding', '32', '--tracking', '0'), /展示字号 230\.0px/);
  assert.match(cli('fit', 'neo-swiss', '--scene', 'graphic', '--chars', '5', '--span', '12'), /字距 -0\.015em/);
  assert.match(cli('fit', 'japanese-ma', '--scene', 'graphic', '--chars', '3', '--vertical'), /可用长度 1328px，排满时展示字号 431\.2px/);
  assert.match(cli('fit', 'japanese-ma', '--scene', 'graphic', '--chars', '3', '--vertical', '--tracking', '0.12'), /可用长度 1328px，排满时展示字号 409\.9px/);
  assert.match(cli('fit', 'japanese-ma', '--scene', 'web', '--chars', '3', '--span', '1', '--tracking', '0.12'), /\/ 3\.24\)/);
});

test('fit subtracts board borders apart from padding and sizes vertical titles by column length', () => {
  // 海报主板：跨满 12 栏，板内边距 32，墙外框 3px；可用宽度就是主板内宽 914。
  const board = cli('fit', 'neo-brutalism', '--scene', 'graphic', '--chars', '3', '--span', '12', '--padding', '32', '--border', '3');
  assert.match(board, /内边距 32px，边框 3px/);
  assert.match(board, /可用宽度 914px/);
  assert.match(board, / - 70px\) \/ 2\.92\)/);
  // 网页靠视口一侧不画边框，靠接缝一侧是半条线。
  assert.match(cli('fit', 'neo-brutalism', '--scene', 'web', '--chars', '4', '--span', '8', '--padding', '0,24', '--border', '0,1.5'),
    /边框左 0px、右 1\.5px/);
  for (const bad of ['-1', 'x', '1,2,3']) {
    const result = run('fit', 'neo-brutalism', '--scene', 'graphic', '--chars', '4', '--span', '12', `--border=${bad}`);
    assert.equal(result.status, 2, bad);
    assert.match(result.stderr, /--border/, bad);
  }
  // 竖排直接给出整列占可用长度一半和三分之二时的字号；同一列里的小字副标题长度先扣掉。
  const vertical = cli('fit', 'japanese-ma', '--scene', 'graphic', '--chars', '3', '--vertical');
  assert.match(vertical, /一半（664px）：展示字号 215\.6px/);
  assert.match(vertical, /三分之二（885\.333px）：展示字号 287\.4px/);
  const mixed = cli('fit', 'japanese-ma', '--scene', 'graphic', '--chars', '3', '--vertical', '--sub-length', '200');
  assert.match(mixed, /同一列里其余文字 200px/);
  assert.match(mixed, /一半（664px）：展示字号 150\.6px/);
  assert.match(mixed, /三分之二（885\.333px）：展示字号 222\.5px/);
  assert.equal(run('fit', 'japanese-ma', '--scene', 'graphic', '--chars', '3', '--span', '1', '--sub-length', '100').status, 2);
  assert.equal(run('fit', 'japanese-ma', '--scene', 'graphic', '--chars', '3', '--vertical', '--sub-length', '-5').status, 2);
  // 其余文字比某一档还长时，那一档放不下，不打印负字号。
  const crowded = cli('fit', 'japanese-ma', '--scene', 'graphic', '--chars', '3', '--vertical', '--sub-length', '700');
  assert.match(crowded, /一半（664px）：放不下，同一列里其余文字已经超过这个长度/);
  assert.match(crowded, /三分之二（885\.333px）：展示字号 60\.2px/);
  assert.doesNotMatch(crowded, /展示字号 -/);
});

test('check enforces type-scale ratios and breakpoint tokens', () => {
  const base = (overrides) => `---
id: ratio-test
kind: template
name: 比例测试
family: neo-swiss
status: draft
source: user
scenes: [web]
seeds:
  color: paper-ink-signal
  typography: grotesk-cjk
  grid: asymmetric-modular
  spacing: baseline-8
  shape: zero-radius-hairline
  technique: scale-contrast
overrides:
  web:
${overrides}
---

## 精神

测试。

## 文法

- 测试。
`;
  const dir = scratch({
    'ok.md': base('    size-display: 176px\n    breakpoints:\n      mobile:\n        max-width: 767px\n        size-display: 64px\n        size-headline: 36px\n        size-title: 22px\n        ratio-adjacent: 1.6\n        ratio-display: 3'),
    'flat.md': base('    size-title: 40px'),
    'narrow.md': base('    breakpoints:\n      mobile:\n        max-width: 767px\n        size-display: 40px'),
    'unknown.md': base('    breakpoints:\n      mobile:\n        max-width: 767px\n        size-huge: 300px'),
    'width.md': base('    breakpoints:\n      mobile:\n        size-display: 64px'),
    'gutter.md': base('    gutter: 20px'),
  });
  try {
    assert.equal(run('check', join(dir, 'ok.md')).status, 0, run('check', join(dir, 'ok.md')).stdout);
    assert.match(run('check', join(dir, 'flat.md')).stdout, /size-headline\/size-title = 1\.40/);
    assert.match(run('check', join(dir, 'narrow.md')).stdout, /web\/mobile：size-display\/size-body = 2\.35/);
    assert.match(run('check', join(dir, 'unknown.md')).stdout, /size-huge 不对应任何 token/);
    assert.match(run('check', join(dir, 'width.md')).stdout, /max-width/);
    assert.match(run('check', join(dir, 'gutter.md')).stdout, /gutter 20px 不在间距阶梯/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('every library template resolves for each declared scene and ranks by curated mood words', () => {
  const ids = readdirSync(join(library, 'templates')).filter((name) => name.endsWith('.md')).map((name) => name.slice(0, -3));
  assert.deepEqual(new Set(ids), new Set(['neo-swiss', 'japanese-ma', 'editorial-serif', 'neo-brutalism', 'mono-print', 'broadsheet', 'frosted-grid', 'veiled-frame', 'light-field', 'tactile-chassis', 'datasheet-ledger']));
  for (const id of ids) {
    const meta = frontmatter(join(library, `templates/${id}.md`));
    assert.ok(existsSync(join(library, `templates/${id}.webp`)), `${id} specimen`);
    for (const scene of meta.scenes) assert.match(cli('resolve', id, '--scene', scene), /## 文字配对/, `${id} ${scene}`);
    for (const variant of meta.variants.options) cli('resolve', id, '--scene', meta.scenes[0], '--variant', variant);
  }
  const quiet = cli('search', '--scene', 'web', '慢读', '安静').split('\n').filter((line) => !line.startsWith(' '));
  assert.match(quiet[0], /^editorial-serif/);
  // Frosted-grid is quiet too, so japanese-ma shares the next places with it.
  assert.ok(quiet.slice(1, 3).some((line) => line.startsWith('japanese-ma')), quiet.slice(0, 3).join('\n'));
  assert.match(cli('search', '--scene', 'web', '好玩', '年轻').split('\n')[0], /^neo-brutalism/);
  assert.match(cli('search', '--scene', 'web', '新闻', '日程').split('\n')[0], /^broadsheet/);
});

test('unquoted hash values are rejected instead of silently diverging from YAML', () => {
  const dir = scratch({ 'bad.md': userSeed('bad', 'pairs: []').replace('value: "#2050D0"', 'value: 2px solid #2050D0') });
  try {
    const result = run('check', join(dir, 'bad.md'));
    assert.equal(result.status, 2);
    assert.match(result.stderr, /含 # 的值要加引号/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('YAML subset parser handles inline maps, trailing comments after quoted scalars, and rejects block scalars explicitly', () => {
  const dir = scratch({
    'inline.yaml': 'tokens:\n  paper: {value: "#FFFFFF", role: "纸"} # ok\n  ink: "#111111" # comment\nlist: [a, b] # list comment\n',
    'block.yaml': 'note: |\n  第一行\n',
  });
  try {
    const parsed = JSON.parse(cli('frontmatter', join(dir, 'inline.yaml')));
    assert.deepEqual(parsed, {
      tokens: { paper: { value: '#FFFFFF', role: '纸' }, ink: '#111111' },
      list: ['a', 'b'],
    });
    const bad = run('frontmatter', join(dir, 'block.yaml'));
    assert.equal(bad.status, 2);
    assert.match(bad.stderr, /不支持 YAML 多行块标量/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('resolve outputs font mirrors and supports --font-source mirror', () => {
  const style = cli('resolve', 'neo-swiss', '--scene', 'web');
  assert.match(style, /镜像：https:\/\/cdn\.jsdelivr\.net\/npm\/@fontsource\/inter@5\/index\.css/);
  const mirrored = cli('resolve', 'neo-swiss', '--scene', 'web', '--font-source', 'mirror');
  assert.match(mirrored, /网页加载 https:\/\/cdn\.jsdelivr\.net\/npm\/@fontsource\/inter@5\/index\.css（官方：https:\/\/fonts\.googleapis\.com/);
  const dir = mkdtempSync(join(tmpdir(), 'musepool-mirror-'));
  try {
    const out = join(dir, 'mirror.html');
    cli('specimen', 'neo-swiss', '--font-source', 'mirror', '--out', out);
    assert.match(readFileSync(out, 'utf8'), /cdn\.jsdelivr\.net\/npm\/@fontsource\/inter@5\/index\.css/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('search expands common bilingual mood aliases and ranks dark-capable styles accurately', () => {
  assert.match(cli('search', '--scene', 'web', '极简'), /japanese-ma|neo-swiss|frosted-grid/);
  assert.match(cli('search', '--scene', 'web', 'minimalist'), /minimalist→minimal/);
  assert.match(cli('search', '--scene', 'web', '活泼'), /neo-brutalism/);
  assert.match(cli('search', '--scene', 'web', 'frosted'), /frosted-grid/);
  const dark = cli('search', '--scene', 'web', '-n', '10', '深色');
  assert.match(dark, /frosted-grid/);
  assert.match(dark, /neo-swiss/);
  assert.match(dark, /light-field/);
  assert.match(dark, /tactile-chassis/);
  assert.match(dark, /datasheet-ledger/);
  assert.doesNotMatch(dark, /editorial-serif/);
  assert.match(cli('search', '--scene', 'web', '工业'), /tactile-chassis/);
  assert.match(cli('search', '--scene', 'diagram', '规格'), /datasheet-ledger/);
});

test('search is scene-aware and says when nothing matches', () => {
  const found = cli('search', '--scene', 'graphic', '理性', '海报');
  assert.match(found, /neo-swiss/);
  assert.match(found, /graphic 适配：有/);
  assert.match(cli('search', '--scene', 'diagram', 'serif'), /editorial-serif .*diagram 适配：有/);
  assert.match(cli('search', '--scene', 'slides', 'swiss'), /slides 适配：有/);
  assert.match(cli('search', 'no-such-style-847261'), /无命中/);
  // 气质词表是封闭的：无命中时给出本场景能用的词，而不是让 Agent 盲猜近义词。
  const miss = cli('search', '--scene', 'data', '温和');
  assert.match(miss, /无命中/);
  assert.match(miss, /data 场景可用的气质词：.*理性/);
  assert.match(miss, /data 场景可用的气质词：.*人文/);
  // 5 个风格都声明了 data（mono-print、japanese-ma、neo-brutalism 靠数据色板进入），所以它们的气质词也在列。
  assert.match(miss, /data 场景可用的气质词：.*安静.*risograph.*playful/);
  assert.match(cli('search', '--seeds', '网格'), /grid\/asymmetric-modular/);
});

test('compose builds a checkable draft and refuses incomplete or duplicated categories', () => {
  const dir = mkdtempSync(join(tmpdir(), 'musepool-compose-'));
  try {
    const out = join(dir, 'mix.md');
    cli('compose', '--id', 'mix', '--name', '混搭', '--family', 'neo-swiss', '--out', out,
      '--seeds', 'paper-ink-signal,grotesk-cjk,asymmetric-modular,baseline-8,scale-contrast');
    const meta = frontmatter(out);
    assert.equal(meta.status, 'draft');
    assert.equal(meta.source, 'composed');
    const checked = run('check', out);
    assert.equal(checked.status, 0, checked.stdout);
    assert.equal(run('compose', '--id', 'x', '--name', 'x', '--family', 'x', '--seeds', 'paper-ink-signal').status, 2);
    assert.equal(run('compose', '--id', 'x', '--name', 'x', '--family', 'x',
      '--seeds', 'paper-ink-signal,paper-ink-signal,grotesk-cjk,asymmetric-modular,baseline-8').status, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('user templates may bring their own seeds and are held to the same checks', () => {
  const good = scratch({ 'brand.md': userSeed('brand', 'pairs:\n  - [ink, paper, body]'), 'style.md': userTemplate('brand.md') });
  const weak = scratch({ 'brand.md': userSeed('brand', 'pairs:\n  - [accent, paper, body]\n  - [paper, ink, body]').replace('#2050D0', '#9AB0F0'), 'style.md': userTemplate('brand.md') });
  const clash = scratch({ 'brand.md': userSeed('brand', 'pairs: []').replace('conflicts: []', 'conflicts: [neo-swiss]'), 'style.md': userTemplate('brand.md') });
  try {
    assert.equal(run('check', join(good, 'style.md')).status, 0);
    // The template alone brings its own seeds into the check, and a seed listed again is read once.
    const alone = run('check', join(weak, 'style.md'));
    assert.equal(alone.status, 1, alone.stdout);
    assert.match(alone.stdout, /accent\/paper 对比/);
    const twice = run('check', join(weak, 'style.md'), join(weak, 'brand.md'));
    assert.equal(twice.stdout.match(/accent\/paper 对比/g).length, alone.stdout.match(/accent\/paper 对比/g).length);
    assert.match(run('check', join(good, 'style.md')).stdout, /检查通过：2 个文件/);
    // show takes a user template by its path, naming it the same way back, and refuses a seed.
    const summary = cli('show', join(good, 'style.md'));
    assert.match(summary, /^状态：/m);
    assert.match(summary, /组件样张：无/);
    assert.match(summary, /制作时用 resolve \S*style\.md --scene <场景> 取 style\.md/);
    assert.equal(cli('show', join(good, 'style.md'), '--full'), readFileSync(join(good, 'style.md'), 'utf8'));
    const seedShown = run('show', join(good, 'brand.md'));
    assert.notEqual(seedShown.status, 0);
    assert.match(seedShown.stderr + seedShown.stdout, /不是 Template/);
    // A user style without examples has no empty examples heading.
    assert.doesNotMatch(cli('resolve', join(good, 'style.md'), '--scene', 'web'), /## 范例/);
    assert.match(cli('resolve', join(good, 'style.md'), '--scene', 'web'), /--color-accent: #2050D0;/);
    const contrast = run('check', join(weak, 'brand.md'));
    assert.equal(contrast.status, 1);
    assert.match(contrast.stdout, /accent\/paper 对比/);
    const conflict = run('check', join(clash, 'style.md'));
    assert.equal(conflict.status, 1);
    assert.match(conflict.stdout, /互相冲突/);
  } finally {
    for (const dir of [good, weak, clash]) rmSync(dir, { recursive: true, force: true });
  }
});

test('typography seeds only accept registered open fonts with CJK coverage', () => {
  const source = readFileSync(join(library, 'seeds/typography/grotesk-cjk.md'), 'utf8');
  // A replacement that no longer finds its line would leave a valid seed and pass for the wrong reason.
  const swap = (from, to) => {
    assert.ok(source.includes(from), from);
    return source.replace(from, to);
  };
  const dir = scratch({
    'commercial.md': swap('font-display:\n    value: Inter', 'font-display:\n    value: Helvetica Neue'),
    'latin.md': swap('value: Noto Sans SC', 'value: IBM Plex Sans'),
    'weight.md': swap('weight-display:\n    value: 500', 'weight-display:\n    value: 300'),
  });
  try {
    assert.match(run('check', join(dir, 'commercial.md')).stdout, /只能使用开源字体/);
    assert.match(run('check', join(dir, 'latin.md')).stdout, /不覆盖汉字/);
    assert.match(run('check', join(dir, 'weight.md')).stdout, /加载地址缺少字重 300/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const fonts = parse(readFileSync(join(library, 'fonts.yaml'), 'utf8')).fonts;
  for (const font of fonts.filter((item) => item.kind === 'open')) {
    for (const field of ['license', 'official', 'download', 'fallback']) assert.ok(font[field], `${font.family} ${field}`);
  }
  for (const font of fonts.filter((item) => item.kind === 'commercial')) assert.ok(font.alternatives.length > 0);
});

test('specimen HTML embeds tokens, fonts and contrast results', () => {
  const dir = mkdtempSync(join(tmpdir(), 'musepool-specimen-'));
  try {
    const out = join(dir, 'neo-swiss.html');
    cli('specimen', 'neo-swiss', '--out', out);
    const html = readFileSync(out, 'utf8');
    assert.match(html, /--color-paper: #EFEFEF;/);
    assert.match(html, /fonts\.googleapis\.com\/css2\?family=Inter/);
    const spec = JSON.parse(/<script type="application\/json" id="spec">([\s\S]*?)<\/script>/.exec(html)[1]);
    assert.equal(spec.id, 'neo-swiss');
    assert.ok(spec.pairs.every((pair) => pair.pass));
    assert.ok(spec.rules.length >= 4);
    // The specimen shows the interface colours too: the four state colours with their contrast, then the other roles.
    assert.match(html, /--color-error: #A0143C;/);
    assert.match(html, /--color-error-surface: rgba\(160, 20, 60, 0\.1\);/);
    assert.deepEqual(spec.states.map((state) => state.name), ['info', 'success', 'warning', 'error']);
    assert.ok(spec.statePairs.length === 8 && spec.statePairs.every((pair) => pair.pass));
    assert.ok(spec.interface.some((role) => role.name === 'field-border'));
    assert.ok(!spec.colors.some((color) => color.name === 'error'));
    // A style with a cover opens its specimen with it, in place of the shared page header.
    assert.match(spec.coverHtml, /<path/);
    // A style with a components page draws it in place of the old states sketch.
    assert.match(spec.componentsHtml, /data-component="按钮"/);
    assert.equal(spec.statesHtml, '');
    // --baseline draws the shared baseline fragment in this style's tokens: the zero column of the grayscale comparison.
    const zero = join(dir, 'zero.html');
    cli('specimen', 'neo-swiss', '--baseline', '--out', zero);
    const zeroHtml = readFileSync(zero, 'utf8');
    const zeroSpec = JSON.parse(/<script type="application\/json" id="spec">([\s\S]*?)<\/script>/.exec(zeroHtml)[1]);
    assert.equal(zeroSpec.baseline, true);
    assert.equal(zeroSpec.statesHtml, '');
    assert.equal(zeroSpec.coverHtml, '');
    assert.match(zeroSpec.componentsHtml, /data-component="操作结果"/);
    assert.match(zeroHtml, /--color-paper: #EFEFEF;/);
    // The data palette follows: all three ramps from the seed, each colour with its contrast against the paper.
    assert.deepEqual(spec.data.map((d) => d.kind), ['categorical', 'sequential', 'diverging']);
    assert.deepEqual(spec.data[0].colors.map((c) => c.value), ['#2A6BC4', '#C9581A', '#13906A', '#70318A', '#97182B', '#375D61']);
    assert.ok(spec.data[0].colors.every((c) => c.ratio >= 3));
    // 绛红 sits close to the error colour, so the specimen marks it; the other categorical colours carry no mark.
    assert.deepEqual(spec.data[0].colors.map((c) => c.nearError), [false, false, false, false, true, false]);
    assert.ok(spec.data.slice(1).every((d) => d.colors.every((c) => !c.nearError)));
    const user = scratch({ 'panel.md': userSeed('panel', 'pairs: []'), 'style.md': userTemplate('panel.md') });
    try {
      const plain = join(dir, 'user.html');
      cli('specimen', join(user, 'style.md'), '--out', plain);
      const plainSpec = JSON.parse(/<script type="application\/json" id="spec">([\s\S]*?)<\/script>/.exec(readFileSync(plain, 'utf8'))[1]);
      assert.equal(plainSpec.statesHtml, '');
      assert.equal(plainSpec.componentsHtml, '');
      assert.equal(plainSpec.coverHtml, '');
      assert.equal(plainSpec.statePairs.length, 8);
      assert.deepEqual(plainSpec.data, []);
      // A style without a components page draws its own states beside the template.
      writeFileSync(join(user, 'style.states.html'), '<div class="sx"></div>');
      cli('specimen', join(user, 'style.md'), '--out', plain);
      const statesSpec = JSON.parse(/<script type="application\/json" id="spec">([\s\S]*?)<\/script>/.exec(readFileSync(plain, 'utf8'))[1]);
      assert.match(statesSpec.statesHtml, /class="sx"/);
      assert.equal(statesSpec.componentsHtml, '');
      // A style with its own components specimen shows that in place of the generic shapes and folds the state drawing in.
      writeFileSync(join(user, 'style.components.html'), '<div data-component="按钮"><button>批量确认</button></div>');
      cli('specimen', join(user, 'style.md'), '--out', plain);
      const drawnSpec = JSON.parse(/<script type="application\/json" id="spec">([\s\S]*?)<\/script>/.exec(readFileSync(plain, 'utf8'))[1]);
      assert.match(drawnSpec.componentsHtml, /data-component="按钮"/);
      assert.equal(drawnSpec.statesHtml, '');
      // The same goes for a cover beside a user's own style.
      writeFileSync(join(user, 'style.cover.html'), '<div class="cx"></div>');
      cli('specimen', join(user, 'style.md'), '--out', plain);
      const coveredSpec = JSON.parse(/<script type="application\/json" id="spec">([\s\S]*?)<\/script>/.exec(readFileSync(plain, 'utf8'))[1]);
      assert.match(coveredSpec.coverHtml, /class="cx"/);
      assert.equal(drawnSpec.baseline, false);
    } finally {
      rmSync(user, { recursive: true, force: true });
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('invalid targets return useful nonzero results without tracebacks', () => {
  for (const args of [['show', 'missing-id'], ['resolve', 'missing', '--scene', 'web'], ['resolve', 'neo-swiss', '--scene', 'print']]) {
    const result = run(...args);
    assert.equal(result.status, 2, args.join(' '));
    assert.ok(result.stderr.trim());
    assert.ok(!result.stderr.includes('Traceback'));
  }
});

test('every production workflow shares one skeleton and indexes its own production examples', () => {
  const workflows = ['web-design', 'graphic-design', 'slides-design', 'diagram-design', 'data-figure', 'article-illustration'];
  for (const name of workflows) {
    const dir = join(plugin, 'skills', name);
    const skill = readFileSync(join(dir, 'SKILL.md'), 'utf8');
    const headings = [...skill.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    assert.equal(headings[0], '范围', `${name}: the first section names what belongs here`);
    assert.match(headings[1], / → /, `${name}: the second section is the workflow chain`);
    assert.equal(headings.at(-1), '交付', `${name}: the last section is the delivery`);
    assert.equal(skill.trim().split('\n').at(-1), '完整的判断过程见[制作示例](references/examples.md)。', name);
    // The index links each example; every example is a file of its own that opens with the request.
    const index = readFileSync(join(dir, 'references/examples.md'), 'utf8');
    const linked = [...index.matchAll(/\]\((examples\/[^)#]+\.md)\)/g)].map((m) => m[1]);
    assert.ok(linked.length > 0, `${name}: the index links at least one production example`);
    for (const file of linked) {
      const text = readFileSync(join(dir, 'references', file), 'utf8');
      assert.equal(/^## (.+)$/m.exec(text)[1], '请求', `${name}/${file} opens with the request`);
    }
  }
});

test('bundled skills are discoverable and all local Markdown references are bundled', () => {
  const article = frontmatter(join(plugin, 'skills/article-illustration/SKILL.md'));
  assert.match(article.description, /整篇/);
  assert.match(article.description, /公众号排版/);
  assert.deepEqual(new Set(readdirSync(join(plugin, 'skills'))), new Set(skillNames));
  for (const name of skillNames) {
    const metadata = frontmatter(join(plugin, 'skills', name, 'SKILL.md'));
    assert.equal(metadata.name, name);
    assert.ok(metadata.description.length > 0);
  }
  for (const path of walk(plugin).filter((path) => path.endsWith('.md'))) {
    for (const match of readFileSync(path, 'utf8').matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      const target = match[1].split('#')[0];
      if (!target || /^[a-z]+:/i.test(target)) continue;
      const destination = resolve(dirname(path), decodeURIComponent(target));
      assert.ok(!relative(plugin, destination).startsWith('..'), `${relative(plugin, path)} escapes plugin: ${target}`);
      assert.ok(existsSync(destination), `${relative(plugin, path)} has missing reference: ${target}`);
    }
  }
});

test('generated client indexes list musekit and keep portable metadata clean', () => {
  const declaredPlugins = readdirSync(join(root, 'plugins'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(root, 'plugins', entry.name, 'plugin.json')))
    .map((entry) => JSON.parse(readFileSync(join(root, 'plugins', entry.name, 'plugin.json'), 'utf8')).name)
    .sort();
  assert.ok(declaredPlugins.includes('musekit'));
  for (const path of [
    '.github/plugin/marketplace.json', '.cursor-plugin/marketplace.json',
    '.claude-plugin/marketplace.json', '.agents/plugins/marketplace.json',
    '.grok-plugin/marketplace.json',
  ]) {
    const entries = JSON.parse(readFileSync(join(root, path), 'utf8')).plugins;
    assert.deepEqual(entries.map((entry) => entry.name).sort(), declaredPlugins, path);
    const entry = entries.find((item) => item.name === 'musekit');
    const source = typeof entry.source === 'string' ? entry.source : entry.source.path;
    assert.equal(source, './plugins/musekit', path);
  }
  const portable = JSON.parse(readFileSync(join(plugin, 'plugin.json'), 'utf8'));
  assert.equal(portable.name, 'musekit');
  assert.equal(portable.version, '3.0.0');
  for (const field of ['interface', 'platform', 'category']) assert.ok(!(field in portable));
  // Codex reads its display fields only from here once the block exists.
  const { displayName, shortDescription } = portable.extensions['com.openai'].interface;
  assert.ok(displayName && shortDescription);
});

test('no Musekit source is ignored by Git and shared references are bundled', () => {
  // Clients copy the plugin directory from Git, so an ignored source file would be missing for users.
  const ignored = execFileSync(
    'git',
    ['ls-files', '-z', '--others', '--ignored', '--exclude-standard', '--', plugin],
    { cwd: root, encoding: 'utf8' },
  ).split('\0').filter((path) => path && !/(^|\/)(\.DS_Store$|__pycache__\/)/.test(path));
  assert.deepEqual(ignored, []);
  for (const shared of ['references/style.md', 'references/critique.md', 'references/quantity.md', 'references/carrier.md']) {
    assert.ok(existsSync(join(plugin, shared)));
  }
});

test('how much text a piece holds is chosen by how its carrier is looked at, in every medium', () => {
  const rule = readFileSync(join(plugin, 'references/carrier.md'), 'utf8');
  for (const carrier of ['海报', '首屏', '幻灯片', '后台', '文章页']) assert.match(rule, new RegExp(`^\\| [^|]*${carrier}`, 'm'), carrier);
  for (const file of [
    'references/style.md', 'references/critique.md', 'skills/graphic-design/references/structures.md',
    'skills/web-design/references/structures.md', 'skills/slides-design/references/structures.md',
  ]) assert.match(readFileSync(join(plugin, file), 'utf8'), /\]\((?:\.\.\/)*(?:references\/)?carrier\.md[#)]/, file);
});

test('how a quantity is drawn is chosen by its size and the room it has, in every medium', () => {
  const rule = readFileSync(join(plugin, 'references/quantity.md'), 'utf8');
  for (const file of [
    'references/style.md', 'references/critique.md', 'skills/musepool/references/schema.md',
    ...['data-figure', 'graphic-design', 'slides-design', 'web-design'].map((skill) => `skills/${skill}/references/structures.md`),
  ]) assert.match(readFileSync(join(plugin, file), 'utf8'), /\]\((?:\.\.\/)*(?:references\/)?quantity\.md[#)]/, file);

  // The worked examples add up, and each lands in the tier its row names.
  const rows = rule.slice(rule.indexOf('## 算几个例子')).split('\n').filter((line) => /^\| .+ \|$/.test(line)).slice(2);
  let sums = 0;
  for (const row of rows) {
    const [content, , how] = row.split('|').slice(1).map((cell) => cell.trim());
    const count = Math.max(...(content.match(/\d+(?!\d|%)/g) ?? [0]).map(Number));
    const tier = how.match(/^(小|中|大)/)?.[1];
    if (tier) assert.equal(tier, count <= 12 ? '小' : count <= 60 ? '中' : '大', content);
    const sum = how.match(/((?:\d+ × \d+(?: \+ )?)+) = (\d+)/);
    if (!sum) continue;
    sums += 1;
    const [n, mark, gap] = [count, ...sum[1].split(' + ').slice(0, 2).map((part) => Number(part.split(' × ')[1]))];
    const width = n * mark + (n - 1) * gap + (n > 10 ? Math.floor((n - 1) / 5) * gap : 0);
    assert.equal(Number(sum[2]), width, content);
    assert.equal(sum[1].split(' + ').reduce((all, part) => all + part.split(' × ').reduce((x, y) => x * y, 1), 0), width, content);
  }
  assert.equal(sums, 2);

  // Japanese Ma once said to fill three panels with 612 正 strokes: its forms now carry the tier they serve.
  const slides = cli('resolve', 'japanese-ma', '--scene', 'slides');
  assert.match(slides, /十二以内一件一道短墨线，竖着排成一行：[^\n]*再多就连成一条墨/);
  assert.doesNotMatch(slides, /写满「正」字|一画一件/);
});
