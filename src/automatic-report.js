'use strict';
const path=require('node:path'),crypto=require('node:crypto');
const {formatMarkdownReport,reportMarker}=require('./markdown-report');

function defaultReportUri(vscode,document) {
 if(document.isUntitled||!document.uri?.path||!['file','vscode-remote'].includes(document.uri.scheme))return null;
 return vscode.Uri.joinPath(document.uri,'..',path.posix.basename(document.uri.path)+'-informe-seguridad.md');
}

class AutomaticReports {
 constructor(vscode,output){this.vscode=vscode;this.output=output;this.queues=new Map();this.warned=new Set();this.untitled=new Set();}
 async update(document,record,isCurrent) {
  const v=this.vscode;
  if(!v.workspace.fs||!v.Uri?.joinPath||!v.workspace.getConfiguration('pythonSecurity',document.uri).get('autoReport',true))return null;
  if(!isCurrent())return null;
  const destination=defaultReportUri(v,document);
  if(!destination) {
   const key=document.uri.toString();
   if(document.isUntitled&&!this.untitled.has(key)){
    this.untitled.add(key);this.output.appendLine('Guarda el archivo Python para crear su informe Markdown automático.');
   }
   return null;
  }
  const key=destination.toString();
  const task=(this.queues.get(key)||Promise.resolve()).then(async()=>{
   if(!isCurrent())return null;
   const temp=v.Uri.joinPath(destination,'..','.'+path.posix.basename(destination.path)+'.'+crypto.randomUUID()+'.tmp');
   try {
    let previous;
    try{previous=Buffer.from(await v.workspace.fs.readFile(destination)).toString('utf8');}
    catch(error){if(!['ENOENT','FileNotFound'].includes(error.code))throw error;}
    if(previous!==undefined&&!previous.includes(reportMarker(record.documento)))throw Error('El destino existente no es un informe de este archivo. Renómbralo para permitir el informe automático.');
    if(!isCurrent())return null;
    const label=v.workspace.asRelativePath?.(document.uri)??document.fileName??document.uri.toString();
    await v.workspace.fs.writeFile(temp,Buffer.from(formatMarkdownReport(record,label),'utf8'));
    if(!isCurrent())return null;
    await v.workspace.fs.rename(temp,destination,{overwrite:true});
    this.warned.delete(key);
    return destination;
   } finally {
    try{await v.workspace.fs.delete(temp);}catch(error){if(!['ENOENT','FileNotFound'].includes(error.code))this.output.appendLine('No se pudo retirar el temporal del informe: '+error.message);}
   }
  });
  // Serialize writes for this destination, even when a newer analysis finishes first.
  const queued=task.catch(()=>{});
  this.queues.set(key,queued);
  try{return await task;}
  catch(error){
   const message='No se pudo actualizar el informe '+destination.fsPath+': '+error.message;
   this.output.appendLine(message);
   if(!this.warned.has(key)){this.warned.add(key);void v.window.showWarningMessage(message);}
   return null;
  } finally {if(this.queues.get(key)===queued)this.queues.delete(key);}
 }
}
module.exports={AutomaticReports,defaultReportUri};
