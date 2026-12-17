'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {metrics,scoreCase,timingSummary,runEvaluation}=require('../src/evaluation');
const f=(rule,line)=>({rule,cwe:null,range:{startLine:line-1}});
test('VP FP FN VN producen precisión, exhaustividad y F1 de 0,5',()=>{
 const c=label=>({label,expected:[{line:1,rule:'B307'}]});
 assert.equal(scoreCase(c('vulnerable'),[f('B307',1)]).caseOutcome,'VP');
 assert.equal(scoreCase(c('vulnerable'),[]).caseOutcome,'FN');
 assert.equal(scoreCase(c('seguro'),[f('B307',1)]).caseOutcome,'FP');
 assert.equal(scoreCase(c('seguro'),[]).caseOutcome,'VN');
 assert.deepEqual(metrics(1,1,1),{vp:1,fp:1,fn:1,precision:.5,exhaustividad:.5,f1:.5});
 assert.equal(metrics(0,1,1).f1,0);assert.equal(metrics(0,0,0).f1,null);
});
test('el emparejamiento uno a uno admite tolerancias sin perder aciertos',()=>{
 const c={label:'vulnerable',expected:[{line:1,rule:'R',tolerance:1},{line:1,rule:'R',tolerance:0}]};
 assert.deepEqual(scoreCase(c,[f('R',1),f('R',2)]).findingLevel,{vp:2,fp:0,fn:0});
 assert.deepEqual(scoreCase({...c,expected:[c.expected[0]]},[f('R',1),f('R',1)]).findingLevel,{vp:1,fp:1,fn:0});
});
test('la mediana par promedia los dos valores centrales y p95 usa rango más próximo',()=>{
 assert.equal(timingSummary([7,1,5,3]).mediana,4);assert.equal(timingSummary([7,1,5,3]).p95,7);assert.equal(timingSummary([]),null);
});
test('fallos, parciales y falta de cobertura conservan caso y exclusión',async()=>{
 let n=0;
 const result=await runEvaluation(path.join(__dirname,'../evaluation/casos'),{analyze:async()=>{
  n++;if(n===1)throw Error('motor fallido');
  return {analyzer:{id:'test'},status:n===2?'sin-cobertura':n===3?'parcial':'completo',findings:[],coverage:{percent:n<4?0:100,codeLines:1,analyzedCodeLines:n<4?0:1,analyzed:[],skipped:[]},timings:{processingMs:1}};
 }});
 assert.equal(result.casos.length,16);assert.equal(result.resumen.casosPuntuados,13);assert.equal(result.resumen.excluidos,3);
 assert.ok(result.casos.slice(0,3).every(c=>c.resultadoCaso===null&&c.contabilizado===false));
 assert.equal(result.resumen.errores,1);
});
