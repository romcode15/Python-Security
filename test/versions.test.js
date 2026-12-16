'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {RunLog,createRunRecord}=require('../src/history');
const result={status:'completo',analyzer:{id:'bandit'},findings:[],coverage:{percent:100,codeLines:1,analyzedCodeLines:1,analyzed:[{start:1,end:1}],skipped:[]}};
test('la versión y el hash identifican el contenido analizado',()=>{
 const a=createRunRecord({documentId:'d',documentVersion:2,source:'x=1',result}),b=createRunRecord({documentId:'d',documentVersion:3,source:'x=1',result});
 assert.equal(a.versionDocumento,2);assert.equal(a.hashContenido,b.hashContenido);assert.match(a.hashContenido,/^[a-f0-9]{64}$/);
 assert.notEqual(a.hashContenido,createRunRecord({source:'x=2'}).hashContenido);
});
test('recupera textos de versiones distintas y excluye selecciones y fallos',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pysec-version-'));
 try{
 const log=new RunLog(dir),write=(source,extra={})=>log.append(createRunRecord({documentId:'d',source,result,trigger:'manual',...extra}),source);
 await write('x=1');await write('x=1');await write('broken',{status:'error'});await write('y=1',{trigger:'seleccion'});await write('x=2');
 const pair=await log.lastTwoVersions('d');
 assert.equal(await fs.readFile(pair.before.instantanea,'utf8'),'x=1');assert.equal(await fs.readFile(pair.after.instantanea,'utf8'),'x=2');
 assert.equal(await log.lastTwoVersions('other'),null);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('guardar instantáneas se puede desactivar',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pysec-nosnapshot-'));
 try{const log=new RunLog(dir,{snapshots:false});const r=await log.append(createRunRecord({documentId:'d',source:'x=1',result}),'x=1');assert.equal(r.instantanea,undefined);await assert.rejects(fs.stat(path.join(dir,'instantaneas')),{code:'ENOENT'});}
 finally{await fs.rm(dir,{recursive:true,force:true});}
});
