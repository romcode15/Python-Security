'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {exportMarkdown}=require('../src/export-markdown'),{createRunRecord}=require('../src/history');
function fixture({error=false}={}) {
 const writes=[],messages=[],document={uri:{toString:()=> 'untitled:d'},fileName:'Untitled-1',isUntitled:true,languageId:'python',version:1};
 const record=createRunRecord({documentId:'untitled:d',documentVersion:1,source:'x=1',status:error?'error':'completo',error:error?Error('motor ausente'):undefined});
 const state={sequence:1,last:error?null:{version:1,sequence:1,record}};
 const dest={path:'/report.md',toString:()=> 'file:///report.md'};
 const v={window:{activeTextEditor:{document},showSaveDialog:async()=>dest,showInformationMessage:m=>messages.push(m),showWarningMessage:m=>messages.push(m),showErrorMessage:m=>messages.push(m)},workspace:{fs:{writeFile:async(u,b)=>writes.push([u,b.toString('utf8')])}}};
 const c={vscode:v,state:()=>state,runs:[record],analyzeCurrent:async()=>null};
 return {c,v,document,state,dest,writes,messages};
}
test('exporta un resultado vigente y respeta cancelar el diálogo',async()=>{
 const f=fixture();assert.ok(await exportMarkdown(f.c));assert.equal(f.writes.length,1);
 f.v.window.showSaveDialog=async()=>undefined;assert.equal(await exportMarkdown(f.c),null);assert.equal(f.writes.length,1);
});
test('cambiar versión o análisis antes de guardar impide la escritura',async()=>{
 for(const action of [f=>f.document.version++,f=>f.state.sequence++]){
  const f=fixture();f.v.window.showSaveDialog=async()=>{action(f);return f.dest;};
  assert.equal(await exportMarkdown(f.c),null);assert.equal(f.writes.length,0);
 }
});
test('un fallo se exporta como fallo y se informa de errores de escritura',async()=>{
 const f=fixture({error:true});await exportMarkdown(f.c);assert.match(f.writes[0][1],/motor ausente/);
 f.v.workspace.fs.writeFile=async()=>{throw Error('permiso denegado')};assert.equal(await exportMarkdown(f.c),null);assert.match(f.messages.at(-1),/permiso denegado/);
});
test('rechaza destinos con extensión incorrecta',async()=>{
 const f=fixture();await exportMarkdown(f.c,{path:'/report.py',toString:()=> 'file:///report.py'});assert.equal(f.writes.length,0);assert.match(f.messages.at(-1),/\.md/);
});
