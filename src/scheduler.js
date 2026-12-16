'use strict';
class Scheduler {
 constructor(controller,vscode) {
  this.controller=controller;controller.scheduler=this;this.vscode=vscode;this.timers=new Map();this.listeners=[];
  const w=vscode.workspace;
  for(const [event,fn] of [
   ['onDidChangeTextDocument',e=>this.change(e)],
   ['onDidOpenTextDocument',d=>this.open(d)],
   ['onDidSaveTextDocument',d=>this.save(d)],
   ['onDidCloseTextDocument',d=>this.clear(d)]
  ])if(w[event])this.listeners.push(w[event](fn));
  for(const document of w.textDocuments??[])this.open(document);
 }
 eligible(d){return d.languageId==='python'&&!d.isClosed;}
 config(d){return this.vscode.workspace.getConfiguration('pythonSecurity',d.uri);}
 key(d){return d.uri.toString();}
 clear(d){clearTimeout(this.timers.get(this.key(d)));this.timers.delete(this.key(d));}
 launch(d,trigger,since=performance.now()){
  this.clear(d);
  void this.controller.analyzeDocument(d,{trigger,since}).catch(e=>this.controller.output.appendLine('Error de solicitud: '+e.message));
 }
 change(e){
  const d=e.document;if(!this.eligible(d)||!e.contentChanges.length)return;
  this.controller.state(d).abort?.abort();this.clear(d);
  if(this.config(d).get('trigger','edicion')!=='edicion')return;
  const since=performance.now(),delay=Math.max(100,Math.min(10000,this.config(d).get('debounceMs',1000)));
  this.timers.set(this.key(d),setTimeout(()=>this.launch(d,'edicion',since),delay));
 }
 open(d){if(this.eligible(d)&&this.config(d).get('trigger','edicion')!=='manual')this.launch(d,'apertura');}
 save(d){if(!this.eligible(d))return;const trigger=this.config(d).get('trigger','edicion');if(trigger==='guardado'||(trigger==='edicion'&&!this.timers.has(this.key(d))&&this.controller.state(d).last?.version!==d.version))this.launch(d,'guardado');}
 dispose(){for(const timer of this.timers.values())clearTimeout(timer);this.timers.clear();for(const listener of this.listeners)listener.dispose();}
}
module.exports={Scheduler};
