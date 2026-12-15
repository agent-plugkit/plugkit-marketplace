import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import YAML from 'yaml';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const pluginDir = join(root, 'plugins/zshkit');
const scriptPath = join(pluginDir, 'skills/zsh-audit/scripts/zsh-audit.mjs');

function createSandbox(t) {
  const home = mkdtempSync(join(tmpdir(), 'zshkit-test-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const env = { ...process.env, HOME: home };
  delete env.XDG_STATE_HOME;
  delete env.XDG_CONFIG_HOME;
  const run = (...args) =>
    spawnSync(process.execPath, [scriptPath, ...args], {
      env,
      encoding: 'utf8',
    });
  return { home, run };
}

test('zshkit plugin declaration and bundled skill references are complete', () => {
  const manifest = YAML.parse(readFileSync(join(pluginDir, 'plugin.yaml'), 'utf8'));
  assert.equal(manifest.name, 'zshkit');
  const skillNames = manifest.components.skills.map((s) => s.name);
  assert.deepEqual(skillNames, ['zsh-modern-completion', 'zsh-audit']);

  for (const skill of manifest.components.skills) {
    const skillDir = join(pluginDir, skill.path);
    const skillMd = readFileSync(join(skillDir, 'SKILL.md'), 'utf8');
    assert.match(skillMd, new RegExp(`^---\\nname: ${skill.name}\\n`));
    const refMatches = [...skillMd.matchAll(/\]\(((?:references|scripts)\/[^)]+)\)/g)];
    assert.ok(refMatches.length > 0, `${skill.name} should link to its references or scripts`);
    for (const [, relPath] of refMatches) {
      assert.ok(existsSync(join(skillDir, relPath)), `Missing linked asset: ${skill.path}/${relPath}`);
    }
  }

  for (const idxPath of [
    'marketplace.json',
    '.github/plugin/marketplace.json',
    '.cursor-plugin/marketplace.json',
    '.claude-plugin/marketplace.json',
    '.agents/plugins/marketplace.json',
    '.grok-plugin/marketplace.json',
  ]) {
    const entries = JSON.parse(readFileSync(join(root, idxPath), 'utf8')).plugins;
    const entry = entries.find((item) => item.name === 'zshkit');
    assert.ok(entry, `Missing zshkit in ${idxPath}`);
    const source = typeof entry.source === 'string' ? entry.source : entry.source.path;
    assert.equal(source, './plugins/zshkit', idxPath);
  }
  const portable = JSON.parse(readFileSync(join(pluginDir, 'plugin.json'), 'utf8'));
  assert.equal(portable.name, 'zshkit');
  for (const field of ['interface', 'platform', 'category']) assert.ok(!(field in portable));
});

test('scan produces zero errors and zero warnings on a clean refactored zshrc', (t) => {
  const { home, run } = createSandbox(t);
  mkdirSync(join(home, '.config/shell'), { recursive: true, mode: 0o700 });
  mkdirSync(join(home, '.local/bin'), { recursive: true });
  for (const plugin of ['fzf-tab/fzf-tab.plugin.zsh', 'zsh-autosuggestions/zsh-autosuggestions.zsh', 'zsh-syntax-highlighting/zsh-syntax-highlighting.zsh']) {
    mkdirSync(dirname(join(home, '.zsh', plugin)), { recursive: true });
    writeFileSync(join(home, '.zsh', plugin), '# mock\n');
  }

  const secretsPath = join(home, '.config/shell/secrets.zsh');
  const secretValue = 'clean-dummy-value-991';
  writeFileSync(secretsPath, `export DEMO_API_KEY="${secretValue}"\n`, { mode: 0o600 });
  chmodSync(secretsPath, 0o600);

  const zshrc = [
    'setopt EXTENDED_GLOB',
    'typeset -U path PATH fpath FPATH',
    'use-llvm() {',
    '  export LDFLAGS="-L/opt/homebrew/opt/llvm/lib"',
    '  export CPPFLAGS="-I/opt/homebrew/opt/llvm/include"',
    '  path=(/opt/homebrew/opt/llvm/bin $path)',
    '}',
    'export DYNAMIC_TOKEN="$(op read "op://Private/Demo/token")"',
    'export STARSHIP_SESSION_KEY="1234567890"',
    'path=($HOME/.local/bin $path)',
    '[[ -f "$HOME/.config/shell/secrets.zsh" ]] && source "$HOME/.config/shell/secrets.zsh"',
    'autoload -Uz compinit',
    'if [[ -n ${ZDOTDIR:-$HOME}/.zcompdump(#qN.m-1) ]]; then',
    '  compinit -C',
    'else',
    '  compinit',
    'fi',
    'zstyle \':completion:*:descriptions\' format \'[%d]\'',
    'source <(carapace _carapace)',
    'if [[ -f "$HOME/.zsh/fzf-tab/fzf-tab.plugin.zsh" ]]; then',
    '  source "$HOME/.zsh/fzf-tab/fzf-tab.plugin.zsh"',
    'fi',
    '[[ -f "$HOME/.zsh/zsh-autosuggestions/zsh-autosuggestions.zsh" ]] && source "$HOME/.zsh/zsh-autosuggestions/zsh-autosuggestions.zsh"',
    '[[ -f "$HOME/.zsh/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh" ]] && source "$HOME/.zsh/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh"',
    'if [[ ! -f "$HOME/.starship_init.zsh" ]]; then',
    '  starship init zsh > "$HOME/.starship_init.zsh"',
    'fi',
    'source "$HOME/.starship_init.zsh"',
    '',
  ].join('\n');
  writeFileSync(join(home, '.zshrc'), zshrc);

  const res = run('scan', '--format', 'json');
  assert.equal(res.status, 0, res.stderr);
  assert.ok(!res.stdout.includes(secretValue), 'stdout must never leak secret values');
  assert.ok(!res.stderr.includes(secretValue), 'stderr must never leak secret values');
  const data = JSON.parse(res.stdout);
  assert.equal(data.summary.errors, 0, JSON.stringify(data.findings));
  assert.equal(data.summary.warnings, 0, JSON.stringify(data.findings));
  assert.equal(data.summary.info, 0, JSON.stringify(data.findings));
  assert.equal(data.summary.plaintextSecretCount, 0);
  assert.equal(data.secretsFile.mode, '0600');
  assert.equal(data.secretsFile.sourcedInZshrc, true);
  assert.deepEqual(data.secretsFile.varNames, ['DEMO_API_KEY']);
});

