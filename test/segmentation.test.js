'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {analyzeSource}=require('../src/core/pipeline');
const options={pythonPath:process.env.PYTHON_SECURITY_PYTHON||''};
test('un archivo válido conserva la regla y numeración',async()=>{
 const r=await analyzeSource('data = input()\nvalue = eval(data)\n',options);
 assert.equal(r.status,'completo');assert.equal(r.syntax,'completa');
 assert.equal(r.findings[0].range.startLine,1);
});
test('recupera prefijos válidos y bloques posteriores sin mover líneas',async()=>{
 const r=await analyzeSource('value = eval(data)\ndef broken(:\n    pass\nother = eval(data)\n',options);
 assert.equal(r.status,'parcial');
 assert.deepEqual(r.findings.filter(f=>f.rule==='B307').map(f=>f.range.startLine),[0,3]);
 assert.deepEqual(r.coverage.skipped.map(s=>[s.start,s.end]),[[2,3]]);
});
test('distingue un fragmento sin cobertura de uno vacío',async()=>{
 const broken=await analyzeSource('value = (\n',options);
 assert.equal(broken.status,'sin-cobertura');assert.equal(broken.findings.length,0);
 const empty=await analyzeSource('# comentario\n',options);
 assert.equal(empty.status,'completo');assert.equal(empty.coverage.percent,100);
});
test('la segmentación respeta la cancelación',async()=>{
 const abort=new AbortController();abort.abort();
 await assert.rejects(analyzeSource('x=1',{...options,signal:abort.signal}),{code:'ABORTED'});
});
