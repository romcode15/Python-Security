#!/usr/bin/env node
'use strict';
const path=require('node:path');
const {runEvaluation}=require('../src/evaluation');
const {writeEvaluation,formatSummary}=require('../src/evaluation-export');
function parseArgs(args) {
 const options={dataset:null,pythonPath:'',analyzerId:'bandit',timeoutMs:20000,out:null};
 for(let i=0;i<args.length;i++) {
  const a=args[i],key={'--python':'pythonPath','--analyzer':'analyzerId','--timeout':'timeoutMs','--out':'out'}[a];
  if(a==='--help'||a==='-h'){options.help=true;continue;}
  if(key){if(!args[i+1]||args[i+1].startsWith('--'))throw Error('Falta el valor de '+a);options[key]=args[++i];}
  else if(a.startsWith('-')||options.dataset)throw Error('Argumento desconocido: '+a);
  else options.dataset=a;
 }
 options.timeoutMs=Number(options.timeoutMs);
 if(!Number.isInteger(options.timeoutMs)||options.timeoutMs<1000)throw Error('Timeout requiere un entero de al menos 1000 ms.');
 return options;
}
async function main(args=process.argv.slice(2)) {
 const o=parseArgs(args);
 if(o.help||!o.dataset){console.log('Uso: node scripts/evaluate.js <carpeta> [--python ruta] [--analyzer bandit] [--timeout ms] [--out carpeta]');return o.help?0:2;}
 const evaluation=await runEvaluation(o.dataset,o);
 const files=await writeEvaluation(evaluation,o.out||path.join(path.resolve(o.dataset),'resultados'));
 console.log(formatSummary(evaluation));console.log(JSON.stringify(files,null,2));return 0;
}
if(require.main===module)main().then(code=>{process.exitCode=code;}).catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={parseArgs,main};