test('scan detects zshrc smells, ordering bugs, insecure secrets permissions, and plaintext secrets without echoing values', (t) => {
  const { home, run } = createSandbox(t);
  mkdirSync(join(home, '.config/shell'), { recursive: true });
  const secretsPath = join(home, '.config/shell/secrets.zsh');
  writeFileSync(secretsPath, 'export EXISTING_TOKEN="existing-dummy-val"\n', { mode: 0o644 });
  chmodSync(secretsPath, 0o644);

  const leakedVal1 = 'super-sensitive-dummy-alpha-42';
  const leakedVal2 = 'super-sensitive-dummy-beta-99';

  const dirtyZshrc = [
    'export GO111MODULE=on',
    `export OPENAI_API_KEY="${leakedVal1}"`,
    `export CUSTOM_ACCESS_TOKEN='${leakedVal2}'`,
    'export SENTRY_HOST="https://sentry.example.com"',
    'export LDFLAGS="-L/opt/homebrew/opt/llvm/lib"',
    'export PATH="$HOME/.local/bin:$PATH"',
    '[[ -f "$HOME/.dart-cli-completion/zsh-config.zsh" ]] && . "$HOME/.dart-cli-completion/zsh-config.zsh"',
    'autoload -Uz compinit && compinit',
    'zstyle \':completion:*\' format $\'\\e[2;37mCompleting %d\\e[m\'',
    'source <(carapace _carapace)',
    'source ~/.zsh/fzf-tab/fzf-tab.plugin.zsh',
    '[[ -f "/opt/homebrew/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh" ]] && source "/opt/homebrew/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh"',
    '[[ -f "/opt/homebrew/share/zsh-autosuggestions/zsh-autosuggestions.zsh" ]] && source "/opt/homebrew/share/zsh-autosuggestions/zsh-autosuggestions.zsh"',
    'eval "$(starship init zsh)"',
    'export PATH="$HOME/.tool-a/bin:$PATH"',
    'export PATH="$HOME/.local/bin:$PATH"',
    'autoload -Uz compinit && compinit -C',
    '. "$HOME/.local/bin/env"',
    '',
  ].join('\n');
  writeFileSync(join(home, '.zshrc'), dirtyZshrc);

  const res = run('scan', '--format', 'json');
  assert.equal(res.status, 0, res.stderr);
  assert.ok(!res.stdout.includes(leakedVal1), 'stdout must never contain secret values');
  assert.ok(!res.stdout.includes(leakedVal2), 'stdout must never contain secret values');
  assert.ok(!res.stderr.includes(leakedVal1));
  assert.ok(!res.stderr.includes(leakedVal2));

  const data = JSON.parse(res.stdout);
  const codes = new Set(data.findings.map((f) => f.code));
  for (const expected of [
    'obsolete_setting',
    'global_llvm_pollution',
    'early_completion',
    'fzf_tab_format_conflict',
    'plugin_order_violation',
    'duplicate_compinit',
    'unguarded_source',
    'duplicate_local_bin',
    'path_tail_sprawl',
    'insecure_secrets_permissions',
    'plaintext_secret',
  ]) {
    assert.ok(codes.has(expected), `Expected finding code ${expected}, got: ${[...codes].join(', ')}`);
  }

  const secretVars = data.plaintextSecrets.map((s) => s.varName);
  assert.deepEqual(secretVars, ['OPENAI_API_KEY', 'CUSTOM_ACCESS_TOKEN']);
});

test('extract-secrets supports dry-run, zero-echo migration, 0600 permissions, backups, and conflict preservation', (t) => {
  const { home, run } = createSandbox(t);
  const zshrcPath = join(home, '.zshrc');
  const targetPath = join(home, '.config/shell/secrets.zsh');
  const valA = 'never-print-me-alpha-777';
  const valB = 'never-print-me-beta-888';
  const valExisting = 'keep-existing-secret-555';

  writeFileSync(
    zshrcPath,
    [
      '# Header',
      `export FIRST_API_KEY="${valA}"`,
      'export SAFE_REGION="us-east-1"',
      `export SECOND_TOKEN="${valB}"`,
      'alias ll="ls -alF"',
      '',
    ].join('\n'),
  );

  // 1) Dry-run leaves disk tree and source content completely untouched and never echoes values
  const beforeZshrc = readFileSync(zshrcPath, 'utf8');
  const beforeEntries = readdirSync(home).sort();
  const dry = run('extract-secrets', '--dry-run', '--format', 'json');
  assert.equal(dry.status, 0, dry.stderr);
  assert.ok(!dry.stdout.includes(valA));
  assert.ok(!dry.stdout.includes(valB));
  assert.ok(!dry.stderr.includes(valA));
  assert.ok(!dry.stderr.includes(valB));
  const dryData = JSON.parse(dry.stdout);
  assert.equal(dryData.dryRun, true);
  assert.deepEqual(
    dryData.extracted.map((e) => e.varName),
    ['FIRST_API_KEY', 'SECOND_TOKEN'],
  );
  assert.equal(existsSync(targetPath), false);
  assert.equal(readFileSync(zshrcPath, 'utf8'), beforeZshrc);
  assert.deepEqual(readdirSync(home).sort(), beforeEntries);

  // 2) Real run moves secrets into 0600 secrets.zsh, creates 0600 backup, inserts guarded source hook in-place
  const real = run('extract-secrets', '--format', 'json');
  assert.equal(real.status, 0, real.stderr);
  assert.ok(!real.stdout.includes(valA));
  assert.ok(!real.stdout.includes(valB));
  const realData = JSON.parse(real.stdout);
  assert.equal(realData.targetMode, '0600');
  assert.equal(realData.addedSourceHook, true);
  assert.equal(realData.backups.length, 1);

  const backupAbs = realData.backups[0].replace(/^\$HOME/, home);
  assert.equal(statSync(backupAbs).mode & 0o777, 0o600);
  assert.equal(statSync(targetPath).mode & 0o777, 0o600);

  const updatedZshrc = readFileSync(zshrcPath, 'utf8');
  assert.ok(!updatedZshrc.includes('FIRST_API_KEY'));
  assert.ok(!updatedZshrc.includes('SECOND_TOKEN'));
  assert.ok(updatedZshrc.includes('SAFE_REGION="us-east-1"'));
  assert.ok(
    updatedZshrc.includes(
      '[[ -f "$HOME/.config/shell/secrets.zsh" ]] && source "$HOME/.config/shell/secrets.zsh"',
    ),
  );

  const targetContent = readFileSync(targetPath, 'utf8');
  assert.ok(targetContent.includes(`export FIRST_API_KEY="${valA}"`));
  assert.ok(targetContent.includes(`export SECOND_TOKEN="${valB}"`));

  // 3) Re-running with conflicting var name skips overwriting target and preserves source line
  writeFileSync(zshrcPath, `export FIRST_API_KEY="${valExisting}"\n${updatedZshrc}`);
  const conflict = run('extract-secrets', '--format', 'json');
  assert.equal(conflict.status, 0, conflict.stderr);
  assert.ok(!conflict.stdout.includes(valExisting));
  const conflictData = JSON.parse(conflict.stdout);
  assert.equal(conflictData.extracted.length, 0);
  assert.equal(conflictData.skippedConflicts.length, 1);
  assert.equal(conflictData.skippedConflicts[0].varName, 'FIRST_API_KEY');
  assert.ok(readFileSync(targetPath, 'utf8').includes(`export FIRST_API_KEY="${valA}"`));
  assert.ok(readFileSync(zshrcPath, 'utf8').includes(`export FIRST_API_KEY="${valExisting}"`));
});

