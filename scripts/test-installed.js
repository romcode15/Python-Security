'use strict';
const fs=require('node:fs/promises'),syncFs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const {Writable}=require('node:stream');
const {runTests,resolveCliArgsFromVSCodeExecutablePath}=require('@vscode/test-electron');
delete process.env.ELECTRON_RUN_AS_NODE;
(async()=>{
 const root=path.resolve(__dirname,'..');
 const workspace=process.env.PYSEC_WORKSPACE;
 if(!workspace)throw Error('Define PYSEC_WORKSPACE con un proyecto independiente preparado.');
 const workspacePath=await fs.realpath(workspace);
 const relative=path.relative(root,workspacePath);
 if(!relative.startsWith('..')&&!path.isAbsolute(relative))throw Error('El proyecto de prueba debe estar fuera del repositorio.');
 const manifest=JSON.parse(await fs.readFile(path.join(root,'package.json'),'utf8'));
 const vsix=path.resolve(process.env.PYSEC_VSIX||path.join(root,'dist',manifest.name+'-'+manifest.version+'.vsix'));
 const executable=process.env.VSCODE_EXECUTABLE;
 if(!executable)throw Error('Define VSCODE_EXECUTABLE con el ejecutable de VS Code instalado.');
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'pysec-installed-'));
 const extensions=path.join(directory,'extensions'),profile=path.join(directory,'profile'),harness=path.join(directory,'harness');
 for(const folder of [extensions,profile,harness])await fs.mkdir(folder,{recursive:true});
 await fs.writeFile(path.join(harness,'package.json'),JSON.stringify({name:'installed-verifier',publisher:'python-security-tests',version:'0.0.1',engines:{vscode:'^1.85.0'},main:'harness.js'}));
 await fs.writeFile(path.join(harness,'harness.js'),'exports.activate=()=>({});');
 await fs.copyFile(path.join(root,'test/installed/suite.js'),path.join(harness,'suite.js'));
 const [cli]=resolveCliArgsFromVSCodeExecutablePath(executable,{reuseMachineInstall:true});
 function runCli(args) {
  let command=cli,prefix=[],env={...process.env};
  if(process.platform==='win32') {
   const source=syncFs.readFileSync(cli,'utf8');
   const match=/"(%~dp0[^"]*cli\.js)"/i.exec(source);
   if(!match)throw Error('No se pudo resolver el script CLI de VS Code.');
   command=executable;prefix=[path.resolve(path.dirname(cli),match[1].replace('%~dp0',''))];
   env.ELECTRON_RUN_AS_NODE='1';
  }
  const result=spawnSync(command,[...prefix,'--user-data-dir',profile,'--extensions-dir',extensions,...args],{env,encoding:'utf8',windowsHide:true,timeout:120000});
  if(result.error)throw result.error;
  awaitLog('CLI '+JSON.stringify(args)+'\n'+result.stdout+result.stderr);
  if(result.status!==0)throw Error('Falló la CLI de VS Code: '+result.stderr+result.stdout);
  return result.stdout;
 }
 const log=path.join(directory,'host-output.log');
 function awaitLog(text){syncFs.appendFileSync(log,text);}
 runCli(['--install-extension',vsix]);
 const installed=runCli(['--list-extensions','--show-versions']);
 if(!installed.includes(manifest.publisher+'.'+manifest.name+'@'+manifest.version))throw Error('No se verificó la instalación del paquete.');
 console.log('INSTALLED OK: '+manifest.publisher+'.'+manifest.name+'@'+manifest.version);
 const output=new Writable({write(chunk,encoding,done){
  const text=chunk.toString();awaitLog(text);
  for(const line of text.split('\n'))if(/INSTALLED |AssertionError|Error:|Exit code/.test(line))console.log(line);
  done();
 }});
 const resultFile=path.join(directory,'result.json');
 console.log('Evidencia de instalación: '+directory);
 const sha256=crypto.createHash('sha256').update(await fs.readFile(vsix)).digest('hex');
 await runTests({vscodeExecutablePath:executable,
  extensionDevelopmentPath:harness,
  extensionTestsPath:path.join(harness,'suite.js'),
  launchArgs:[workspacePath,'--extensions-dir',extensions,'--user-data-dir',profile,'--skip-welcome','--skip-release-notes','--disable-workspace-trust'],
  extensionTestsEnv:{PYSEC_WORKSPACE:workspacePath,PYSEC_EXTENSIONS:extensions,PYSEC_RESULT_FILE:resultFile,PYSEC_VSIX_SHA256:sha256},
  stdout:output,stderr:output});
 const result=JSON.parse(await fs.readFile(resultFile,'utf8'));
 if(!result.success)throw Error('El ensayo instalado no terminó correctamente.');
 const portable={...result,extension:{...result.extension,path:'<perfil-aislado>/extensions/'+manifest.publisher+'.'+manifest.name+'-'+manifest.version},environment:{...result.environment,workspace:'<proyecto-python-independiente>'},rawEvidenceSha256:crypto.createHash('sha256').update(await fs.readFile(resultFile)).digest('hex')};
 await fs.mkdir(path.join(root,'dist'),{recursive:true});
 await fs.writeFile(path.join(root,'dist','installed-evidence.json'),JSON.stringify(portable,null,2)+'\n');
 console.log('INSTALLED RESULT '+JSON.stringify({success:result.success,checks:result.checks,sha256,resultFile}));
})().catch(error=>{console.error(error);process.exitCode=1;});
