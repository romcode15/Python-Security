'use strict';
const {resolvePython}=require('./python');
const {getAnalyzer}=require('../analyzers');
async function analyzeSource(source,{pythonPath='',timeoutMs=20000,signal,analyzerId='bandit'}={}) {
  const analyzer=getAnalyzer(analyzerId);
  const python=await resolvePython(pythonPath);
  const findings=await analyzer.analyze(source,{python,timeoutMs,signal});
  return {analyzer:{id:analyzer.id,name:analyzer.name},findings};
}
module.exports={analyzeSource};