test('scan warns when secrets file is tracked or unignored inside a git repo', (t) => {
  const { home, run } = createSandbox(t);
  const configDir = join(home, '.config/shell');
  mkdirSync(configDir, { recursive: true });
  execFileSync('git', ['init', '--quiet', home]);
  writeFileSync(join(home, '.zshrc'), '[[ -f "$HOME/.config/shell/secrets.zsh" ]] && source "$HOME/.config/shell/secrets.zsh"\n');

  const secretsPath = join(configDir, 'secrets.zsh');
  writeFileSync(secretsPath, 'export DEMO_TOKEN="git-check-dummy"\n', { mode: 0o600 });
  chmodSync(secretsPath, 0o600);

  // Unignored inside git repo
  let res = run('scan', '--format', 'json');
  assert.equal(res.status, 0, res.stderr);
  let codes = new Set(JSON.parse(res.stdout).findings.map((f) => f.code));
  assert.ok(codes.has('secrets_git_unignored'));

  // Tracked inside git repo
  execFileSync('git', ['-C', home, 'add', '.config/shell/secrets.zsh']);
  res = run('scan', '--format', 'json');
  codes = new Set(JSON.parse(res.stdout).findings.map((f) => f.code));
  assert.ok(codes.has('secrets_git_tracked'));

  // Untracked and properly ignored
  execFileSync('git', ['-C', home, 'rm', '--cached', '--quiet', '.config/shell/secrets.zsh']);
  writeFileSync(join(home, '.gitignore'), '.config/shell/secrets.zsh\n');
  res = run('scan', '--format', 'json');
  codes = new Set(JSON.parse(res.stdout).findings.map((f) => f.code));
  assert.ok(!codes.has('secrets_git_tracked'));
  assert.ok(!codes.has('secrets_git_unignored'));
});

test('scan detects Oh My Zsh inventory, duplicate compinit, and plugin ordering conflicts without false positives on valid OMZ setups', (t) => {
  const { home, run } = createSandbox(t);
  const omzCustom = join(home, '.oh-my-zsh/custom');
  mkdirSync(omzCustom, { recursive: true });
  writeFileSync(join(omzCustom, 'example.zsh'), '# default OMZ placeholder\n');
  writeFileSync(join(omzCustom, 'aliases.zsh'), 'alias gs="git status"\n');
  mkdirSync(join(home, '.zsh/fzf-tab'), { recursive: true });
  writeFileSync(join(home, '.zsh/fzf-tab/fzf-tab.plugin.zsh'), '# mock\n');

  // 1) Broken OMZ setup: extra compinit + autosuggestions in OMZ plugins=() while fzf-tab is sourced after oh-my-zsh.sh
  writeFileSync(
    join(home, '.zshrc'),
    [
      'export ZSH="$HOME/.oh-my-zsh"',
      'ZSH_THEME="robbyrussell"',
      'plugins=(',
      '  git',
      '  docker # completion plugin',
      '  zsh-autosuggestions',
      ')',
      '[[ -f "$ZSH/oh-my-zsh.sh" ]] && source "$ZSH/oh-my-zsh.sh"',
      'autoload -Uz compinit && compinit -C',
      'source <(carapace _carapace)',
      '[[ -f "$HOME/.zsh/fzf-tab/fzf-tab.plugin.zsh" ]] && source "$HOME/.zsh/fzf-tab/fzf-tab.plugin.zsh"',
      '',
    ].join('\n'),
  );

  let res = run('scan', '--format', 'json');
  assert.equal(res.status, 0, res.stderr);
  let data = JSON.parse(res.stdout);
  assert.equal(data.ohMyZsh.detected, true);
  assert.equal(data.ohMyZsh.theme, 'robbyrussell');
  assert.deepEqual(data.ohMyZsh.plugins, ['git', 'docker', 'zsh-autosuggestions']);
  assert.deepEqual(data.ohMyZsh.customScripts, ['$HOME/.oh-my-zsh/custom/aliases.zsh']);
  let codes = new Set(data.findings.map((f) => f.code));
  assert.ok(codes.has('duplicate_compinit'), `Expected duplicate_compinit, got: ${[...codes].join(', ')}`);
  assert.ok(
    codes.has('omz_plugin_order_conflict'),
    `Expected omz_plugin_order_conflict, got: ${[...codes].join(', ')}`,
  );

  // 2) Valid OMZ compatible setup (mode B1: autosuggestions & highlighting moved after oh-my-zsh.sh and fzf-tab, no extra compinit)
  writeFileSync(
    join(home, '.zshrc'),
    [
      'export ZSH="$HOME/.oh-my-zsh"',
      'ZSH_THEME="robbyrussell"',
      'plugins=(git)',
      '[[ -f "$ZSH/oh-my-zsh.sh" ]] && source "$ZSH/oh-my-zsh.sh"',
      'zstyle \':completion:*:descriptions\' format \'[%d]\'',
      'source <(carapace _carapace)',
      '[[ -f "$HOME/.zsh/fzf-tab/fzf-tab.plugin.zsh" ]] && source "$HOME/.zsh/fzf-tab/fzf-tab.plugin.zsh"',
      '[[ -f "/opt/homebrew/share/zsh-autosuggestions/zsh-autosuggestions.zsh" ]] && source "/opt/homebrew/share/zsh-autosuggestions/zsh-autosuggestions.zsh"',
      '[[ -f "/opt/homebrew/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh" ]] && source "/opt/homebrew/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh"',
      '',
    ].join('\n'),
  );

  res = run('scan', '--format', 'json');
  assert.equal(res.status, 0, res.stderr);
  data = JSON.parse(res.stdout);
  assert.equal(data.ohMyZsh.detected, true);
  assert.equal(data.summary.errors, 0, JSON.stringify(data.findings));
  assert.equal(data.summary.warnings, 0, JSON.stringify(data.findings));

  // 3) Valid OMZ plugins-array setup (fzf-tab before autosuggestions before syntax-highlighting inside plugins=())
  writeFileSync(
    join(home, '.zshrc'),
    [
      'export ZSH="$HOME/.oh-my-zsh"',
      'ZSH_THEME="robbyrussell"',
      'plugins=(git fzf-tab zsh-autosuggestions zsh-syntax-highlighting)',
      '[[ -f "$ZSH/oh-my-zsh.sh" ]] && source "$ZSH/oh-my-zsh.sh"',
      'zstyle \':completion:*:descriptions\' format \'[%d]\'',
      'source <(carapace _carapace)',
      '',
    ].join('\n'),
  );

  res = run('scan', '--format', 'json');
  assert.equal(res.status, 0, res.stderr);
  data = JSON.parse(res.stdout);
  assert.equal(data.summary.errors, 0, JSON.stringify(data.findings));
  assert.equal(data.summary.warnings, 0, JSON.stringify(data.findings));
});

