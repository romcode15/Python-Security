'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {resolvePython}=require('../src/core/python');
const {analyze}=require('../src/analyzers/bandit');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
async function options(t) {
 const python=await resolvePython(process.env.PYTHON_SECURITY_PYTHON||'');
 if(!python.hasBandit){if(process.env.PYTHON_SECURITY_PYTHON)assert.fail('El intérprete de prueba requiere Bandit');t.skip('Bandit no instalado');return null;}
 return {python,timeoutMs:20000};
}
test('Bandit real conserva regla, rango y CWE',async t=>{
 const o=await options(t);if(!o)return;
 const found=await analyze('data = input()\nvalue = eval(data)\n',o);
 assert.equal(found.length,1);assert.equal(found[0].rule,'B307');assert.equal(found[0].range.startLine,1);assert.equal(found[0].range.startColumn,8);assert.equal(found[0].cwe,'CWE-78');
 assert.deepEqual(await analyze('value = 1\n',o),[]);
});
test('Bandit real distingue sintaxis inválida de cero hallazgos',async t=>{
 const o=await options(t);if(!o)return;
 await assert.rejects(analyze('value = (\n',o),/analizar|syntax/i);
});
test('el código analizado no se ejecuta y se explica la ausencia del motor',async t=>{
 const o=await options(t);if(!o)return;
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'pysec-not-executed-'));
 const marker=path.join(directory,'marker.txt');
 try{
 await analyze('open('+JSON.stringify(marker)+', "w").write("executed")\n',o);
 await assert.rejects(fs.stat(marker),{code:'ENOENT'});
 await assert.rejects(analyze('x=1',{python:{...o.python,hasBandit:false}}),/pip install bandit/);
 }finally{await fs.rm(directory,{recursive:true,force:true});}
});
