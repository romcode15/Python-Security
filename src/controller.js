'use strict';
const {analyzeSource}=require('./core/pipeline');
class Controller {
  constructor(vscode,output,analyze=analyzeSource) {
    this.vscode=vscode;this.output=output;this.analyzeSource=analyze;
    this.sequence=0;this.abort=null;this.last=null;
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
      this.last={uri:document.uri,version,result};
      this.output.appendLine(JSON.stringify({document:document.uri.toString(),version,...result},null,2));
      this.output.show(true);
      return result;
    } catch(error) {
      if (this.sequence!==sequence || error.code==='ABORTED' || document.isClosed || document.version!==version) return null;
      this.last=null;
      this.output.appendLine('Error: '+error.message);
      v.window.showErrorMessage('No se pudo analizar Python: '+error.message);
      return null;
    }
  }
  dispose() {this.sequence++;this.abort?.abort();}
}
module.exports={Controller};
