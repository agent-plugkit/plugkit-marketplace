#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  closeSync,
  existsSync,
  fchmodSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  renameSync,
  statSync,
  unlinkSync,
  writeSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';

const SECRET_NAME_EXCLUDE = new Set([
  'STARSHIP_SESSION_KEY',
  'KEYTIMEOUT',
  'KEYMAP',
  'SSH_AUTH_SOCK',
  'GPG_TTY',
  'LS_COLORS',
  'HISTFILE',
  'HISTSIZE',
  'SAVEHIST',
  'TERM',
  'COLORTERM',
  'LANG',
  'LC_ALL',
]);

const NON_SECRET_SUFFIX_RE =
  /(?:_URL|_HOST|_REGION|_PROJECT|_MODEL|_DIR|_PATH|_FILE|_ENV|_PORT|_TIMEOUT|_FORMAT|_MODE|_NAME|_USER|_EMAIL|_BASE_URL|_ENDPOINT)$/;

const SECRET_NAME_RE =
  /(?:^|_)(?:API_KEY|APIKEY|ACCESS_KEY|ACCESS_KEY_ID|SECRET_KEY|SECRET_ACCESS_KEY|ACCESS_TOKEN|AUTH_TOKEN|BEARER_TOKEN|REFRESH_TOKEN|PRIVATE_KEY|CLIENT_SECRET|SIGNING_SECRET|WEBHOOK_SECRET|PAT|TOKEN|SECRET|PASSWORD|PASSWD)$/;

const ALLOWED_OPTIONS = {
  scan: new Set(['zshrc', 'zprofile', 'secrets-file', 'format', 'home']),
  'extract-secrets': new Set([
    'source',
    'target',
    'lines',
    'include',
    'exclude',
    'dry-run',
    'no-source-line',
    'format',
    'home',
  ]),
};

function usage() {
  return `Usage:
  node zsh-audit.mjs scan [--zshrc <path>] [--zprofile <path>] [--secrets-file <path>] [--format json|text]
  node zsh-audit.mjs extract-secrets [--source <path>] [--target <path>] [--lines N1,N2] [--include VAR1,VAR2] [--exclude VAR1,VAR2] [--dry-run] [--no-source-line] [--format json|text]

Security contract:
  Never prints secret values to stdout or stderr. Only variable names, file paths, and line numbers are reported.
`;
}

function getHome(opts) {
  return opts.home || process.env.HOME || homedir();
}

function expandHome(p, home) {
  if (!p) return p;
  if (p === '~') return home;
  if (p.startsWith('~/')) return join(home, p.slice(2));
  return p.replace(/^\$\{HOME\}(?=\/|$)/, home).replace(/^\$HOME(?=\/|$)/, home);
}

function toPortablePath(absPath, home) {
  const normalizedHome = resolve(home);
  const normalizedPath = resolve(absPath);
  if (normalizedPath === normalizedHome) return '$HOME';
  if (normalizedPath.startsWith(`${normalizedHome}/`)) {
    return `$HOME/${normalizedPath.slice(normalizedHome.length + 1)}`;
  }
  return normalizedPath;
}

function singleQuoteShell(str) {
  return `'${str.replace(/'/g, "'\\''")}'`;
}

function formatZshPathExpr(absPath, home) {
  const normalizedHome = resolve(home);
  const normalizedPath = resolve(absPath);
  const safeDoubleQuotedRe = /^[A-Za-z0-9._/@:+-]+$/;
  if (normalizedPath === normalizedHome) return '"$HOME"';
  if (normalizedPath.startsWith(`${normalizedHome}/`)) {
    const rel = normalizedPath.slice(normalizedHome.length + 1);
    if (safeDoubleQuotedRe.test(rel)) {
      return `"$HOME/${rel}"`;
    }
    return `"$HOME"/${singleQuoteShell(rel)}`;
  }
  if (safeDoubleQuotedRe.test(normalizedPath)) {
    return `"${normalizedPath}"`;
  }
  return singleQuoteShell(normalizedPath);
}

/**
 * Evaluates a shell path word containing adjacent single/double/unquoted segments
 * (e.g., `"$HOME"/'.config/shell/secret$archive.zsh'`).
 * Returns null if unresolved variables or command substitutions remain.
 */
function resolveShellPathWord(word, home) {
  if (!word || word.startsWith('<(')) return null;
  let out = '';
  let i = 0;
  while (i < word.length) {
    const ch = word[i];
    if (ch === "'") {
      const end = word.indexOf("'", i + 1);
      if (end === -1) return null;
      out += word.slice(i + 1, end);
      i = end + 1;
      continue;
    }
    if (ch === '"') {
      i++;
      while (i < word.length && word[i] !== '"') {
        if (word[i] === '\\' && i + 1 < word.length && /["\\$`]/.test(word[i + 1])) {
          out += word[i + 1];
          i += 2;
          continue;
        }
        if (word[i] === '`') return null;
        if (word[i] === '$') {
          if (word.startsWith('${HOME}', i)) {
            out += home;
            i += 7;
            continue;
          }
          if (word.startsWith('$HOME', i) && !/[A-Za-z0-9_]/.test(word[i + 5] || '')) {
            out += home;
            i += 5;
            continue;
          }
          return null;
        }
        out += word[i++];
      }
      if (i >= word.length || word[i] !== '"') return null;
      i++;
      continue;
    }
    if (ch === '\\' && i + 1 < word.length) {
      out += word[i + 1];
      i += 2;
      continue;
    }
    if (ch === '`') return null;
    if (ch === '~' && out === '' && (i + 1 === word.length || word[i + 1] === '/')) {
      out += home;
      i++;
      continue;
    }
    if (ch === '$') {
      if (word.startsWith('${HOME}', i)) {
        out += home;
        i += 7;
        continue;
      }
      if (word.startsWith('$HOME', i) && !/[A-Za-z0-9_]/.test(word[i + 5] || '')) {
        out += home;
        i += 5;
        continue;
      }
      return null;
    }
    out += ch;
    i++;
  }
  return out || null;
}

function parseArgs(argv) {
  const [command, ...rest] = argv;
  if (!command || command === '-h' || command === '--help') {
    return { command: null, opts: { help: true, format: 'json' } };
  }
  if (!Object.hasOwn(ALLOWED_OPTIONS, command)) {
    throw new Error(`Unknown command: ${command}`);
  }
  const allowed = ALLOWED_OPTIONS[command];
  const opts = { format: 'json', dryRun: false, noSourceLine: false };

  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
      continue;
    }
    if (!arg.startsWith('--')) {
      throw new Error(`Unexpected argument: ${arg}`);
    }
    const eqIdx = arg.indexOf('=');
    const key = eqIdx === -1 ? arg.slice(2) : arg.slice(2, eqIdx);
    if (!allowed.has(key)) {
      throw new Error(`Option --${key} is not valid for command "${command}"`);
    }

    if (key === 'dry-run' || key === 'no-source-line') {
      if (eqIdx !== -1) {
        throw new Error(`Flag --${key} does not take a value`);
      }
      if (key === 'dry-run') opts.dryRun = true;
      if (key === 'no-source-line') opts.noSourceLine = true;
      continue;
    }

    let val;
    if (eqIdx !== -1) {
      val = arg.slice(eqIdx + 1);
    } else {
      const next = rest[i + 1];
      if (next === undefined || next.startsWith('-')) {
        throw new Error(`Missing value for --${key}`);
      }
      val = next;
      i++;
    }
    if (val.trim() === '') {
      throw new Error(`Empty value for --${key}`);
    }

    switch (key) {
      case 'zshrc':
        opts.zshrc = val;
        break;
      case 'zprofile':
        opts.zprofile = val;
        break;
      case 'secrets-file':
        opts.secretsFile = val;
        break;
      case 'source':
        opts.source = val;
        break;
      case 'target':
        opts.target = val;
        break;
      case 'lines': {
        const parsed = val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => {
            if (!/^[1-9][0-9]*$/.test(s)) {
              throw new Error(`Invalid line number for --lines: ${s}`);
            }
            return Number(s);
          });
        if (parsed.length === 0) throw new Error('Empty line list for --lines');
        opts.lines = [...new Set(parsed)];
        break;
      }
      case 'include':
        opts.include = val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (opts.include.length === 0) throw new Error('Empty variable list for --include');
        break;
      case 'exclude':
        opts.exclude = val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (opts.exclude.length === 0) throw new Error('Empty variable list for --exclude');
        break;
      case 'format':
        if (val !== 'json' && val !== 'text') {
          throw new Error(`Unsupported format: ${val}`);
        }
        opts.format = val;
        break;
      case 'home':
        opts.home = val;
        break;
    }
  }
  return { command, opts };
}

// ================= Shell Lexical & Structure Helpers =================

function stripInlineComment(line) {
  let quote = null;
  let escaped = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && quote !== "'") {
      escaped = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i).trimEnd();
    }
  }
  return line;
}

