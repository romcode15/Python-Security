'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {buildDiagnostics,formatCoverage}=require('../src/ui');
const v={Range:class{constructor(...args){this.args=args}},Diagnostic:class{constructor(range,message,severity){Object.assign(this,{range,message,severity})}},DiagnosticSeverity:{Information:2}};
test('la cobertura informa porcentajes, rangos y motivos',()=>{
 const result={status:'parcial',findings:[],coverage:{percent:50,codeLines:2,analyzedCodeLines:1,analyzed:[{start:4,end:4}],skipped:[{start:5,end:5,reason:'Error de sintaxis'}]}};
 const doc={lineCount:6,lineAt:()=>({text:'value = ('})};
 const [d]=buildDiagnostics(v,doc,result);
 assert.deepEqual(d.range.args,[4,0,4,9]);assert.equal(d.code,'cobertura');assert.match(d.message,/Error de sintaxis/);
 const report=formatCoverage(result);assert.match(report,/50 %/);assert.match(report,/4–4/);assert.match(report,/5–5/);
});
test('una ejecución sin cobertura no se presenta como análisis limpio',()=>{
 assert.match(formatCoverage({status:'sin-cobertura',coverage:{percent:0,codeLines:1,analyzedCodeLines:0,analyzed:[],skipped:[]}}),/sin-cobertura/);
 assert.match(formatCoverage({}),/No hay datos/);
});
