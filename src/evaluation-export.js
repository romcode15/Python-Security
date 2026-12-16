'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const COLUMNS=[
 ['caso',c=>c.caso],['etiqueta',c=>c.etiqueta],['contexto',c=>c.contexto],['completitud',c=>c.completitud],
 ['contabilizado',c=>c.contabilizado],['exclusion',c=>c.exclusion??''],['resultado_caso',c=>c.resultadoCaso??''],
 ['vp',c=>c.nivelHallazgo?.vp??''],['fp',c=>c.nivelHallazgo?.fp??''],['fn',c=>c.nivelHallazgo?.fn??''],
 ['estado',c=>c.registro.estado],['cobertura_pct',c=>c.registro.cobertura?.porcentaje??''],
 ['lineas',c=>c.registro.tamano.lineas],['bytes',c=>c.registro.tamano.bytes],['hallazgos',c=>c.registro.hallazgos.length],
 ['reglas',c=>c.registro.hallazgos.map(f=>f.regla+'@'+f.linea).join(' ')],
 ['espera_ms',c=>c.registro.tiempos.esperaMs],['procesamiento_ms',c=>c.registro.tiempos.procesamientoMs??''],['total_ms',c=>c.registro.tiempos.totalMs??''],
 ['error',c=>c.registro.error??''],['sha256',c=>c.registro.hashContenido],['procedencia',c=>c.procedencia.tipo]];
function cell(value) {
 let text=String(value);
 if(typeof value==='string'&&/^[=+@\-\t\r]/.test(text))text="'"+text;
 return /[",\n\r;]/.test(text)?'"'+text.replaceAll('"','""')+'"':text;
}
function toCsv(evaluation){return [COLUMNS.map(([n])=>n).join(','),...evaluation.casos.map(c=>COLUMNS.map(([,f])=>cell(f(c))).join(','))].join('\n')+'\n';}
async function writeEvaluation(evaluation,directory) {
 await fs.mkdir(directory,{recursive:true});
 const name='evaluacion-'+evaluation.fecha.replace(/[:.]/g,'-');
 const json=path.join(directory,name+'.json'),csv=path.join(directory,name+'.csv');
 await fs.writeFile(json,JSON.stringify(evaluation,null,2)+'\n','utf8');
 await fs.writeFile(csv,'\uFEFF'+toCsv(evaluation),'utf8');
 return {json,csv};
}
function formatSummary(e) {
 const r=e.resumen;
 return 'Casos: '+r.casos+'; puntuados: '+r.casosPuntuados+'; excluidos: '+r.excluidos+'\n'+
  'Por caso: '+JSON.stringify(r.porCaso)+'\nPor hallazgo: '+JSON.stringify(r.porHallazgo)+'\n'+e.politica;
}
module.exports={toCsv,writeEvaluation,formatSummary};
