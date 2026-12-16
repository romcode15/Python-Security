'use strict';
function compareRuns(before,after) {
 const pending=new Map();
 for(const f of before.hallazgos){const list=pending.get(f.huella)??[];list.push(f);pending.set(f.huella,list);}
 const persistentes=[],nuevos=[];
 for(const f of after.hallazgos){const list=pending.get(f.huella);if(list?.length)persistentes.push({antes:list.shift(),despues:f});else nuevos.push(f);}
 return {antes:{id:before.id,hashContenido:before.hashContenido,instantanea:before.instantanea,estado:before.estado},despues:{id:after.id,hashContenido:after.hashContenido,instantanea:after.instantanea,estado:after.estado},
  resueltos:[...pending.values()].flat(),persistentes,nuevos,
  advertencia:before.estado!=='completo'||after.estado!=='completo'?'La cobertura parcial puede explicar la desaparición de hallazgos.':null};
}
async function compareVersions(controller) {
 const v=controller.vscode,document=v.window.activeTextEditor?.document;
 if(!document||document.languageId!=='python'){v.window.showWarningMessage('Abre un documento Python para comparar versiones.');return null;}
 const result=await controller.analyzeCurrent();if(!result)return null;
 const pair=await controller.runLog?.lastTwoVersions(document.uri.toString());
 if(!pair){v.window.showInformationMessage('Se necesitan dos versiones distintas registradas del documento.');return null;}
 const last=controller.state(document).last;
 if(!last||last.version!==document.version||last.record.id!==pair.after.id){v.window.showWarningMessage('La versión cambió durante la comparación. Ejecuta el comando otra vez.');return null;}
 const comparison=compareRuns(pair.before,pair.after);
 await controller.runLog.appendComparison(comparison);
 controller.output.appendLine(JSON.stringify(comparison,null,2));
 controller.output.appendLine('Que una alerta desaparezca no prueba que la corrección sea segura ni conserve el comportamiento. Contrasta las instantáneas con otro analizador y pruebas funcionales.');
 controller.output.show(true);
 v.window.showInformationMessage('Comparación: '+comparison.resueltos.length+' resueltos, '+comparison.persistentes.length+' persistentes y '+comparison.nuevos.length+' nuevos.'+(comparison.advertencia?' '+comparison.advertencia:''));
 if(pair.before.instantanea&&pair.after.instantanea)await v.commands.executeCommand('vscode.diff',v.Uri.file(pair.before.instantanea),v.Uri.file(pair.after.instantanea),'Python Security: antes y después');
 return comparison;
}
module.exports={compareRuns,compareVersions};