function advanceLineSyntaxState(line, prevState) {
  if (prevState.heredocEnd !== null) {
    const candidate = prevState.heredocStripTabs ? line.replace(/^\t+/, '') : line;
    if (candidate === prevState.heredocEnd) {
      return {
        quote: null,
        parenDepth: 0,
        arithDepth: 0,
        continuation: false,
        logicalContinuation: false,
        heredocEnd: null,
        heredocStripTabs: false,
      };
    }
    return prevState;
  }

  // Blank or pure comment lines preserve pending logical continuations (`false &&\n# comment\n...`)
  if (prevState.quote === null && /^\s*(?:#.*)?$/.test(line)) {
    return {
      ...prevState,
      continuation: false,
    };
  }

  let quote = prevState.quote;
  let parenDepth = prevState.parenDepth || 0;
  let arithDepth = prevState.arithDepth || 0;
  let escaped = false;
  let heredocEnd = null;
  let heredocStripTabs = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && quote !== "'") {
      escaped = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
      break;
    }
    // Track arithmetic expressions `(( ... ))` / `$(( ... ))` so `1 << 2` is never treated as a heredoc
    if (ch === '(' && line[i + 1] === '(') {
      arithDepth++;
      i++;
      continue;
    }
    if (arithDepth > 0) {
      if (ch === ')' && line[i + 1] === ')') {
        arithDepth--;
        i++;
      }
      continue;
    }
    // Skip here-string `<<<` as a full 3-char token and `<<=` shift-assign
    if (ch === '<' && line[i + 1] === '<' && line[i + 2] === '<') {
      i += 2;
      continue;
    }
    if (ch === '<' && line[i + 1] === '<' && line[i + 2] === '=') {
      i += 2;
      continue;
    }
    if (ch === '<' && line[i + 1] === '<') {
      const rest = line.slice(i + 2);
      const m = rest.match(/^(-?)\s*(?:'([^']+)'|"([^"]+)"|\\?([^\s;|&<>()]+))/);
      if (m) {
        heredocStripTabs = m[1] === '-';
        heredocEnd = (m[2] || m[3] || m[4]).replace(/\\(.)/g, '$1');
        i += 1 + m[0].length;
        continue;
      }
    }
    if (ch === '(') {
      parenDepth++;
    } else if (ch === ')' && parenDepth > 0) {
      parenDepth--;
    }
  }

  const codeNoComment = quote === null ? stripInlineComment(line).trimEnd() : '';
  const logicalContinuation =
    quote === null &&
    parenDepth === 0 &&
    arithDepth === 0 &&
    !escaped &&
    /(?:&&|\|\||\|)\s*$/.test(codeNoComment);

  return {
    quote,
    parenDepth,
    arithDepth,
    continuation: escaped,
    logicalContinuation,
    heredocEnd,
    heredocStripTabs,
  };
}

function splitUnquotedWords(str) {
  const words = [];
  let cur = '';
  let quote = null;
  let escaped = false;
  let parenDepth = 0;
  let braceDepth = 0;
  let inBacktick = false;
  let hasCompound = false;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (escaped) {
      cur += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\' && quote !== "'") {
      cur += ch;
      escaped = true;
      continue;
    }
    if (quote) {
      cur += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (inBacktick) {
      cur += ch;
      if (ch === '`') inBacktick = false;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === '`') {
      inBacktick = true;
      cur += ch;
      continue;
    }
    if (ch === '$' && str[i + 1] === '(') {
      parenDepth++;
      cur += '$(';
      i++;
      continue;
    }
    if (ch === '$' && str[i + 1] === '{') {
      braceDepth++;
      cur += '${';
      i++;
      continue;
    }
    if (parenDepth > 0) {
      cur += ch;
      if (ch === '(') parenDepth++;
      else if (ch === ')') parenDepth--;
      continue;
    }
    if (braceDepth > 0) {
      cur += ch;
      if (ch === '{') braceDepth++;
      else if (ch === '}') braceDepth--;
      continue;
    }
    if (ch === '(') {
      // Leading subshell `(` splits as a compound delimiter, whereas `VAR=(...)` stays attached to assignment
      if (cur === '') {
        hasCompound = true;
        words.push('(');
      } else {
        parenDepth++;
        cur += ch;
      }
      continue;
    }
    if (ch === ')') {
      hasCompound = true;
      if (cur) {
        words.push(cur);
        cur = '';
      }
      words.push(')');
      continue;
    }
    if (ch === '#' && (i === 0 || /\s/.test(str[i - 1]))) {
      break;
    }
    if ((ch === '&' && str[i + 1] === '&') || (ch === '|' && str[i + 1] === '|')) {
      hasCompound = true;
      if (cur) {
        words.push(cur);
        cur = '';
      }
      words.push(ch + ch);
      i++;
      continue;
    }
    if (ch === ';' || ch === '|' || ch === '&') {
      hasCompound = true;
      if (cur) {
        words.push(cur);
        cur = '';
      }
      words.push(ch);
      continue;
    }
    if (/\s/.test(ch)) {
      if (cur) {
        words.push(cur);
        cur = '';
      }
      continue;
    }
    cur += ch;
  }
  if (cur) words.push(cur);

  const unclosed = quote !== null || escaped || parenDepth > 0 || braceDepth > 0 || inBacktick;
  return { words, hasCompound, unclosed };
}

function unwrapQuotes(raw) {
  if (
    (raw.startsWith('"') && raw.endsWith('"') && raw.length >= 2) ||
    (raw.startsWith("'") && raw.endsWith("'") && raw.length >= 2)
  ) {
    return { inner: raw.slice(1, -1), quote: raw[0] };
  }
  return { inner: raw, quote: null };
}

function isDynamicOrEmptyValue(rawValue) {
  const cleaned = stripInlineComment(rawValue).trim();
  if (!cleaned) return true;
  const { inner, quote } = unwrapQuotes(cleaned);
  if (!inner) return true;
  if (quote !== "'") {
    if (/^\$(?:\{[A-Za-z_][A-Za-z0-9_]*\}|[A-Za-z_][A-Za-z0-9_]*)$/.test(inner)) {
      return true;
    }
    if (inner.includes('$(') || inner.includes('`')) {
      return true;
    }
  }
  return false;
}

function isHighConfidenceSecretName(varName) {
  if (SECRET_NAME_EXCLUDE.has(varName)) return false;
  if (NON_SECRET_SUFFIX_RE.test(varName)) return false;
  return SECRET_NAME_RE.test(varName);
}

const COMPOUND_TOKENS = new Set([';', '|', '&', '&&', '||', '(', ')']);
const SHELL_CONTROL_PREFIXES = new Set([
  'if',
  'then',
  'elif',
  'else',
  'do',
  'fi',
  'done',
  'builtin',
  'command',
  'noglob',
  'nocorrect',
  '{',
  '}',
]);
const DECL_BUILTINS = new Set(['export', 'typeset', 'declare', 'local', 'readonly']);

/**
 * Parses all variable declarations/assignments across all command segments on a physical line,
 * including assignments inside `(true; export ...)`, `if ...; then builtin export ...; fi`, etc.
 */
function parseLineDeclarations(line) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) {
    return { declarations: [], isSingleStandalone: false, hasCompound: false, unclosed: false };
  }

  const { words, hasCompound, unclosed } = splitUnquotedWords(trimmed);
  if (words.length === 0) {
    return { declarations: [], isSingleStandalone: false, hasCompound, unclosed };
  }

  const segments = [];
  let curSeg = [];
  for (const w of words) {
    if (COMPOUND_TOKENS.has(w)) {
      if (curSeg.length > 0) segments.push(curSeg);
      curSeg = [];
    } else {
      curSeg.push(w);
    }
  }
  if (curSeg.length > 0) segments.push(curSeg);

  const declarations = [];
  let pureDeclarationSegments = 0;

  for (const seg of segments) {
    let idx = 0;
    let hadControlPrefix = false;
    while (idx < seg.length && SHELL_CONTROL_PREFIXES.has(seg[idx])) {
      hadControlPrefix = true;
      idx++;
    }
    if (idx >= seg.length) continue;

    let isDeclBuiltin = false;
    let builtinName = null;
    if (DECL_BUILTINS.has(seg[idx])) {
      isDeclBuiltin = true;
      builtinName = seg[idx];
      idx++;
      while (idx < seg.length && /^[-+][A-Za-z0-9]+$/.test(seg[idx])) {
        idx++;
      }
      if (seg[idx] === '--') idx++;
    }

    let segHasAssignment = false;
    let segHasNonAssignment = hadControlPrefix;
    for (; idx < seg.length; idx++) {
      const token = seg[idx];
      const eq = token.indexOf('=');
      if (eq > 0) {
        const isAppend = token[eq - 1] === '+';
        const namePart = isAppend ? token.slice(0, eq - 1) : token.slice(0, eq);
        const rawValue = token.slice(eq + 1);
        if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(namePart)) {
          declarations.push({
            varName: namePart,
            rawValue,
            hasValue: true,
            isAppend,
            isArrayLiteral: rawValue.startsWith('('),
            builtin: builtinName,
          });
          segHasAssignment = true;
          continue;
        }
      } else if (isDeclBuiltin && /^[A-Za-z_][A-Za-z0-9_]*$/.test(token)) {
        declarations.push({
          varName: token,
          rawValue: '',
          hasValue: false,
          isAppend: false,
          isArrayLiteral: false,
          builtin: builtinName,
        });
        continue;
      }
      segHasNonAssignment = true;
      if (!isDeclBuiltin) break;
    }
    if (segHasAssignment && !segHasNonAssignment) {
      pureDeclarationSegments++;
    }
  }

  const singleDecl = declarations.length === 1 ? declarations[0] : null;
  const isSingleStandalone =
    !hasCompound &&
    !unclosed &&
    segments.length === 1 &&
    pureDeclarationSegments === 1 &&
    singleDecl !== null &&
    singleDecl.hasValue &&
    !singleDecl.isAppend &&
    !singleDecl.isArrayLiteral;

  return { declarations, isSingleStandalone, hasCompound, unclosed };
}

/**
 * Collects all variable names declared/assigned in a target secrets file (fail-closed for conflict protection).
 */
function collectAllDeclaredVarNames(lines) {
  const names = new Set();
  let syntax = {
    quote: null,
    parenDepth: 0,
    arithDepth: 0,
    continuation: false,
    logicalContinuation: false,
    heredocEnd: null,
    heredocStripTabs: false,
  };
  for (const line of lines) {
    const insideOpaqueBody =
      syntax.quote !== null || syntax.heredocEnd !== null || syntax.parenDepth > 0;
    if (!insideOpaqueBody) {
      const { declarations } = parseLineDeclarations(line);
      for (const decl of declarations) {
        names.add(decl.varName);
      }
      const code = stripInlineComment(line);
      const { words } = splitUnquotedWords(code);
      for (const w of words) {
        const eq = w.indexOf('=');
        if (eq > 0) {
          const namePart = w[eq - 1] === '+' ? w.slice(0, eq - 1) : w.slice(0, eq);
          if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(namePart)) {
            names.add(namePart);
          }
        }
      }
    }
    syntax = advanceLineSyntaxState(line, syntax);
  }
  return names;
}

/**
 * Parses a source/dot statement, distinguishing unconditional or purely same-target
 * file-existence guarded hooks from conditional hooks (`[[ -n "$CI" ]] && source ...`).
 */
