'use strict';
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {runProcess} = require('../core/process');
const {createFinding} = require('../core/finding');
const {splitLines} = require('../core/text');

const ID = 'bandit';

/** Traduce el JSON de Bandit al formato común de hallazgos. */
function parseBandit(text, source = '') {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('Bandit no devolvió JSON válido.'); }
  if (!data || !Array.isArray(data.results)) throw new Error('La salida de Bandit no contiene una lista de resultados.');
  const lines = splitLines(source);
  const findings = data.results.map(item => {
    const startLine = (Number(item.line_number) || 1) - 1;
    const range = Array.isArray(item.line_range) && item.line_range.length ? item.line_range : [item.line_number];
    return createFinding({
      analyzer: ID,
      rule: item.test_id,
      ruleName: item.test_name,
      message: item.issue_text,
      severity: item.issue_severity,
      confidence: item.issue_confidence,
      cwe: item.issue_cwe?.id,
      documentation: item.more_info,
      startLine,
      endLine: Math.max(startLine, (Number(range.at(-1)) || startLine + 1) - 1),
      startColumn: Number(item.col_offset) || 0,
      endColumn: Number.isInteger(item.end_col_offset) ? item.end_col_offset : null,
      columnsInBytes: true // Bandit hereda del módulo ast las columnas en bytes UTF-8
    }, lines);
  });
  const errors = Array.isArray(data.errors) ? data.errors.map(e => String(e.reason || e)) : [];
  return {findings, errors};
}

async function analyze(source, {python, timeoutMs = 20000, signal} = {}) {
  if (!python?.executable) throw new Error('No hay intérprete de Python disponible.');
  if (!python.hasBandit) {
    throw new Error(`Bandit no está instalado en ${python.executable}. Instálalo con: "${python.executable}" -m pip install bandit`);
  }
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'python-security-'));
  const filename = path.join(directory, 'fragmento.py');
  try {
    await fs.writeFile(filename, source, {encoding: 'utf8', mode: 0o600});
    const result = await runProcess(python.executable, ['-m', 'bandit', '-f', 'json', '-q', filename], {timeoutMs, signal, cwd: directory});
    // Bandit termina con 0 si no hay hallazgos y con 1 si los hay.
    if (result.code !== 0 && result.code !== 1) {
      throw new Error((result.stderr || '').trim().split('\n').at(-1) || `Bandit terminó con código ${result.code}.`);
    }
    const {findings, errors} = parseBandit(result.stdout, source);
    if (errors.length) throw new Error(`Bandit no pudo analizar el código: ${errors.join('; ')}`);
    return findings;
  } finally {
    await fs.rm(directory, {recursive: true, force: true});
  }
}

module.exports = {id: ID, name: 'Bandit', analyze, parseBandit};
