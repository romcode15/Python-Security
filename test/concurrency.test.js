'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Controller}=require('../src/controller');
const result={status:'completo',analyzer:{id:'test'},findings:[],coverage:{percent:100,codeLines:1,analyzedCodeLines:1,analyzed:[],skipped:[]}};
function fixture(analyze) {
 const document={languageId:'python',version:1,uri:{toString:()=> 'a'},getText(){return 'x='+this.version;}};
 const v={window:{activeTextEditor:{document},showErrorMessage(){},showWarningMessage(){}},workspace:{getConfiguration:()=>({get:(k,d)=>d})}};
 return {document,v,c:new Controller(v,{appendLine(){},show(){}},analyze)};
}
test('dos documentos mantienen resultados independientes',async()=>{
 const pending=[],f=fixture(()=>new Promise(resolve=>pending.push(resolve)));
 const a=f.document,b={...a,uri:{toString:()=> 'b'}};
 const pa=f.c.analyzeCurrent();f.v.window.activeTextEditor={document:b};const pb=f.c.analyzeCurrent();
 pending[0](result);pending[1](result);await Promise.all([pa,pb]);
 assert.equal(f.c.state(a).last.uri.toString(),'a');assert.equal(f.c.state(b).last.uri.toString(),'b');f.c.dispose();
});
test('una cancelación queda registrada como tal',async()=>{
 const f=fixture((s,o)=>new Promise((resolve,reject)=>o.signal.addEventListener('abort',()=>reject(Object.assign(Error('cancelado'),{code:'ABORTED'})))));
 const p=f.c.analyzeCurrent();f.c.dispose();assert.equal(await p,null);assert.equal(f.c.runs[0].estado,'cancelado');
});
test('guardar un registro antiguo no reemplaza el resultado más reciente',async()=>{
 const f=fixture(async()=>result);let release;
 const original=f.c.recordRun.bind(f.c);
 f.c.recordRun=async(...args)=>{if(args[0].documentVersion===1)await new Promise(r=>release=r);return original(...args);};
 const first=f.c.analyzeCurrent();await new Promise(setImmediate);
 f.document.version=2;await f.c.analyzeCurrent();assert.equal(f.c.state(f.document).last.version,2);
 release();assert.equal(await first,null);assert.equal(f.c.state(f.document).last.version,2);f.c.dispose();
});
