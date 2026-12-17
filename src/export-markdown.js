'use strict';
const path=require('node:path'),{formatMarkdownReport}=require('./markdown-report');
async function exportMarkdown(controller,destination) {
 const v=controller.vscode,document=v.window.activeTextEditor?.document;
 if(!document||document.languageId!=='python'){v.window.showWarningMessage('Abre un documento Python para exportar.');return null;}
 try {
  let state=controller.state(document);
  if(state.last?.version!==document.version||state.last.sequence!==state.sequence)await controller.analyzeCurrent();
  state=controller.state(document);
  const last=state.last;
  const record=last?.version===document.version?last.record:[...controller.runs].reverse().find(r=>r.documento===document.uri.toString()&&r.versionDocumento===document.version&&['error','tiempo-agotado'].includes(r.estado));
  if(!record||document.isClosed||record.versionDocumento!==document.version){v.window.showWarningMessage('El documento cambió. Ejecuta la exportación otra vez.');return null;}
  const sequence=state.sequence;
  if(!destination){
   const name=path.basename(document.fileName??'documento.py',path.extname(document.fileName??'documento.py'))+'-informe-seguridad.md';
   const defaultUri=document.isUntitled?undefined:v.Uri.joinPath(document.uri,'..',name);
   destination=await v.window.showSaveDialog({defaultUri,filters:{Markdown:['md']},saveLabel:'Exportar informe'});
  }
  if(!destination)return null;
  if(path.posix.extname(destination.path).toLowerCase()!=='.md')throw Error('El destino debe terminar en .md.');
  if(destination.toString()===document.uri.toString())throw Error('Elige un destino distinto del documento analizado.');
  if(document.isClosed||document.version!==record.versionDocumento||controller.state(document).sequence!==sequence){v.window.showWarningMessage('El documento o el análisis cambió al elegir el destino. Exporta de nuevo.');return null;}
  const label=v.workspace.asRelativePath?.(document.uri)??document.fileName??document.uri.toString();
  const markdown=formatMarkdownReport(record,label);
  await v.workspace.fs.writeFile(destination,Buffer.from(markdown,'utf8'));
  v.window.showInformationMessage('Informe Markdown exportado.');
  return {uri:destination,record,markdown};
 }catch(error){v.window.showErrorMessage('No se pudo exportar el informe: '+error.message);return null;}
}
module.exports={exportMarkdown};
