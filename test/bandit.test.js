'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {parseBandit} = require('../src/analyzers/bandit');
const {validateFinding} = require('../src/core/finding');

const sample = {
  errors: [],
  results: [{
    line_number: 3, line_range: [3], col_offset: 9, end_col_offset: 25,
    test_id: 'B307', test_name: 'blacklist', issue_text: 'Use of possibly insecure function',
    issue_severity: 'MEDIUM', issue_confidence: 'HIGH', issue_cwe: {id: 78},
    more_info: 'https://bandit.readthedocs.io/en/latest/blacklists/blacklist_calls.html#b307-eval'
  }]
};
const source = '# demo\nuser_input = input()\nresult = eval(user_input)\n';

test('convierte la salida de Bandit al formato común', () => {
  const {findings, errors} = parseBandit(JSON.stringify(sample), source);
  assert.deepEqual(errors, []);
  const [finding] = findings;
  assert.deepEqual(validateFinding(finding), []);
  assert.equal(finding.analyzer, 'bandit');
  assert.equal(finding.rule, 'B307');
  assert.equal(finding.cwe, 'CWE-78');
  assert.equal(finding.severity, 'MEDIUM');
  assert.deepEqual(finding.range, {startLine: 2, startColumn: 9, endLine: 2, endColumn: 25});
  assert.match(finding.fingerprint, /^bandit:B307:[0-9a-f]{12}$/);
});

test('acepta cero hallazgos', () => {
  assert.deepEqual(parseBandit('{"results":[]}').findings, []);
});

test('expone los errores de análisis de Bandit', () => {
  const {errors} = parseBandit(JSON.stringify({results: [], errors: [{filename: 'x.py', reason: 'syntax error'}]}));
  assert.deepEqual(errors, ['syntax error']);
});

test('rechaza salida inválida', () => {
  assert.throws(() => parseBandit('not json'), /JSON/);
  assert.throws(() => parseBandit('{"foo":1}'), /resultados/);
});
