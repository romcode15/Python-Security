'use strict';
const crypto=require('node:crypto'),fs=require('node:fs/promises'),path=require('node:path');
const {splitLines,countCodeLines}=require('./core/text');
function createRunRecord({documentId,context,trigger,source,result,status,error,timing={}}) {
 const coverage=result?.coverage;
 return {id:crypto.randomUUID(),fecha:new Date().toISOString(),documento:documentId,contexto:context,disparador:trigger,
  tamano:{lineas:splitLines(source).length,lineasCodigo:countCodeLines(source),bytes:Buffer.byteLength(source,'utf8')},
  estado:status??result?.status??'error',sintaxis:result?.syntax??null,analizador:result?.analyzer?.id??'bandit',
  cobertura:coverage?{porcentaje:coverage.percent,lineasAnalizadas:coverage.analyzedCodeLines,lineasCodigo:coverage.codeLines,rangosAnalizados:coverage.analyzed,rangosOmitidos:coverage.skipped}:null,
  tiempos:{esperaMs:timing.waitMs??0,segmentacionMs:result?.timings?.segmentationMs??null,analisisMs:result?.timings?.analysisMs??null,procesamientoMs:result?.timings?.processingMs??timing.processingMs??null,totalMs:timing.totalMs??null},
  hallazgos:(result?.findings??[]).map(f=>({regla:f.rule,cwe:f.cwe,severidad:f.severity,confianza:f.confidence,linea:f.range.startLine+1,columna:f.range.startColumn+1,lineaFin:f.range.endLine+1,columnaFin:f.range.endColumn===null?null:f.range.endColumn+1,huella:f.fingerprint,mensaje:f.message})),
  error:error?String(error.message??error):null};
}
class RunLog {
 constructor(directory){this.directory=directory;this.queue=Promise.resolve();}
 get runsFile(){return path.join(this.directory,'ejecuciones.jsonl');}
 append(record,source) {
  const task=this.queue.then(async()=>{await fs.mkdir(this.directory,{recursive:true});await fs.appendFile(this.runsFile,JSON.stringify(record)+'\n','utf8');return record;});
  this.queue=task.catch(()=>{});return task;
 }
 async list({documentId}={}) {
  await this.queue;let text;
  try{text=await fs.readFile(this.runsFile,'utf8');}catch(e){if(e.code==='ENOENT')return [];throw e;}
  return text.split('\n').filter(Boolean).map(line=>JSON.parse(line)).filter(r=>!documentId||r.documento===documentId);
 }
}
module.exports={createRunRecord,RunLog};
