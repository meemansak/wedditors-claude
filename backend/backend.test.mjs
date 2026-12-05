import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createApp} from './http.mjs';
import {validateEnquiry,createSigner,createSheetWorker} from './enquiries.mjs';
const payload=()=>({requestId:randomUUID(),firstName:'Integration test',email:'test@example.invalid',phone:'(202) 555-0123',phoneRegion:'US',instagram:'@example.studio',businessCountry:'IN',businessCity:'मुंबई',services:[],platform:[],message:'Synthetic test only'});
test('validation rejects scripts as URLs, invalid choices and oversized fields',()=>{
 assert.throws(()=>validateEnquiry({...payload(),website:'javascript:alert(1)'}));
 assert.throws(()=>validateEnquiry({...payload(),services:['invented']}));
 assert.throws(()=>validateEnquiry({...payload(),message:'x'.repeat(6001)}));
 assert.throws(()=>validateEnquiry({...payload(),companyFax:'spam'}));
 assert.equal(validateEnquiry(payload()).data.email,'test@example.invalid');
});
test('signed form sessions cannot be reused with another browser nonce',()=>{const signer=createSigner('test secret'),session=signer.issue();assert.equal(signer.verify(session.token,session.nonce),true);assert.equal(signer.verify(session.token,'different'),false);assert.equal(signer.verify('invalid',session.nonce),false);});
test('contact API saves only valid same-origin signed requests and never serves source',async()=>{
 const saved=[],store={save:async x=>{saved.push(x);return x.requestId;},verify:async()=>true};
 const server=createApp({store,secret:'test',secure:false,origin:'https://wedditors.test'}).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));const url=`http://127.0.0.1:${server.address().port}`;
 try{
  const session=await fetch(url+'/api/form-session'),cookie=session.headers.get('set-cookie').split(';')[0],token=(await session.json()).token;
  const headers={'Content-Type':'application/json','Origin':'https://wedditors.test','Cookie':cookie,'X-Form-Token':token};
  assert.equal((await fetch(url+'/api/enquiries',{method:'POST',headers:{...headers,Origin:'https://other.test'},body:JSON.stringify(payload())})).status,403);
  assert.equal((await fetch(url+'/api/enquiries',{method:'POST',headers:{...headers,'X-Form-Token':'fake'},body:JSON.stringify(payload())})).status,403);
  const result=await fetch(url+'/api/enquiries',{method:'POST',headers,body:JSON.stringify(payload())});assert.equal(result.status,201);assert.equal((await result.json()).ok,true);assert.equal(saved.length,1);
  assert.equal((await fetch(url+'/package.json')).status,404);assert.equal((await fetch(url+'/.private/backend-settings.json')).status,404);
  store.save=async()=>{throw Object.assign(Error('DB password must never be returned'),{code:'TEST_UNAVAILABLE'});};
  const unavailable=await fetch(url+'/api/enquiries',{method:'POST',headers,body:JSON.stringify(payload())});assert.equal(unavailable.status,503);assert.doesNotMatch(await unavailable.text(),/password/);
 }finally{await new Promise(r=>server.close(r));}
});
test('failed Google Sheets delivery stays pending and a confirmed delivery marks sync',async()=>{
 let deferred=0,synced=0;const row={request_id:randomUUID(),created_at:new Date(),payload:payload(),status:'new',sync_attempts:0};
 const store={pending:async()=>[row],defer:async()=>deferred++,synced:async()=>synced++};
 await createSheetWorker(store,{url:'https://example.invalid',secret:'test',fetchImpl:async()=>{throw Error();}})();assert.equal(deferred,1);assert.equal(synced,0);
 await createSheetWorker(store,{url:'https://example.invalid',secret:'test',fetchImpl:async()=>({ok:true,json:async()=>({ok:true,id:row.request_id})})})();assert.equal(synced,1);
});

test('website accepts domains without a scheme while rejecting unsafe or malformed values',()=>{
 for(const domain of ['wedditors.com','www.wedditors.com','wedditors.com/packages'])assert.equal(validateEnquiry({...payload(),website:domain}).data.website,'https://'+domain);
 assert.equal(validateEnquiry({...payload(),website:' https://wedditors.com/path '}).data.website,'https://wedditors.com/path');
 assert.equal(validateEnquiry({...payload(),website:''}).data.website,'');
 for(const website of ['javascript:alert(1)','ftp://wedditors.com','not a domain','wedditors','hello@wedditors.com','example..com'])assert.throws(()=>validateEnquiry({...payload(),website}));
});
