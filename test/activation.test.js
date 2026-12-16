'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
test('la activación registra un recurso que VS Code puede liberar', () => {
  const original = Module._load;
  const lines = [];
  const output = {appendLine: s => lines.push(s), dispose() {}};
  Module._load = function(id, ...args) {
    return id === 'vscode' ? {window: {createOutputChannel: () => output}} : original.call(this, id, ...args);
  };
  try {
    const context = {subscriptions: []};
    require('../src/extension').activate(context);
    assert.equal(context.subscriptions[0], output);
    assert.ok(lines[0].includes('activada'));
  } finally { Module._load = original; }
});
