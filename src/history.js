'use strict';
const crypto=require('node:crypto'),fs=require('node:fs/promises'),path=require('node:path');
const {splitLines,countCodeLines}=require('./core/text');
function createRunRecord({documentId,context,trigger,source,result,status,error,timing={},documentVersion,lineOffset=0,columnOffset=0}) {
 const coverage=result?.coverage;
 return {id:crypto.randomUUID(),fecha:new Date().toISOString(),documento:documentId,contexto:context,disparador:trigger,versionDocumento:documentVersion??null,hashContenido:crypto.createHash('sha256').update(source,'utf8').digest('hex'),desplazamientoLineas:lineOffset,desplazamientoColumnas:columnOffset,
  tamano:{lineas:splitLines(source).length,lineasCodigo:countCodeLines(source),bytes:Buffer.byteLength(source,'utf8')},
  estado:status??result?.status??'error',sintaxis:result?.syntax??null,analizador:result?.analyzer?.id??'bandit',
  cobertura:coverage?{porcentaje:coverage.percent,lineasAnalizadas:coverage.analyzedCodeLines,lineasCodigo:coverage.codeLines,rangosAnalizados:coverage.analyzed,rangosOmitidos:coverage.skipped}:null,
  tiempos:{esperaMs:timing.waitMs??0,segmentacionMs:result?.timings?.segmentationMs??null,analisisMs:result?.timings?.analysisMs??null,procesamientoMs:result?.timings?.processingMs??timing.processingMs??null,totalMs:timing.totalMs??null},
  hallazgos:(result?.findings??[]).map(f=>({regla:f.rule,cwe:f.cwe,severidad:f.severity,confianza:f.confidence,linea:f.range.startLine+1,columna:f.range.startColumn+1,lineaFin:f.range.endLine+1,columnaFin:f.range.endColumn===null?null:f.range.endColumn+1,huella:f.fingerprint,mensaje:f.message})),
  error:error?String(error.message??error):null};
}
class RunLog {
 constructor(directory,{snapshots=true}={}){this.snapshots=snapshots;this.directory=directory;this.queue=Promise.resolve();}
 get runsFile(){return path.join(this.directory,'ejecuciones.jsonl');}
 append(record,source) {
  const task=this.queue.then(async()=>{await fs.mkdir(this.directory,{recursive:true});if(this.snapshots&&source!==undefined) {
    if(!/^[a-f0-9]{64}$/.test(record.hashContenido))throw new Error('Hash de contenido invalido');
    const folder=path.join(this.directory,'instantaneas');await fs.mkdir(folder,{recursive:true});
    record.instantanea=path.join(folder,record.hashContenido+'.py');
    await fs.writeFile(record.instantanea,source,{encoding:'utf8',flag:'wx',mode:0o600}).catch(e=>{if(e.code!=='EEXIST')throw e;});
  }
  await fs.appendFile(this.runsFile,JSON.stringify(record)+'\n','utf8');return record;});
  this.queue=task.catch(()=>{});return task;
 }
 async appendComparison(comparison) {
  const task=this.queue.then(async()=>{await fs.mkdir(this.directory,{recursive:true});await fs.appendFile(path.join(this.directory,'comparaciones.jsonl'),JSON.stringify({fecha:new Date().toISOString(),...comparison})+'\n','utf8');});
  this.queue=task.catch(()=>{});return task;
 }
 async lastTwoVersions(documentId) {
  const runs=(await this.list({documentId})).filter(r=>['completo','parcial'].includes(r.estado)&&r.disparador!=='seleccion');
  const after=runs.at(-1);if(!after)return null;
  const before=runs.slice(0,-1).reverse().find(r=>r.hashContenido!==after.hashContenido&&r.analizador===after.analizador);
  return before?{before,after}:null;
 }
 async list({documentId}={}) {
  await this.queue;let text;
  try{text=await fs.readFile(this.runsFile,'utf8');}catch(e){if(e.code==='ENOENT')return [];throw e;}
  return text.split('\n').filter(Boolean).map(line=>JSON.parse(line)).filter(r=>!documentId||r.documento===documentId);
 }
}
module.exports={createRunRecord,RunLog};
