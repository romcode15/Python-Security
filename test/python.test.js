'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const {resolvePython, clearPythonCache} = require('../src/core/python');
const {runProcess} = require('../src/core/process');
test('resuelve un intérprete y respeta la ruta explícita', async () => {
  clearPythonCache();
  const auto = await resolvePython(process.env.PYTHON_SECURITY_PYTHON || '');
  const explicit = await resolvePython(auto.executable);
  assert.equal(explicit.executable, auto.executable);
  assert.equal(typeof auto.hasBandit, 'boolean');
});
test('la ruta inexistente permite reintentar y explica la configuración', async () => {
  const missing = path.join(os.tmpdir(), 'pysec-no-executable-' + process.pid);
  for (let i=0;i<2;i++) await assert.rejects(resolvePython(missing), /pythonSecurity.pythonPath/);
});
test('el intérprete sin site-packages informa ausencia de Bandit', async () => {
  const python = await resolvePython(process.env.PYTHON_SECURITY_PYTHON || '');
  const result = await runProcess(python.executable, ['-S', '-c', 'import importlib.util; print(importlib.util.find_spec("bandit") is None)']);
  assert.equal(result.code, 0);
  assert.equal(result.stdout.trim(), 'True');
});
test('el proceso admite entrada, cancelación y tiempo límite', async () => {
  const result = await runProcess(process.execPath, ['-e', 'process.stdin.pipe(process.stdout)'], {input:'texto'});
  assert.equal(result.stdout, 'texto');
  await assert.rejects(runProcess(process.execPath, ['-e', 'setInterval(()=>{},1000)'], {timeoutMs:100}), {code:'TIMEOUT'});
  const abort = new AbortController();abort.abort();
  await assert.rejects(runProcess(process.execPath, [], {signal:abort.signal}), {code:'ABORTED'});
});
