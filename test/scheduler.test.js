'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Scheduler}=require('../src/scheduler');
function fixture(settings={}) {
 const calls=[],states=new Map();
 const c={output:{appendLine(){}},state:d=>{if(!states.has(d.uri.toString()))states.set(d.uri.toString(),{});return states.get(d.uri.toString());},analyzeDocument:async(d,o)=>calls.push([d.uri.toString(),o])};
 const v={workspace:{getConfiguration:()=>({get:(k,d)=>settings[k]??d})}};
 const s=new Scheduler(c,v);
 const doc=k=>({uri:{toString:()=>k},version:1,languageId:'python'});
 return {s,c,calls,doc};
}
test('dos ediciones reinician la pausa y cancelan el trabajo obsoleto',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});const f=fixture({debounceMs:1000}),d=f.doc('a');
 let aborted=false;f.c.state(d).abort={abort(){aborted=true;}};
 f.s.change({document:d,contentChanges:[{}]});t.mock.timers.tick(300);
 f.s.change({document:d,contentChanges:[{}]});t.mock.timers.tick(999);
 assert.equal(f.calls.length,0);t.mock.timers.tick(1);
 assert.equal(f.calls.length,1);assert.equal(aborted,true);assert.equal(f.calls[0][1].trigger,'edicion');f.s.dispose();
});
test('cada documento conserva su temporizador y cerrar lo cancela',t=>{
 t.mock.timers.enable({apis:['setTimeout']});const f=fixture({debounceMs:100}),a=f.doc('a'),b=f.doc('b');
 f.s.change({document:a,contentChanges:[{}]});f.s.change({document:b,contentChanges:[{}]});f.s.clear(a);
 t.mock.timers.tick(100);assert.deepEqual(f.calls.map(c=>c[0]),['b']);f.s.dispose();
});
test('manual evita automatismos y guardado tiene su propio disparador',()=>{
 const f=fixture({trigger:'manual'}),d=f.doc('a');f.s.open(d);f.s.save(d);assert.equal(f.calls.length,0);f.s.dispose();
 const g=fixture({trigger:'guardado'});g.s.save(d);assert.equal(g.calls[0][1].trigger,'guardado');g.s.dispose();
});
