import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {createHmac,randomUUID} from 'node:crypto';
const code=await readFile(new URL('../google-sheets/Code.gs',import.meta.url),'utf8');
function context({rows=[],reportHeader='',exportProjects=[]}={}){
 const sent=[],writes=[],properties={APP_ORIGIN:'https://app.example.com',SYNC_SECRET:'a'.repeat(64)};
 const range=(row,col,n,m)=>({getValue:()=>reportHeader,setValues:values=>writes.push({row,col,n,m,values}),clearContent(){},setBackground(){return this;},setFontColor(){return this;}});
 const report={getLastRow:()=>reportHeader?1:0,getMaxRows:()=>1000,getRange:range,setFrozenRows(){},insertRowsAfter(){}};
 const source={getDataRange:()=>({getValues:()=>rows})};
 const ctx=vm.createContext({Date,JSON,String,Number,Error,console,
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>properties[k],setProperty:(k,v)=>properties[k]=v})},
  Utilities:{Charset:{UTF_8:'UTF-8'},getUuid:randomUUID,computeHmacSha256Signature:(message,secret)=>[...createHmac('sha256',secret).update(message).digest()].map(v=>v>127?v-256:v)},
  UrlFetchApp:{fetch:(url,options)=>{const body=JSON.parse(options.payload);sent.push({url,options,body});return {getResponseCode:()=>200,getContentText:()=>JSON.stringify(url.endsWith('/updates')?{ok:true,projects:exportProjects}:{ok:true,batchId:body.batchId,count:body.projects?.length})};}},
  SpreadsheetApp:{openById:()=>({getSheetByName:name=>name==='All Client Projects'?source:report,insertSheet:()=>report})},
  LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},ScriptApp:{getProjectTriggers:()=>[]}
 });vm.runInContext(code,ctx);return {ctx,sent,writes,properties};
}
test('Apps Script signs Unicode payloads using the same UTF-8 HMAC as the Node receiver',()=>{
 const {ctx,sent,properties}=context();ctx.signedAppRequest_('/integrations/sheets/snapshot',{batchId:'unicode',projects:[{name:'हिन्दी — शादी → film'}]});const r=sent[0];assert.equal(r.options.headers['X-Sync-Signature'],createHmac('sha256',properties.SYNC_SECRET).update(r.options.headers['X-Sync-Time']+'.'+r.options.payload).digest('hex'));
});
test('Apps Script skips closed and archive-eligible rows and sends stable keys',()=>{
 const h=['Canonical Key','Project / Couple','Client / Studio','Assigned Editor','Deliverables','Project Status','Project Closed?','Archive Eligible?'];
 const {ctx,sent}=context({rows:[[],[],[],h,['key-one','Couple One','Studio','Editor','Teaser','Editing',false,false],['closed','Couple Two','Studio','','','Delivered',true,false],['archive','Couple Three','Studio','','','Editing',false,true]]});ctx.sendProjectCandidates_();assert.equal(sent.length,1);assert.equal(sent[0].body.projects.length,1);assert.equal(sent[0].body.projects[0].sourceKey,'key-one');
});
test('report export escapes spreadsheet formulas and contains only reporting fields',()=>{
 const {ctx,writes}=context({exportProjects:[{id:'p1',sourceKey:'=HYPERLINK("https://evil")',name:'=1+1',client:'+formula',editor:'@bad',stage:'Editing',progress:25,internalDeadline:'',clientDeadline:'',version:1,updatedAt:'2026-10-31'}]});ctx.writeAppReport_();const values=writes[0].values;assert.equal(values[1][1][0],"'");assert.equal(values[1][2],"'=1+1");assert.equal(values[0].length,11);
});
test('an unrelated existing report tab is never overwritten',()=>{
 const {ctx,writes}=context({reportHeader:'Existing private finance report'});assert.throws(()=>ctx.writeAppReport_(),/unrelated data/);assert.equal(writes.length,0);
});
