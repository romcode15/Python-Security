'use strict';
function buildDiagnostics(vscode,document,result) {
  const diagnostics=result.findings.map(f=>{
    const last=document.lineCount-1;
    const startLine=Math.min(last,Math.max(0,f.range.startLine));
    const endLine=Math.min(last,Math.max(startLine,f.range.endLine));
    const start=Math.min(f.range.startColumn,document.lineAt(startLine).text.length);
    const end=Math.min(f.range.endColumn??document.lineAt(endLine).text.length,document.lineAt(endLine).text.length);
    const range=new vscode.Range(startLine,start,endLine,Math.max(endLine===startLine?start:0,end));
    const severity={HIGH:vscode.DiagnosticSeverity.Error,MEDIUM:vscode.DiagnosticSeverity.Warning,LOW:vscode.DiagnosticSeverity.Information,UNDEFINED:vscode.DiagnosticSeverity.Information};
    const diagnostic=new vscode.Diagnostic(range,'['+f.severity+'] '+f.message+(f.cwe?' · '+f.cwe:''),severity[f.severity]);
    const info=require('./knowledge').describeFinding(f);
    diagnostic.message+='\n'+info.explanation+'\nRecomendación revisable: '+info.recommendation;
    diagnostic.source='Python Security · '+result.analyzer.name;
    diagnostic.code=f.documentation?{value:f.rule,target:vscode.Uri.parse(f.documentation)}:f.rule;
    return diagnostic;
  });
  for(const skipped of result.coverage?.skipped??[]) {
    const start=Math.min(document.lineCount-1,skipped.start-1);
    const end=Math.min(document.lineCount-1,skipped.end-1);
    const diagnostic=new vscode.Diagnostic(new vscode.Range(start,0,end,document.lineAt(end).text.length),
      '[Sin analizar] '+skipped.reason,vscode.DiagnosticSeverity.Information);
    diagnostic.source='Python Security · cobertura';diagnostic.code='cobertura';
    diagnostics.push(diagnostic);
  }
  return diagnostics;
}
function formatCoverage(result) {
  if(!result.coverage)return 'No hay datos de cobertura.';
  const c=result.coverage;
  return ['Estado: '+result.status,'Cobertura: '+c.percent+' % ('+c.analyzedCodeLines+'/'+c.codeLines+' líneas de código)',
    ...c.analyzed.map(r=>'Analizado: líneas '+r.start+'–'+r.end),
    ...c.skipped.map(r=>'Sin analizar: líneas '+r.start+'–'+r.end+'. '+r.reason)].join('\n');
}
module.exports={buildDiagnostics,formatCoverage};
