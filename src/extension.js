'use strict';
function activate(context) {
  const vscode = require('vscode');
  const output = vscode.window.createOutputChannel('Python Security DSR');
  context.subscriptions.push(output);
  output.appendLine('Python Security DSR activada.');
  async function checkEnvironment() {
    const {resolvePython} = require('./core/python');
    const python = await resolvePython(vscode.workspace.getConfiguration('pythonSecurity').get('pythonPath', ''));
    if (!python.hasBandit) throw new Error('Bandit no está instalado. Ejecuta "' + python.executable + '" -m pip install bandit o configura pythonSecurity.pythonPath.');
    return python;
  }
  return {output, checkEnvironment};
}
function deactivate() {}
module.exports = {activate, deactivate};
