import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

test('Sheets receiver accepts UTF-8 signatures, rejects tampering and deduplicates delivery',async()=>{
 const secret='test-only signing key',rows=[];let locked=false;
 const sheet={getLastRow:()=>rows.length+1,appendRow:r=>rows.push(r),getRange:()=>({createTextFinder:id=>({matchEntireCell:()=>({findNext:()=>rows.some(r=>r[0]===id)})})})};
 const context={console:{warn(){},error(){}},ContentService:{MimeType:{JSON:'json'},createTextOutput:content=>({content,setMimeType(){return this;}})},LockService:{getScriptLock:()=>({waitLock(){locked=true;},hasLock:()=>locked,releaseLock(){locked=false;}})},PropertiesService:{getScriptProperties:()=>({getProperty:k=>({SHEET_ID:'test-sheet',WEBHOOK_SECRET:secret})[k]})},SpreadsheetApp:{openById:id=>{assert.equal(id,'test-sheet');return{getSheetByName:name=>{assert.equal(name,'Enquiries');return sheet;}};}},Utilities:{Charset:{UTF_8:'utf8'},computeHmacSha256Signature:(value,key,encoding='latin1')=>Array.from(createHmac('sha256',key).update(value,encoding).digest()).map(b=>b>127?b-256:b)}};
 vm.createContext(context);vm.runInContext(await readFile(new URL('../tools/google-sheets/Code.gs',import.meta.url),'utf8'),context);
 const payload=JSON.stringify({id:randomUUID(),createdAt:new Date().toISOString(),data:{firstName:'मिमांसा — enquiry',company:'=unsafe formula',message:'Wedding → film'}}),timestamp=String(Date.now());
 const envelope={timestamp,payload,signature:createHmac('sha256',secret).update(timestamp+'.'+payload).digest('hex')};
 const invoke=body=>JSON.parse(context.doPost({postData:{contents:JSON.stringify(body)}}).content);
 assert.equal(invoke(envelope).ok,true);assert.equal(rows.length,1);assert.equal(rows[0][2],'मिमांसा — enquiry');assert.equal(rows[0][4],"'=unsafe formula");
 assert.equal(invoke(envelope).ok,true);assert.equal(rows.length,1);
 assert.equal(invoke({...envelope,payload:payload+' '}).ok,false);assert.equal(rows.length,1);
 assert.equal(invoke({...envelope,timestamp:'not a time'}).ok,false);assert.equal(rows.length,1);
});
