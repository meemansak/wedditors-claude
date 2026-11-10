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
test('a paused scheduled run only checks control and reads no Drive workbooks',()=>{
 const {ctx,sent,writes}=context();
 ctx.syncNow();
 assert.equal(sent.length,1);
 assert.match(sent[0].url,/\/control$/);
 assert.equal(writes.length,0);
});
test('sheet parsing preserves stable IDs, currency, and explicit open flags',()=>{
 const {ctx}=context(), values=[
   ["Client's Name","_Wedditors Project ID","Final \nEditing \nProgress %","Project\nStatus","Wedding","Total Cost (CAD)","Total Cost (INR)","Project Close"],
   ['Sample Couple','stable-1',0.5,'Client closed',1,250,18000,false]
 ];
 const {rows}=ctx.projectRows_({
   getLastRow:()=>2,getLastColumn:()=>8,getSheetId:()=>10,getName:()=>'Sample Studio',
   getRange:(row)=>row===1?{getValues:()=>values}:{getNumberFormats:()=>[['0%']]}
 },'sample-book',false);
 assert.equal(rows[0].key,'stable-1');
 assert.equal(rows[0].closed,false);
 assert.equal(rows[0].progress,50);
 assert.equal(rows[0].price.amount,250);
 assert.equal(rows[0].price.currency,'CAD');
});
test('editor write resolves a unique row, preserves formulas and rejects changed cells',()=>{
 const {ctx}=context();const grid=[['Project Name','_Wedditors Project ID','Final Editing Progress %','Project Status','Client Closed'],['Sample (Studio)','stable',10,'Editing',false]];
 const sheet={getLastRow:()=>2,getLastColumn:()=>5,getSheetId:()=>23,getName:()=>'Editor',isSheetHidden:()=>false,getRange:(row,col,n,m)=>{
  if(row===1&&col===1)return {getValues:()=>grid};
  if(n===1&&m===1&&row===2&&col===3)return {getNumberFormats:()=>[['0']],getFormula:()=>'',getNumberFormat:()=>'0',setValue:v=>grid[row-1][col-1]=v};
  return {getNumberFormats:()=>[['0']],getFormula:()=>'',getNumberFormat:()=>'0',setValue:v=>grid[row-1][col-1]=v};
 }};
 const book={getSheets:()=>[sheet]},job={tabId:'23',key:'stable',expected:{status:'Editing',progress:10,closed:false},fields:{status:'Re-Editing',progress:40,closed:false}};
 ctx.writeEditorUpdate_(book,job);assert.equal(grid[1][2],40);assert.equal(grid[1][3],'Re-Editing');
 grid[1][3]='Under Review';assert.throws(()=>ctx.writeEditorUpdate_(book,job),/changed/);assert.equal(grid[1][3],'Under Review');
});
