'use strict';
function buildDiagnostics(vscode,document,result) {
  return result.findings.map(f=>{
    const last=document.lineCount-1;
    const startLine=Math.min(last,Math.max(0,f.range.startLine));
    const endLine=Math.min(last,Math.max(startLine,f.range.endLine));
    const start=Math.min(f.range.startColumn,document.lineAt(startLine).text.length);
    const end=Math.min(f.range.endColumn??document.lineAt(endLine).text.length,document.lineAt(endLine).text.length);
    const range=new vscode.Range(startLine,start,endLine,Math.max(endLine===startLine?start:0,end));
    const severity={
      HIGH:vscode.DiagnosticSeverity.Error,
      MEDIUM:vscode.DiagnosticSeverity.Warning,
      LOW:vscode.DiagnosticSeverity.Information,
      UNDEFINED:vscode.DiagnosticSeverity.Information};
    const diagnostic=new vscode.Diagnostic(range,'['+f.severity+'] '+f.message+(f.cwe?' · '+f.cwe:''),severity[f.severity]);
    diagnostic.source='Python Security · '+result.analyzer.name;
    diagnostic.code=f.documentation?{value:f.rule,target:vscode.Uri.parse(f.documentation)}:f.rule;
    return diagnostic;
  });
}
module.exports={buildDiagnostics};
