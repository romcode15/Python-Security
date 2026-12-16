'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
async function loadDataset(directory) {
 const root=await fs.realpath(directory);
 const text=await fs.readFile(path.join(root,'etiquetas.json'),'utf8');
 const manifest=JSON.parse(text);
 if(!Array.isArray(manifest.casos)||!manifest.casos.length)throw Error('El manifiesto requiere casos.');
 const ids=new Set(),files=new Set(),cases=[];
 for(const item of manifest.casos) {
  if(typeof item.id!=='string'||!item.id||ids.has(item.id))throw Error('Identificador ausente o duplicado.');
  ids.add(item.id);
  if(typeof item.archivo!=='string'||!item.archivo.endsWith('.py'))throw Error('Archivo Python requerido.');
  const file=await fs.realpath(path.resolve(root,item.archivo));
  const relative=path.relative(root,file);
  if(relative.startsWith('..')||path.isAbsolute(relative)||files.has(file))throw Error('Ruta fuera del corpus o duplicada.');
  files.add(file);
  if(!['seguro','vulnerable'].includes(item.etiqueta)||!['archivo','fragmento'].includes(item.contexto)||!['completo','incompleto'].includes(item.completitud))throw Error('Etiqueta, contexto o completitud inválidos.');
  if(!item.procedencia?.tipo||!item.procedencia?.herramienta||!item.procedencia?.especificacion)throw Error('Procedencia requerida.');
  if(!Array.isArray(item.esperados)||(item.etiqueta==='vulnerable'&&!item.esperados.length))throw Error('Faltan ubicaciones esperadas.');
  const expected=item.esperados.map(e=>{
   if(!Number.isInteger(e.linea)||e.linea<1||(!e.regla&&!/^CWE-\d+$/.test(e.cwe??''))||!Number.isInteger(e.tolerancia??0)||(e.tolerancia??0)<0)throw Error('Ubicación esperada inválida.');
   return {line:e.linea,rule:e.regla??null,cwe:e.cwe??null,tolerance:e.tolerancia??0};
  });
  const source=await fs.readFile(file,'utf8');
  const hash=crypto.createHash('sha256').update(source).digest('hex');
  if(item.sha256&&item.sha256!==hash)throw Error('El hash no coincide con el caso '+item.id);
  cases.push({id:item.id,file,label:item.etiqueta,context:item.contexto,completeness:item.completitud,provenance:item.procedencia,expected,hash});
 }
 return {root,cases,warnings:[],hash:crypto.createHash('sha256').update(text).digest('hex'),description:manifest.descripcion};
}
module.exports={loadDataset};