test('scan isolates sensitive lines so theme/path diagnostics never echo secret values in json or text output', (t) => {
  const { home, run } = createSandbox(t);
  const valTheme = 'synthetic-secret-theme-901';
  const valPath = '/tmp/synthetic-secret-path-902';
  writeFileSync(
    join(home, '.zshrc'),
    [
      `ZSH_THEME="simple"; export DEMO_TOKEN="${valTheme}"`,
      `export DEMO_PASSWORD="${valPath}"`,
      '',
    ].join('\n'),
  );

  for (const format of ['json', 'text']) {
    const res = run('scan', '--format', format);
    assert.equal(res.status, 0, res.stderr);
    assert.ok(!res.stdout.includes(valTheme), `${format} stdout leaked valTheme`);
    assert.ok(!res.stdout.includes(valPath), `${format} stdout leaked valPath`);
    assert.ok(!res.stderr.includes(valTheme), `${format} stderr leaked valTheme`);
    assert.ok(!res.stderr.includes(valPath), `${format} stderr leaked valPath`);
    if (format === 'json') {
      const data = JSON.parse(res.stdout);
      assert.equal(data.ohMyZsh.theme, null);
      assert.deepEqual(
        data.plaintextSecrets.map((s) => s.varName),
        ['DEMO_TOKEN', 'DEMO_PASSWORD'],
      );
      assert.ok(!data.findings.some((f) => f.code === 'missing_static_path'));
    }
  }
});

test('CLI rejects missing option values and wrong-subcommand options without modifying files', (t) => {
  const { home, run } = createSandbox(t);
  const zshrcPath = join(home, '.zshrc');
  const initial = 'export DEMO_API_KEY="untouched-dummy-111"\n';
  writeFileSync(zshrcPath, initial);

  for (const args of [
    ['extract-secrets', '--target', '--dry-run'],
    ['extract-secrets', '--exclude', '--dry-run'],
    ['extract-secrets', '--zshrc', zshrcPath],
    ['extract-secrets', '--source', ''],
    ['scan', '--dry-run'],
  ]) {
    const res = run(...args);
    assert.notEqual(res.status, 0, `Expected non-zero for args: ${args.join(' ')}`);
  }
  assert.equal(readFileSync(zshrcPath, 'utf8'), initial);
  assert.equal(existsSync(join(home, '.config/shell/secrets.zsh')), false);
});

test('extract-secrets skips multiline, compound, multi-var, and non-top-level secrets while preserving valid zsh syntax and typeset conflicts', (t) => {
  const { home, run } = createSandbox(t);
  const zshrcPath = join(home, '.zshrc');
  const targetPath = join(home, '.config/shell/secrets.zsh');
  mkdirSync(dirname(targetPath), { recursive: true, mode: 0o700 });
  writeFileSync(
    targetPath,
    [
      'typeset -gx EXISTING_TYPESET_TOKEN="keep-typeset-1"',
      'export SOME_VAR="ok" EXISTING_MULTI_TOKEN="keep-multi-2"',
      '',
    ].join('\n'),
    { mode: 0o600 },
  );

  writeFileSync(
    zshrcPath,
    [
      'echo ok # source "$HOME/.config/shell/secrets.zsh"',
      'export DEMO_PRIVATE_KEY="line1',
      'line2"',
      'export ONE_TOKEN="one-val" TWO_TOKEN="two-val"',
      'if false; then',
      '  export COND_TOKEN="cond-val"',
      'fi',
      'myfn() {',
      '  export FN_TOKEN="fn-val"',
      '}',
      'export EXISTING_TYPESET_TOKEN="overwrite-attempt-1"',
      'export EXISTING_MULTI_TOKEN="overwrite-attempt-2"',
      'export SAFE_API_KEY="safe-val-333"',
      '',
    ].join('\n'),
  );

  const res = run('extract-secrets', '--exclude', 'TWO_TOKEN', '--format', 'json');
  assert.equal(res.status, 0, res.stderr);
  const data = JSON.parse(res.stdout);
  assert.deepEqual(
    data.extracted.map((e) => e.varName),
    ['SAFE_API_KEY'],
  );
  assert.deepEqual(
    data.skippedConflicts.map((s) => s.varName).sort(),
    ['EXISTING_MULTI_TOKEN', 'EXISTING_TYPESET_TOKEN'],
  );
  const unsafeByVar = Object.fromEntries(data.skippedUnsafe.map((u) => [u.varName, u.reason]));
  assert.equal(unsafeByVar.DEMO_PRIVATE_KEY, 'multiline_or_unclosed');
  assert.equal(unsafeByVar.ONE_TOKEN, 'shares_line_with_excluded_var');
  assert.equal(unsafeByVar.COND_TOKEN, 'non_top_level_scope');
  assert.equal(unsafeByVar.FN_TOKEN, 'non_top_level_scope');
  assert.equal(data.addedSourceHook, true, 'commented source must not count as an active hook');

  // Verify both files remain syntactically valid zsh
  for (const file of [zshrcPath, targetPath]) {
    const check = spawnSync('zsh', ['-n', file], { encoding: 'utf8' });
    assert.equal(check.status, 0, `zsh -n failed for ${file}: ${check.stderr}`);
  }
  const targetBody = readFileSync(targetPath, 'utf8');
  assert.ok(targetBody.includes('keep-typeset-1'));
  assert.ok(targetBody.includes('keep-multi-2'));
  assert.ok(!targetBody.includes('overwrite-attempt-1'));
  assert.ok(!targetBody.includes('overwrite-attempt-2'));
  assert.ok(targetBody.includes('SAFE_API_KEY="safe-val-333"'));
});

