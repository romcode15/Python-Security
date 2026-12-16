'use strict';
const fs=require('node:fs/promises'),{performance}=require('node:perf_hooks');
const {loadDataset}=require('./dataset'),{analyzeSource}=require('./core/pipeline'),{createRunRecord}=require('./history');
function metrics(vp,fp,fn) {
 const round=x=>x===null?null:Math.round(x*10000)/10000;
 return {vp,fp,fn,precision:round(vp+fp?vp/(vp+fp):null),exhaustividad:round(vp+fn?vp/(vp+fn):null),f1:round(2*vp+fp+fn?2*vp/(2*vp+fp+fn):null)};
}
function matches(e,f) {
 return Math.abs(f.range.startLine+1-e.line)<=(e.tolerance??0)&&(!e.rule||e.rule===f.rule)&&(!e.cwe||e.cwe===f.cwe);
}
function scoreCase(c,findings) {
 const caseOutcome=c.label==='vulnerable'?(findings.length?'VP':'FN'):(findings.length?'FP':'VN');
 if(c.label==='seguro')return {caseOutcome,findingLevel:{vp:0,fp:findings.length,fn:0}};
 const expected=c.expected??[],owners=Array(findings.length).fill(-1);
 function assign(i,seen) {
  for(let j=0;j<findings.length;j++)if(!seen.has(j)&&matches(expected[i],findings[j])){
   seen.add(j);
   if(owners[j]===-1||assign(owners[j],seen)){owners[j]=i;return true;}
  }
  return false;
 }
 let vp=0;for(let i=0;i<expected.length;i++)if(assign(i,new Set()))vp++;
 return {caseOutcome,findingLevel:{vp,fp:findings.length-vp,fn:expected.length-vp}};
}
function timingSummary(values) {
 const a=values.filter(Number.isFinite).sort((x,y)=>x-y),n=a.length;
 if(!n)return null;
 return {n,media:a.reduce((t,x)=>t+x,0)/n,mediana:n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2,p95:a[Math.ceil(.95*n)-1],maxima:a[n-1]};
}
function summarize(cases) {
 const eligible=cases.filter(c=>c.contabilizado),count=o=>eligible.filter(c=>c.resultadoCaso===o).length;
 const sum=k=>eligible.reduce((n,c)=>n+c.nivelHallazgo[k],0);
 return {casos:cases.length,casosPuntuados:eligible.length,excluidos:cases.length-eligible.length,
  errores:cases.filter(c=>['error','tiempo-agotado'].includes(c.registro.estado)).length,
  parciales:cases.filter(c=>c.registro.estado==='parcial').length,sinCobertura:cases.filter(c=>c.registro.estado==='sin-cobertura').length,
  porCaso:{...metrics(count('VP'),count('FP'),count('FN')),vn:count('VN')},
  porHallazgo:metrics(sum('vp'),sum('fp'),sum('fn')),
  procesamientoMs:timingSummary(cases.filter(c=>['completo','parcial'].includes(c.registro.estado)).map(c=>c.registro.tiempos.procesamientoMs))};
}
async function runEvaluation(directory,{analyzerId='bandit',pythonPath='',timeoutMs=20000,signal,onProgress,analyze=analyzeSource}={}) {
 const dataset=await loadDataset(directory),cases=[];
 for(const [index,c] of dataset.cases.entries()) {
  if(signal?.aborted)throw Object.assign(Error('Evaluación cancelada'),{code:'ABORTED'});
  onProgress?.({index,total:dataset.cases.length,id:c.id});
  const source=await fs.readFile(c.file,'utf8'),started=performance.now();
  let result=null,error=null,status;
  try{result=await analyze(source,{analyzerId,pythonPath,timeoutMs,signal});}
  catch(e){if(e.code==='ABORTED')throw e;error=e;status=e.code==='TIMEOUT'?'tiempo-agotado':'error';}
  const record=createRunRecord({documentId:c.id,context:c.context,trigger:'evaluacion',source,result,status,error,timing:{waitMs:0,totalMs:performance.now()-started}});
  const eligible=result?.status==='completo'&&result.coverage?.percent===100;
  const score=eligible?scoreCase(c,result.findings):{caseOutcome:null,findingLevel:null};
  cases.push({caso:c.id,archivo:c.file,etiqueta:c.label,contexto:c.context,completitud:c.completeness,procedencia:c.provenance,hashReferencia:c.hash,
   contabilizado:eligible,exclusion:eligible?null:record.estado,resultadoCaso:score.caseOutcome,nivelHallazgo:score.findingLevel,registro:record});
 }
 return {fecha:new Date().toISOString(),conjunto:dataset.root,hashManifiesto:dataset.hash,analizador:analyzerId,
  entorno:{node:process.version,plataforma:process.platform,pythonSolicitado:pythonPath||'automatico'},
  politica:'Métricas primarias solo sobre ejecuciones completas con cobertura 100 %. Las parciales, sin cobertura y fallidas se conservan y se excluyen del denominador.',
  resumen:summarize(cases),casos:cases};
}
module.exports={metrics,matches,scoreCase,timingSummary,summarize,runEvaluation,loadDataset};
