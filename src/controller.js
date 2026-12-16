'use strict';
const {analyzeSource}=require('./core/pipeline');
class Controller {
  constructor(vscode,output,analyze=analyzeSource) {
    this.vscode=vscode;this.output=output;this.analyzeSource=analyze;
    this.sequence=0;this.abort=null;this.last=null;this.states=new Map();this.disposed=false;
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
    if(!editor.selection || editor.selection.isEmpty){this.vscode.window.showWarningMessage('Selecciona c?digo para analizar.');return null;}
    return this.analyzeDocument(editor.document,{selection:editor.selection,trigger:'seleccion'});
  }
  async analyzeDocument(document,{selection=null,trigger='manual',since=performance.now()}={}) {
    const v=this.vscode;
    const {prepareSource,offsetResult}=require('./core/selection');
    const scope=prepareSource(v,document,selection);
    const state=this.state(document);
    const sequence=++state.sequence;
    state.abort?.abort();
    const abort=new AbortController();this.abort=abort;state.abort=abort;
    const version=document.version,source=scope.source;
    const config=v.workspace.getConfiguration('pythonSecurity',document.uri);
    try {
      const result=await this.analyzeSource(source,{
        pythonPath:config.get('pythonPath',''),
        timeoutMs:config.get('timeoutMs',20000),signal:abort.signal});
      if (document.isClosed || document.version!==version || state.sequence!==sequence || this.disposed) return null;
      if(this.collection) {
        const {buildDiagnostics}=require('./ui');
        this.collection.set(document.uri,buildDiagnostics(v,document,offsetResult(result,scope)));
      }
      this.last={uri:document.uri,version,result,displayResult:offsetResult(result,scope),scope,source,trigger};state.last=this.last;
      this.output.appendLine(JSON.stringify({document:document.uri.toString(),version,scope:scope.label,...result},null,2));
      this.output.show(true);
      return result;
    } catch(error) {
      if (state.sequence!==sequence || this.disposed || error.code==='ABORTED' || document.isClosed || document.version!==version) return null;
      this.last=null;state.last=null;
      this.collection?.delete(document.uri);
      this.output.appendLine('Error: '+error.message);
      v.window.showErrorMessage('No se pudo analizar Python: '+error.message);
      return null;
    }
  }
  showCoverage() {
    const {formatCoverage}=require('./ui');
    const doc=this.vscode.window.activeTextEditor?.document;
    if (!doc || !this.last || this.last.uri.toString()!==doc.uri.toString() || this.last.version!==doc.version) {
      this.vscode.window.showInformationMessage('Analiza la versi?n actual para consultar la cobertura.');return;
    }
    this.output.appendLine(this.last.scope.label+String.fromCharCode(10)+formatCoverage(this.last.displayResult));this.output.show(true);
  }
  dispose() {this.disposed=true;this.sequence++;for(const state of this.states.values())state.abort?.abort();this.states.clear();this.collection?.dispose();this.closed?.dispose();}
}
module.exports={Controller};
