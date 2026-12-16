'use strict';
const {runProcess} = require('./process');

const PROBE = 'import sys\ntry:\n import bandit\n print("1|" + sys.executable)\nexcept ImportError:\n print("0|" + sys.executable)\n';
const cache = new Map();

function candidates(configured) {
  if (configured && configured.trim()) return [configured.trim()];
  return process.platform === 'win32' ? ['py', 'python', 'python3'] : ['python3', 'python'];
}

async function probe(command) {
  try {
    const args = command === 'py' ? ['-3', '-c', PROBE] : ['-c', PROBE];
    const {code, stdout} = await runProcess(command, args, {timeoutMs: 15000});
    const match = code === 0 && /^([01])\|(.+)$/m.exec(stdout.trim());
    return match ? {executable: match[2].trim(), hasBandit: match[1] === '1'} : null;
  } catch {
    return null;
  }
}

/**
 * Localiza el intérprete Python que se usará para el segmentador y los analizadores.
 * Con `pythonSecurity.pythonPath` vacío prueba los comandos habituales y prefiere el que tenga Bandit.
 * Devuelve la ruta real del ejecutable para evitar el coste del lanzador `py` en cada análisis.
 */
async function resolvePython(configured = '') {
  const key = configured.trim();
  if (!cache.has(key)) {
    const search = (async () => {
      let fallback = null;
      for (const command of candidates(key)) {
        const found = await probe(command);
        if (found?.hasBandit) return {...found, command};
        fallback ||= found && {...found, command};
      }
      if (fallback) return fallback;
      throw new Error(key
        ? `No se pudo ejecutar el intérprete configurado en pythonSecurity.pythonPath («${key}»).`
        : 'No se encontró un intérprete de Python. Instala Python 3 o configura pythonSecurity.pythonPath.');
    })();
    cache.set(key, search);
    search.catch(() => cache.delete(key)); // permite reintentar tras instalar Python
  }
  return cache.get(key);
}

function clearPythonCache() { cache.clear(); }

module.exports = {resolvePython, clearPythonCache};