function parseSourceStatement(line, home) {
  const code = stripInlineComment(line).trim();
  if (!code) return null;
  const { words } = splitUnquotedWords(code);
  if (words.length === 0) return null;

  const parts = [];
  let cur = [];
  for (const w of words) {
    if (COMPOUND_TOKENS.has(w)) {
      if (cur.length > 0) parts.push({ type: 'cmd', words: cur });
      parts.push({ type: 'op', op: w });
      cur = [];
    } else {
      cur.push(w);
    }
  }
  if (cur.length > 0) parts.push({ type: 'cmd', words: cur });

  for (let idx = 0; idx < parts.length; idx++) {
    const part = parts[idx];
    if (part.type !== 'cmd') continue;
    let wIdx = 0;
    while (wIdx < part.words.length && SHELL_CONTROL_PREFIXES.has(part.words[wIdx])) {
      wIdx++;
    }
    const cmd = part.words[wIdx];
    if (cmd !== 'source' && cmd !== '.') continue;
    const rawTargetWord = part.words[wIdx + 1];
    if (!rawTargetWord || rawTargetWord.startsWith('<(')) continue;

    const resolvedPath = resolveShellPathWord(rawTargetWord, home);
    const displayTarget = resolvedPath ? toPortablePath(resolvedPath, home) : unwrapQuotes(rawTargetWord).inner;

    let isGuarded = false;
    let isUnconditionalOrSelfGuarded = false;
    if (idx === 0 && part.words.length <= wIdx + 2) {
      isUnconditionalOrSelfGuarded = true;
    } else if (
      idx === 2 &&
      parts[1].type === 'op' &&
      parts[1].op === '&&' &&
      parts[0].type === 'cmd'
    ) {
      const g = parsePureFileGuard(parts[0].words, home);
      if (g) {
        isGuarded = true;
        if (
          resolvedPath &&
          g.resolvedPath &&
          resolve(resolvedPath) === resolve(g.resolvedPath)
        ) {
          isUnconditionalOrSelfGuarded = true;
        }
      }
    }

    return {
      rawTargetWord,
      resolvedPath,
      displayTarget,
      isGuarded,
      isUnconditionalOrSelfGuarded,
    };
  }
  return null;
}

/**
 * Matches ONLY a single pure file-existence test with zero extra conditions:
 * `[[ -f <path> ]]`, `[ -f <path> ]`, or `test -f <path>`.
 */
function parsePureFileGuard(words, home) {
  let idx = 0;
  if (words[idx] === 'if') idx++;
  const rest = words.slice(idx);
  const opener = rest[0];
  if (opener === '[[') {
    if (rest.length !== 4 || rest[3] !== ']]') return null;
  } else if (opener === '[') {
    if (rest.length !== 4 || rest[3] !== ']') return null;
  } else if (opener === 'test') {
    if (rest.length !== 3) return null;
  } else {
    return null;
  }
  const flag = rest[1];
  if (!/^-[fresd]$/.test(flag || '')) return null;
  const targetWord = rest[2];
  if (!targetWord) return null;
  return {
    flag,
    rawWord: targetWord,
    resolvedPath: resolveShellPathWord(targetWord, home),
  };
}

