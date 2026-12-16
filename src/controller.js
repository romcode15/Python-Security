'use strict';
const {analyzeSource}=require('./core/pipeline');
class Controller {
  constructor(vscode,output,analyze=analyzeSource) {
    this.vscode=vscode;this.output=output;this.analyzeSource=analyze;
    this.sequence=0;this.abort=null;this.last=null;
    this.collection=vscode.languages?.createDiagnosticCollection('python-security');
    this.closed=vscode.workspace.onDidCloseTextDocument?.(document=>{
      this.collection?.delete(document.uri);
      if (this.last?.uri.toString()===document.uri.toString()) this.last=null;
    });
  }
  async analyzeCurrent() {
    const v=this.vscode,document=v.window.activeTextEditor?.document;
    if (!document || document.languageId!=='python') {
      v.window.showWarningMessage('Abre un documento Python para analizar.');
      return null;
    }
    const sequence=++this.sequence;
    this.abort?.abort();
    const abort=new AbortController();this.abort=abort;
    const version=document.version,source=document.getText();
    const config=v.workspace.getConfiguration('pythonSecurity',document.uri);
    try {
      const result=await this.analyzeSource(source,{
        pythonPath:config.get('pythonPath',''),
        timeoutMs:config.get('timeoutMs',20000),signal:abort.signal});
      if (document.isClosed || document.version!==version || this.sequence!==sequence) return null;
      if(this.collection) {
        const {buildDiagnostics}=require('./ui');
        this.collection.set(document.uri,buildDiagnostics(v,document,result));
      }
      this.last={uri:document.uri,version,result};
      this.output.appendLine(JSON.stringify({document:document.uri.toString(),version,...result},null,2));
      this.output.show(true);
      return result;
    } catch(error) {
      if (this.sequence!==sequence || error.code==='ABORTED' || document.isClosed || document.version!==version) return null;
      this.last=null;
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
    this.output.appendLine(formatCoverage(this.last.result));this.output.show(true);
  }
  dispose() {this.sequence++;this.abort?.abort();this.collection?.dispose();this.closed?.dispose();}
}
module.exports={Controller};
