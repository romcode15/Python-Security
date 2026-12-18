'use strict';
const assert=require('node:assert/strict'),vscode=require('vscode'),fs=require('node:fs/promises'),path=require('node:path');
const evidence={started:new Date().toISOString(),success:false,checks:[],packageSha256:process.env.PYSEC_VSIX_SHA256};
function passed(name){evidence.checks.push(name);console.log('INSTALLED OK: '+name);}
async function waitFor(predicate) {
 const until=Date.now()+40000;
 while(Date.now()<until){if(await predicate())return;await new Promise(r=>setTimeout(r,50));}
 throw Error('Tiempo agotado esperando el resultado del análisis.');
}
exports.run=async()=>{
 try {
  const workspace=await fs.realpath(process.env.PYSEC_WORKSPACE);
  assert.equal((await fs.realpath(vscode.workspace.workspaceFolders[0].uri.fsPath)).toLowerCase(),workspace.toLowerCase());
  const app=vscode.Uri.file(path.join(workspace,'app.py'));
  const document=await vscode.workspace.openTextDocument(app);
  let editor=await vscode.window.showTextDocument(document);
  const extension=vscode.extensions.getExtension('grupo2-dsr.python-security-dsr');
  assert.ok(extension);
  await waitFor(()=>extension.isActive);
  const c=extension.exports;
  const rel=path.relative(process.env.PYSEC_EXTENSIONS,extension.extensionPath);
  assert.ok(!rel.startsWith('..')&&!path.isAbsolute(rel));
  assert.equal(c.context.extensionMode,vscode.ExtensionMode.Production);
  evidence.extension={id:extension.id,version:extension.packageJSON.version,path:extension.extensionPath,mode:c.context.extensionMode};
  evidence.environment={vscode:vscode.version,platform:process.platform,workspace};
  passed('La extensión instalada carga desde extensions con ExtensionMode.Production');
  await waitFor(()=>c.state(document).last?.version===document.version);
  assert.ok(c.state(document).last.result.findings.some(f=>f.rule==='B307'));
  const initial=vscode.languages.getDiagnostics(document.uri).find(d=>(d.code?.value??d.code)==='B307');
  assert.ok(initial);assert.equal(initial.range.start.line,6);
  passed('Activación y análisis automático al abrir el proyecto independiente');
  const automaticFile=path.join(workspace,'app.py-informe-seguridad.md');
  const readAutomatic=()=>fs.readFile(automaticFile,'utf8');
  await waitFor(async()=>{try{return (await readAutomatic()).includes('**Versión** '+document.version);}catch{return false;}});
  assert.match(await readAutomatic(),/B307/);
  passed('El análisis automático crea app.py-informe-seguridad.md junto al archivo');
  const config=vscode.workspace.getConfiguration('pythonSecurity',document.uri);
  const python=config.get('pythonPath');
  assert.ok(python.startsWith(workspace));
  await config.update('trigger','manual',vscode.ConfigurationTarget.Workspace);
  const replace=async text=>{
   const edit=new vscode.WorkspaceEdit();
   edit.replace(document.uri,new vscode.Range(0,0,document.lineCount-1,document.lineAt(document.lineCount-1).text.length),text);
   await vscode.workspace.applyEdit(edit);
  };
  const reportDir=path.join(workspace,'reportes');await fs.mkdir(reportDir,{recursive:true});
  const exportReport=async name=>{
   const destination=vscode.Uri.file(path.join(reportDir,name+'.md'));
   const saved=await vscode.commands.executeCommand('pythonSecurity.exportMarkdown',destination);
   assert.ok(saved);return fs.readFile(destination.fsPath,'utf8');
  };
  await replace('data = input()\nvalue = eval(data)\n');
  assert.equal(document.isDirty,true);
  await vscode.commands.executeCommand('pythonSecurity.analyze');
  const finding=vscode.languages.getDiagnostics(document.uri).find(d=>(d.code?.value??d.code)==='B307');
  assert.ok(finding);assert.equal(finding.range.start.line,1);assert.equal(finding.range.start.character,8);
  assert.match(finding.message,/Recomendación revisable/);
  const full=await exportReport('completo');
  assert.ok(full.includes('L2:C9–L2:C19'));assert.ok(full.includes('**Estado** completo'));
  assert.ok((await readAutomatic()).includes('L2:C9–L2:C19'));
  passed('Análisis manual de cambios sin guardar, diagnóstico y exportación completa');
  await replace('value = 1\n');
  const comparison=await vscode.commands.executeCommand('pythonSecurity.compareVersions');
  assert.ok(comparison.resueltos.some(f=>f.regla==='B307'));
  assert.ok(comparison.antes.instantanea&&comparison.despues.instantanea);
  editor=await vscode.window.showTextDocument(document);
  assert.equal(vscode.languages.getDiagnostics(document.uri).length,0);
  const clean=await exportReport('limpio');assert.ok(clean.includes('Hallazgos (0)'));
  const autoClean=await readAutomatic();
  assert.match(autoClean,/Hallazgos \(0\)/);assert.ok(!autoClean.includes('B307'));
  passed('Comparación de versiones, instantáneas y limpieza de diagnósticos');
  passed('El informe automático se actualiza en el mismo archivo al corregir el código');
  await replace('def check():\n    value = eval(data)\n    broken = (\n');
  editor.selection=new vscode.Selection(1,4,2,14);
  const partial=await vscode.commands.executeCommand('pythonSecurity.analyzeSelection');
  assert.equal(partial.coverage.percent,50);assert.equal(partial.status,'parcial');
  const selected=vscode.languages.getDiagnostics(document.uri).find(d=>(d.code?.value??d.code)==='B307');
  assert.equal(selected.range.start.line,1);assert.equal(selected.range.start.character,12);
  const omitted=vscode.languages.getDiagnostics(document.uri).find(d=>d.code==='cobertura');
  assert.equal(omitted.range.start.line,2);
  await vscode.commands.executeCommand('pythonSecurity.showCoverage');
  const fragment=await exportReport('fragmento');
  assert.ok(fragment.includes('fragmento seleccionado (líneas 2–3)'));
  assert.ok(fragment.includes('L2:C13–L2:C23'));
  const autoPartial=await readAutomatic();
  assert.ok(autoPartial.includes('**Estado** parcial'));assert.ok(autoPartial.includes('L2:C13–L2:C23'));
  passed('Fragmento incompleto, sangría, cobertura y coordenadas del informe');
  await config.update('pythonPath','__pysec_no_python__',vscode.ConfigurationTarget.Workspace);
  await replace('value = 2\n');
  const failed=await exportReport('fallido');assert.ok(failed.includes('**Estado** error'));
  assert.ok(!failed.includes('Sin hallazgos en las líneas analizadas.'));
  assert.ok((await readAutomatic()).includes('**Estado** error'));
  assert.ok(!(await readAutomatic()).includes('B307'));
  await config.update('pythonPath',python,vscode.ConfigurationTarget.Workspace);
  passed('Mensaje de error y exportación fallida ante un intérprete inexistente');
  const actualPython=await require('node:util').promisify(require('node:child_process').execFile)(python,['-I','-c','import sys, bandit; print(sys.version.split()[0]); print(bandit.__version__)'],{windowsHide:true});
  evidence.environment.pythonAndBandit=actualPython.stdout.trim().split(/\r?\n/);
  await config.update('trigger','edicion',vscode.ConfigurationTarget.Workspace);
  await config.update('debounceMs',1000,vscode.ConfigurationTarget.Workspace);
  // A second file with the same name in another folder has its own report.
  const child=path.join(workspace,'subproyecto');await fs.mkdir(child,{recursive:true});
  const childFile=path.join(child,'app.py');await fs.writeFile(childFile,'value = eval(data)\n');
  const childDocument=await vscode.workspace.openTextDocument(vscode.Uri.file(childFile));
  await vscode.window.showTextDocument(childDocument);
  await vscode.commands.executeCommand('pythonSecurity.analyze');
  const childReport=await fs.readFile(path.join(child,'app.py-informe-seguridad.md'),'utf8');
  assert.ok(childReport.includes('B307'));assert.ok(childReport.includes('subproyecto'));
  assert.ok((await readAutomatic()).includes('**Estado** error'));
  assert.equal((await fs.readdir(workspace)).filter(n=>n==='app.py-informe-seguridad.md').length,1);
  assert.ok(!(await fs.readdir(workspace)).some(n=>n.endsWith('.tmp')));
  passed('Dos archivos con el mismo nombre en carpetas distintas conservan informes independientes');
  evidence.success=true;
 }catch(error){evidence.error=error.stack;throw error;}
 finally{evidence.finished=new Date().toISOString();await fs.writeFile(process.env.PYSEC_RESULT_FILE,JSON.stringify(evidence,null,2),'utf8');}
};
