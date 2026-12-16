'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Module=require('node:module');
test('la activación registra el comando y recursos liberables',()=>{
 const original=Module._load,context={subscriptions:[]},commands=new Map();
 const output={appendLine(){},dispose(){}};
 Module._load=function(id,...args){
  return id==='vscode'?{
    window:{createOutputChannel:()=>output}, workspace:{},
    commands:{registerCommand:(id,fn)=>{commands.set(id,fn);return {dispose(){}};}}
  }:original.call(this,id,...args);
 };
 try {
  require('../src/extension').activate(context);
  assert.equal(typeof commands.get('pythonSecurity.analyze'),'function');
  assert.ok(context.subscriptions.every(x=>typeof x.dispose==='function'));
 } finally {Module._load=original;}
});
