'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {runEvaluation}=require('../src/evaluation'),{toCsv,writeEvaluation}=require('../src/evaluation-export');
const {parseArgs}=require('../scripts/evaluate');
test('JSON y CSV conservan 16 casos, estados, exclusiones y tiempos',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pysec-eval-'));
 try{
 const e=await runEvaluation(path.join(__dirname,'../evaluation/casos'),{pythonPath:process.env.PYTHON_SECURITY_PYTHON||''});
 const files=await writeEvaluation(e,dir),json=JSON.parse(await fs.readFile(files.json,'utf8')),csv=await fs.readFile(files.csv,'utf8');
 assert.equal(json.casos.length,16);assert.equal(json.resumen.errores,0);assert.equal(csv.charCodeAt(0),0xFEFF);
 assert.equal(csv.trim().split('\n').length,17);assert.ok(json.casos.every(c=>csv.includes(c.caso)));
 assert.equal(json.resumen.casosPuntuados,8);assert.equal(json.resumen.excluidos,8);
 const modified={...e,casos:[{...e.casos[0],caso:'=FORMULA',registro:{...e.casos[0].registro,error:'a,"b"'}}]};
 assert.match(toCsv(modified),/'=FORMULA/);assert.ok(toCsv(modified).includes('"a,""b"""'));
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('CLI rechaza opciones desconocidas, valores ausentes y timeout inválido',()=>{
 assert.throws(()=>parseArgs(['cases','--unknown']));assert.throws(()=>parseArgs(['cases','--python']));assert.throws(()=>parseArgs(['cases','--timeout','NaN']));
 assert.equal(parseArgs(['cases','--timeout','1000']).timeoutMs,1000);
});
