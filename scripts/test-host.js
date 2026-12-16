'use strict';
const path = require('node:path');
const fs = require('node:fs/promises');
const os = require('node:os');
const {runTests} = require('@vscode/test-electron');
delete process.env.ELECTRON_RUN_AS_NODE;
(async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'pysec-host-'));
  try {
    await runTests({
      ...(process.env.VSCODE_EXECUTABLE ? {vscodeExecutablePath: process.env.VSCODE_EXECUTABLE} : {}),
      extensionDevelopmentPath: path.resolve(__dirname, '..'),
      extensionTestsPath: path.resolve(__dirname, '../test/host/suite.js'),
      launchArgs: ['--disable-extensions', '--skip-welcome', '--skip-release-notes',
        '--disable-workspace-trust', '--user-data-dir', directory],
      extensionTestsEnv: {PYTHON_SECURITY_PYTHON: process.env.PYTHON_SECURITY_PYTHON || ''}
    });
  } finally {
    if (process.platform === 'win32') console.log('Perfil temporal de pruebas: ' + directory);
    else await fs.rm(directory, {recursive: true, force: true});
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
