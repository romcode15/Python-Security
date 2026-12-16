'use strict';
const assert = require('node:assert/strict');
const vscode = require('vscode');
exports.run = async () => {
  const extension = vscode.extensions.getExtension('grupo2-dsr.python-security-dsr');
  assert.ok(extension, 'La extensión debe estar disponible');
  await vscode.workspace.openTextDocument({language: 'python', content: 'value = 1\n'});
  const deadline = Date.now() + 10000;
  while (!extension.isActive && Date.now() < deadline) await new Promise(r => setTimeout(r, 50));
  assert.equal(extension.isActive, true, 'Abrir Python debe activar la extensión');
  console.log('HOST OK: apertura de Python y activación en VS Code ' + vscode.version);
};
