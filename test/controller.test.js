'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Controller}=require('../src/controller');
function fixture(analyze) {
 const errors=[],warnings=[],lines=[],published=new Map();let close;let disposed=false;
 const document={languageId:'python',version:1,isClosed:false,uri:{toString:()=> 'untitled:test'},getText:()=> 'value = eval(input())\n'};
 const v={
  window:{activeTextEditor:{document},showErrorMessage:m=>errors.push(m),showWarningMessage:m=>warnings.push(m)},
  workspace:{getConfiguration:()=>({get:(k,d)=>d}),onDidCloseTextDocument:fn=>{close=fn;return {dispose(){}};}}, languages:{createDiagnosticCollection:()=>({set:(uri,value)=>published.set(uri.toString(),value),delete:uri=>published.delete(uri.toString()),dispose:()=>{disposed=true;}})}
 };
 const c=new Controller(v,{appendLine:m=>lines.push(m),show(){}},analyze);
 return {c,document,errors,warnings,lines,v,published,closeDocument:()=>close(document),isDisposed:()=>disposed};
}
test('analiza el contenido sin guardar y conserva su versión',async()=>{
 let source;
 const f=fixture(async s=>{source=s;return {findings:[]}});
 await f.c.analyzeCurrent();assert.equal(source,f.document.getText());
 assert.equal(f.c.last.version,1);assert.equal(f.lines.length,1);
});
test('comunica los fallos del motor',async()=>{
 const f=fixture(async()=>{throw Error('Bandit ausente')});
 assert.equal(await f.c.analyzeCurrent(),null);assert.match(f.errors[0],/Bandit ausente/);
});
test('descarta resultados de versiones anteriores',async()=>{
 let done;const f=fixture(()=>new Promise(r=>done=r));
 const p=f.c.analyzeCurrent();f.document.version++;done({findings:[]});
 assert.equal(await p,null);assert.equal(f.c.last,null);
});
test('comprueba el lenguaje del editor',async()=>{
 const f=fixture(()=>assert.fail());f.document.languageId='text';
 await f.c.analyzeCurrent();assert.equal(f.warnings.length,1);
});
test('el cierre cancela el proceso pendiente',async()=>{
 let signal;const f=fixture(async(s,o)=>{signal=o.signal;return {findings:[]}});
 await f.c.analyzeCurrent();f.c.dispose();assert.equal(signal.aborted,true);
});

test('el fallo vigente limpia los diagnósticos y el cierre libera la colección',async()=>{
 const f=fixture(async()=>({findings:[]}));
 await f.c.analyzeCurrent();assert.equal(f.published.has(f.document.uri.toString()),true);
 f.c.analyzeSource=async()=>{throw Error('motor fallido')};
 await f.c.analyzeCurrent();assert.equal(f.published.size,0);
 f.c.dispose();assert.equal(f.isDisposed(),true);
});
test('cerrar un documento elimina su resultado y diagnósticos',async()=>{
 const f=fixture(async()=>({findings:[]}));
 await f.c.analyzeCurrent();f.closeDocument();
 assert.equal(f.published.size,0);assert.equal(f.c.last,null);
});
