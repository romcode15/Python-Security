'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {Controller}=require('../src/controller');
const {RunLog,createRunRecord}=require('../src/history');
const result={analyzer:{id:'bandit'},status:'completo',syntax:'completa',findings:[],coverage:{percent:100,codeLines:1,analyzedCodeLines:1,analyzed:[{start:1,end:1}],skipped:[]},timings:{segmentationMs:1,analysisMs:2,processingMs:3}};
test('registra tamaño, contexto y tiempos diferenciados',()=>{
 const r=createRunRecord({documentId:'doc',context:'fragmento',source:'x = 1',trigger:'seleccion',result,timing:{waitMs:1000,totalMs:1010}});
 assert.equal(r.tamano.bytes,5);assert.equal(r.contexto,'fragmento');assert.equal(r.tiempos.esperaMs,1000);assert.equal(r.tiempos.procesamientoMs,3);assert.equal(r.tiempos.totalMs,1010);
 const fail=createRunRecord({source:'x=1',status:'error',error:Error('fallo')});
 assert.equal(fail.cobertura,null);assert.equal(fail.tiempos.analisisMs,null);assert.equal(fail.error,'fallo');
});
test('el controlador conserva éxito y fallo en JSONL',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pysec-record-'));
 const document={uri:{toString:()=> 'doc'},languageId:'python',version:1,getText:()=> 'x=1'};
 const v={window:{activeTextEditor:{document},showErrorMessage(){}},workspace:{getConfiguration:()=>({get:(k,d)=>k==='logDirectory'?dir:d})}};
 const c=new Controller(v,{appendLine(){},show(){}},async()=>result,{globalStorageUri:{fsPath:dir}});
 try{
  await c.analyzeCurrent();c.analyzeSource=async()=>{throw Error('motor fallido')};await c.analyzeCurrent();
  const runs=await new RunLog(dir).list();assert.equal(runs.length,2);assert.deepEqual(runs.map(r=>r.estado),['completo','error']);
  assert.ok(runs[0].tiempos.totalMs>=runs[0].tiempos.esperaMs);assert.ok(runs[1].tiempos.procesamientoMs>=0);
 }finally{c.dispose();await fs.rm(dir,{recursive:true,force:true});}
});
