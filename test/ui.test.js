'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {buildDiagnostics}=require('../src/ui');
const {createFinding}=require('../src/core/finding');
const v={
 Range:class {constructor(sl,sc,el,ec){this.start={line:sl,character:sc};this.end={line:el,character:ec};}},
 Diagnostic:class {constructor(range,message,severity){Object.assign(this,{range,message,severity})}},
 DiagnosticSeverity:{Error:0,Warning:1,Information:2},Uri:{parse:s=>s}};
const text='value = eval(data)';
const doc={lineCount:1,lineAt:()=>({text})};
test('publica rango, regla, origen y CWE del formato común',()=>{
 const finding=createFinding({analyzer:'bandit',rule:'B307',message:'eval',severity:'MEDIUM',cwe:78,startColumn:8,endColumn:18},[text]);
 const [d]=buildDiagnostics(v,doc,{analyzer:{name:'Bandit'},findings:[finding]});
 assert.deepEqual(d.range.start,{line:0,character:8});
 assert.equal(d.range.end.character,text.length);
 assert.equal(d.code,'B307');assert.match(d.message,/CWE-78/);
 assert.match(d.source,/Bandit/);assert.equal(d.severity,1);
});
test('un análisis limpio no publica diagnósticos',()=>{
 assert.deepEqual(buildDiagnostics(v,doc,{findings:[]}),[]);
});
test('no inventa CWE y enlaza la regla cuando tiene documentación',()=>{
 const f=createFinding({rule:'B1',message:'x',documentation:'https://example.com/rule'},[text]);
 const [d]=buildDiagnostics(v,doc,{analyzer:{name:'Prueba'},findings:[f]});
 assert.ok(!d.message.includes('CWE-'));assert.equal(d.code.value,'B1');
 assert.equal(d.range.end.character,text.length);
});
