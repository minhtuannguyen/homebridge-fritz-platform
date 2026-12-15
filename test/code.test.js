'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { builtinModules } = require('node:module');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const pkg = require('../package.json');

function listJsFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listJsFiles(full);
    return entry.name.endsWith('.js') ? [full] : [];
  });
}

const files = [path.join(root, 'index.js'), ...listJsFiles(path.join(root, 'src'))];
const rel = (file) => path.relative(root, file);

// Name of the npm package behind a require() request, or null for relative paths and Node built-ins.
function packageName(request) {
  const builtins = new Set(builtinModules.flatMap((name) => [name, `node:${name}`]));
  if (request.startsWith('.') || builtins.has(request) || builtins.has(request.split('/')[0])) return null;
  const parts = request.split('/');
  return request.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

function requiredPackages() {
  const used = new Map();
  for (const file of files) {
    const code = fs.readFileSync(file, 'utf8');
    for (const match of code.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      const name = packageName(match[1]);
      if (name) used.set(name, [...(used.get(name) || []), rel(file)]);
    }
  }
  return used;
}

test('every source file is syntactically valid', () => {
  for (const file of files) {
    const res = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.strictEqual(res.status, 0, `${rel(file)}: ${res.stderr}`);
  }
});

test('every required package is declared in dependencies', () => {
  const declared = new Set(Object.keys(pkg.dependencies || {}));
  const missing = [...requiredPackages()]
    .filter(([name]) => !declared.has(name))
    .map(([name, from]) => `${name} (${from[0]})`);
  assert.deepStrictEqual(missing, []);
});

test('every declared dependency is actually used', () => {
  const used = requiredPackages();
  const unused = Object.keys(pkg.dependencies || {}).filter((name) => !used.has(name));
  assert.deepStrictEqual(unused, []);
});

test('files calling unix() import it from utils/time', () => {
  for (const file of files) {
    const code = fs.readFileSync(file, 'utf8');
    if (path.basename(file) === 'time.js' || !/\bunix\(/.test(code)) continue;
    assert.match(code, /require\('[./]+\/utils\/time'\)/, `${rel(file)} uses unix() without importing it`);
  }
});

test('config.schema.json is valid JSON with a platform alias', () => {
  const schema = JSON.parse(fs.readFileSync(path.join(root, 'config.schema.json'), 'utf8'));
  assert.strictEqual(schema.pluginType, 'platform');
  assert.ok(schema.pluginAlias);
});
