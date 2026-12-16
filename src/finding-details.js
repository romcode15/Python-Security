'use strict';
const {describeFinding,SEVERITY_LABEL}=require('./knowledge');
function current(controller) {
 const document=controller.vscode.window.activeTextEditor?.document;
 if(!document)return null;
 const last=controller.state(document).last;
 if(!last||last.version!==document.version)return null;
 return {document,last};
}
function detailText(finding) {
 const text=describeFinding(finding);
 return [text.title,'Severidad: '+SEVERITY_LABEL[finding.severity],'Regla: '+finding.rule,
  'Analizador: '+finding.analyzer,...(finding.cwe?['CWE: '+finding.cwe]:[]),
  'Explicación: '+text.explanation,'Recomendación revisable: '+text.recommendation].join('\n\n');
}
async function listFindings(controller) {
 const data=current(controller);
 if(!data){controller.vscode.window.showInformationMessage('Analiza la versión actual para consultar los hallazgos.');return;}
 const findings=data.last.displayResult.findings;
 if(!findings.length){controller.vscode.window.showInformationMessage('Sin hallazgos en las líneas analizadas.');return;}
 const items=findings.map((f,index)=>({label:'$(shield) '+SEVERITY_LABEL[f.severity]+' · '+f.rule,
  description:'Línea '+(f.range.startLine+1)+(f.cwe?' · '+f.cwe:''),detail:describeFinding(f).title,index}));
 const choice=await controller.vscode.window.showQuickPick(items,{title:'Hallazgos de Python Security',placeHolder:'Selecciona con las flechas y pulsa Enter',matchOnDescription:true,matchOnDetail:true});
 if(choice)return showFindingDetail(controller,data.document.uri.toString(),choice.index);
}
function showFindingDetail(controller,uri,index) {
 const data=current(controller);
 if(!data||data.document.uri.toString()!==uri)return;
 const finding=data.last.displayResult.findings[index];if(!finding)return;
 const text=detailText(finding);
 controller.vscode.window.showInformationMessage(text,{modal:true});
 return text;
}
module.exports={detailText,listFindings,showFindingDetail};