function lineHasInlineGuard(line) {
  const code = stripInlineComment(line);
  return (
    /(?:\[\[|\[)\s+-(?:f|r|e|s|d)\s+/.test(code) ||
    /\btest\s+-(?:f|r|e|s|d)\s+/.test(code)
  );
}

function createScopeTracker() {
  return {
    braceDepth: 0,
    pendingFuncBody: false,
    ifDepth: 0,
    ifGuardTargets: [],
    ifBlockSeq: 0,
    ifStack: [],
    loopDepth: 0,
    caseDepth: 0,
    syntax: {
      quote: null,
      parenDepth: 0,
      arithDepth: 0,
      continuation: false,
      logicalContinuation: false,
      heredocEnd: null,
      heredocStripTabs: false,
    },
  };
}

function countBracesOutsideQuotes(code) {
  let quote = null;
  let escaped = false;
  let paramDepth = 0;
  let delta = 0;
  let sawOpen = false;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && quote !== "'") {
      escaped = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === '$' && code[i + 1] === '{') {
      paramDepth++;
      i++;
      continue;
    }
    if (paramDepth > 0) {
      if (ch === '{') paramDepth++;
      else if (ch === '}') paramDepth--;
      continue;
    }
    if (ch === '{' && (i === 0 || /[\s;()]/.test(code[i - 1])) && (i + 1 === code.length || /[\s;#]/.test(code[i + 1]))) {
      delta++;
      sawOpen = true;
    } else if (ch === '}' && (i === 0 || /[\s;]/.test(code[i - 1])) && (i + 1 === code.length || /[\s;|&)]/.test(code[i + 1]))) {
      delta--;
    }
  }
  return { delta, sawOpen };
}

function stepScopePre(tracker, rawLine, home) {
  const prevInOpaqueMultiline =
    tracker.syntax.quote !== null || tracker.syntax.heredocEnd !== null;
  const prevInParenMultiline = tracker.syntax.parenDepth > 0;
  const prevContinuedCommand =
    tracker.syntax.continuation || tracker.syntax.logicalContinuation;
  const nextSyntax = advanceLineSyntaxState(rawLine, tracker.syntax);

  if (prevInOpaqueMultiline) {
    tracker.syntax = nextSyntax;
    return { skipAnalysis: true, isTopLevel: false, inBraceBlock: tracker.braceDepth > 0 };
  }

  const trimmed = rawLine.trim();
  const code = stripInlineComment(trimmed).trim();
  if (!code) {
    tracker.syntax = nextSyntax;
    return { skipAnalysis: true, isTopLevel: false, inBraceBlock: tracker.braceDepth > 0 };
  }

  if (prevInParenMultiline) {
    tracker.syntax = nextSyntax;
    return {
      skipAnalysis: false,
      isTopLevel: false,
      inBraceBlock: tracker.braceDepth > 0,
      inParenMultiline: true,
      prevContinuedCommand: true,
      isContinuationStart: nextSyntax.parenDepth > 0 || nextSyntax.quote !== null,
      code,
    };
  }

  // Track if / elif / else / fi, loops, and case blocks BEFORE brace-block checks
  // so lines like `if false; then { :; }` still record outer `ifDepth`.
  const wasInBraceBlock = tracker.braceDepth > 0;
  const startsIf = !wasInBraceBlock && /^if\b/.test(code);
  const isElifOrElse = !wasInBraceBlock && /^(?:elif\b|else\b)/.test(code);
  const endsFi = !wasInBraceBlock && /\bfi\b\s*(?:$|;)/.test(code);
  if (startsIf && !endsFi) {
    tracker.ifDepth++;
    tracker.ifBlockSeq++;
    tracker.ifStack.push({ blockId: tracker.ifBlockSeq, branch: 0 });
    // Extract condition portion strictly before `; then` or standalone `then`; any extra `&&`/`||` fails parsePureFileGuard
    const condText = code.replace(/;\s*then\b.*$/, '').trim();
    const { words, hasCompound } = splitUnquotedWords(condText);
    const guard = hasCompound ? null : parsePureFileGuard(words, home);
    tracker.ifGuardTargets.push({ depth: tracker.ifDepth, guard });
  } else if (isElifOrElse && tracker.ifStack.length > 0) {
    tracker.ifStack[tracker.ifStack.length - 1].branch++;
    const topGuard = tracker.ifGuardTargets[tracker.ifGuardTargets.length - 1];
    if (topGuard && topGuard.depth === tracker.ifDepth) {
      topGuard.guard = null;
    }
  }

  const startsLoop = !wasInBraceBlock && /^(?:for|while|until|select)\b/.test(code);
  const endsDone = !wasInBraceBlock && /\bdone\b\s*(?:$|;)/.test(code);
  if (startsLoop && !endsDone) tracker.loopDepth++;

  const startsCase = !wasInBraceBlock && /^case\b/.test(code);
  const endsEsac = !wasInBraceBlock && /\besac\b\s*(?:$|;)/.test(code);
  if (startsCase && !endsEsac) tracker.caseDepth++;

  // Track function headers (same-line `{` and next-line `{`) and `{ ... }` blocks
  const isFuncHeader =
    /^[A-Za-z_][A-Za-z0-9_-]*\s*\(\)\s*(?:\{|$)/.test(code) ||
    /^function\s+[A-Za-z_][A-Za-z0-9_-]*(?:\s*\(\))?\s*(?:\{|$)/.test(code);

  const braceInfo = countBracesOutsideQuotes(code);
  const enteredBraceBlock = !wasInBraceBlock && braceInfo.sawOpen;
  tracker.braceDepth = Math.max(0, tracker.braceDepth + braceInfo.delta);

  if (isFuncHeader && !braceInfo.sawOpen) {
    tracker.pendingFuncBody = true;
    tracker.syntax = nextSyntax;
    return {
      skipAnalysis: false,
      isTopLevel: false,
      inBraceBlock: true,
      code,
      startsIf,
      endsFi,
      startsLoop,
      endsDone,
      startsCase,
      endsEsac,
    };
  }
  if (tracker.pendingFuncBody && braceInfo.sawOpen) {
    tracker.pendingFuncBody = false;
  }

  if (wasInBraceBlock || enteredBraceBlock) {
    tracker.syntax = nextSyntax;
    return {
      skipAnalysis: false,
      isTopLevel: false,
      inBraceBlock: true,
      code,
      startsIf,
      endsFi,
      startsLoop,
      endsDone,
      startsCase,
      endsEsac,
    };
  }

  const isTopLevel =
    tracker.braceDepth === 0 &&
    !tracker.pendingFuncBody &&
    !prevContinuedCommand &&
    tracker.ifDepth === 0 &&
    tracker.loopDepth === 0 &&
    tracker.caseDepth === 0 &&
    !startsIf &&
    !startsLoop &&
    !startsCase;

  const isContinuationStart =
    nextSyntax.quote !== null ||
    nextSyntax.parenDepth > 0 ||
    nextSyntax.arithDepth > 0 ||
    nextSyntax.continuation ||
    nextSyntax.logicalContinuation ||
    nextSyntax.heredocEnd !== null;

  tracker.syntax = nextSyntax;
  return {
    skipAnalysis: false,
    isTopLevel,
    inBraceBlock: false,
    prevContinuedCommand,
    isContinuationStart,
    code,
    startsIf,
    endsFi,
    startsLoop,
    endsDone,
    startsCase,
    endsEsac,
  };
}

function stepScopePost(tracker, info) {
  if (info.endsFi && !info.startsIf && tracker.ifDepth > 0) {
    if (
      tracker.ifGuardTargets.length > 0 &&
      tracker.ifGuardTargets[tracker.ifGuardTargets.length - 1].depth === tracker.ifDepth
    ) {
      tracker.ifGuardTargets.pop();
    }
    tracker.ifDepth--;
    tracker.ifStack.pop();
  }
  if (info.endsDone && !info.startsLoop && tracker.loopDepth > 0) {
    tracker.loopDepth--;
  }
  if (info.endsEsac && !info.startsCase && tracker.caseDepth > 0) {
    tracker.caseDepth--;
  }
}

function isIfChainOnlySelfFileGuard(tracker, targetAbs) {
  if (tracker.braceDepth > 0 || tracker.loopDepth > 0 || tracker.caseDepth > 0) return false;
  if (tracker.ifDepth === 0) return true;
  if (tracker.ifGuardTargets.length !== tracker.ifDepth) return false;
  const targetReal = resolveRealTargetSafe(targetAbs);
  return tracker.ifGuardTargets.every(
    (entry) =>
      entry.guard !== null &&
      entry.guard.resolvedPath !== null &&
      (resolve(entry.guard.resolvedPath) === resolve(targetAbs) ||
        resolveRealTargetSafe(entry.guard.resolvedPath) === targetReal),
  );
}

/**
 * Analyzes secret assignments in a file while tracking scope and syntax safety (Fail-Closed).
 * Never stores or emits secret values.
 */
function analyzePlaintextSecrets(lines, filePath, home, options = {}) {
  const includeSet = options.include ? new Set(options.include) : null;
  const excludeSet = options.exclude ? new Set(options.exclude) : new Set();
  const linesSet = options.lines ? new Set(options.lines) : null;
  const tracker = createScopeTracker();
  const hits = [];
  const sensitiveLineNumbers = new Set();

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNo = idx + 1;
    const raw = lines[idx];
    const info = stepScopePre(tracker, raw, home);
    if (info.skipAnalysis) continue;

    const { declarations, isSingleStandalone, hasCompound, unclosed } = parseLineDeclarations(raw);
    const matchedDecls = [];
    for (const decl of declarations) {
      if (!decl.hasValue) continue;
      if (isDynamicOrEmptyValue(decl.rawValue)) continue;
      const highConfidence = isHighConfidenceSecretName(decl.varName);
      if (highConfidence) {
        sensitiveLineNumbers.add(lineNo);
      }
      if (linesSet && !linesSet.has(lineNo)) continue;
      if (includeSet) {
        if (includeSet.has(decl.varName)) {
          sensitiveLineNumbers.add(lineNo);
          matchedDecls.push({ varName: decl.varName, rule: 'explicit-include' });
        }
      } else if (linesSet) {
        sensitiveLineNumbers.add(lineNo);
        matchedDecls.push({ varName: decl.varName, rule: 'explicit-line' });
      } else if (highConfidence) {
        matchedDecls.push({ varName: decl.varName, rule: 'secret-var-name' });
      }
    }

    if (matchedDecls.length > 0) {
      let unsafeReason = null;
      if (info.isContinuationStart || unclosed || declarations.some((d) => d.isArrayLiteral)) {
        unsafeReason = 'multiline_or_unclosed';
      } else if (
        info.prevContinuedCommand ||
        !isSingleStandalone ||
        hasCompound ||
        declarations.length > 1
      ) {
        unsafeReason = 'compound_or_multi_assignment';
      } else if (!info.isTopLevel) {
        unsafeReason = 'non_top_level_scope';
      }

      const anyExcludedOnLine = declarations.some((d) => excludeSet.has(d.varName));

      for (const m of matchedDecls) {
        if (excludeSet.has(m.varName)) continue;
        hits.push({
          file: filePath,
          line: lineNo,
          varName: m.varName,
          rule: m.rule,
          safeToExtract: unsafeReason === null && !anyExcludedOnLine,
          unsafeReason: anyExcludedOnLine ? 'shares_line_with_excluded_var' : unsafeReason,
        });
      }
    }

    stepScopePost(tracker, info);
  }

  return { hits, sensitiveLineNumbers };
}

// ================= Structural File Inspection =================

function inspectZshFile(filePath, lines, home, secretsFileAbs, mode = 'zshrc') {
  const findings = [];
  const { hits: plaintextSecrets, sensitiveLineNumbers } = analyzePlaintextSecrets(
    lines,
    filePath,
    home,
  );
  const tracker = createScopeTracker();

  const compinitSites = [];
  const compinitByIfBlock = new Map();
  const pluginLines = {
    carapace: null,
    fzfTab: null,
    autosuggestions: null,
    syntaxHighlighting: null,
    starship: null,
  };
  let fzfTabAnsiFormatLine = null;
  let localBinAddCount = 0;
  const tailPathSprawlLines = [];
  const missingStaticPaths = [];
  const seenMissingPaths = new Set();
  let secretsSourced = false;
  let inPathArray = false;
  const generatedFiles = new Set();
  const ohMyZsh = {
    detected: false,
    sourceLine: null,
    theme: null,
    plugins: [],
    customScripts: [],
  };
  let zshDir = join(home, '.oh-my-zsh');
  let zshCustomDir = null;
  let inOmzPlugins = false;
  const secretsRealAbs = resolveRealTargetSafe(secretsFileAbs);

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const lineNo = i + 1;
    const info = stepScopePre(tracker, raw, home);
    if (info.skipAnalysis) continue;
    if (info.inBraceBlock) {
      stepScopePost(tracker, info);
      continue;
    }

    const code = info.code;
    const isSensitive = sensitiveLineNumbers.has(lineNo);

    // Track Oh My Zsh metadata strictly on non-sensitive standalone assignments (whitelist charset for theme)
    if (mode === 'zshrc' && !isSensitive) {
      const { declarations, isSingleStandalone } = parseLineDeclarations(raw);
      if (isSingleStandalone && declarations.length === 1) {
        const { varName, rawValue } = declarations[0];
        const unquoted = unwrapQuotes(stripInlineComment(rawValue).trim()).inner;
        if (varName === 'ZSH') {
          const expanded = expandHome(unquoted, home);
          if (isAbsolute(expanded) && !expanded.includes('$')) zshDir = resolve(expanded);
        } else if (varName === 'ZSH_CUSTOM') {
          const expanded = expandHome(
            unquoted
              .replace(/^\$\{ZSH\}(?=\/|$)/, zshDir)
              .replace(/^\$ZSH(?=\/|$)/, zshDir),
            home,
          );
          if (isAbsolute(expanded) && !expanded.includes('$')) zshCustomDir = resolve(expanded);
        } else if (varName === 'ZSH_THEME' && /^[A-Za-z0-9._/@+-]+$/.test(unquoted)) {
          ohMyZsh.theme = unquoted;
        }
      }

      if (inOmzPlugins || /^plugins\+?=\(/.test(code)) {
        let body = code;
        if (/^plugins\+?=\(/.test(body)) {
          body = body.replace(/^plugins\+?=\(/, '');
          inOmzPlugins = true;
        }
        const closeIdx = body.indexOf(')');
        const segment = closeIdx === -1 ? body : body.slice(0, closeIdx);
        for (const tok of segment.split(/\s+/).filter(Boolean)) {
          const cleanTok = tok.replace(/^["']|["']$/g, '');
          if (cleanTok && !ohMyZsh.plugins.includes(cleanTok)) {
            ohMyZsh.plugins.push(cleanTok);
          }
        }
        if (closeIdx !== -1) inOmzPlugins = false;
      }
    }

    // Track files written by shell redirection (only on non-sensitive lines)
    if (!isSensitive) {
      const redirectMatch = code.match(/(?:^|\s)>>?\s*(?:"([^"]+)"|'([^']+)'|([^\s;|&]+))/);
      if (redirectMatch) {
        const target = redirectMatch[1] || redirectMatch[2] || redirectMatch[3];
        if (target) {
          const expanded = expandHome(target, home);
          if (isAbsolute(expanded)) generatedFiles.add(resolve(expanded));
        }
      }
    }

    // Source / dot statement detection (skip sensitive lines and assignment lines)
    const srcStmt = isSensitive ? null : parseSourceStatement(code, home);
    const sourcedTarget = srcStmt ? srcStmt.displayTarget : null;
    const sourcedExpanded = srcStmt ? srcStmt.resolvedPath : null;
    if (
      srcStmt &&
      !info.prevContinuedCommand &&
      sourcedExpanded &&
      isAbsolute(sourcedExpanded) &&
      (resolve(sourcedExpanded) === resolve(secretsFileAbs) ||
        resolveRealTargetSafe(sourcedExpanded) === secretsRealAbs)
    ) {
      const safeScope =
        (info.isTopLevel && srcStmt.isUnconditionalOrSelfGuarded) ||
        (srcStmt.isUnconditionalOrSelfGuarded && isIfChainOnlySelfFileGuard(tracker, secretsFileAbs));
      if (safeScope) {
        secretsSourced = true;
      }
    }

    // Detect Oh My Zsh entrypoint (oh-my-zsh.sh internally runs compinit)
    if (mode === 'zshrc' && sourcedTarget && /(?:^|\/)oh-my-zsh\.sh$/.test(sourcedTarget)) {
      ohMyZsh.detected = true;
      ohMyZsh.sourceLine = lineNo;
      compinitSites.push({ file: filePath, line: lineNo, viaOmz: true });
    }

    // Compinit detection
    const strippedAutoload = code.replace(/\bautoload\s+(?:-[A-Za-z]+\s+)*compinit\b/g, '');
    if (/(?:^|&&|\|\||;|\s)compinit(?:\s|$|;)/.test(strippedAutoload)) {
      if (tracker.ifStack.length > 0) {
        const topFrame = tracker.ifStack[tracker.ifStack.length - 1];
        const seenBranches = compinitByIfBlock.get(topFrame.blockId);
        if (!seenBranches) {
          compinitByIfBlock.set(topFrame.blockId, new Set([topFrame.branch]));
          compinitSites.push({ file: filePath, line: lineNo, viaOmz: false });
        } else if (seenBranches.has(topFrame.branch)) {
          compinitSites.push({ file: filePath, line: lineNo, viaOmz: false });
        } else {
          seenBranches.add(topFrame.branch);
        }
      } else {
        compinitSites.push({ file: filePath, line: lineNo, viaOmz: false });
      }
    }

    // Early completion scripts (zshrc only, before first compinit)
    if (
      mode === 'zshrc' &&
      !isSensitive &&
      compinitSites.length === 0 &&
      /(?:completion|compdef)\b/.test(code) &&
      (Boolean(srcStmt) || /\bcompdef\b/.test(code)) &&
      !/\bfpath\s*=/.test(code) &&
      !/\bautoload\b/.test(code)
    ) {
      findings.push({
        code: 'early_completion',
        severity: 'warning',
        file: filePath,
        line: lineNo,
        message: '补全脚本或 compdef 出现在 compinit 之前，可能因 compdef 尚未定义而静默失效。',
      });
    }

    // Unguarded source / dot commands
    const isGeneratedBefore =
      sourcedExpanded && isAbsolute(sourcedExpanded) && generatedFiles.has(resolve(sourcedExpanded));
    const insideAnyFileGuardIf = tracker.ifGuardTargets.some((g) => g.guard !== null);
    if (
      srcStmt &&
      !isGeneratedBefore &&
      !srcStmt.isGuarded &&
      !lineHasInlineGuard(code) &&
      !insideAnyFileGuardIf
    ) {
      findings.push({
        code: 'unguarded_source',
        severity: 'warning',
        file: filePath,
        line: lineNo,
        target: sourcedTarget,
        message: `直接加载 ${sourcedTarget} 且未做文件存在性守卫（[[ -f ... ]]），文件缺失时会导致终端启动报错。`,
      });
    }

    if (mode === 'zshrc') {
      if (pluginLines.carapace === null && /\bcarapace\s+_carapace\b/.test(code)) {
        pluginLines.carapace = lineNo;
      }
      if (pluginLines.fzfTab === null && /fzf-tab\.plugin\.zsh/.test(code)) {
        pluginLines.fzfTab = lineNo;
      }
      if (pluginLines.autosuggestions === null && /zsh-autosuggestions\.zsh/.test(code)) {
        pluginLines.autosuggestions = lineNo;
      }
      if (
        pluginLines.syntaxHighlighting === null &&
        /(?:zsh-syntax-highlighting\.zsh|fast-syntax-highlighting\.plugin\.zsh)/.test(code)
      ) {
        pluginLines.syntaxHighlighting = lineNo;
      }
      if (
        pluginLines.starship === null &&
        (/\bstarship\s+init\s+zsh\b/.test(code) || /\.starship_init\.zsh/.test(code))
      ) {
        pluginLines.starship = lineNo;
      }

      if (
        /zstyle\s+['"]:completion:\*['"]\s+format\b/.test(code) &&
        /(?:\\e\[|\\033\[|\\x1b\[|%F\{)/.test(code)
      ) {
        fzfTabAnsiFormatLine = lineNo;
      }
    }

    if (
      !isSensitive &&
      (/\bexport\s+(?:LDFLAGS|CPPFLAGS)=.*\/llvm\/(?:lib|include)/.test(code) ||
        /(?:PATH|path)=.*\/opt\/homebrew\/opt\/llvm\/bin/.test(code))
    ) {
      findings.push({
        code: 'global_llvm_pollution',
        severity: 'warning',
        file: filePath,
        line: lineNo,
        message:
          '全局导出 Homebrew LLVM 的 LDFLAGS/CPPFLAGS 或将其 bin 置于全局 PATH，容易干扰系统 Apple Clang / Xcode 构建。建议仅保留 LIBCLANG_PATH 并改为按需函数（如 use-llvm）。',
      });
    }

    if (mode === 'zshrc') {
      if (/^\s*export\s+GO111MODULE=on\b/.test(code)) {
        findings.push({
          code: 'obsolete_setting',
          severity: 'info',
          file: filePath,
          line: lineNo,
          message: 'GO111MODULE=on 自 Go 1.16 起已是默认行为，属于冗余配置。',
        });
      }

      const localBinAbs = join(home, '.local', 'bin');
      const mentionsLocalBin =
        /(?:\$HOME|\$\{HOME\}|~)\/\.local\/bin(?:\b|\/|$)/.test(code) ||
        code.includes(localBinAbs);
      if (/(?:PATH|path)\s*=/.test(code) && mentionsLocalBin) {
        localBinAddCount++;
      } else if (
        inPathArray &&
        (/^(?:\$HOME|\$\{HOME\}|~)\/\.local\/bin$/.test(code) || code === localBinAbs)
      ) {
        localBinAddCount++;
      }

      const anchorLine = pluginLines.starship ?? compinitSites[0]?.line ?? null;
      if (anchorLine !== null && lineNo > anchorLine && /^\s*export\s+PATH=/.test(code)) {
        tailPathSprawlLines.push(lineNo);
      }
    }

    // Missing static path check — STRICTLY scoped to explicit `source`/`.` statements (with no `=` assignments)
    // and explicit `path=(...)` entries. Never blind-scans arbitrary lines or assignment values.
    if (!isSensitive) {
      if (mode === 'zshrc' && (/^path=\($/.test(code) || /^path=\([^)]*$/.test(code))) {
        inPathArray = true;
      }
      const candidateAbsPaths = [];
      if (srcStmt && sourcedExpanded && isAbsolute(sourcedExpanded) && !code.includes('=')) {
        candidateAbsPaths.push(sourcedExpanded);
      }
      if (mode === 'zshrc' && inPathArray) {
        const token = code.replace(/^path=\(/, '').replace(/\)$/, '').trim();
        if (token && !token.includes('=') && !token.startsWith('$path') && !token.startsWith('${')) {
          const resolved = resolveShellPathWord(token, home);
          if (resolved && isAbsolute(resolved)) candidateAbsPaths.push(resolved);
        }
        if (code.endsWith(')')) inPathArray = false;
      }

      for (const absCandidate of candidateAbsPaths) {
        if (absCandidate.includes('*')) continue;
        const resolvedPath = resolve(absCandidate);
        if (generatedFiles.has(resolvedPath)) continue;
        if (!existsSync(resolvedPath) && !seenMissingPaths.has(`${lineNo}:${resolvedPath}`)) {
          seenMissingPaths.add(`${lineNo}:${resolvedPath}`);
          missingStaticPaths.push({
            line: lineNo,
            path: toPortablePath(resolvedPath, home),
          });
        }
      }
    }

    stepScopePost(tracker, info);
  }

  // Post-loop checks (zshrc-specific)
  if (mode === 'zshrc') {
    if (ohMyZsh.detected) {
      const customDir = zshCustomDir || join(zshDir, 'custom');
      if (existsSync(customDir)) {
        try {
          ohMyZsh.customScripts = readdirSync(customDir)
            .filter((name) => name.endsWith('.zsh') && name !== 'example.zsh')
            .sort()
            .map((name) => toPortablePath(join(customDir, name), home));
        } catch {
          ohMyZsh.customScripts = [];
        }
      }
    }

    if (compinitSites.length > 1) {
      const hasOmzCompinit = compinitSites.some((s) => s.viaOmz);
      findings.push({
        code: 'duplicate_compinit',
        severity: 'error',
        file: filePath,
        lines: compinitSites.map((s) => s.line),
        message: `检测到 ${compinitSites.length} 处独立的 compinit 调用（行 ${compinitSites.map((s) => s.line).join(', ')}${hasOmzCompinit ? '，含 oh-my-zsh.sh 内置 compinit' : ''}），重复初始化会拖慢启动并破坏 fzf-tab / carapace 补全注册。`,
      });
    }

    const omzIdxFzfTab = ohMyZsh.detected ? ohMyZsh.plugins.indexOf('fzf-tab') : -1;
    const omzIdxAuto = ohMyZsh.detected ? ohMyZsh.plugins.indexOf('zsh-autosuggestions') : -1;
    const omzIdxHl = ohMyZsh.detected
      ? ohMyZsh.plugins.findIndex(
          (p) => p === 'zsh-syntax-highlighting' || p === 'fast-syntax-highlighting',
        )
      : -1;

    if (ohMyZsh.detected) {
      if (
        omzIdxFzfTab === -1 &&
        pluginLines.fzfTab !== null &&
        pluginLines.fzfTab > ohMyZsh.sourceLine &&
        (omzIdxAuto !== -1 || omzIdxHl !== -1)
      ) {
        findings.push({
          code: 'omz_plugin_order_conflict',
          severity: 'error',
          file: filePath,
          line: pluginLines.fzfTab,
          message:
            'Oh My Zsh plugins=() 中已包含 zsh-autosuggestions 或语法高亮，但 fzf-tab 在 oh-my-zsh.sh 之后加载，违反了 fzf-tab 必须在两者之前的顺序要求。',
        });
      }
      if (
        omzIdxFzfTab !== -1 &&
        ((omzIdxAuto !== -1 && omzIdxFzfTab > omzIdxAuto) ||
          (omzIdxHl !== -1 && omzIdxFzfTab > omzIdxHl))
      ) {
        findings.push({
          code: 'omz_plugin_order_conflict',
          severity: 'error',
          file: filePath,
          line: ohMyZsh.sourceLine,
          message:
            'Oh My Zsh plugins=() 中 fzf-tab 必须排在 zsh-autosuggestions 与语法高亮插件之前。',
        });
      }
      if (omzIdxAuto !== -1 && omzIdxHl !== -1 && omzIdxHl < omzIdxAuto) {
        findings.push({
          code: 'omz_plugin_order_conflict',
          severity: 'error',
          file: filePath,
          line: ohMyZsh.sourceLine,
          message: 'Oh My Zsh plugins=() 中语法高亮插件必须排在 zsh-autosuggestions 之后。',
        });
      }
      if (
        omzIdxHl !== -1 &&
        omzIdxAuto === -1 &&
        pluginLines.autosuggestions !== null &&
        pluginLines.autosuggestions > ohMyZsh.sourceLine
      ) {
        findings.push({
          code: 'omz_plugin_order_conflict',
          severity: 'error',
          file: filePath,
          line: pluginLines.autosuggestions,
          message:
            '语法高亮插件已在 Oh My Zsh plugins=() 中提前加载，但 zsh-autosuggestions 在 oh-my-zsh.sh 之后加载，违反了语法高亮位于最后的顺序要求。',
        });
      }
    }

    const firstCompinit = compinitSites[0]?.line ?? null;
    if (pluginLines.carapace !== null) {
      if (firstCompinit === null) {
        findings.push({
          code: 'plugin_order_violation',
          severity: 'error',
          file: filePath,
          line: pluginLines.carapace,
          message: '已加载 carapace _carapace，但文件中未检测到 compinit 初始化。',
        });
      } else if (pluginLines.carapace < firstCompinit) {
        findings.push({
          code: 'plugin_order_violation',
          severity: 'error',
          file: filePath,
          line: pluginLines.carapace,
          message: 'carapace _carapace 出现在 compinit 之前，compdef 注册会失败。',
        });
      }
    }

    if (pluginLines.fzfTab !== null || omzIdxFzfTab !== -1) {
      if (pluginLines.fzfTab !== null) {
        if (firstCompinit === null) {
          findings.push({
            code: 'plugin_order_violation',
            severity: 'error',
            file: filePath,
            line: pluginLines.fzfTab,
            message: '已加载 fzf-tab，但文件中未检测到 compinit 初始化。',
          });
        } else if (pluginLines.fzfTab < firstCompinit) {
          findings.push({
            code: 'plugin_order_violation',
            severity: 'error',
            file: filePath,
            line: pluginLines.fzfTab,
            message: 'fzf-tab 必须在 compinit 之后加载。',
          });
        }
        if (
          !ohMyZsh.detected &&
          pluginLines.carapace !== null &&
          pluginLines.fzfTab < pluginLines.carapace
        ) {
          findings.push({
            code: 'plugin_order_violation',
            severity: 'error',
            file: filePath,
            line: pluginLines.fzfTab,
            message: '无框架模式下 fzf-tab 应置于 carapace _carapace 之后加载。',
          });
        }
        if (
          pluginLines.autosuggestions !== null &&
          pluginLines.fzfTab > pluginLines.autosuggestions
        ) {
          findings.push({
            code: 'plugin_order_violation',
            severity: 'error',
            file: filePath,
            line: pluginLines.fzfTab,
            message: 'fzf-tab 必须在 zsh-autosuggestions 之前加载。',
          });
        }
        if (
          pluginLines.syntaxHighlighting !== null &&
          pluginLines.fzfTab > pluginLines.syntaxHighlighting
        ) {
          findings.push({
            code: 'plugin_order_violation',
            severity: 'error',
            file: filePath,
            line: pluginLines.fzfTab,
            message: 'fzf-tab 必须在语法高亮插件之前加载。',
          });
        }
      }
      if (fzfTabAnsiFormatLine !== null) {
        findings.push({
          code: 'fzf_tab_format_conflict',
          severity: 'warning',
          file: filePath,
          line: fzfTabAnsiFormatLine,
          message:
            "启用 fzf-tab 时，zstyle ':completion:*' format 中的 ANSI/颜色转义会被忽略且不利于分组显示，建议改为 zstyle ':completion:*:descriptions' format '[%d]'。",
        });
      }
    }

    if (
      pluginLines.autosuggestions !== null &&
      pluginLines.syntaxHighlighting !== null &&
      pluginLines.syntaxHighlighting < pluginLines.autosuggestions
    ) {
      findings.push({
        code: 'plugin_order_violation',
        severity: 'error',
        file: filePath,
        line: pluginLines.syntaxHighlighting,
        message: '语法高亮插件必须位于 zsh-autosuggestions 之后加载。',
      });
    }

    if (localBinAddCount > 1) {
      findings.push({
        code: 'duplicate_local_bin',
        severity: 'info',
        file: filePath,
        count: localBinAddCount,
        message: `$HOME/.local/bin 在 ~/.zshrc 中被重复添加 ${localBinAddCount} 次，建议统一收口到单处 path=(...) 数组。`,
      });
    }

    if (tailPathSprawlLines.length >= 2) {
      findings.push({
        code: 'path_tail_sprawl',
        severity: 'info',
        file: filePath,
        lines: tailPathSprawlLines,
        message: `文件后半段存在 ${tailPathSprawlLines.length} 处零散的 export PATH 追加（行 ${tailPathSprawlLines.join(', ')}），容易导致 PATH 优先级漂移与同名命令冲突。`,
      });
    }
  }

  for (const item of missingStaticPaths) {
    findings.push({
      code: 'missing_static_path',
      severity: 'info',
      file: filePath,
      line: item.line,
      path: item.path,
      message: `引用的静态路径当前不存在：${item.path}`,
    });
  }

  return { findings, pluginLines, compinitSites, secretsSourced, ohMyZsh, plaintextSecrets };
}

// ================= Real-Path, Git & Atomic File Transaction Helpers =================

/**
 * Resolves the physical target path for existing files, dangling symlinks (including
 * relative dangling symlinks inside symlinked parent directories), and non-existent leaf paths.
 * Throws explicitly on symlink loops (ELOOP) so callers never overwrite circular symlinks.
 */
function resolveRealTarget(absPath, symlinkHops = 0) {
  const normalized = resolve(absPath);
  if (symlinkHops > 40) {
    throw new Error(`Symlink loop detected while resolving: ${absPath}`);
  }

  // First resolve the parent directory physically so relative readlink targets use the real parent.
  // Parent ascent strictly shortens the path and must NOT consume symlink hop budget.
  const parent = dirname(normalized);
  const name = basename(normalized);
  let physicalPath = normalized;
  if (parent !== normalized) {
    const physicalParent = resolveRealTarget(parent, symlinkHops);
    physicalPath = join(physicalParent, name);
  }

  try {
    const lst = lstatSync(physicalPath);
    if (lst.isSymbolicLink()) {
      const linkTarget = readlinkSync(physicalPath);
      const next = isAbsolute(linkTarget)
        ? linkTarget
        : resolve(dirname(physicalPath), linkTarget);
      return resolveRealTarget(next, symlinkHops + 1);
    }
    return realpathSync(physicalPath);
  } catch (err) {
    if (err && err.code === 'ELOOP') {
      throw new Error(`Symlink loop detected while resolving: ${absPath}`);
    }
    if (err && err.code === 'ENOENT') {
      return physicalPath;
    }
    throw err;
  }
}

function resolveRealTargetSafe(absPath) {
  try {
    return resolveRealTarget(absPath);
  } catch {
    return resolve(absPath);
  }
}

function findNearestExistingDir(filePath) {
  let cur = dirname(filePath);
  while (cur !== dirname(cur) && !existsSync(cur)) {
    cur = dirname(cur);
  }
  return existsSync(cur) ? cur : null;
}

function inspectGitTracking(filePath) {
  let realTarget;
  try {
    realTarget = resolveRealTarget(filePath);
  } catch {
    return { inGitRepo: false, tracked: false, ignored: false, checkFailed: true };
  }
  const checkDir = findNearestExistingDir(realTarget);
  if (!checkDir) {
    return { inGitRepo: false, tracked: false, ignored: false, checkFailed: false };
  }

  // Force C locale so gettext-localized `git` stderr never breaks "not a git repository" detection
  const gitEnv = { ...process.env, LC_ALL: 'C', LANG: 'C' };
  delete gitEnv.LANGUAGE;

  const rev = spawnSync('git', ['-C', checkDir, 'rev-parse', '--is-inside-work-tree'], {
    encoding: 'utf8',
    env: gitEnv,
  });
  if (rev.error) {
    return { inGitRepo: false, tracked: false, ignored: false, checkFailed: true };
  }
  if (rev.status !== 0) {
    const notRepo = rev.status === 128 && /not a git repository/i.test(rev.stderr || '');
    return {
      inGitRepo: false,
      tracked: false,
      ignored: false,
      checkFailed: !notRepo,
    };
  }

  // `git ls-files --error-unmatch` exits 0 if tracked, 1 if untracked, 128 on corrupted index/fatal error
  const ls = spawnSync('git', ['-C', checkDir, 'ls-files', '--error-unmatch', '--', realTarget], {
    encoding: 'utf8',
    env: gitEnv,
  });
  if (ls.error || (ls.status !== 0 && ls.status !== 1)) {
    return { inGitRepo: true, tracked: false, ignored: false, checkFailed: true };
  }
  const tracked = ls.status === 0 && (ls.stdout || '').trim().length > 0;

  // `git check-ignore -q` exits 0 if ignored, 1 if not ignored, 128 on fatal error
  const ign = spawnSync('git', ['-C', checkDir, 'check-ignore', '-q', '--', realTarget], {
    encoding: 'utf8',
    env: gitEnv,
  });
  if (ign.error || (ign.status !== 0 && ign.status !== 1)) {
    return { inGitRepo: true, tracked, ignored: false, checkFailed: true };
  }
  const ignored = ign.status === 0;
  return { inGitRepo: true, tracked, ignored, checkFailed: false };
}

function inspectSecretsFile(secretsFileAbs, sourcedInZshrc, sourcedInZprofile, home) {
  const realTarget = resolveRealTargetSafe(secretsFileAbs);
  const info = {
    path: toPortablePath(secretsFileAbs, home),
    exists: existsSync(realTarget),
    mode: null,
    insecurePermissions: false,
    sourcedInZshrc,
    sourcedInZprofile,
    varNames: [],
    git: inspectGitTracking(secretsFileAbs),
  };
  if (!info.exists) return info;

  const st = statSync(realTarget);
  const perm = st.mode & 0o777;
  info.mode = `0${perm.toString(8).padStart(3, '0')}`;
  info.insecurePermissions = (perm & 0o077) !== 0;

  const lines = readFileSync(realTarget, 'utf8').split(/\r?\n/);
  info.varNames = [...collectAllDeclaredVarNames(lines)];
  return info;
}

function formatTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join('');
}

function writeExclusiveFile(filePath, content, mode) {
  const buf = Buffer.from(content, 'utf8');
  const fd = openSync(filePath, 'wx', mode);
  let committed = false;
  try {
    fchmodSync(fd, mode);
    let offset = 0;
    while (offset < buf.length) {
      const written = writeSync(fd, buf, offset, buf.length - offset);
      if (written <= 0) {
        throw new Error(`Short write while writing ${filePath}`);
      }
      offset += written;
    }
    fsyncSync(fd);
    committed = true;
  } finally {
    closeSync(fd);
    if (!committed) {
      try {
        unlinkSync(filePath);
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}

function createUniqueExclusiveBackup(sourceRealPath, content, home, ts) {
  const srcGit = inspectGitTracking(sourceRealPath);
  let baseDir = dirname(sourceRealPath);
  const baseName = `${basename(sourceRealPath)}.bak.${ts}`;
  if (srcGit.inGitRepo || srcGit.checkFailed) {
    const probeBackup = join(baseDir, baseName);
    const probeGit = inspectGitTracking(probeBackup);
    if (srcGit.checkFailed || !probeGit.ignored) {
      const stateBase = process.env.XDG_STATE_HOME || join(home, '.local/state');
      baseDir = join(stateBase, 'zshkit', 'backups');
      mkdirSync(baseDir, { recursive: true, mode: 0o700 });
      try {
        chmodSync(baseDir, 0o700);
      } catch {
        // Ignore if not owner
      }
      const ignoreFile = join(baseDir, '.gitignore');
      if (!existsSync(ignoreFile)) {
        try {
          writeExclusiveFile(ignoreFile, '*\n', 0o600);
        } catch {
          // Ignore concurrent creation
        }
      }
    }
  }

  for (let seq = 0; seq < 1000; seq++) {
    const suffix = seq === 0 ? '' : `-${seq}`;
    const candidate = join(baseDir, `${baseName}${suffix}`);
    try {
      writeExclusiveFile(candidate, content, 0o600);
      return candidate;
    } catch (err) {
      if (err && err.code === 'EEXIST') continue;
      throw err;
    }
  }
  throw new Error(`Could not allocate a unique backup path for ${sourceRealPath}`);
}

function createStagingFile(realTargetPath, content, mode) {
  const dir = dirname(realTargetPath);
  const name = basename(realTargetPath);
  for (let attempt = 0; attempt < 100; attempt++) {
    const candidate = join(dir, `.${name}.zshkit-tmp.${process.pid}.${Date.now()}.${attempt}`);
    try {
      writeExclusiveFile(candidate, content, mode);
      return candidate;
    } catch (err) {
      if (err && err.code === 'EEXIST') continue;
      throw err;
    }
  }
  throw new Error(`Could not create staging file in ${dir}`);
}

function checkZshSyntax(filePath) {
  const res = spawnSync('zsh', ['-n', filePath], { encoding: 'utf8' });
  if (res.error) {
    return { available: false, ok: false };
  }
  return { available: true, ok: res.status === 0 };
}

function ensurePrivateSecretsDir(targetPath, targetRealPath, home) {
  const normalizedHome = resolveRealTargetSafe(home);
  for (const candidateDir of new Set([dirname(targetRealPath), dirname(targetPath)])) {
    const existed = existsSync(candidateDir);
    mkdirSync(candidateDir, { recursive: true, mode: 0o700 });
    const normalizedDir = resolveRealTargetSafe(candidateDir);
    if (normalizedDir !== normalizedHome) {
      const st = statSync(normalizedDir);
      if (!existed || (st.mode & 0o077) !== 0) {
        const dirName = basename(normalizedDir);
        if (dirName === 'shell' || dirName === 'secrets' || !existed) {
          chmodSync(normalizedDir, 0o700);
        }
      }
    }
  }
}

// ================= CLI Subcommands =================

function runScan(opts) {
  const home = getHome(opts);
  const zshrcPath = resolve(expandHome(opts.zshrc || join(home, '.zshrc'), home));
  const zprofilePath = resolve(expandHome(opts.zprofile || join(home, '.zprofile'), home));
  const secretsPath = resolve(
    expandHome(opts.secretsFile || join(home, '.config/shell/secrets.zsh'), home),
  );

  const findings = [];
  const plaintextSecrets = [];
  let sourcedInZshrc = false;
  let sourcedInZprofile = false;
  let pluginLines = null;
  let zshrcCompinitSites = [];
  let zprofileCompinitSites = [];
  let ohMyZsh = {
    detected: false,
    sourceLine: null,
    theme: null,
    plugins: [],
    customScripts: [],
  };

  if (existsSync(zshrcPath)) {
    const zshrcLines = readFileSync(zshrcPath, 'utf8').split(/\r?\n/);
    const res = inspectZshFile(
      toPortablePath(zshrcPath, home),
      zshrcLines,
      home,
      secretsPath,
      'zshrc',
    );
    findings.push(...res.findings);
    sourcedInZshrc = res.secretsSourced;
    pluginLines = res.pluginLines;
    ohMyZsh = res.ohMyZsh;
    zshrcCompinitSites = res.compinitSites;
    plaintextSecrets.push(...res.plaintextSecrets);
  } else {
    findings.push({
      code: 'missing_zshrc',
      severity: 'error',
      file: toPortablePath(zshrcPath, home),
      message: '未找到目标 .zshrc 文件。',
    });
  }

  if (existsSync(zprofilePath)) {
    const zprofileLines = readFileSync(zprofilePath, 'utf8').split(/\r?\n/);
    const res = inspectZshFile(
      toPortablePath(zprofilePath, home),
      zprofileLines,
      home,
      secretsPath,
      'zprofile',
    );
    findings.push(...res.findings);
    zprofileCompinitSites = res.compinitSites;
    plaintextSecrets.push(...res.plaintextSecrets);
    sourcedInZprofile = res.secretsSourced;
  }

  if (zprofileCompinitSites.length > 0 && zshrcCompinitSites.length > 0) {
    findings.push({
      code: 'duplicate_compinit',
      severity: 'error',
      file: toPortablePath(zprofilePath, home),
      lines: [zprofileCompinitSites[0].line, zshrcCompinitSites[0].line],
      message: `检测到 .zprofile（行 ${zprofileCompinitSites[0].line}）与 .zshrc（行 ${zshrcCompinitSites[0].line}）跨文件重复调用 compinit，建议仅在 .zshrc 中初始化一次。`,
    });
  }

  const secretsAudit = inspectSecretsFile(secretsPath, sourcedInZshrc, sourcedInZprofile, home);
  if (secretsAudit.exists && secretsAudit.insecurePermissions) {
    findings.push({
      code: 'insecure_secrets_permissions',
      severity: 'error',
      file: secretsAudit.path,
      mode: secretsAudit.mode,
      message: `密钥文件权限为 ${secretsAudit.mode}（对同组/其他用户可见），应立即执行 chmod 600 收紧。`,
    });
  }
  if (secretsAudit.git.tracked) {
    findings.push({
      code: 'secrets_git_tracked',
      severity: 'error',
      file: secretsAudit.path,
      message: '密钥文件已被 Git 跟踪，存在泄露风险！请立即从 Git 索引移除并加入 .gitignore。',
    });
  } else if (secretsAudit.git.inGitRepo && !secretsAudit.git.ignored) {
    findings.push({
      code: 'secrets_git_unignored',
      severity: 'warning',
      file: secretsAudit.path,
      message: '密钥文件位于 Git 仓库内且未被 .gitignore 忽略，建议移出仓库或添加到 .gitignore。',
    });
  }

  for (const secret of plaintextSecrets) {
    findings.push({
      code: 'plaintext_secret',
      severity: 'error',
      file: secret.file,
      line: secret.line,
      varName: secret.varName,
      message: `检测到疑似明文密钥赋值 ${secret.varName}（第 ${secret.line} 行），建议使用 extract-secrets 零回显抽离至 0600 权限的 secrets.zsh。`,
    });
  }

  const result = {
    summary: {
      errors: findings.filter((f) => f.severity === 'error').length,
      warnings: findings.filter((f) => f.severity === 'warning').length,
      info: findings.filter((f) => f.severity === 'info').length,
      plaintextSecretCount: plaintextSecrets.length,
    },
    pluginLines,
    ohMyZsh,
    secretsFile: secretsAudit,
    plaintextSecrets: plaintextSecrets.map(({ file, line, varName, rule, safeToExtract, unsafeReason }) => ({
      file,
      line,
      varName,
      rule,
      safeToExtract,
      ...(unsafeReason ? { unsafeReason } : {}),
    })),
    findings,
  };

  if (opts.format === 'text') {
    const out = [];
    out.push(
      `Audit summary: ${result.summary.errors} error(s), ${result.summary.warnings} warning(s), ${result.summary.info} info`,
    );
    for (const f of findings) {
      const loc = f.line ? `:${f.line}` : '';
      out.push(`- [${f.severity.toUpperCase()}] (${f.code}) ${f.file}${loc} — ${f.message}`);
    }
    if (ohMyZsh.detected) {
      out.push(
        `Oh My Zsh: detected (line=${ohMyZsh.sourceLine}, theme=${ohMyZsh.theme ?? 'unset'}, plugins=${ohMyZsh.plugins.length}, customScripts=${ohMyZsh.customScripts.length})`,
      );
    }
    if (secretsAudit.exists) {
      out.push(
        `Secrets file: ${secretsAudit.path} (mode=${secretsAudit.mode}, vars=${secretsAudit.varNames.length}, sourcedInZshrc=${secretsAudit.sourcedInZshrc}, sourcedInZprofile=${secretsAudit.sourcedInZprofile})`,
      );
    }
    process.stdout.write(`${out.join('\n')}\n`);
  } else {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  }
}

function findUnconditionalSourceHookLine(lines, targetAbs, home) {
  const targetRealAbs = resolveRealTargetSafe(targetAbs);
  const tracker = createScopeTracker();
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const info = stepScopePre(tracker, raw, home);
    if (info.skipAnalysis) continue;
    if (!info.inBraceBlock && !info.prevContinuedCommand) {
      const srcStmt = parseSourceStatement(info.code, home);
      if (
        srcStmt &&
        srcStmt.resolvedPath &&
        isAbsolute(srcStmt.resolvedPath) &&
        (resolve(srcStmt.resolvedPath) === resolve(targetAbs) ||
          resolveRealTargetSafe(srcStmt.resolvedPath) === targetRealAbs)
      ) {
        const safeScope =
          (info.isTopLevel && srcStmt.isUnconditionalOrSelfGuarded) ||
          (srcStmt.isUnconditionalOrSelfGuarded && isIfChainOnlySelfFileGuard(tracker, targetAbs));
        if (safeScope) {
          return i + 1;
        }
      }
    }
    stepScopePost(tracker, info);
  }
  return null;
}

function runExtractSecrets(opts) {
  const home = getHome(opts);
  const sourcePath = resolve(expandHome(opts.source || join(home, '.zshrc'), home));
  const targetPath = resolve(
    expandHome(opts.target || join(home, '.config/shell/secrets.zsh'), home),
  );

  if (!existsSync(sourcePath)) {
    throw new Error(`Source file not found: ${sourcePath}`);
  }

  // Strictly resolve symlinks (throws on circular symlinks)
  const sourceRealPath = resolveRealTarget(sourcePath);
  const targetRealPath = resolveRealTarget(targetPath);

  if (sourceRealPath === targetRealPath) {
    throw new Error('Source and target files resolve to the same path');
  }

  const targetGit = inspectGitTracking(targetPath);
  if (!opts.dryRun) {
    if (targetGit.tracked) {
      throw new Error(
        `Refusing to write plaintext secrets into a Git-tracked file: ${toPortablePath(targetPath, home)}`,
      );
    }
    if (targetGit.checkFailed) {
      throw new Error(
        `Refusing to write plaintext secrets because Git tracking status could not be verified for: ${toPortablePath(targetPath, home)}`,
      );
    }
  }

  const sourceText = readFileSync(sourceRealPath, 'utf8');
  if (sourceText.includes('\r\n') && !opts.dryRun) {
    throw new Error(
      `Refusing to rewrite CRLF shell file (${toPortablePath(sourcePath, home)}); convert line endings to LF before extracting secrets so Zsh can source the generated hook cleanly`,
    );
  }
  const sourceHadTrailingNewline = sourceText.endsWith('\n');
  const sourceLines = sourceText.split(/\r?\n/);
  if (sourceHadTrailingNewline && sourceLines[sourceLines.length - 1] === '') {
    sourceLines.pop();
  }

  const { hits: candidates } = analyzePlaintextSecrets(
    sourceLines,
    toPortablePath(sourcePath, home),
    home,
    {
      lines: opts.lines,
      include: opts.include,
      exclude: opts.exclude,
    },
  );

  const targetExisted = existsSync(targetRealPath);
  const targetText = targetExisted ? readFileSync(targetRealPath, 'utf8') : '';
  const existingTargetVars = targetExisted
    ? collectAllDeclaredVarNames(targetText.split(/\r?\n/))
    : new Set();

  const extracted = [];
  const extractedLines = [];
  const extractedLineIndices = new Set();
  const skippedConflicts = [];
  const skippedUnsafe = [];

  for (const item of candidates) {
    if (!item.safeToExtract) {
      skippedUnsafe.push({
        line: item.line,
        varName: item.varName,
        reason: item.unsafeReason,
      });
      continue;
    }
    if (existingTargetVars.has(item.varName)) {
      skippedConflicts.push({
        line: item.line,
        varName: item.varName,
        reason: 'already_defined_in_target',
      });
      continue;
    }
    existingTargetVars.add(item.varName);
    extracted.push({ line: item.line, varName: item.varName });
    extractedLines.push(sourceLines[item.line - 1]);
    extractedLineIndices.add(item.line - 1);
  }

  const portableTarget = toPortablePath(targetPath, home);
  const quotedTarget = formatZshPathExpr(targetPath, home);
  const sourceHookLine = `[[ -f ${quotedTarget} ]] && source ${quotedTarget}`;

  const firstExtractedLine = extracted.length > 0 ? extracted[0].line : null;
  const existingHookLine = findUnconditionalSourceHookLine(sourceLines, targetPath, home);
  const hasUsablePriorHook =
    existingHookLine !== null &&
    firstExtractedLine !== null &&
    existingHookLine < firstExtractedLine;

  const willAddSourceHook =
    !opts.noSourceLine && !hasUsablePriorHook && extracted.length > 0;

  const backups = [];
  if (!opts.dryRun && extracted.length > 0) {
    const sourceStat = statSync(sourceRealPath);
    const sourceMode = sourceStat.mode & 0o777;
    const origSourceSyntax = checkZshSyntax(sourceRealPath);
    if (!origSourceSyntax.available) {
      throw new Error('zsh binary not found; refusing to rewrite files without syntax validation');
    }

    ensurePrivateSecretsDir(targetPath, targetRealPath, home);

    const prefix =
      targetText.length === 0
        ? '# Shell secrets (mode 0600 — keep out of version control)\n'
        : targetText.endsWith('\n')
          ? targetText
          : `${targetText}\n`;
    const newTargetText = `${prefix}${extractedLines.join('\n')}\n`;

    const newSourceLines = [];
    let insertedHook = false;
    for (let i = 0; i < sourceLines.length; i++) {
      if (extractedLineIndices.has(i)) {
        if (willAddSourceHook && !insertedHook) {
          newSourceLines.push(sourceHookLine);
          insertedHook = true;
        }
        continue;
      }
      newSourceLines.push(sourceLines[i]);
    }
    const newSourceText =
      newSourceLines.length === 0
        ? ''
        : `${newSourceLines.join('\n')}${sourceHadTrailingNewline ? '\n' : ''}`;

    // Always validate staged target with `zsh -n` unconditionally; validate staged source if original was valid
    const targetTmp = createStagingFile(targetRealPath, newTargetText, 0o600);
    let sourceTmp = null;
    try {
      sourceTmp = createStagingFile(sourceRealPath, newSourceText, sourceMode);
      const tgtCheck = checkZshSyntax(targetTmp);
      if (!tgtCheck.ok) {
        throw new Error(
          'Refusing to commit extraction because staged target secrets file failed `zsh -n` syntax validation',
        );
      }
      if (origSourceSyntax.ok) {
        const srcCheck = checkZshSyntax(sourceTmp);
        if (!srcCheck.ok) {
          throw new Error(
            'Refusing to commit extraction because staged source file failed `zsh -n` syntax validation',
          );
        }
      }

      const ts = formatTimestamp();
      const sourceBackup = createUniqueExclusiveBackup(sourceRealPath, sourceText, home, ts);
      backups.push(toPortablePath(sourceBackup, home));
      if (targetExisted) {
        const targetBackup = createUniqueExclusiveBackup(targetRealPath, targetText, home, ts);
        backups.push(toPortablePath(targetBackup, home));
      }

      renameSync(targetTmp, targetRealPath);
      try {
        renameSync(sourceTmp, sourceRealPath);
        sourceTmp = null;
      } catch (err) {
        try {
          if (targetExisted) {
            const rollbackTmp = createStagingFile(targetRealPath, targetText, 0o600);
            renameSync(rollbackTmp, targetRealPath);
          } else {
            unlinkSync(targetRealPath);
          }
        } catch {
          // Preserve original error
        }
        throw err;
      }
    } catch (err) {
      if (existsSync(targetTmp)) {
        try {
          unlinkSync(targetTmp);
        } catch {
          // Ignore cleanup errors
        }
      }
      if (sourceTmp && existsSync(sourceTmp)) {
        try {
          unlinkSync(sourceTmp);
        } catch {
          // Ignore cleanup errors
        }
      }
      throw err;
    }
  }

  let targetMode = null;
  if (existsSync(targetRealPath)) {
    const perm = statSync(targetRealPath).mode & 0o777;
    targetMode = `0${perm.toString(8).padStart(3, '0')}`;
  }

  const result = {
    dryRun: opts.dryRun,
    source: toPortablePath(sourcePath, home),
    target: portableTarget,
    targetMode,
    targetGitTracked: targetGit.tracked,
    backups,
    extracted,
    skippedConflicts,
    skippedUnsafe,
    addedSourceHook: willAddSourceHook,
  };

  if (opts.format === 'text') {
    const out = [
      `${opts.dryRun ? '[DRY-RUN] ' : ''}extract-secrets: ${extracted.length} extracted, ${skippedConflicts.length} conflict(s), ${skippedUnsafe.length} unsafe skipped`,
    ];
    for (const e of extracted) {
      out.push(`- extracted ${e.varName} (line ${e.line})`);
    }
    for (const s of skippedConflicts) {
      out.push(`- skipped conflict ${s.varName} (line ${s.line}: ${s.reason})`);
    }
    for (const u of skippedUnsafe) {
      out.push(`- skipped unsafe ${u.varName} (line ${u.line}: ${u.reason})`);
    }
    if (willAddSourceHook) {
      out.push(`- source hook: ${sourceHookLine}`);
    }
    if (backups.length > 0) {
      out.push(`- backups (0600): ${backups.join(', ')}`);
    }
    process.stdout.write(`${out.join('\n')}\n`);
  } else {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  }
}

try {
  const { command, opts } = parseArgs(process.argv.slice(2));
  if (!command || opts.help) {
    process.stdout.write(usage());
    process.exit(0);
  }
  if (command === 'scan') {
    runScan(opts);
  } else if (command === 'extract-secrets') {
    runExtractSecrets(opts);
  }
} catch (error) {
  process.stderr.write(`Error: ${error.message}\n`);
  process.exit(1);
}
