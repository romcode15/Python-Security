'use strict';
const {describeFinding,SEVERITY_LABEL}=require('./knowledge');
const crypto=require('node:crypto');
function reportMarker(documentId){return '<!-- python-security-dsr:'+crypto.createHash('sha256').update(documentId).digest('hex')+' -->';}
function text(value){return String(value??'').replace(/\s*[\r\n]+\s*/g,' ').replace(/[\\`*_\[\]<>~&]/g,'\\$&');}
function range(start,end){return start===end?'Línea '+start:'Líneas '+start+'–'+end;}
function formatMarkdownReport(record,documentLabel=record.documento) {
 const offset=record.desplazamientoLineas??0;
 const scope=record.disparador==='seleccion'?'fragmento seleccionado ('+range(offset+1,offset+record.tamano.lineas).toLowerCase()+')':record.contexto;
 const lines=['# Informe de Python Security DSR',reportMarker(record.documento),'',
  '- **Documento** '+text(documentLabel),'- **Versión** '+record.versionDocumento,
  '- **SHA-256** '+record.hashContenido,'- **Fecha** '+record.fecha,'- **Alcance** '+text(scope),
  '- **Analizador** '+text(record.analizador),'- **Estado** '+record.estado,'','## Cobertura',''];
 const c=record.cobertura;
 if(c){
  lines.push('- **Código analizado** '+c.porcentaje+' % ('+c.lineasAnalizadas+'/'+c.lineasCodigo+' líneas de código)');
  for(const r of c.rangosAnalizados)lines.push('- **Analizado** '+range(r.start,r.end));
  for(const r of c.rangosOmitidos)lines.push('- **Sin analizar** '+range(r.start,r.end)+'. '+text(r.reason));
 }else lines.push('La ejecución terminó sin datos de cobertura.');
 if(record.error)lines.push('','**Error** '+text(record.error));
 lines.push('','## Hallazgos ('+record.hallazgos.length+')');
 for(const f of record.hallazgos){
  const info=describeFinding({rule:f.regla,analyzer:record.analizador,message:f.mensaje});
  lines.push('','### '+text(f.regla)+' '+text(info.title),'',
   '- **Ubicación** L'+f.linea+':C'+f.columna+'–L'+f.lineaFin+':'+(f.columnaFin===null?'fin de línea':'C'+f.columnaFin),
   '- **Severidad** '+text(SEVERITY_LABEL[f.severidad]??f.severidad));
  if(f.cwe)lines.push('- **CWE** '+text(f.cwe));
  lines.push('- **Explicación** '+text(info.explanation),'- **Recomendación revisable** '+text(info.recommendation));
 }
 if(!record.hallazgos.length)lines.push('',record.estado==='completo'?'Sin hallazgos en las líneas analizadas.':c?.lineasAnalizadas?'Sin hallazgos en la parte analizada.':'La ejecución no proporcionó resultados para revisar.');
 lines.push('','Las líneas omitidas quedan fuera de la revisión. La ausencia de alertas no demuestra la ausencia de vulnerabilidades.');
 return lines.join('\n')+'\n';
}
module.exports={formatMarkdownReport,reportMarker};
