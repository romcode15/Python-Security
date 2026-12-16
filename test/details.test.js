'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {detailText,listFindings}=require('../src/finding-details');
const {createFinding}=require('../src/core/finding');
test('cada regla tiene explicación y recomendación, incluso si es desconocida',()=>{
 for(const rule of ['B307','UNKNOWN']) {
  const text=detailText(createFinding({analyzer:'bandit',rule,message:'Mensaje del motor',severity:'HIGH'},['eval(x)']));
  assert.match(text,/Severidad: ALTA/);assert.match(text,/Explicación:/);assert.match(text,/Recomendación revisable:/);
 }
});
test('la selección de la lista consulta el detalle sin modificar código',async()=>{
 const messages=[],doc={version:1,uri:{toString:()=> 'doc'}},f=createFinding({rule:'B307',severity:'MEDIUM'},['eval(x)']);
 const last={version:1,displayResult:{findings:[f]}};
 const controller={state:()=>({last}),vscode:{window:{activeTextEditor:{document:doc},showQuickPick:async items=>{assert.match(items[0].label,/MEDIA/);return items[0]},showInformationMessage:m=>messages.push(m)}}};
 const text=await listFindings(controller);assert.match(text,/B307/);assert.equal(messages.length,1);
 doc.version++;await listFindings(controller);assert.match(messages[1],/versión actual/);
});
