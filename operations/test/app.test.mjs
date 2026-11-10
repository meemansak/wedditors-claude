import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHmac} from 'node:crypto';
import {once} from 'node:events';
import {memoryStore,mysqlStore} from '../store.mjs';
import {createApp} from '../http.mjs';
import {hashPassword} from '../security.mjs';
import {createProject} from '../domain.mjs';
import {SOURCE_IDS} from '../sheets.mjs';

const password='A-long-test-password-2026!';
const passwordHash=await hashPassword(password);
const origin='http://localhost';
async function setup(t){
 if(process.env.MYSQL_TESTS&&process.env.DB_NAME!=='operations_ci')throw Error('MySQL HTTP tests require the disposable operations_ci database.');
 const store=process.env.MYSQL_TESTS?await mysqlStore():memoryStore();let p1,p2;
 await store.transaction(s=>{
  if(process.env.MYSQL_TESTS)for(const id of s.records.keys())s.remove(id);
  s.put('client',{id:'c1',name:'Studio One',sop:'Internal private studio instructions'});s.put('client',{id:'c2',name:'Studio Two',sop:'Other studio instructions'});
  for(const [id,role,clientId] of [['a','admin',''],['m','manager',''],['m2','manager',''],['q','qc',''],['e','editor',''],['e2','editor',''],['c','client','c1'],['c2user','client','c2']])s.put('user',{id,name:id,username:id+'-user',role,clientId,active:true,mustChange:false,grants:[],denied:[],passwordHash});
  p1=createProject(s,s.get('a'),{name:'First Wedding',clientId:'c1',editorId:'e',managerId:'m',qcId:'q',internalNotes:'PRIVATE TEAM NOTES',clientBrief:'CLIENT BRIEF',footageLink:'https://example.com/raw'}).id;
  p2=createProject(s,s.get('a'),{name:'Other Wedding',clientId:'c2',editorId:'e2',managerId:'m2'}).id;
 });
 const server=createApp({store,origin,secure:false,sheetsSecret:'test-secret'}).listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port;
 t.after(()=>new Promise(resolve=>{server.closeAllConnections();server.close(async()=>{await store.close();resolve();});}));
 async function agent(user){const r=await fetch(base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({username:user+'-user',password})});const result=await r.json();assert.equal(r.status,200);const cookie=r.headers.get('set-cookie').split(';')[0];return {async req(url,method='GET',body,headers={}){const r=await fetch(base+url,{method,headers:{origin,cookie,'x-csrf-token':result.csrf,...(body?{'content-type':'application/json'}:{}),...headers},body:body?JSON.stringify(body):undefined});const data=await r.json();return {status:r.status,data,headers:r.headers};}};}
 return {store,base,p1,p2,agent};
}
test('unauthenticated callers cannot read data or server source',async t=>{
 const f=await setup(t);const r=await fetch(f.base+'/api/bootstrap');assert.equal(r.status,401);
 for(const url of ['/package.json','/http.mjs','/.env','/store.mjs'])assert.equal((await fetch(f.base+url)).status,404);
 const page=await fetch(f.base+'/');assert.equal(page.status,200);assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/);
});
test('client receives only own projects and client finances, with no internal links, SOP or messages',async t=>{
 const f=await setup(t),a=await f.agent('a'),c=await f.agent('c');
 await a.req('/api/projects/'+f.p1+'/finance','PATCH',{version:1,clientAmount:500,editorAmount:5000});
 await a.req('/api/projects/'+f.p1+'/messages','POST',{audience:'internal',body:'SECRET QC CORRECTION'});
 await a.req('/api/projects/'+f.p1+'/messages','POST',{audience:'client',body:'CLIENT UPDATE'});
 const boot=(await c.req('/api/bootstrap')).data;assert.equal(boot.projects.length,1);assert.equal(boot.projects[0].clientFinance.agreed,50000);assert.equal(boot.projects[0].editorFinance,undefined);assert.equal(boot.clients[0].sop,undefined);assert.equal(boot.users.length,0);
 const detail=(await c.req('/api/projects/'+f.p1)).data;assert.equal(detail.project.internalNotes,undefined);assert.equal(detail.project.footageLink,undefined);assert.equal(detail.project.deliveryLink,'');assert.equal(detail.messages.length,1);assert.equal(detail.messages[0].body,'CLIENT UPDATE');assert.equal((await c.req('/api/projects/'+f.p2)).status,404);
});
test('editor is scoped to assignments and cannot fetch client revenue or grant it to self',async t=>{
 const f=await setup(t),e=await f.agent('e'),a=await f.agent('a');await a.req('/api/projects/'+f.p1+'/finance','PATCH',{version:1,clientAmount:800,editorAmount:3000});
 const boot=(await e.req('/api/bootstrap')).data;assert.equal(boot.projects.length,1);assert.equal(boot.projects[0].clientFinance,undefined);assert.equal(boot.projects[0].editorFinance.agreed,300000);assert.equal((await e.req('/api/projects/'+f.p2)).status,404);
 assert.equal((await e.req('/api/users/e','PATCH',{grants:['finance.client']})).status,403);
 assert.equal((await e.req('/api/projects/'+f.p1+'/finance','PATCH',{version:2,clientAmount:0})).status,403);
});
test('only admins can trash and restore a project without losing its messages',async t=>{
 const f=await setup(t),a=await f.agent('a'),e=await f.agent('e');
 await e.req('/api/projects/'+f.p1+'/messages','POST',{audience:'internal',body:'Keep this discussion'});
 assert.equal((await e.req('/api/projects/'+f.p1+'/trash','PATCH',{trashed:true,confirmName:'First Wedding'})).status,403);
 assert.equal((await a.req('/api/projects/'+f.p1+'/trash','PATCH',{trashed:true,confirmName:'Wrong'})).status,400);
 await f.store.transaction(s=>s.put('sheetOutbox',{id:'sheet-outbox-'+f.p1,projectId:f.p1,state:'pending'}));
 assert.equal((await a.req('/api/projects/'+f.p1+'/trash','PATCH',{trashed:true,confirmName:'First Wedding'})).status,409);
 await f.store.transaction(s=>s.remove('sheet-outbox-'+f.p1));
 assert.equal((await a.req('/api/projects/'+f.p1+'/trash','PATCH',{trashed:true,confirmName:'First Wedding'})).status,200);
 assert.equal((await e.req('/api/projects/'+f.p1)).status,404);
 assert.equal((await e.req('/api/bootstrap')).data.trashedProjects.length,0);
 assert.equal((await a.req('/api/bootstrap')).data.trashedProjects[0].name,'First Wedding');
 assert.equal((await a.req('/api/projects/'+f.p1+'/trash','PATCH',{trashed:false})).status,200);
 assert.equal((await e.req('/api/projects/'+f.p1)).data.messages[0].body,'Keep this discussion');
});
test('payout details and QR belong only to the editor and admin',async t=>{
 const f=await setup(t),e=await f.agent('e'),other=await f.agent('e2'),client=await f.agent('c'),admin=await f.agent('a');
 const qr=Buffer.from('89504e470d0a1a0a','hex').toString('base64');
 const saved=await e.req('/api/payout-details','PATCH',{upi:'editor@example',accountName:'Editor',bank:'Example bank',accountNumber:'12345',ifsc:'TEST0000000',qr:{data:qr}});
 assert.equal(saved.status,200);assert.equal((await admin.req('/api/payout-details/e')).data.upi,'editor@example');
 assert.equal((await other.req('/api/payout-details/e')).status,404);assert.equal((await client.req('/api/payout-details/e')).status,404);
 assert.equal((await admin.req('/api/bootstrap')).data.users.find(u=>u.id==='e').upi,undefined);
 assert.equal((await other.req('/api/payout-qr/e')).status,404);
});
test('Sheet names are admin-only and a display-name edit preserves the editor session and sync identity',async t=>{
 const f=await setup(t),label='Editor Name (Premiere & QC)';
 await f.store.transaction(s=>{
  Object.assign(s.get('e'),{name:label,sourceLabel:label,sheetTabLabel:label,sourceTabId:'123'});
  const p=s.get(f.p1);
  p.internalNotes=`Imported source status: Editing. Source editor: ${label}. Review assignment and deadlines before starting.\nPRIVATE TEAM NOTES`;
  s.put('message',{projectId:p.id,authorId:'e',authorName:label,audience:'internal',body:'A legacy message'});
 });
 const a=await f.agent('a'),e=await f.agent('e'),m=await f.agent('m');
 assert.equal((await e.req('/api/me')).data.user.name,'Editor');
 assert.equal((await e.req('/api/users/e','PATCH',{displayName:'Unauthorized'})).status,403);
 assert.equal((await a.req('/api/users/e','PATCH',{displayName:'Alex Editor'})).status,200);
 assert.equal((await e.req('/api/me')).data.user.name,'Alex Editor');
 const roster=(await a.req('/api/bootstrap')).data.users.find(u=>u.id==='e');
 assert.equal(roster.sheetName,label);
 assert.equal(roster.name,'Alex Editor');
 const manager=(await m.req('/api/bootstrap')).data;
 assert.equal(manager.users.find(u=>u.id==='e').name,'Alex Editor');
 assert.ok(!JSON.stringify(manager).includes(label));
 const project=(await e.req('/api/projects/'+f.p1)).data;
 assert.equal(project.project.editorName,'Alex Editor');
 assert.equal(project.project.internalNotes,'PRIVATE TEAM NOTES');
 assert.equal(project.messages[0].authorName,'Alex Editor');
 assert.ok(!JSON.stringify(project).includes(label));
 const saved=await f.store.transaction(s=>s.get('e'));
 assert.equal(saved.name,label);
 assert.equal(saved.sourceTabId,'123');
});
test('manager scope is assigned projects; finance hidden until explicitly granted',async t=>{
 const f=await setup(t),m=await f.agent('m');const boot=(await m.req('/api/bootstrap')).data;assert.equal(boot.projects.length,1);assert.equal(boot.projects[0].clientFinance,undefined);assert.equal((await m.req('/api/projects/'+f.p2,'PATCH',{version:1,stage:'Editing'})).status,404);assert.equal((await m.req('/api/users','POST',{name:'x'})).status,403);
});
test('role boundary survives arbitrary permission grants',async t=>{
 const f=await setup(t);await f.store.transaction(s=>{s.get('e').grants=['finance.client','project.edit','message.client'];s.get('c').grants=['finance.editor','message.internal','project.progress'];});
 const e=await f.agent('e'),c=await f.agent('c');assert.equal((await e.req('/api/projects/'+f.p1)).data.project.clientFinance,undefined);assert.equal((await c.req('/api/projects/'+f.p1)).data.project.editorFinance,undefined);
 assert.equal((await e.req('/api/projects/'+f.p1,'PATCH',{version:1,name:'HACK'})).status,403);assert.equal((await c.req('/api/projects/'+f.p1+'/messages','POST',{audience:'internal',body:'HACK'})).status,403);
});
test('CSRF, exact origin and stale project updates are rejected',async t=>{
 const f=await setup(t),a=await f.agent('a');assert.equal((await a.req('/api/projects/'+f.p1,'PATCH',{version:1,progress:10},{'x-csrf-token':''})).status,403);
 assert.equal((await a.req('/api/projects/'+f.p1,'PATCH',{version:1,progress:10},{origin:'https://evil.example'})).status,403);
 assert.equal((await a.req('/api/projects/'+f.p1,'PATCH',{version:1,progress:10})).status,200);
 assert.equal((await a.req('/api/projects/'+f.p1,'PATCH',{version:1,progress:20})).status,409);
});
test('editor -> manager -> QC corrections -> recheck -> client approval workflow',async t=>{
 const f=await setup(t),e=await f.agent('e'),m=await f.agent('m'),q=await f.agent('q'),c=await f.agent('c');
 const update=async(who,body)=>{const p=(await who.req('/api/projects/'+f.p1)).data.project;const r=await who.req('/api/projects/'+f.p1,'PATCH',{...body,version:p.version});assert.equal(r.status,200,JSON.stringify(r.data));return r.data;};
 await update(e,{stage:'Editing',progress:25});
 assert.equal((await e.req('/api/projects/'+f.p1,'PATCH',{version:2,stage:'Delivered'})).status,400);
 await update(e,{stage:'Manager Review',progress:100,deliveryLink:'https://example.com/draft'});
 assert.equal((await c.req('/api/projects/'+f.p1)).data.project.deliveryLink,'');
 await update(m,{stage:'Ready for QC'});
 let p=(await q.req('/api/projects/'+f.p1)).data.project;
 let r=await q.req('/api/projects/'+f.p1+'/reviews','POST',{version:p.version,action:'changes',body:'Fix audio',timecode:'02:35'});assert.equal(r.status,200);assert.equal(r.data.stage,'Changes Required');
 await update(e,{stage:'QC Recheck'});p=(await q.req('/api/projects/'+f.p1)).data.project;
 r=await q.req('/api/projects/'+f.p1+'/reviews','POST',{version:p.version,action:'approve',body:'Ready'});assert.equal(r.status,200);assert.equal(r.data.stage,'Client Review');
 const d=(await c.req('/api/projects/'+f.p1)).data;assert.equal(d.project.deliveryLink,'https://example.com/draft');assert.equal(d.reviews.length,0);
 r=await c.req('/api/projects/'+f.p1+'/reviews','POST',{version:d.project.version,action:'approve',body:'Looks good'});assert.equal(r.data.stage,'Delivered');
 assert.equal((await e.req('/api/projects/'+f.p1,'PATCH',{version:r.data.version,stage:'Editing'})).status,200);
});
test('editor updates can carry team notes and client revisions stages',async t=>{
 const f=await setup(t),e=await f.agent('e'),a=await f.agent('a'),c=await f.agent('c');
 const r=await e.req('/api/projects/'+f.p1,'PATCH',{version:1,stage:'Re-Editing',progress:20,updateNote:'Working on the requested changes'});
 assert.equal(r.status,200);assert.equal(r.data.stage,'Re-Editing');
 assert.equal((await a.req('/api/projects/'+f.p1)).data.messages.at(-1).body,'Working on the requested changes');
 assert.equal((await c.req('/api/projects/'+f.p1)).data.messages.length,0);
});
test('client conversation is separate from editor/QC conversations',async t=>{
 const f=await setup(t),c=await f.agent('c'),e=await f.agent('e'),a=await f.agent('a');
 await c.req('/api/projects/'+f.p1+'/messages','POST',{audience:'client',body:'Studio message'});await e.req('/api/projects/'+f.p1+'/messages','POST',{audience:'internal',body:'Editor note'});
 assert.equal((await e.req('/api/projects/'+f.p1)).data.messages.length,1);assert.equal((await c.req('/api/projects/'+f.p1)).data.messages.length,1);assert.equal((await a.req('/api/projects/'+f.p1)).data.messages.length,2);
 assert.equal((await e.req('/api/projects/'+f.p1+'/messages','POST',{audience:'client',body:'Bypass'})).status,403);
});
test('client change requests create a team correction brief without exposing the client conversation',async t=>{
 const f=await setup(t),a=await f.agent('a'),c=await f.agent('c'),e=await f.agent('e');
 await a.req('/api/projects/'+f.p1,'PATCH',{version:1,stage:'Client Review',deliveryLink:'https://example.com/approved'});
 assert.equal((await c.req('/api/projects/'+f.p1+'/reviews','POST',{version:2,action:'changes',body:'Lower music in the speech.'})).status,200);
 const d=(await e.req('/api/projects/'+f.p1)).data;assert.equal(d.reviews.length,1);assert.equal(d.reviews[0].body,'Lower music in the speech.');assert.equal(d.reviews[0].audience,'internal');assert.equal(d.project.clientFinance,undefined);
});
test('payments use minor units, partial receipts and idempotent request IDs',async t=>{
 const f=await setup(t),a=await f.agent('a'),c=await f.agent('c');await a.req('/api/projects/'+f.p1+'/finance','PATCH',{version:1,clientAmount:250.50,editorAmount:3000,clientCurrency:'EUR'});
 const body={requestId:randomUUID(),kind:'client',amount:100.25,paidOn:'2026-10-31',note:'Wise reference'};
 assert.equal((await a.req('/api/projects/'+f.p1+'/payments','POST',body)).status,200);assert.equal((await a.req('/api/projects/'+f.p1+'/payments','POST',body)).status,200);
 assert.equal((await a.req('/api/projects/'+f.p1+'/payments','POST',{...body,amount:99})).status,409);
 const d=(await c.req('/api/projects/'+f.p1)).data;assert.equal(d.project.clientFinance.agreed,25050);assert.equal(d.project.clientFinance.paid,10025);assert.equal(d.payments.length,1);
 assert.equal((await c.req('/api/projects/'+f.p1+'/payments','POST',{...body,requestId:randomUUID()})).status,403);
 assert.equal((await a.req('/api/projects/'+f.p1+'/finance','PATCH',{version:2,clientCurrency:'USD'})).status,400);
});
test('reassigning an editor preserves private payout history without exposing it to the new editor',async t=>{
 const f=await setup(t),a=await f.agent('a');await a.req('/api/projects/'+f.p1+'/finance','PATCH',{version:1,editorAmount:5000});
 await a.req('/api/projects/'+f.p1+'/payments','POST',{requestId:randomUUID(),kind:'editor',amount:2000,paidOn:'2026-10-31',note:'Earlier editor payout'});
 await a.req('/api/projects/'+f.p1,'PATCH',{version:2,editorId:'e2'});
 const e=await f.agent('e'),e2=await f.agent('e2');assert.equal((await e.req('/api/projects/'+f.p1)).status,404);
 const d=(await e2.req('/api/projects/'+f.p1)).data;assert.equal(d.payments.length,0);assert.equal(d.project.editorFinance.agreed,0);assert.equal(d.project.editorFinance.paid,0);assert.equal((await a.req('/api/projects/'+f.p1)).data.payments.length,1);
});
test('locking and password resets revoke sessions immediately; self-lock is rejected',async t=>{
 const f=await setup(t),a=await f.agent('a'),e=await f.agent('e');assert.equal((await a.req('/api/users/a','PATCH',{active:false})).status,400);
 assert.equal((await a.req('/api/users/e','PATCH',{active:false})).status,200);assert.equal((await e.req('/api/me')).status,401);
 await a.req('/api/users/e','PATCH',{active:true,password:'A-new-temporary-password!'});const login=await fetch(f.base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({username:'e-user',password:'A-new-temporary-password!'})});const u=await login.json();assert.equal(u.user.mustChange,true);
 const r=await fetch(f.base+'/api/bootstrap',{headers:{cookie:login.headers.get('set-cookie').split(';')[0]}});assert.equal(r.status,403);
});
test('temporary passwords must change, and changed passwords invalidate old passwords',async t=>{
 const f=await setup(t),e=await f.agent('e');await f.store.transaction(s=>{s.get('e').mustChange=true;});assert.equal((await e.req('/api/bootstrap')).status,403);
 const r=await e.req('/api/password','POST',{currentPassword:password,newPassword:'A-new-private-password!'});assert.equal(r.status,200);assert.equal(r.data.user.mustChange,false);assert.equal((await e.req('/api/bootstrap')).status,200);
});
test('denied feature permissions block mutations even for assigned editors',async t=>{
 const f=await setup(t);await f.store.transaction(s=>{s.get('e').denied=['project.progress','message.internal'];});const e=await f.agent('e');assert.equal((await e.req('/api/projects/'+f.p1,'PATCH',{version:1,progress:25})).status,403);assert.equal((await e.req('/api/projects/'+f.p1+'/messages','POST',{audience:'internal',body:'blocked'})).status,403);
});
test('project and attachment links accept bare domains and store complete web addresses',async t=>{
 const f=await setup(t),a=await f.agent('a');
 const {status,data:p}=await a.req('/api/projects','POST',{
   name:'Link test',clientId:'c1',footageLink:'wedditors.com',referenceLink:'www.wedditors.com/guide?ref=studio'
 });
 assert.equal(status,200);
 assert.equal(p.footageLink,'https://wedditors.com');
 assert.equal(p.referenceLink,'https://www.wedditors.com/guide?ref=studio');
 const update=await a.req('/api/projects/'+p.id,'PATCH',{version:p.version,deliveryLink:'wedditors.com/review'});
 assert.equal(update.data.deliveryLink,'https://wedditors.com/review');
 const message=await a.req('/api/projects/'+p.id+'/messages','POST',{audience:'internal',body:'Reference',link:'wedditors.com/files'});
 assert.equal(message.data.link,'https://wedditors.com/files');
 for(const value of ['QC Notes','/folder','ftp://wedditors.com','javascript:alert(1)','https://a:b@wedditors.com']){
   assert.equal((await a.req('/api/projects/'+p.id,'PATCH',{version:update.data.version,footageLink:value})).status,400);
 }
});
test('invalid links, malformed money, invalid dates and unknown fields are rejected',async t=>{
 const f=await setup(t),a=await f.agent('a');for(const body of [{footageLink:'javascript:alert(1)'},{internalDeadline:'2026-02-30'},{clientDeadline:'not-a-date'},{clientAmount:99}])assert.equal((await a.req('/api/projects/'+f.p1,'PATCH',{version:1,...body})).status,400);
 for(const value of [-1,'abc',1.001,true,null])assert.equal((await a.req('/api/projects/'+f.p1+'/finance','PATCH',{version:1,clientAmount:value})).status,400);
});
test('failed mutations are rolled back together with associated records',async t=>{
 const f=await setup(t),a=await f.agent('a');await a.req('/api/projects/'+f.p1,'PATCH',{version:1,editorId:'e2',stage:'Ready for QC'});const d=(await a.req('/api/projects/'+f.p1)).data;assert.equal(d.project.editorId,'e');assert.equal(d.project.version,1);
});
test('notifications are scoped to account and revoked project access',async t=>{
 const f=await setup(t),a=await f.agent('a'),e=await f.agent('e');await a.req('/api/projects/'+f.p1,'PATCH',{version:1,editorId:'e2'});const n=(await e.req('/api/bootstrap')).data.notifications;assert.equal(n.some(x=>x.projectId===f.p1),false);assert.equal((await e.req('/api/audit')).status,403);
});
test('signed Sheets imports are replay safe, staged, validated and never overwrite projects',async t=>{
 const f=await setup(t),a=await f.agent('a');async function signed(body,signatureOverride){const raw=JSON.stringify(body),timestamp=String(Date.now()),signature=createHmac('sha256','test-secret').update(timestamp+'.'+raw).digest('hex');const r=await fetch(f.base+'/integrations/sheets/snapshot',{method:'POST',headers:{'content-type':'application/json','x-sync-time':timestamp,'x-sync-signature':signatureOverride||signature},body:raw});return {status:r.status,data:await r.json()};}
 const body={batchId:randomUUID(),sourceId:SOURCE_IDS.client,projects:[{sourceKey:'studio|couple|deliverables',name:'नया Wedding',clientName:'Studio One',editorName:'Unknown editor',sourceStatus:'Editing'}]};
 assert.equal((await signed(body,'00'.repeat(32))).status,403);
 assert.equal((await signed(body)).status,409);
 assert.equal((await a.req('/api/sheets/sync','POST',{enabled:true})).status,200);
 assert.equal((await signed({...body,sourceId:'unknown'})).status,400);
 assert.equal((await signed(body)).data.count,1);assert.equal((await signed(body)).data.duplicate,true);
 let boot=(await a.req('/api/bootstrap')).data;assert.equal(boot.imports.length,1);assert.equal(boot.projects.length,2);
 const r=await a.req('/api/imports/'+boot.imports[0].id,'POST',{action:'import',clientId:'c1',editorId:'e',managerId:'m'});assert.equal(r.status,200);assert.equal(r.data.project.stage,'Assigned');
 await a.req('/api/imports/'+boot.imports[0].id,'POST',{action:'import',clientId:'c1'});boot=(await a.req('/api/bootstrap')).data;assert.equal(boot.projects.length,3);
});
test('login attempts are rate limited without revealing whether an account exists',async t=>{
 const f=await setup(t);let response;
 for(let i=0;i<9;i++)response=await fetch(f.base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({username:'unknown-user',password:'wrong'})});assert.equal(response.status,429);
});
test('MySQL store survives reopening and rolls back rejected transactions',{skip:!process.env.MYSQL_TESTS},async()=>{
 const id=randomUUID(),one=await mysqlStore();await one.transaction(s=>s.put('test',{id,value:1}));await one.close();const two=await mysqlStore();try{assert.equal(await two.transaction(s=>s.get(id).value),1);await assert.rejects(two.transaction(s=>{s.get(id).value=99;throw Error('rollback');}));assert.equal(await two.transaction(s=>s.get(id).value),1);}finally{await two.transaction(s=>s.remove(id));await two.close();}
});
