'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {analyzeSource}=require('../src/core/pipeline');
test('el coordinador ejecuta Bandit con el intérprete configurado',async t=>{
 const {resolvePython}=require('../src/core/python');
 const python=await resolvePython(process.env.PYTHON_SECURITY_PYTHON||'');
 if(!python.hasBandit){if(process.env.PYTHON_SECURITY_PYTHON)assert.fail('Falta Bandit');return t.skip('Falta Bandit');}
 const result=await analyzeSource('value = eval(input())\n',{pythonPath:python.executable});
 assert.equal(result.analyzer.id,'bandit');
 assert.equal(result.findings[0].rule,'B307');
});
