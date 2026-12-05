import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

test('Sheets receiver accepts UTF-8 signatures, rejects tampering and deduplicates delivery',async()=>{
 const secret='test-only signing key',rows=[];let locked=false;
 const headers=Array.from({length:21},(_,index)=>'Existing '+index);
 let columnCapacity=26;
 const sheet={
  getLastRow:()=>rows.length+1,
  getLastColumn:()=>headers.length,
  getMaxColumns:()=>columnCapacity,
  insertColumnsAfter:(start,count)=>{assert.equal(start,columnCapacity);columnCapacity+=count;},
  appendRow:row=>rows.push(row),
  getRange:(row,start,_height,width)=>({
   getValues:()=>[headers.slice(start-1,start-1+width)],
   setValues:([columns])=>{assert.equal(row,1);headers.splice(start-1,width,...columns);},
   createTextFinder:id=>({matchEntireCell:()=>({findNext:()=>rows.some(record=>record[0]===id)})})
  })
 };
 const context={console:{warn(){},error(){}},ContentService:{MimeType:{JSON:'json'},createTextOutput:content=>({content,setMimeType(){return this;}})},LockService:{getScriptLock:()=>({waitLock(){locked=true;},hasLock:()=>locked,releaseLock(){locked=false;}})},PropertiesService:{getScriptProperties:()=>({getProperty:k=>({SHEET_ID:'test-sheet',WEBHOOK_SECRET:secret})[k]})},SpreadsheetApp:{openById:id=>{assert.equal(id,'test-sheet');return{getSheetByName:name=>{assert.equal(name,'Enquiries');return sheet;}};}},Utilities:{Charset:{UTF_8:'utf8'},computeHmacSha256Signature:(value,key,encoding='latin1')=>Array.from(createHmac('sha256',key).update(value,encoding).digest()).map(b=>b>127?b-256:b)}};
 vm.createContext(context);vm.runInContext(await readFile(new URL('../tools/google-sheets/Code.gs',import.meta.url),'utf8'),context);
 const payload=JSON.stringify({id:randomUUID(),createdAt:new Date().toISOString(),data:{firstName:'मिमांसा — enquiry',company:'=unsafe formula',message:'Wedding → film'}}),timestamp=String(Date.now());
 const envelope={timestamp,payload,signature:createHmac('sha256',secret).update(timestamp+'.'+payload).digest('hex')};
 const invoke=body=>JSON.parse(context.doPost({postData:{contents:JSON.stringify(body)}}).content);
 assert.equal(invoke(envelope).ok,true);assert.equal(rows.length,1);assert.equal(rows[0][2],'मिमांसा — enquiry');assert.equal(rows[0][4],"'=unsafe formula");
 assert.equal(invoke(envelope).ok,true);assert.equal(rows.length,1);
 assert.equal(invoke({...envelope,payload:payload+' '}).ok,false);assert.equal(rows.length,1);
 assert.equal(invoke({...envelope,timestamp:'not a time'}).ok,false);assert.equal(rows.length,1);
 const extendedPayload=JSON.stringify({id:randomUUID(),createdAt:new Date().toISOString(),data:{
  firstName:'Demo',phone:'+919876543210',phoneRegion:'IN',phoneCallingCode:'+91',instagram:'@studio',
  businessCountry:'GB',businessCountryName:'United Kingdom',businessCity:'London',
  attribution:{targetMarket:'india',first:{source:'Google',medium:'organic',path:'/wedding-video-editing-india/'}}
 }});
 const extended={timestamp,payload:extendedPayload,signature:createHmac('sha256',secret).update(timestamp+'.'+extendedPayload).digest('hex')};
 assert.equal(invoke(extended).ok,true);
 assert.equal(invoke(extended).ok,true);
 assert.equal(rows.length,2);
 assert.equal(rows[0].length,21);
 assert.equal(headers[20],'Existing 20');
 assert.equal(rows[1][headers.indexOf('WhatsApp Number')],"'+919876543210");
 assert.equal(rows[1][headers.indexOf('Business Country ISO Code')],'GB');
 assert.equal(rows[1][headers.indexOf('Lead Source')],'Google');
 assert.equal(rows[1][headers.indexOf('Target Market')],'india');
});
