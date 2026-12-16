'use strict';
const crypto = require('node:crypto');

/**
 * Formato común de hallazgos (REQ-08). Todo adaptador de analizador debe devolver objetos así:
 *
 * {
 *   analyzer:   'bandit',            // identificador del motor de origen
 *   rule:       'B307',              // identificador de la regla en ese motor
 *   ruleName:   'blacklist',         // nombre legible de la regla (opcional)
 *   message:    'texto original del motor',
 *   severity:   'HIGH' | 'MEDIUM' | 'LOW' | 'UNDEFINED',
 *   confidence: 'HIGH' | 'MEDIUM' | 'LOW' | 'UNDEFINED',
 *   cwe:        'CWE-78' | null,
 *   documentation: 'https://…' | null,
 *   range: {startLine, startColumn, endLine, endColumn}   // 0-based; columnas en unidades UTF-16; endColumn null = fin de línea
 *   fingerprint: 'bandit:B307:…'     // identidad estable frente a desplazamientos de línea (REQ-05)
 * }
 */
const LEVELS = ['HIGH', 'MEDIUM', 'LOW', 'UNDEFINED'];

function level(value) {
  const upper = String(value || '').toUpperCase();
  return LEVELS.includes(upper) ? upper : 'UNDEFINED';
}

function normalizeCwe(value) {
  if (value === null || value === undefined || value === '') return null;
  const match = /(\d+)/.exec(String(value));
  return match && match[1] !== '0' ? `CWE-${match[1]}` : null;
}

/** Convierte un desplazamiento en bytes UTF-8 (como los del módulo ast) a índice de carácter UTF-16. */
function byteToCharIndex(line, byteOffset) {
  if (!Number.isInteger(byteOffset) || byteOffset <= 0) return 0;
  let bytes = 0, index = 0;
  for (const char of line) {
    if (bytes >= byteOffset) break;
    bytes += Buffer.byteLength(char, 'utf8');
    index += char.length;
  }
  return index;
}

function fingerprint(analyzer, rule, lineText) {
  const normalized = String(lineText || '').trim().replace(/\s+/g, ' ');
  const digest = crypto.createHash('sha1').update(normalized).digest('hex').slice(0, 12);
  return `${analyzer}:${rule}:${digest}`;
}

/**
 * Construye un hallazgo en el formato común. `lines` son las líneas del código analizado,
 * usadas para convertir columnas y calcular la huella.
 */
function createFinding(raw, lines = []) {
  const lastLine = Math.max(0, lines.length - 1);
  const clampLine = value => Math.min(Math.max(0, Number.isInteger(value) ? value : 0), lastLine);
  const startLine = clampLine(raw.startLine);
  const endLine = Math.max(startLine, clampLine(raw.endLine ?? raw.startLine));
  const startText = lines[startLine] ?? '';
  const endText = lines[endLine] ?? '';
  const startColumn = raw.columnsInBytes ? byteToCharIndex(startText, raw.startColumn) : Math.max(0, raw.startColumn || 0);
  let endColumn = raw.endColumn ?? null;
  if (endColumn !== null) endColumn = raw.columnsInBytes ? byteToCharIndex(endText, endColumn) : endColumn;
  if (endColumn !== null && endLine === startLine && endColumn <= startColumn) endColumn = null;
  const analyzer = String(raw.analyzer || 'desconocido');
  const rule = String(raw.rule || 'desconocida');
  return {
    analyzer,
    rule,
    ruleName: raw.ruleName ? String(raw.ruleName) : null,
    message: String(raw.message || 'Posible vulnerabilidad'),
    severity: level(raw.severity),
    confidence: level(raw.confidence),
    cwe: normalizeCwe(raw.cwe),
    documentation: typeof raw.documentation === 'string' && /^https?:\/\//.test(raw.documentation) ? raw.documentation : null,
    range: {startLine, startColumn, endLine, endColumn},
    fingerprint: fingerprint(analyzer, rule, startText)
  };
}

/** Comprueba que un objeto cumple el formato común; devuelve la lista de problemas encontrados. */
function validateFinding(finding) {
  const problems = [];
  for (const key of ['analyzer', 'rule', 'message', 'fingerprint']) {
    if (typeof finding?.[key] !== 'string' || !finding[key]) problems.push(`${key} ausente`);
  }
  if (!LEVELS.includes(finding?.severity)) problems.push('severity inválida');
  if (!LEVELS.includes(finding?.confidence)) problems.push('confidence inválida');
  if (finding?.cwe !== null && !/^CWE-\d+$/.test(finding?.cwe)) problems.push('cwe inválido');
  const r = finding?.range;
  if (!r || ![r.startLine, r.startColumn, r.endLine].every(v => Number.isInteger(v) && v >= 0) || r.endLine < r.startLine || (r.endColumn !== null && (!Number.isInteger(r.endColumn) || r.endColumn < 0 || (r.endLine === r.startLine && r.endColumn < r.startColumn)))) problems.push('range inválido');
  return problems;
}

function sortFindings(findings) {
  const rank = {HIGH: 0, MEDIUM: 1, LOW: 2, UNDEFINED: 3};
  return [...findings].sort((a, b) =>
    a.range.startLine - b.range.startLine || rank[a.severity] - rank[b.severity] || a.rule.localeCompare(b.rule));
}

module.exports = {createFinding, validateFinding, sortFindings, normalizeCwe, byteToCharIndex, fingerprint, LEVELS};
