// Produce offline bundles from the same reviewed application sources as the website.
import {build} from 'esbuild';
import sharp from 'sharp';
import {readFileSync as read, writeFileSync as write,copyFileSync as cp,mkdirSync as mkdir,existsSync as exists,rmSync as rm,readdirSync as ls} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const text=file=>read(file,'utf8');
rm('www',{recursive:true,force:true});mkdir('www/assets',{recursive:true});mkdir('www/reader');
const files=text('../espaco-worker.js').split('const shell=[')[1].split('];')[0];
for(const [,name] of files.matchAll(/'\/assets\/([^'?]+).*?'/g)){
 if(!['workspace.js','portal.js','workspace-store.js','workspace-reader.js'].includes(name))cp('../assets/'+name,'www/assets/'+name);
}
const policy="default-src 'self'; base-uri 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; worker-src 'self' blob:; connect-src 'self' blob:; img-src 'self' blob: data:; object-src 'none'; form-action 'none'";
write('www/index.html',text('../espaco.html').replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="${policy}">`)
 .replace(/<link rel="manifest".*?>/,'').replace('initial-scale=1','initial-scale=1,viewport-fit=cover'));
write('www/assets/workspace.css',text('../assets/workspace.css')+'\nbody{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)} .site-header{top:env(safe-area-inset-top)}\n');
const ui=text('../assets/workspace.js')
 .replace(/function counted\(action\)\{[\s\S]*?\n\}/,'function counted(){}')
 .replace(/function setupAssistant\(\)\{[\s\S]*?\n\}/,'function setupAssistant(){}')
 .replace('O perfil fica neste dispositivo até ativar a sincronização.','O perfil fica nesta aplicação.')
 .replace('Your profile stays on this device until you enable sync.','Your profile stays in this app.')
 .replace('El perfil permanece en este dispositivo hasta que active la sincronización.','El perfil se guarda en esta aplicación.')
 .replace('function offlineSettings(){',"function offlineSettings(){return '';")
 .replace('if(navigator.serviceWorker)navigator.serviceWorker.getRegistration','if(false)navigator.serviceWorker.getRegistration');
write('www/assets/workspace.js',ui);
const storage=text('../assets/workspace-store.js').replace(/export function saveFile\([\s\S]*?\n\}/,"export {exportFile as saveFile} from './portal.js';");
write('www/assets/workspace-store.js',storage);
await build({entryPoints:['bridge.js'],bundle:true,format:'esm',target:['safari16','chrome109'],outfile:'www/assets/portal.js'});
for(const f of ['pdf.mjs','pdf.worker.mjs'])cp('node_modules/pdfjs-dist/legacy/build/'+f,'www/reader/'+f);
for(const f of ['tesseract.min.js','worker.min.js'])cp('node_modules/tesseract.js/dist/'+f,'www/reader/'+f);
for(const f of ls('node_modules/tesseract.js-core'))if(f.endsWith('lstm.wasm.js'))cp('node_modules/tesseract.js-core/'+f,'www/reader/'+f);
for(const lang of ['por','eng','spa']){
 const name=lang+'.traineddata.gz';
 cp('node_modules/@tesseract.js-data/'+lang+'/4.0.0_best_int/'+name,'www/reader/'+name);
}
const reader=text('../assets/workspace-reader.js').replaceAll('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/','/reader/')
 .replaceAll('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/','/reader/')
 .replace("corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1'","corePath:'/reader',langPath:'/reader',workerBlobURL:false");
if(reader.includes('https://cdn.')||!storage.includes('exportFile as saveFile')||ui.includes("fetch('/api/metrics'"))throw Error('Recheck bundle isolation');
write('www/assets/workspace-reader.js',reader);
for(const name of ['pdfjs-dist','tesseract.js-core','tesseract.js'])if(exists('node_modules/'+name+'/LICENSE'))cp('node_modules/'+name+'/LICENSE','www/reader/'+name+'.txt');
if(process.argv.includes('--web'))process.exit(0);
const run=(...args)=>execFileSync(process.execPath,['node_modules/@capacitor/cli/bin/capacitor',...args],{stdio:'inherit'});
for(const os of ['android','ios'])if(!exists(os))run('add',os);
run('sync');
const icon='../assets/app-v6-512.png';
const android='android/app/src/main/res';
for(const dir of ls(android).filter(x=>x.startsWith('mipmap-'))){
 for(const f of ls(android+'/'+dir).filter(x=>x.startsWith('ic_launcher')&&x.endsWith('.png'))){
  const out=android+'/'+dir+'/'+f;
  const {width}=await sharp(out).metadata();
  const pad=f.includes('foreground')?Math.round(width*.20):0;
  await sharp(icon).resize(width-2*pad,width-2*pad).extend({top:pad,bottom:pad,left:pad,right:pad,background:'#f3f7fd'}).png().toFile(out);
 }
}
const ios='ios/App/App/Assets.xcassets/AppIcon.appiconset';
for(const f of ls(ios).filter(x=>x.endsWith('.png')))await sharp(icon).flatten({background:'#f3f7fd'}).resize(1024,1024).png().toFile(ios+'/'+f);
cp('PrivacyInfo.xcprivacy','ios/App/App/PrivacyInfo.xcprivacy');
const gradle='android/app/build.gradle';
write(gradle,text(gradle).replace('versionName "1.0"','versionName "6.1.0"'));
const project='ios/App/App.xcodeproj/project.pbxproj';
let config=text(project).replaceAll('MARKETING_VERSION = 1.0;','MARKETING_VERSION = 6.1.0;');
if(!config.includes('PrivacyInfo.xcprivacy')){
 config=config.split('\n').flatMap(line=>line.includes('Assets.xcassets')?[line,line
 .replaceAll('504EC30F1FED79650016851F','6A840CFE411149B0A3BB011D')
 .replaceAll('504EC30E1FED79650016851F','6A840CFE411149B0A3BB011E')
 .replaceAll('Assets.xcassets','PrivacyInfo.xcprivacy').replace('folder.assetcatalog','text.xml')]:[line]).join('\n');
 if(!config.includes('PrivacyInfo.xcprivacy in Resources'))throw Error('Review iOS privacy manifest');
}
write(project,config);
console.log('Android and iOS sources prepared. Signing and device testing are separate steps.');
