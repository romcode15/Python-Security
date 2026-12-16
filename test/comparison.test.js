'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {compareRuns,compareVersions}=require('../src/comparison');
const f=(regla,huella)=>({regla,huella});
test('identifica resueltos, persistentes y nuevos con multiplicidad',()=>{
 const before={estado:'completo',hallazgos:[f('A','a'),f('B','b'),f('B','b')]},after={estado:'completo',hallazgos:[f('B','b'),f('C','c')]};
 const r=compareRuns(before,after);assert.deepEqual(r.resueltos.map(f=>f.regla),['A','B']);assert.equal(r.persistentes.length,1);assert.equal(r.nuevos[0].regla,'C');assert.equal(r.advertencia,null);
 assert.match(compareRuns({...before,estado:'parcial'},after).advertencia,/cobertura parcial/);
});
test('ofrece diferencias solo cuando hay dos instantáneas',async()=>{
 const calls=[],messages=[],doc={languageId:'python',version:2,uri:{toString:()=> 'd'}};
 const before={id:'1',estado:'completo',instantanea:'/before.py',hallazgos:[f('A','a')]},after={id:'2',estado:'parcial',instantanea:'/after.py',hallazgos:[]};
 const c={vscode:{window:{activeTextEditor:{document:doc},showInformationMessage:m=>messages.push(m)},Uri:{file:p=>p},commands:{executeCommand:(...a)=>calls.push(a)}},output:{appendLine(){},show(){}},analyzeCurrent:async()=>({}),state:()=>({last:{version:2,record:after}}),runLog:{lastTwoVersions:async()=>({before,after}),appendComparison:async()=>{}}};
 const result=await compareVersions(c);assert.equal(result.resueltos.length,1);assert.equal(calls[0][0],'vscode.diff');assert.match(messages[0],/cobertura parcial/);
 delete before.instantanea;await compareVersions(c);assert.equal(calls.length,1);
});
test('un análisis fallido impide comparar versiones antiguas como vigentes',async()=>{
 const doc={languageId:'python'},c={vscode:{window:{activeTextEditor:{document:doc}}},analyzeCurrent:async()=>null};
 assert.equal(await compareVersions(c),null);
});
