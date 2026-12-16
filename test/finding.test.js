'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createFinding,validateFinding,byteToCharIndex,sortFindings}=require('../src/core/finding');
test('contrato con origen, regla, rango y CWE',()=>{
 const f=createFinding({analyzer:'demo',rule:'R1',message:'x',severity:'high',cwe:89,startLine:0,startColumn:1,endColumn:4},['abcd']);
 assert.deepEqual(validateFinding(f),[]);assert.equal(f.cwe,'CWE-89');assert.equal(f.severity,'HIGH');assert.deepEqual(f.range,{startLine:0,startColumn:1,endLine:0,endColumn:4});
});
test('campos opcionales y validación de rangos inválidos',()=>{
 const f=createFinding({rule:'R1'},['x']);
 assert.deepEqual(validateFinding(f),[]);assert.equal(f.cwe,null);assert.equal(f.documentation,null);
 for(const range of [{startLine:-1,startColumn:0,endLine:0,endColumn:1},{startLine:0,startColumn:-1,endLine:0,endColumn:1},{startLine:0,startColumn:2,endLine:0,endColumn:1},{startLine:0,startColumn:0,endLine:0,endColumn:1.5}])assert.ok(validateFinding({...f,range}).length);
 assert.ok(validateFinding(null).length);
});
test('convierte columnas UTF-8 con caracteres no ASCII y emoji',()=>{
 const s='á😀x';assert.equal(byteToCharIndex(s,6),3);
 const f=createFinding({startColumn:6,endColumn:7,columnsInBytes:true},[s]);assert.equal(f.range.startColumn,3);assert.equal(f.range.endColumn,4);
});
test('la huella conserva identidad al mover una línea',()=>{
 const a=createFinding({rule:'R',startLine:0},['eval(x)']),b=createFinding({rule:'R',startLine:1},['','  eval(x)']);
 assert.equal(a.fingerprint,b.fingerprint);
});
test('ordena por línea y severidad',()=>{
 const lines=['a','b'];const a=createFinding({rule:'L',severity:'LOW',startLine:1},lines),b=createFinding({rule:'H',severity:'HIGH',startLine:1},lines);
 assert.equal(sortFindings([a,b])[0],b);
});
