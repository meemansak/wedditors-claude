import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
test('static preview is sample-only, path-safe and uses the actual project workflow',async()=>{
 const out=await mkdtemp(path.join(tmpdir(),'wedditors-demo-'));
 const values=new Map();const original=globalThis.localStorage;
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}});
 try{
  execFileSync(process.execPath,[path.resolve(import.meta.dirname,'../scripts/build-demo.mjs'),'--out',out,'--base','/app-preview/']);
  const html=await readFile(path.join(out,'index.html'),'utf8'),browser=await readFile(path.join(out,'app.js'),'utf8');
  assert.match(html,/INTERACTIVE PREVIEW/);assert.match(html,/src="\/app-preview\/app.js"/);assert.doesNotMatch(html,/href="\/app-preview\/app-preview\//);assert.doesNotMatch(html,/rel="manifest"/);assert.doesNotMatch(browser,/await fetch\(/);assert.match(browser,/if\(false&&'serviceWorker'/);
  const {demoApi}=await import(pathToFileURL(path.join(out,'demo-api.mjs')).href);
  let boot=await demoApi('/api/bootstrap');assert.equal(boot.user.role,'admin');assert.equal(boot.projects.length,4);
  const project=await demoApi('/api/projects',{method:'POST',body:{name:'Demo Test',clientId:'demo-studio',editorId:'demo.editor',managerId:'demo.manager',qcId:'demo.qc'}});
  await demoApi('/api/projects/'+project.id,{method:'PATCH',body:{version:1,stage:'Editing',progress:25}});
  values.set('wedditors-demo-role','client');boot=await demoApi('/api/bootstrap');assert.equal(boot.projects.length,5);assert.equal(boot.projects[0].editorFinance,undefined);assert.equal(boot.projects.find(p=>p.id===project.id).progress,25);
  values.set('wedditors-demo-role','editor');boot=await demoApi('/api/bootstrap');assert.equal(boot.projects[0].clientFinance,undefined);
  await assert.rejects(demoApi('/api/login',{method:'POST',body:{password:'not-stored'}}),/require the real server/);assert.doesNotMatch(values.get('wedditors-demo-v1'),/not-stored/);
 }finally{if(original===undefined)delete globalThis.localStorage;else Object.defineProperty(globalThis,'localStorage',{configurable:true,value:original});await rm(out,{recursive:true,force:true});}
});