test('extract-secrets preserves symlinks, rejects CRLF writes, prevents duplicate hooks on special paths, and creates unique 0600 backups', (t) => {
  const { home, run } = createSandbox(t);
  const realDir = join(home, 'dotfiles');
  mkdirSync(realDir, { recursive: true });

  // 1) CRLF source is refused for write (fail-closed)
  const crlfFile = join(home, 'crlf.zshrc');
  writeFileSync(crlfFile, 'export CRLF_TOKEN="crlf-val"\r\n');
  const crlfRes = run('extract-secrets', '--source', crlfFile, '--format', 'json');
  assert.notEqual(crlfRes.status, 0);
  assert.match(crlfRes.stderr, /CRLF/);

  // 2) Symlinked LF source + symlinked wide-permission target with `$` in filename
  const realZshrc = join(realDir, 'zshrc');
  const zshrcLink = join(home, '.zshrc');
  writeFileSync(
    realZshrc,
    'export FIRST_TOKEN="rapid-a"\nexport SECOND_TOKEN="rapid-b"\nalias c="clear"\n',
  );
  symlinkSync(realZshrc, zshrcLink);

  const realTarget = join(realDir, 'secret$archive.zsh');
  const targetDir = join(home, '.config/shell');
  mkdirSync(targetDir, { recursive: true, mode: 0o755 });
  const targetLink = join(targetDir, 'secret$archive.zsh');
  writeFileSync(realTarget, 'export PRE_TOKEN="pre-val"\n', { mode: 0o644 });
  chmodSync(realTarget, 0o644);
  symlinkSync(realTarget, targetLink);

  const r1 = run('extract-secrets', '--target', targetLink, '--include', 'FIRST_TOKEN', '--format', 'json');
  assert.equal(r1.status, 0, r1.stderr);
  const r2 = run('extract-secrets', '--target', targetLink, '--include', 'SECOND_TOKEN', '--format', 'json');
  assert.equal(r2.status, 0, r2.stderr);

  const d1 = JSON.parse(r1.stdout);
  const d2 = JSON.parse(r2.stdout);
  assert.notEqual(d1.backups[0], d2.backups[0], 'rapid backups must not overwrite each other');
  assert.equal(d1.addedSourceHook, true);
  assert.equal(d2.addedSourceHook, false, 'second extraction must recognize existing quoted hook and avoid duplicates');
  assert.equal(lstatSync(zshrcLink).isSymbolicLink(), true, 'source symlink must be preserved');
  assert.equal(lstatSync(targetLink).isSymbolicLink(), true, 'target symlink must be preserved');
  assert.equal(statSync(realTarget).mode & 0o777, 0o600, 'existing wide-permission target must be tightened to 0600');
  assert.equal(statSync(targetDir).mode & 0o777, 0o700, 'dedicated shell secrets dir must be tightened to 0700');

  const updatedSrc = readFileSync(realZshrc, 'utf8');
  const hookMatches = updatedSrc.match(/secret\$archive\.zsh/g) || [];
  assert.equal(hookMatches.length, 2, 'exactly one `[[ -f ... ]] && source ...` line (2 path mentions)');

  // scan recognizes the specially quoted hook as active in .zshrc
  const postScan = run('scan', '--secrets-file', targetLink, '--format', 'json');
  assert.equal(postScan.status, 0, postScan.stderr);
  assert.equal(JSON.parse(postScan.stdout).secretsFile.sourcedInZshrc, true);

  // Real Zsh executes the rewritten file and loads both secrets
  const zshLoad = spawnSync(
    'zsh',
    ['-c', `HOME=${JSON.stringify(home)}; source "$HOME/.zshrc"; printf '%s:%s' "$FIRST_TOKEN" "$SECOND_TOKEN"`],
    { encoding: 'utf8' },
  );
  assert.equal(zshLoad.status, 0, zshLoad.stderr);
  assert.equal(zshLoad.stdout, 'rapid-a:rapid-b');
});

test('symlinked git-tracked target is detected by scan and blocked by extract-secrets; repo backups stay git-ignored', (t) => {
  const { home, run } = createSandbox(t);
  const repoDir = join(home, 'tracked-dotfiles');
  mkdirSync(repoDir, { recursive: true });
  execFileSync('git', ['init', '--quiet', repoDir]);

  const realSecrets = join(repoDir, 'secrets.zsh');
  writeFileSync(realSecrets, 'export OLD_TOKEN="tracked-val"\n', { mode: 0o600 });
  chmodSync(realSecrets, 0o600);
  execFileSync('git', ['-C', repoDir, 'add', 'secrets.zsh']);

  const configDir = join(home, '.config/shell');
  mkdirSync(configDir, { recursive: true, mode: 0o700 });
  const secretsLink = join(configDir, 'secrets.zsh');
  symlinkSync(realSecrets, secretsLink);

  const realZshrc = join(repoDir, '.zshrc');
  writeFileSync(realZshrc, 'export NEW_API_KEY="fresh-val"\n');
  execFileSync('git', ['-C', repoDir, 'add', '.zshrc']);
  symlinkSync(realZshrc, join(home, '.zshrc'));

  // scan resolves symlink and catches tracked target
  const scanRes = run('scan', '--format', 'json');
  assert.equal(scanRes.status, 0, scanRes.stderr);
  const scanCodes = new Set(JSON.parse(scanRes.stdout).findings.map((f) => f.code));
  assert.ok(scanCodes.has('secrets_git_tracked'));

  // extract-secrets refuses writing into a git-tracked target
  const blocked = run('extract-secrets', '--format', 'json');
  assert.notEqual(blocked.status, 0);
  assert.match(blocked.stderr, /Git-tracked/);

  // When extracting from a git-tracked source into an untracked safe target, backups go to private state dir
  const safeTarget = join(home, '.config/shell/private-secrets.zsh');
  const okRes = run('extract-secrets', '--target', safeTarget, '--no-source-line', '--format', 'text');
  assert.equal(okRes.status, 0, okRes.stderr);
  assert.ok(okRes.stdout.includes('backups (0600):'));
  assert.ok(okRes.stdout.includes('.local/state/zshkit/backups/'));
  const gitStatus = execFileSync('git', ['-C', repoDir, 'status', '--porcelain'], { encoding: 'utf8' });
  assert.ok(!gitStatus.includes('.bak.'), `Plaintext backup leaked into git working tree: ${gitStatus}`);
});

