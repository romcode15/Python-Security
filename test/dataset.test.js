'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises'),os=require('node:os');
const {loadDataset}=require('../src/dataset');
test('los 16 casos tienen procedencia, hash y cuatro grupos equilibrados',async()=>{
 const d=await loadDataset(path.join(__dirname,'../evaluation/casos'));assert.equal(d.cases.length,16);
 for(const label of ['seguro','vulnerable'])for(const completeness of ['completo','incompleto'])assert.equal(d.cases.filter(c=>c.label===label&&c.completeness===completeness).length,4);
 assert.ok(d.cases.every(c=>c.provenance.tipo&&/^[a-f0-9]{64}$/.test(c.hash)));
});
test('rechaza ids repetidos y hashes alterados',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pysec-dataset-'));
 try{
 const m=JSON.parse(await fs.readFile(path.join(__dirname,'../evaluation/casos/etiquetas.json'),'utf8'));
 const c=m.casos[0];await fs.mkdir(path.join(dir,path.dirname(c.archivo)),{recursive:true});await fs.copyFile(path.join(__dirname,'../evaluation/casos',c.archivo),path.join(dir,c.archivo));
 await fs.writeFile(path.join(dir,'etiquetas.json'),JSON.stringify({...m,casos:[c,c]}));await assert.rejects(loadDataset(dir),/duplicado/);
 await fs.writeFile(path.join(dir,'etiquetas.json'),JSON.stringify({...m,casos:[{...c,sha256:'0'.repeat(64)}]}));await assert.rejects(loadDataset(dir),/hash/);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
