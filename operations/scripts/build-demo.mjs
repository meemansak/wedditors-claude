import fs from 'node:fs/promises';
import path from 'node:path';
const appRoot=path.resolve(import.meta.dirname,'..');
const arg=name=>{const i=process.argv.indexOf(name);return i>=0?process.argv[i+1]:undefined;};
const out=path.resolve(arg('--out')||path.join(appRoot,'demo-dist'));
const base=arg('--base')||'/app-preview/';
if(!/^\/[a-zA-Z0-9/_-]*\/$/.test(base))throw Error('Use an absolute directory path for the preview base.');
await fs.mkdir(out,{recursive:true});
const read=file=>fs.readFile(path.join(appRoot,file),'utf8');
const write=(file,content)=>fs.writeFile(path.join(out,file),content);
let html=await read('public/index.html');
html=html.replace('<title>Wedditors | Studio workspace</title>','<title>Wedditors | Interactive app preview</title>')
 .replace(/<link rel="manifest"[^>]+>/,'')
 .replace('<script src="/app.js" defer></script>','<script type="module" src="/app.js"></script><script src="/demo-toolbar.js" defer></script>')
 .replace('<body>','<body><aside class="demo-banner" aria-label="Preview controls"><div><strong>INTERACTIVE PREVIEW</strong><span>Sample data only. Changes stay in this browser. Do not enter real passwords or client information.</span></div><label>View as <select data-demo-role><option value="admin">Admin</option><option value="manager">Manager</option><option value="qc">QC</option><option value="editor">Editor</option><option value="client">Client</option></select></label><button type="button" data-demo-reset>Reset samples</button><p id="demo-status" role="status"></p></aside>')
 .replaceAll('href="/"',`href="${base}"`).replaceAll('href="/',`href="${base}`).replaceAll('src="/',`src="${base}`);
// The home link was replaced first, so collapse only a duplicated preview prefix.
html=html.replaceAll(base+base.slice(1),base);
await write('index.html',html);
const api=await read('scripts/demo-api.mjs');await write('demo-api.mjs',api);
await write('demo-toolbar.js',await read('scripts/demo-toolbar.js'));
let browser=await read('public/app.js');
const start=browser.indexOf('async function api('),end=browser.indexOf('function input(',start);
if(start<0||end<0)throw Error('Could not locate the application API boundary.');
browser=browser.slice(0,start)+'async function api(url,options={}){return demoApi(url,options);}\n'+browser.slice(end);
const loginStart=browser.indexOf('function login(){'),loginEnd=browser.indexOf('function passwordScreen(){',loginStart);
browser=browser.slice(0,loginStart)+`function login(){root.innerHTML='<div class="empty"><h2>Choose a demo role above.</h2><p>This sample preview has no real login or password system.</p></div>';}\n`+browser.slice(loginEnd);
browser=browser.replace("if('serviceWorker'in navigator)","if(false&&'serviceWorker'in navigator)");
browser=browser.replaceAll('href="/"',`href="${base}"`);
browser=browser.replaceAll('src="/w-logo.png"',`src="${base}w-logo.png"`);
await write('app.js',"import {demoApi} from './demo-api.mjs';\n"+browser);
let domain=await read('domain.mjs');domain=domain.replace("import {randomUUID} from 'node:crypto';","const randomUUID=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16);});").replace("from './security.mjs'","from './demo-security.mjs'").replace("import {queueProjectSheetUpdate} from './sheet-outbox.mjs';","const queueProjectSheetUpdate=()=>{};");
await write('demo-domain.mjs',domain);
let state=await read('store.mjs');state=state.slice(0,state.indexOf('export async function mysqlStore')).replace("import {randomUUID} from 'node:crypto';","const randomUUID=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16);});");await write('demo-state.mjs',state);
const security=await read('security.mjs');await write('demo-security.mjs',`export class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}\nexport const fail=(status,message)=>{throw new HttpError(status,message);};\nexport const hashPassword=async()=>{throw new Error('Passwords are disabled in this sample preview.');};\n`+security.slice(security.indexOf('export function text(')));
const style=(await read('public/style.css')).replaceAll("url('/",`url('${base}`)+`\n.demo-banner{position:relative;z-index:10;display:flex;gap:18px;align-items:center;padding:12px 24px;background:#e7cf98;color:#302718;font:12px/1.5 Manrope,Arial,sans-serif;flex-wrap:wrap}.demo-banner>div{flex:1;min-width:240px}.demo-banner strong{display:block;font-size:10px;letter-spacing:1.5px}.demo-banner span{font-size:11px}.demo-banner label{display:flex;gap:8px;align-items:center}.demo-banner select{padding:7px 10px;background:#fff9ed;color:#302718;border:1px solid #b89b62;border-radius:5px}.demo-banner button{border:1px solid #b89b62;border-radius:5px;padding:8px 12px;font-size:11px}.demo-banner p:not(:empty){flex-basis:100%}.sidebar{height:calc(100dvh - 70px)}@media(max-width:760px){.demo-banner{padding:12px 18px;gap:10px}.demo-banner>div{flex-basis:100%}.sidebar{height:100dvh}}`;
await write('style.css',style);
for(const file of ['w-logo.png','icon-64.png','icon-192.png','icon-512.png','italiana.ttf','manrope.ttf','Italiana-OFL.txt','Manrope-OFL.txt'])await fs.copyFile(path.join(appRoot,'public',file),path.join(out,file));
console.log('Built sample-only app preview at '+out);
