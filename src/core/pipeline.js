'use strict';
const path = require('node:path');
const {performance} = require('node:perf_hooks');
const {runProcess} = require('./process');
const {resolvePython} = require('./python');
const {sortFindings} = require('./finding');
const {getAnalyzer} = require('../analyzers');

const SEGMENTER = path.join(__dirname, '..', '..', 'python', 'segmenter.py');

/** Determina qué partes del código son sintácticamente analizables (REQ-01). */
async function segment(source, python, {timeoutMs, signal}) {
  const {code, stdout, stderr} = await runProcess(python.executable, ['-I', SEGMENTER], {input: source, timeoutMs, signal});
  if (code !== 0) throw new Error(`No se pudo evaluar la sintaxis del código: ${(stderr || '').trim().split('\n').at(-1) || `código ${code}`}`);
  try { return JSON.parse(stdout); } catch { throw new Error('El segmentador devolvió una respuesta inválida.'); }
}

/**
 * Analiza código Python, completo o incompleto, con el analizador indicado.
 *
 * Devuelve:
 *   status:   'completo' | 'parcial' | 'sin-cobertura'
 *   syntax:   'completa' | 'incompleta'
 *   coverage: {codeLines, analyzedCodeLines, percent, analyzed: [{start,end}], skipped: [{start,end,reason,errorLine}]}
 *   findings: hallazgos en el formato común, con líneas relativas a `source`
 *   timings:  {segmentationMs, analysisMs, processingMs}
 * Lanza errores con code 'TIMEOUT' o 'ABORTED' cuando corresponde.
 */
async function analyzeSource(source, {analyzerId = 'bandit', pythonPath = '', timeoutMs = 20000, signal} = {}) {
  const analyzer = getAnalyzer(analyzerId);
  const started = performance.now();
  const remaining = () => Math.max(1000, timeoutMs - (performance.now() - started));
  const python = await resolvePython(pythonPath);

  const segmentStart = performance.now();
  const segmentation = await segment(source, python, {timeoutMs: remaining(), signal});
  const segmentationMs = performance.now() - segmentStart;

  const analysisStart = performance.now();
  let findings = [];
  if (segmentation.analyzedCodeLines > 0) {
    const target = segmentation.complete ? source : segmentation.analyzedSource;
    findings = sortFindings(await analyzer.analyze(target, {python, timeoutMs: remaining(), signal}));
  }
  const analysisMs = performance.now() - analysisStart;

  const {codeLines, analyzedCodeLines} = segmentation;
  const status = analyzedCodeLines === codeLines ? 'completo' : analyzedCodeLines > 0 ? 'parcial' : 'sin-cobertura';
  return {
    analyzer: {id: analyzer.id, name: analyzer.name},
    python: python.executable,
    status,
    syntax: segmentation.complete ? 'completa' : 'incompleta',
    coverage: {
      codeLines,
      analyzedCodeLines,
      percent: codeLines ? Math.round((analyzedCodeLines / codeLines) * 1000) / 10 : 100,
      analyzed: segmentation.analyzed,
      skipped: segmentation.skipped
    },
    findings,
    timings: {
      segmentationMs: round(segmentationMs),
      analysisMs: round(analysisMs),
      processingMs: round(performance.now() - started)
    }
  };
}

function round(ms) { return Math.round(ms * 10) / 10; }

module.exports = {analyzeSource};
