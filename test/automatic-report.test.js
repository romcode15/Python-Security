'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const {Controller}=require('../src/controller');
const {defaultReportUri}=require('../src/automatic-report');
const {reportMarker}=require('../src/markdown-report');
function uri(file){const url=pathToFileURL(file);return {scheme:'file',path:url.pathname,fsPath:file,toString:()=>url.href};}
const clean={status:'completo',analyzer:{id:'bandit'},findings:[],coverage:{percent:100,codeLines:1,analyzedCodeLines:1,analyzed:[{start:1,end:1}],skipped:[]}};
const vulnerable={...clean,findings:[{rule:'B307',severity:'MEDIUM',cwe:'CWE-78',message:'eval',range:{startLine:0,endLine:0,startColumn:0,endColumn:12}}]};
async function fixture(t){
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'pysec-autoreport-'));
 t.after(async()=>{if(path.dirname(path.resolve(root))!==path.resolve(os.tmpdir())||!path.basename(root).startsWith('pysec-autoreport-'))throw Error('Carpeta inesperada');await fs.rm(root,{recursive:true,force:true});});
 const settings={autoReport:true},warnings=[],errors=[],logs=[];
 const fileSystem={readFile:u=>fs.readFile(u.fsPath),writeFile:(u,data)=>fs.writeFile(u.fsPath,data),rename:(a,b)=>fs.rename(a.fsPath,b.fsPath),delete:u=>fs.unlink(u.fsPath)};
 const v={Uri:{joinPath:(base,...parts)=>uri(path.resolve(base.fsPath,...parts))},
 window:{showWarningMessage:m=>warnings.push(m),showErrorMessage:m=>errors.push(m)},
 workspace:{fs:fileSystem,getConfiguration:()=>({get:(key,fallback)=>settings[key]??fallback}),asRelativePath:u=>path.relative(root,u.fsPath)}};
 const c=new Controller(v,{appendLine:m=>logs.push(m),show(){}},async()=>vulnerable);t.after(()=>c.dispose());
 async function document(name='app.py'){
  const file=path.join(root,name);await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,'value = eval(data)\n');
  return {languageId:'python',version:1,isClosed:false,isUntitled:false,fileName:file,uri:uri(file),getText(){return this.text??'value = eval(data)\n';}};
 }
 return {root,c,v,settings,warnings,errors,logs,document,report:d=>defaultReportUri(v,d),read:d=>fs.readFile(defaultReportUri(v,d).fsPath,'utf8')};
}
test('crea y actualiza un único informe con alertas nuevas y resultado limpio',async t=>{
 const f=await fixture(t),d=await f.document();
 await f.c.analyzeDocument(d);const first=await f.read(d);
 assert.equal(path.basename(f.report(d).fsPath),'app.py-informe-seguridad.md');assert.match(first,/B307/);
 d.version++;d.text='value = 1\n';f.c.analyzeSource=async()=>clean;
 await f.c.analyzeDocument(d);const second=await f.read(d);
 assert.match(second,/\*\*Versión\*\* 2/);assert.match(second,/Hallazgos \(0\)/);assert.ok(!second.includes('B307'));
 d.version++;d.text='value = eval(data)\n';f.c.analyzeSource=async()=>vulnerable;await f.c.analyzeDocument(d);
 assert.match(await f.read(d),/B307/);
 assert.deepEqual((await fs.readdir(f.root)).sort(),['app.py','app.py-informe-seguridad.md']);assert.ok(f.c.state(d).last.report);
});
test('archivos de distintas carpetas y extensiones conservan informes independientes',async t=>{
 const f=await fixture(t),docs=await Promise.all(['app.py','sub/app.py','app.pyw'].map(n=>f.document(n)));
 await Promise.all(docs.map(d=>f.c.analyzeDocument(d)));
 for(const d of docs){const md=await f.read(d);assert.ok(md.includes(reportMarker(d.uri.toString())));}
 assert.equal(new Set(docs.map(d=>f.report(d).toString())).size,3);
});
test('el informe automático de un fragmento conserva el alcance y las omisiones',async t=>{
 const f=await fixture(t),d=await f.document();d.text='value = eval(data)\nbroken = (\n';
 f.c.analyzeSource=async()=>({...vulnerable,status:'parcial',syntax:'incompleta',coverage:{percent:50,codeLines:2,analyzedCodeLines:1,analyzed:[{start:1,end:1}],skipped:[{start:2,end:2,reason:'Sintaxis incompleta'}]}});
 await f.c.analyzeDocument(d,{trigger:'seleccion'});
 const md=await f.read(d);assert.match(md,/fragmento seleccionado/);assert.match(md,/\*\*Estado\*\* parcial/);assert.match(md,/50 %/);assert.match(md,/\*\*Sin analizar\*\* Línea 2/);
});
test('un fallo y un tiempo agotado sustituyen el informe previo sin aparentar revisión limpia',async t=>{
 const f=await fixture(t),d=await f.document();await f.c.analyzeDocument(d);
 for(const [code,status] of [['FAILED','error'],['TIMEOUT','tiempo-agotado']]){
  d.version++;f.c.analyzeSource=async()=>{throw Object.assign(Error('motor no disponible'),{code});};
  assert.equal(await f.c.analyzeDocument(d),null);
  const md=await f.read(d);assert.ok(md.includes('**Estado** '+status));assert.match(md,/motor no disponible/);assert.ok(!md.includes('B307'));assert.ok(!md.includes('Sin hallazgos en las líneas analizadas.'));
 }
});
test('cancelaciones y resultados desactualizados no reemplazan el informe vigente',async t=>{
 const f=await fixture(t),d=await f.document();await f.c.analyzeDocument(d);const previous=await f.read(d);
 let finish;f.c.analyzeSource=()=>new Promise(resolve=>finish=resolve);
 const pending=f.c.analyzeDocument(d);d.version++;finish(clean);assert.equal(await pending,null);assert.equal(await f.read(d),previous);
 f.c.analyzeSource=async()=>{throw Object.assign(Error('cancelado'),{code:'ABORTED'});};await f.c.analyzeDocument(d);assert.equal(await f.read(d),previous);
});
test('una escritura lenta antigua no puede sobrescribir la de un análisis nuevo',async t=>{
 const f=await fixture(t),d=await f.document();let release,entered;
 const started=new Promise(resolve=>entered=resolve),gate=new Promise(resolve=>release=resolve);
 const write=f.v.workspace.fs.writeFile;
 f.v.workspace.fs.writeFile=async(u,data)=>{if(Buffer.from(data).toString().includes('**Versión** 1')){entered();await gate;}return write(u,data);};
 const first=f.c.analyzeDocument(d);await started;
 d.version++;d.text='value = 1\n';f.c.analyzeSource=async()=>clean;const second=f.c.analyzeDocument(d);
 release();await Promise.all([first,second]);
 const md=await f.read(d);assert.match(md,/\*\*Versión\*\* 2/);assert.ok(!md.includes('B307'));assert.equal((await fs.readdir(f.root)).filter(n=>n.endsWith('.tmp')).length,0);
});
test('un error al guardar avisa una vez, conserva el análisis y permite reintentar',async t=>{
 const f=await fixture(t),d=await f.document(),write=f.v.workspace.fs.writeFile;
 f.v.workspace.fs.writeFile=async()=>{throw Object.assign(Error('permiso denegado'),{code:'EACCES'});};
 for(let i=0;i<2;i++){assert.equal((await f.c.analyzeDocument(d)).status,'completo');assert.ok(f.c.state(d).last);}
 assert.equal(f.errors.length,0);assert.equal(f.warnings.length,1);assert.match(f.warnings[0],/informe/);
 f.v.workspace.fs.writeFile=write;await f.c.analyzeDocument(d);assert.match(await f.read(d),/B307/);
});
test('respeta un Markdown ajeno, la opción deshabilitada y los documentos sin ruta',async t=>{
 const f=await fixture(t),d=await f.document(),target=f.report(d);
 await fs.writeFile(target.fsPath,'Mis notas');await f.c.analyzeDocument(d);assert.equal(await fs.readFile(target.fsPath,'utf8'),'Mis notas');assert.match(f.warnings[0],/no es un informe/);
 const other=await f.document('otro.py');f.settings.autoReport=false;await f.c.analyzeDocument(other);await assert.rejects(f.read(other),{code:'ENOENT'});
 f.settings.autoReport=true;const untitled={...d,isUntitled:true,uri:{scheme:'untitled',path:'Untitled-1',toString:()=> 'untitled:Untitled-1'}};
 await f.c.analyzeDocument(untitled);assert.equal(f.report(untitled),null);assert.ok(f.logs.some(s=>s.includes('Guarda el archivo Python')));
});
