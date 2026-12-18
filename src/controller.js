'use strict';
const {analyzeSource}=require('./core/pipeline');
class Controller {
  constructor(vscode,output,analyze=analyzeSource,context=null) {
    this.vscode=vscode;this.output=output;this.analyzeSource=analyze;this.context=context;this.runs=[];this.runLog=null;
    this.sequence=0;this.abort=null;this.last=null;this.states=new Map();this.disposed=false;
    this.reports=new (require('./automatic-report').AutomaticReports)(vscode,output);
    this.collection=vscode.languages?.createDiagnosticCollection('python-security');
    this.closed=vscode.workspace.onDidCloseTextDocument?.(document=>{
      this.state(document).abort?.abort();this.states.delete(document.uri.toString());
      this.collection?.delete(document.uri);
      if (this.last?.uri.toString()===document.uri.toString()) this.last=null;
    });
  }
  state(document) {
    const key=document.uri.toString();
    if(!this.states.has(key))this.states.set(key,{sequence:0,abort:null,last:null});
    return this.states.get(key);
  }
  async analyzeCurrent() {
    const v=this.vscode,document=v.window.activeTextEditor?.document;
    if (!document || document.languageId!=='python') {
      v.window.showWarningMessage('Abre un documento Python para analizar.');
      return null;
    }
    return this.analyzeDocument(document);
  }
  async analyzeSelection() {
    const editor=this.vscode.window.activeTextEditor;
    if(!editor || editor.document.languageId!=='python') {this.vscode.window.showWarningMessage('Abre un documento Python.');return null;}
    if(!editor.selection || editor.selection.isEmpty){this.vscode.window.showWarningMessage('Selecciona código para analizar.');return null;}
    return this.analyzeDocument(editor.document,{selection:editor.selection,trigger:'seleccion'});
  }
  async analyzeDocument(document,{selection=null,trigger='manual',since=performance.now()}={}) {
    const v=this.vscode;
    const {prepareSource,offsetResult}=require('./core/selection');
    this.scheduler?.clear(document);
    const scope=prepareSource(v,document,selection);
    const startedAt=performance.now();
    const state=this.state(document);
    const sequence=++state.sequence;
    state.abort?.abort();
    const abort=new AbortController();this.abort=abort;state.abort=abort;
    const version=document.version,source=scope.source;
    const base={documentId:document.uri.toString(),context:scope.context,trigger,source,documentVersion:version,lineOffset:scope.lineOffset,columnOffset:scope.columnOffset};
    const config=v.workspace.getConfiguration('pythonSecurity',document.uri);
    const isCurrent=()=>!document.isClosed&&document.version===version&&state.sequence===sequence&&!this.disposed&&!abort.signal.aborted;
    try {
      const result=await this.analyzeSource(source,{
        pythonPath:config.get('pythonPath',''),
        timeoutMs:config.get('timeoutMs',20000),signal:abort.signal});
      if (document.isClosed || document.version!==version || state.sequence!==sequence || this.disposed) {await this.recordRun({...base,result:offsetResult(result,scope),status:'descartado'},startedAt,since);return null;}
      if(this.collection) {
        const {buildDiagnostics}=require('./ui');
        this.collection.set(document.uri,buildDiagnostics(v,document,offsetResult(result,scope)));
      }
      const record=await this.recordRun({...base,result:offsetResult(result,scope)},startedAt,since);
      if(state.sequence!==sequence || document.isClosed || document.version!==version || this.disposed)return null;
      const last={uri:document.uri,version,result,displayResult:offsetResult(result,scope),scope,source,trigger,record,sequence};
      this.last=last;state.last=last;
      last.report=await this.reports.update(document,record,isCurrent);
      if(!isCurrent())return null;
      this.output.appendLine(JSON.stringify({document:document.uri.toString(),version,scope:scope.label,...result},null,2));
      if(trigger==='manual'||trigger==='seleccion')this.output.show(true);
      return result;
    } catch(error) {
      const record=await this.recordRun({...base,status:error.code==='ABORTED'?'cancelado':error.code==='TIMEOUT'?'tiempo-agotado':'error',error},startedAt,since);
      if (state.sequence!==sequence || this.disposed || error.code==='ABORTED' || document.isClosed || document.version!==version) return null;
      this.last=null;state.last=null;
      this.collection?.delete(document.uri);
      await this.reports.update(document,record,isCurrent);
      if(!isCurrent())return null;
      this.output.appendLine('Error: '+error.message);
      v.window.showErrorMessage('No se pudo analizar Python: '+error.message);
      return null;
    }
  }
  async recordRun(base,startedAt,since) {
    const {createRunRecord,RunLog}=require('./history');
    const now=performance.now();
    const record=createRunRecord({...base,timing:{waitMs:Math.max(0,startedAt-since),processingMs:now-startedAt,totalMs:now-since}});
    this.runs.push(record);
    if(this.context?.globalStorageUri) {
      const config=this.vscode.workspace.getConfiguration('pythonSecurity');
      const path=require('node:path');
      const configured=config.get('logDirectory','').trim();
      const root=this.vscode.workspace.workspaceFolders?.[0]?.uri.fsPath??this.context.globalStorageUri.fsPath;
      const directory=configured?path.resolve(root,configured):path.join(this.context.globalStorageUri.fsPath,'registros');
      const snapshots=config.get('saveSnapshots',true);
      if(!this.runLog||this.runLog.directory!==directory||this.runLog.snapshots!==snapshots)this.runLog=new RunLog(directory,{snapshots});
      try{await this.runLog.append(record,base.source);}catch(error){this.output.appendLine('No se pudo guardar el registro: '+error.message);}
    }
    return record;
  }
  showCoverage() {
    const {formatCoverage}=require('./ui');
    const doc=this.vscode.window.activeTextEditor?.document;
    const last=doc&&this.state(doc).last;
    if (!doc || !last || last.uri.toString()!==doc.uri.toString() || last.version!==doc.version) {
      this.vscode.window.showInformationMessage('Analiza la versión actual para consultar la cobertura.');return;
    }
    this.output.appendLine(last.scope.label+String.fromCharCode(10)+formatCoverage(last.displayResult));this.output.show(true);
  }
  dispose() {this.disposed=true;this.sequence++;for(const state of this.states.values())state.abort?.abort();this.states.clear();this.collection?.dispose();this.closed?.dispose();}
}
module.exports={Controller};
