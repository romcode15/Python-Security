'use strict';
/**
 * Registro de analizadores (REQ-08). Cada adaptador expone:
 *   id: string, name: string,
 *   analyze(source, {python, timeoutMs, signal}) => Promise<Finding[]>   (formato de src/core/finding.js)
 * Para comparar otro motor sobre los mismos casos basta con añadir aquí su adaptador
 * y seleccionarlo con `pythonSecurity.analyzer` o con `--analyzer` en scripts/evaluate.js.
 */
const ANALYZERS = [require('./bandit')];

function getAnalyzer(id = 'bandit') {
  const analyzer = ANALYZERS.find(a => a.id === id);
  if (!analyzer) throw new Error(`Analizador desconocido: ${id}. Disponibles: ${listAnalyzers().join(', ')}.`);
  return analyzer;
}

function listAnalyzers() { return ANALYZERS.map(a => a.id); }

module.exports = {getAnalyzer, listAnalyzers};
