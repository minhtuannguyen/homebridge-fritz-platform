'use strict';

// Guards backwards compatibility with existing Homebridge installations.
// Changing any of these names would break existing config.json entries
// ("platform": "FritzPlatform") or orphan cached accessories.

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('platform alias in config.schema.json is still "FritzPlatform"', () => {
  const schema = JSON.parse(read('config.schema.json'));
  assert.strictEqual(schema.pluginAlias, 'FritzPlatform');
  assert.strictEqual(schema.pluginType, 'platform');
});

test('platform.js keeps the original plugin and platform names', () => {
  const code = read('src/platform.js');
  assert.match(code, /const PLUGIN_NAME = 'homebridge-fritz-platform';/);
  assert.match(code, /const PLATFORM_NAME = 'FritzPlatform';/);
});

test('index.js registers the platform with the original names', () => {
  assert.match(read('index.js'), /registerPlatform\('homebridge-fritz-platform', 'FritzPlatform'/);
});
