'use strict';
const {dedent,splitLines}=require('./text');
function prepareSource(vscode,document,selection=null) {
 if(!selection)return {source:document.getText(),lineOffset:0,columnOffset:0,context:document.isUntitled?'fragmento':'archivo',label:'archivo completo'};
 if(selection.isEmpty)throw new Error('Selecciona líneas de código Python para analizar.');
 const end=selection.end.character===0&&selection.end.line>selection.start.line?selection.end.line-1:selection.end.line;
 const range=new vscode.Range(selection.start.line,0,end,document.lineAt(end).text.length);
 const trimmed=dedent(document.getText(range));
 return {source:trimmed.text,lineOffset:selection.start.line,columnOffset:trimmed.indent,context:'fragmento',label:'fragmento seleccionado, líneas '+(selection.start.line+1)+'–'+(end+1),lineCount:splitLines(trimmed.text).length};
}
function offsetResult(result,{lineOffset=0,columnOffset=0}={}) {
 return {...result,findings:result.findings.map(f=>({...f,range:{...f.range,startLine:f.range.startLine+lineOffset,endLine:f.range.endLine+lineOffset,startColumn:f.range.startColumn+columnOffset,endColumn:f.range.endColumn===null?null:f.range.endColumn+columnOffset}})),
 coverage:result.coverage?{...result.coverage,analyzed:result.coverage.analyzed.map(r=>({...r,start:r.start+lineOffset,end:r.end+lineOffset})),skipped:result.coverage.skipped.map(r=>({...r,start:r.start+lineOffset,end:r.end+lineOffset,errorLine:r.errorLine==null?null:r.errorLine+lineOffset}))}:undefined};
}
module.exports={prepareSource,offsetResult};