test('scan checks zprofile cross-file compinit, same-branch compinit, inline comments, and standalone/mixed plugin order', (t) => {
  const { home, run } = createSandbox(t);
  writeFileSync(
    join(home, '.zprofile'),
    [
      'export LDFLAGS="-L/opt/homebrew/opt/llvm/lib"',
      'source "$SOME_DYNAMIC_ENV"',
      'autoload -Uz compinit && compinit',
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(home, '.zshrc'),
    [
      'if true; then',
      '  compinit -C',
      '  compinit',
      'fi',
      'source <(carapace _carapace) # after compinit',
      '[[ -f "$HOME/.zsh/fzf-tab/fzf-tab.plugin.zsh" ]] && source "$HOME/.zsh/fzf-tab/fzf-tab.plugin.zsh"',
      '',
    ].join('\n'),
  );

  let res = run('scan', '--format', 'json');
  assert.equal(res.status, 0, res.stderr);
  let data = JSON.parse(res.stdout);
  const dupFindings = data.findings.filter((f) => f.code === 'duplicate_compinit');
  // 1 inside zshrc (same branch repeated twice, NOT counting the comment!) + 1 cross-file with zprofile
  assert.equal(dupFindings.length, 2, JSON.stringify(dupFindings));
  assert.deepEqual(dupFindings[0].lines, [2, 3], 'comment `# after compinit` must not be counted');
  assert.ok(data.findings.some((f) => f.code === 'global_llvm_pollution' && f.file === '$HOME/.zprofile'));
  assert.ok(data.findings.some((f) => f.code === 'unguarded_source' && f.file === '$HOME/.zprofile'));

  // Standalone fzf-tab before carapace + mixed OMZ syntax-highlighting before external autosuggestions
  rmSync(join(home, '.zprofile'));
  writeFileSync(
    join(home, '.zshrc'),
    [
      'autoload -Uz compinit && compinit -C',
      '[[ -f "$HOME/.zsh/fzf-tab/fzf-tab.plugin.zsh" ]] && source "$HOME/.zsh/fzf-tab/fzf-tab.plugin.zsh"',
      'source <(carapace _carapace)',
      '',
    ].join('\n'),
  );
  res = run('scan', '--format', 'json');
  data = JSON.parse(res.stdout);
  assert.ok(data.findings.some((f) => f.code === 'plugin_order_violation' && f.line === 2));

  writeFileSync(
    join(home, '.zshrc'),
    [
      'export ZSH="$HOME/.oh-my-zsh"',
      'plugins=(git zsh-syntax-highlighting)',
      '[[ -f "$ZSH/oh-my-zsh.sh" ]] && source "$ZSH/oh-my-zsh.sh"',
      '[[ -f "/opt/homebrew/share/zsh-autosuggestions/zsh-autosuggestions.zsh" ]] && source "/opt/homebrew/share/zsh-autosuggestions/zsh-autosuggestions.zsh"',
      '',
    ].join('\n'),
  );
  res = run('scan', '--format', 'json');
  data = JSON.parse(res.stdout);
  assert.ok(data.findings.some((f) => f.code === 'omz_plugin_order_conflict' && f.line === 4));
});

test('fail-closed regressions: single-line if secret isolation, here-strings, numeric heredocs, multiline arrays, logical continuations, next-line functions, continuation conflicts, conditional hooks, dangling symlinks, index-tracked deleted targets, and zprofile-only hook status', (t) => {
  const { home, run } = createSandbox(t);

  // 1) Single-line conditional secret never echoes value via missing_static_path
  const leakVal = '/tmp/synthetic-singleline-if-secret-889';
  writeFileSync(
    join(home, '.zshrc'),
    `if true; then export DEMO_PASSWORD="${leakVal}"; fi\n`,
  );
  for (const fmt of ['json', 'text']) {
    const res = run('scan', '--format', fmt);
    assert.equal(res.status, 0, res.stderr);
    assert.ok(!res.stdout.includes(leakVal), `${fmt} leaked single-line if secret`);
    if (fmt === 'json') {
      const d = JSON.parse(res.stdout);
      assert.equal(d.summary.plaintextSecretCount, 1);
      assert.ok(!d.findings.some((f) => f.code === 'missing_static_path'));
    }
  }

  // 2) Here-string does not swallow subsequent secrets; numeric heredoc body is ignored;
  //    multiline array, `+=`, logical `&&\n`, next-line `f()\n{`, conditional source hook,
  //    and continuation conflict in target are all handled fail-closed.
  const targetPath = join(home, '.config/shell/secrets.zsh');
  mkdirSync(dirname(targetPath), { recursive: true, mode: 0o700 });
  writeFileSync(
    targetPath,
    'export CONT_FIRST_TOKEN="old-1" \\\n  CONT_SECOND_TOKEN="keep-orig-2"\n',
    { mode: 0o600 },
  );
  writeFileSync(
    join(home, '.zshrc'),
    [
      '[[ -n "$CI" ]] && source "$HOME/.config/shell/secrets.zsh"',
      'read -r v <<< "text"',
      'cat <<123',
      'export HEREDOC_TOKEN="inside-heredoc"',
      '123',
      'DEMO_ARRAY_TOKEN=(',
      '  foo bar',
      ')',
      'export APPEND_TOKEN+="extra"',
      'false &&',
      'export LOGICAL_TOKEN="after-and"',
      'my_nextline_fn()',
      '{',
      '  export NEXTLINE_FN_TOKEN="inside-fn"',
      '}',
      'export CONT_SECOND_TOKEN="would-overwrite"',
      'export AFTER_HERESTRING_TOKEN="extract-me"',
      '',
    ].join('\n'),
  );

  const ext = run('extract-secrets', '--format', 'json');
  assert.equal(ext.status, 0, ext.stderr);
  const extData = JSON.parse(ext.stdout);
  assert.deepEqual(
    extData.extracted.map((e) => e.varName),
    ['AFTER_HERESTRING_TOKEN'],
    JSON.stringify(extData),
  );
  assert.deepEqual(
    extData.skippedConflicts.map((s) => s.varName),
    ['CONT_SECOND_TOKEN'],
  );
  const unsafe = Object.fromEntries(extData.skippedUnsafe.map((u) => [u.varName, u.reason]));
  assert.equal(unsafe.DEMO_ARRAY_TOKEN, 'multiline_or_unclosed');
  assert.equal(unsafe.APPEND_TOKEN, 'compound_or_multi_assignment');
  assert.equal(unsafe.LOGICAL_TOKEN, 'compound_or_multi_assignment');
  assert.equal(unsafe.NEXTLINE_FN_TOKEN, 'non_top_level_scope');
  assert.equal(unsafe.HEREDOC_TOKEN, undefined, 'heredoc body must not be detected as a shell assignment');
  assert.equal(extData.addedSourceHook, true, 'conditional [[ -n "$CI" ]] && source must not suppress unconditional hook');

  for (const file of [join(home, '.zshrc'), targetPath]) {
    const check = spawnSync('zsh', ['-n', file], { encoding: 'utf8' });
    assert.equal(check.status, 0, `zsh -n failed on ${file}: ${check.stderr}`);
  }
  assert.ok(readFileSync(targetPath, 'utf8').includes('keep-orig-2'));

  // 3) Dangling symlink target is preserved and real destination is created at mode 0600
  const danglingReal = join(home, 'private-vault/new-secrets.zsh');
  const danglingLink = join(home, '.config/shell/dangling-secrets.zsh');
  symlinkSync(danglingReal, danglingLink);
  writeFileSync(join(home, '.zshrc'), 'export DANGLING_TOKEN="dangling-ok"\n');
  const dangRes = run('extract-secrets', '--target', danglingLink, '--format', 'json');
  assert.equal(dangRes.status, 0, dangRes.stderr);
  assert.equal(lstatSync(danglingLink).isSymbolicLink(), true, 'dangling symlink must not be replaced by a regular file');
  assert.equal(existsSync(danglingReal), true);
  assert.equal(statSync(danglingReal).mode & 0o777, 0o600);

  // 4) Index-tracked file deleted from working tree is still blocked from writing
  const repoDir = join(home, 'index-repo');
  mkdirSync(repoDir, { recursive: true });
  execFileSync('git', ['init', '--quiet', repoDir]);
  const indexedFile = join(repoDir, 'secrets.zsh');
  writeFileSync(indexedFile, 'export X_TOKEN="v"\n', { mode: 0o600 });
  execFileSync('git', ['-C', repoDir, 'add', 'secrets.zsh']);
  rmSync(indexedFile); // Deleted from working tree, still in Git index
  writeFileSync(join(home, '.zshrc'), 'export Y_TOKEN="v2"\n');
  const blockedIndex = run('extract-secrets', '--target', indexedFile, '--format', 'json');
  assert.notEqual(blockedIndex.status, 0, 'index-tracked deleted target must still be blocked');
  assert.equal(existsSync(indexedFile), false);

  // 5) zprofile-only secrets hook sets sourcedInZprofile=true and sourcedInZshrc=false
  writeFileSync(join(home, '.zshrc'), '# empty\n');
  writeFileSync(
    join(home, '.zprofile'),
    '[[ -f "$HOME/.config/shell/secrets.zsh" ]] && source "$HOME/.config/shell/secrets.zsh"\n',
  );
  const zpScan = run('scan', '--format', 'json');
  assert.equal(zpScan.status, 0, zpScan.stderr);
  const zpData = JSON.parse(zpScan.stdout);
  assert.equal(zpData.secretsFile.sourcedInZshrc, false);
  assert.equal(zpData.secretsFile.sourcedInZprofile, true);
});

test('Plan-A regressions: zero-echo on subshell/array/builtin secrets, arithmetic shift, comment-separated &&, single-line brace inside if, multiline/compound CI source hooks, symlinked-parent relative dangling symlink, symlink loop, corrupted git index, target zsh -n gate, and --lines extraction', (t) => {
  const { home, run } = createSandbox(t);

  // 1) Zero-echo: subshell, multiline array path value, and `builtin export` never leak via missing_static_path
  const p1 = '/tmp/synthetic-subshell-771';
  const p2 = '/tmp/synthetic-array-772';
  const p3 = '/tmp/synthetic-builtin-773';
  writeFileSync(
    join(home, '.zshrc'),
    [
      `(true; export DEMO_PASSWORD="${p1}")`,
      'DEMO_TOKEN=(',
      `  "${p2}"`,
      ')',
      `if true; then builtin export DEMO_SECRET="${p3}"; fi`,
      '',
    ].join('\n'),
  );
  for (const fmt of ['json', 'text']) {
    const res = run('scan', '--format', fmt);
    assert.equal(res.status, 0, res.stderr);
    for (const p of [p1, p2, p3]) {
      assert.ok(!res.stdout.includes(p), `${fmt} stdout leaked ${p}`);
      assert.ok(!res.stderr.includes(p), `${fmt} stderr leaked ${p}`);
    }
    if (fmt === 'json') {
      const d = JSON.parse(res.stdout);
      assert.ok(!d.findings.some((f) => f.code === 'missing_static_path'));
    }
  }

  // 2) Arithmetic `(( 1 << 2 ))` does not trigger heredoc; comment after `false &&` preserves continuation;
  //    `if false; then { :; }` preserves ifDepth; multiline & compound CI `source` hooks do not suppress hook insertion.
  const targetPath = join(home, '.config/shell/secrets.zsh');
  mkdirSync(dirname(targetPath), { recursive: true, mode: 0o700 });
  writeFileSync(
    targetPath,
    '(( mask = 1 << 2 ))\nexport ARITH_CONFLICT_TOKEN="keep-after-arith"\n',
    { mode: 0o600 },
  );
  writeFileSync(
    join(home, '.zshrc'),
    [
      '[[ -n "$CI" ]] &&',
      '  source "$HOME/.config/shell/secrets.zsh"',
      'if [[ -n "$CI" && -f "$HOME/.config/shell/secrets.zsh" ]]; then',
      '  source "$HOME/.config/shell/secrets.zsh"',
      'fi',
      'false &&',
      '# comment between && and assignment',
      'export AFTER_COMMENT_AND_TOKEN="cond-1"',
      'if false; then { :; }',
      'export AFTER_BRACE_IF_TOKEN="cond-2"',
      'fi',
      '(( mask = 1 << 2 ))',
      'export ARITH_CONFLICT_TOKEN="overwrite-attempt"',
      'export CLEAN_EXTRACT_TOKEN="extract-ok"',
      '',
    ].join('\n'),
  );

  const scanCheck = run('scan', '--format', 'json');
  assert.equal(scanCheck.status, 0, scanCheck.stderr);
  assert.equal(
    JSON.parse(scanCheck.stdout).secretsFile.sourcedInZshrc,
    false,
    'conditional CI hooks must not mark secretsFile.sourcedInZshrc=true',
  );

  const ext = run('extract-secrets', '--format', 'json');
  assert.equal(ext.status, 0, ext.stderr);
  const extData = JSON.parse(ext.stdout);
  assert.deepEqual(extData.extracted.map((e) => e.varName), ['CLEAN_EXTRACT_TOKEN']);
  assert.deepEqual(extData.skippedConflicts.map((s) => s.varName), ['ARITH_CONFLICT_TOKEN']);
  const unsafe = Object.fromEntries(extData.skippedUnsafe.map((u) => [u.varName, u.reason]));
  assert.equal(unsafe.AFTER_COMMENT_AND_TOKEN, 'compound_or_multi_assignment');
  assert.equal(unsafe.AFTER_BRACE_IF_TOKEN, 'non_top_level_scope');
  assert.equal(extData.addedSourceHook, true);

  // 3) Explicit --lines selects only the requested line(s)
  writeFileSync(
    join(home, '.zshrc'),
    'export LINE1_TOKEN="v1"\nexport LINE2_TOKEN="v2"\n',
  );
  const lineTarget = join(home, '.config/shell/lines-secrets.zsh');
  const lineRes = run('extract-secrets', '--target', lineTarget, '--lines', '2', '--format', 'json');
  assert.equal(lineRes.status, 0, lineRes.stderr);
  assert.deepEqual(JSON.parse(lineRes.stdout).extracted.map((e) => e.varName), ['LINE2_TOKEN']);
  assert.ok(readFileSync(join(home, '.zshrc'), 'utf8').includes('LINE1_TOKEN'));
  assert.ok(!readFileSync(join(home, '.zshrc'), 'utf8').includes('LINE2_TOKEN'));

  // 4) Relative dangling symlink inside a symlinked parent resolves against the PHYSICAL parent,
  //    and circular symlinks are rejected explicitly without overwriting the symlink.
  const realRoot = join(home, 'real-root');
  const realShellDir = join(realRoot, 'shell');
  mkdirSync(realShellDir, { recursive: true, mode: 0o700 });
  const linkParent = join(home, 'linked-shell');
  symlinkSync(realShellDir, linkParent);
  const relDanglingLink = join(linkParent, 'secrets.zsh');
  symlinkSync('../vault/secrets.zsh', relDanglingLink);

  writeFileSync(join(home, '.zshrc'), 'export REL_LINK_TOKEN="rel-ok"\n');
  const relRes = run('extract-secrets', '--target', relDanglingLink, '--format', 'json');
  assert.equal(relRes.status, 0, relRes.stderr);
  const expectedRealDest = join(realRoot, 'vault/secrets.zsh');
  assert.equal(existsSync(expectedRealDest), true, 'must write to physical parent ../vault/secrets.zsh');
  assert.equal(existsSync(join(home, 'vault/secrets.zsh')), false, 'must NOT write to logical parent');
  assert.equal(lstatSync(relDanglingLink).isSymbolicLink(), true);

  const loopA = join(home, 'loop-a.zsh');
  const loopB = join(home, 'loop-b.zsh');
  symlinkSync(loopB, loopA);
  symlinkSync(loopA, loopB);
  writeFileSync(join(home, '.zshrc'), 'export LOOP_TOKEN="loop-val"\n');
  const loopRes = run('extract-secrets', '--target', loopA, '--format', 'json');
  assert.notEqual(loopRes.status, 0);
  assert.match(loopRes.stderr, /Symlink loop/);
  assert.equal(lstatSync(loopA).isSymbolicLink(), true);

  // 5) Target syntax error blocks commit EVEN WHEN original source has a syntax error
  const brokenTarget = join(home, '.config/shell/broken-target.zsh');
  writeFileSync(brokenTarget, 'if true; then\n', { mode: 0o600 });
  const brokenSrc = join(home, 'broken.zshrc');
  const brokenSrcInit = 'export BROKEN_SRC_TOKEN="stay-safe"\nif true; then\n';
  writeFileSync(brokenSrc, brokenSrcInit);
  const brokenRes = run('extract-secrets', '--source', brokenSrc, '--target', brokenTarget, '--format', 'json');
  assert.notEqual(brokenRes.status, 0);
  assert.match(brokenRes.stderr, /zsh -n/);
  assert.equal(readFileSync(brokenSrc, 'utf8'), brokenSrcInit, 'source must remain untouched when target fails zsh -n');

  // 6) Corrupted Git index blocks extract-secrets instead of treating ls-files exit 128 as untracked
  const corruptRepo = join(home, 'corrupt-repo');
  mkdirSync(corruptRepo, { recursive: true });
  execFileSync('git', ['init', '--quiet', corruptRepo]);
  writeFileSync(join(corruptRepo, '.git/index'), 'NOT_A_VALID_GIT_INDEX');
  const corruptTarget = join(corruptRepo, 'secrets.zsh');
  writeFileSync(join(home, '.zshrc'), 'export CORRUPT_REPO_TOKEN="blocked"\n');
  const corruptRes = run('extract-secrets', '--target', corruptTarget, '--format', 'json');
  assert.notEqual(corruptRes.status, 0, 'corrupted git index must fail closed');
  assert.equal(existsSync(corruptTarget), false);

  // 7) Deep non-symlink directory paths (>17 levels) never false-trigger symlink loop detection,
  //    and non-English locales (zh_CN.UTF-8) still detect non-Git directories cleanly.
  const deepTarget = join(
    home,
    'd1/d2/d3/d4/d5/d6/d7/d8/d9/d10/d11/d12/d13/d14/d15/d16/d17/d18/secrets.zsh',
  );
  writeFileSync(join(home, '.zshrc'), 'export DEEP_LOCALE_TOKEN="deep-ok"\n');
  const zhEnv = { ...process.env, HOME: home, LANG: 'zh_CN.UTF-8', LC_ALL: 'zh_CN.UTF-8', LANGUAGE: 'zh_CN:zh' };
  delete zhEnv.XDG_STATE_HOME;
  delete zhEnv.XDG_CONFIG_HOME;
  const deepZhRes = spawnSync(
    process.execPath,
    [scriptPath, 'extract-secrets', '--target', deepTarget, '--format', 'json'],
    { env: zhEnv, encoding: 'utf8' },
  );
  assert.equal(deepZhRes.status, 0, deepZhRes.stderr);
  assert.equal(existsSync(deepTarget), true);
  assert.equal(statSync(deepTarget).mode & 0o777, 0o600);
});
