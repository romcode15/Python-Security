'use strict';
const {spawn} = require('node:child_process');

const MAX_STDOUT = 10_000_000;
const MAX_STDERR = 200_000;

class ProcessError extends Error {
  constructor(message, code, details = {}) {
    super(message);
    this.code = code; // 'TIMEOUT' | 'ABORTED' | 'SPAWN' | 'OUTPUT_LIMIT'
    Object.assign(this, details);
  }
}

/**
 * Ejecuta un proceso sin shell y sin bloquear el hilo de la extensión (REQ-02).
 * Se interrumpe al vencer el tiempo límite o al cancelarse mediante `signal`.
 */
function runProcess(command, args, {input, timeoutMs = 20000, signal, cwd} = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new ProcessError('Análisis cancelado.', 'ABORTED'));
    let child;
    try {
      child = spawn(command, args, {shell: false, windowsHide: true, cwd});
    } catch (error) {
      return reject(new ProcessError(error.message, 'SPAWN'));
    }
    let stdout = '', stderr = '', failure = null, settled = false;
    const stop = reason => { if (!failure) failure = reason; child.kill(); };
    const timer = setTimeout(() => stop(new ProcessError(`Se superó el tiempo límite de ${timeoutMs} ms.`, 'TIMEOUT')), timeoutMs);
    const onAbort = () => stop(new ProcessError('Análisis cancelado.', 'ABORTED'));
    signal?.addEventListener('abort', onAbort, {once: true});
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      fn(value);
    };
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', data => {
      stdout += data;
      if (stdout.length > MAX_STDOUT) stop(new ProcessError('La salida del analizador supera el límite permitido.', 'OUTPUT_LIMIT'));
    });
    child.stderr.on('data', data => { if (stderr.length < MAX_STDERR) stderr += data; });
    child.on('error', error => finish(reject, new ProcessError(error.message, error.code === 'ENOENT' ? 'ENOENT' : 'SPAWN')));
    child.on('close', code => finish(failure ? reject : resolve, failure || {code, stdout, stderr}));
    child.stdin.on('error', () => { /* el proceso puede cerrar la entrada antes de leerla */ });
    child.stdin.end(input ?? '');
  });
}

module.exports = {runProcess, ProcessError};
