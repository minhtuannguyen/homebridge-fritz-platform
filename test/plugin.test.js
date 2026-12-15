'use strict';

const test = require('node:test');
const assert = require('node:assert');

function dependenciesInstalled() {
  try {
    require.resolve('@seydx/fritzbox');
    return true;
  } catch {
    return false;
  }
}

test('index.js registers the platform under the alias from config.schema.json', (t) => {
  if (!dependenciesInstalled()) return t.skip('dependencies not installed (run npm ci)');

  const schema = require('../config.schema.json');
  const calls = [];
  const homebridge = {
    platformAccessory: class {},
    registerPlatform: (...args) => calls.push(args),
  };

  require('../index.js')(homebridge);

  assert.strictEqual(calls.length, 1);
  const [, platformName, constructor] = calls[0];
  assert.strictEqual(platformName, schema.pluginAlias);
  assert.strictEqual(typeof constructor, 'function');
});
