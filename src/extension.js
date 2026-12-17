'use strict';
function activate(context) {
  const vscode=require('vscode');
  const output=vscode.window.createOutputChannel('Python Security DSR');
  const {Controller}=require('./controller');
  const controller=new Controller(vscode,output,undefined,context);
  context.subscriptions.push(output,controller,
    vscode.commands.registerCommand('pythonSecurity.exportMarkdown',destination=>require('./export-markdown').exportMarkdown(controller,destination)),
    vscode.commands.registerCommand('pythonSecurity.evaluateDataset',folder=>require('./evaluate-command').evaluateDataset(controller,folder)),
    vscode.commands.registerCommand('pythonSecurity.compareVersions',()=>require('./comparison').compareVersions(controller)),
    vscode.commands.registerCommand('pythonSecurity.listFindings',()=>require('./finding-details').listFindings(controller)),
    vscode.commands.registerCommand('pythonSecurity.showFindingDetail',(uri,index)=>require('./finding-details').showFindingDetail(controller,uri,index)),
    vscode.commands.registerCommand('pythonSecurity.analyzeSelection',()=>controller.analyzeSelection()),
    vscode.commands.registerCommand('pythonSecurity.showCoverage',()=>controller.showCoverage()),
    vscode.commands.registerCommand('pythonSecurity.analyze',()=>controller.analyzeCurrent()));
  const {Scheduler}=require('./scheduler');
  context.subscriptions.push(new Scheduler(controller,vscode));
  output.appendLine('Python Security DSR activada.');
  return controller;
}
function deactivate() {}
module.exports={activate,deactivate};
