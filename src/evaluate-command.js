'use strict';
const path=require('node:path');
const {runEvaluation}=require('./evaluation'),{writeEvaluation,formatSummary}=require('./evaluation-export');
async function evaluateDataset(controller,folder) {
 const v=controller.vscode;
 if(!folder){const selected=await v.window.showOpenDialog({canSelectFolders:true,canSelectFiles:false,canSelectMany:false,title:'Seleccionar corpus etiquetado'});folder=selected?.[0];}
 if(!folder)return null;
 if(folder.scheme!=='file')throw Error('El corpus debe estar en una carpeta local.');
 const config=v.workspace.getConfiguration('pythonSecurity');
 try {
  return await v.window.withProgress({location:v.ProgressLocation.Notification,title:'Evaluando corpus',cancellable:true},async(progress,token)=>{
   const abort=new AbortController(),listener=token.onCancellationRequested(()=>abort.abort());
   try {
    if(token.isCancellationRequested)abort.abort();
    const evaluation=await runEvaluation(folder.fsPath,{pythonPath:config.get('pythonPath',''),timeoutMs:config.get('timeoutMs',20000),signal:abort.signal,
     onProgress:({index,total,id})=>progress.report({message:(index+1)+'/'+total+' '+id})});
    const files=await writeEvaluation(evaluation,path.join(folder.fsPath,'resultados'));
    controller.output.appendLine(formatSummary(evaluation)+'\n'+JSON.stringify(files));controller.output.show(true);
    return {evaluation,files};
   }finally{listener.dispose();}
  });
 }catch(error){if(error.code==='ABORTED')v.window.showInformationMessage('Evaluación cancelada.');else v.window.showErrorMessage('No se pudo evaluar: '+error.message);return null;}
}
module.exports={evaluateDataset};
