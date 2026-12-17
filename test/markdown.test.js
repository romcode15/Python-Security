'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {formatMarkdownReport}=require('../src/markdown-report'),{createRunRecord}=require('../src/history');
const result={status:'parcial',analyzer:{id:'bandit'},findings:[{rule:'B307',severity:'MEDIUM',cwe:'CWE-78',message:'eval',range:{startLine:1,endLine:1,startColumn:12,endColumn:22}}],coverage:{percent:50,codeLines:2,analyzedCodeLines:1,analyzed:[{start:2,end:2}],skipped:[{start:3,end:3,reason:'Error de sintaxis'}]}};
test('el informe usa rangos originales sin aplicar otra vez el desplazamiento',()=>{
 const record=createRunRecord({documentId:'d',context:'fragmento',trigger:'seleccion',source:'value = eval(data)\nbroken = (',documentVersion:7,lineOffset:1,result});
 const md=formatMarkdownReport(record,'sample.py');
 assert.match(md,/fragmento seleccionado \(líneas 2–3\)/);assert.match(md,/L2:C13–L2:C23/);assert.match(md,/Sin analizar\*\* Línea 3/);
 for(const word of ['B307','MEDIA','CWE-78','Explicación','Recomendación revisable','50 %'])assert.ok(md.includes(word));
});
test('el informe diferencia fallo, ejecución limpia y ausencia de cobertura',()=>{
 const fail=formatMarkdownReport(createRunRecord({documentId:'d',source:'x=1',status:'error',error:Error('motor no disponible')}));
 assert.match(fail,/motor no disponible/);assert.match(fail,/sin datos de cobertura/);assert.ok(!fail.includes('Sin hallazgos en las líneas analizadas.'));
 const clean=formatMarkdownReport(createRunRecord({documentId:'d',source:'x=1',result:{...result,status:'completo',findings:[]}}));
 assert.match(clean,/Sin hallazgos en las líneas analizadas/);
 const escaped=formatMarkdownReport(createRunRecord({documentId:'d',source:'',status:'error'}),'<script>\n*name*');
 assert.ok(!escaped.includes('<script>'));
});
