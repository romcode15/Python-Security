'use strict';
function activate(context) {
  const vscode = require('vscode');
  const output = vscode.window.createOutputChannel('Python Security DSR');
  context.subscriptions.push(output);
  output.appendLine('Python Security DSR activada.');
  return {output};
}
function deactivate() {}
module.exports = {activate, deactivate};
