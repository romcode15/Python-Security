'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {prepareSource,offsetResult}=require('../src/core/selection');
const v={Range:class{constructor(sl,sc,el,ec){this.start={line:sl,character:sc};this.end={line:el,character:ec};}}};
const lines=['def f():','    x = 1','    y = (','other = 2'];
const doc={getText:r=>r?lines.slice(r.start.line,r.end.line+1).join('\n'):lines.join('\n'),lineAt:i=>({text:lines[i]})};
test('la selección deduce sangría y comunica las líneas completas',()=>{
 const scope=prepareSource(v,doc,{start:{line:1,character:4},end:{line:2,character:7},isEmpty:false});
 assert.equal(scope.source,'x = 1\ny = (');assert.equal(scope.lineOffset,1);assert.equal(scope.columnOffset,4);assert.match(scope.label,/2–3/);
 const shifted=offsetResult({findings:[{range:{startLine:0,endLine:0,startColumn:0,endColumn:5}}],coverage:{analyzed:[{start:1,end:1}],skipped:[{start:2,end:2,reason:'syntax',errorLine:2}]}},scope);
 assert.equal(shifted.findings[0].range.startLine,1);assert.equal(shifted.findings[0].range.startColumn,4);assert.equal(shifted.coverage.skipped[0].start,3);assert.equal(shifted.coverage.skipped[0].errorLine,3);
});
test('el extremo en columna cero excluye la siguiente línea',()=>{
 assert.equal(prepareSource(v,doc,{start:{line:1,character:0},end:{line:3,character:0},isEmpty:false}).source,'x = 1\ny = (');
 assert.throws(()=>prepareSource(v,doc,{isEmpty:true}),/Selecciona/);
});
