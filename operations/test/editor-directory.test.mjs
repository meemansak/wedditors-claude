import test from 'node:test';
import assert from 'node:assert/strict';
import {State,memoryStore} from '../store.mjs';
import {importEditorNames,createProject,updateUser} from '../domain.mjs';
import {hashPassword} from '../security.mjs';
import {createApp} from '../http.mjs';
const sourceId='1uXEkbJdRNYS1HGoJCa5Zzz46IbuDdBrV5EK2XsM6dC8',admin={id:'admin',name:'Admin',role:'admin'};
test('name import preserves labels, deduplicates and never creates login credentials',()=>{
 const s=new State();s.put('client',{id:'studio',name:'Studio'});
 const result=importEditorNames(s,admin,{sourceId,names:['Anju',' ANJU ','Krishna Pr & Dav (CLOSED)','Himanshu Panchal (Hold)']});
 assert.deepEqual(result,{ok:true,created:3,skipped:1});
 const users=s.all('user');assert.equal(users.length,3);
 for(const u of users){assert.equal(u.active,false);assert.equal(u.passwordHash,undefined);assert.equal(u.mustChange,true);assert.equal(u.directoryOnly,true);}
 const available=users.find(u=>u.name==='Anju'),archived=users.find(u=>u.directoryStatus==='archived'),held=users.find(u=>u.directoryStatus==='on-hold');
 const p=createProject(s,admin,{name:'Wedding',clientId:'studio',editorId:available.id});assert.equal(p.editorId,available.id);
 for(const u of [archived,held])assert.throws(()=>createProject(s,admin,{name:'Wedding',clientId:'studio',editorId:u.id}),/active editor/);
 assert.equal(importEditorNames(s,admin,{sourceId,names:['Anju']}).created,0);
});
test('import is admin-only, source-bound and validates the full batch before writes',()=>{
 const s=new State();
 assert.throws(()=>importEditorNames(s,{role:'editor'},{sourceId,names:['Anju']}),/Admin/);
 assert.throws(()=>importEditorNames(s,admin,{sourceId:'other',names:['Anju']}),/source workbook/);
 assert.throws(()=>importEditorNames(s,admin,{sourceId,names:['Anju','']}),/editor name/);assert.equal(s.all('user').length,0);
 assert.throws(()=>importEditorNames(s,admin,{sourceId,names:Array(251).fill('Anju')}),/250/);
});
test('imported profiles require a new password to enable login',async()=>{
 const s=new State();importEditorNames(s,admin,{sourceId,names:['Anju']});const u=s.all('user')[0];
 await assert.rejects(updateUser(s,admin,u.id,{active:true}),/temporary password/);assert.equal(u.active,false);
 await assert.rejects(updateUser(s,admin,u.id,{active:true,password:'A-unique-temporary-pass-2026'}),/username/i);
 await updateUser(s,admin,u.id,{username:'anju',active:true,password:'A-unique-temporary-pass-2026'});assert.equal(u.username,'anju');assert.equal(u.active,true);assert.equal(u.directoryOnly,false);assert.ok(u.passwordHash);assert.equal(u.mustChange,true);
});
test('HTTP import enforces session, CSRF and non-login status',async t=>{
 const password='A-unique-admin-password-2026',origin='http://localhost:3000';
 const store=memoryStore([{...admin,type:'user',username:'admin',active:true,mustChange:false,passwordHash:await hashPassword(password)}]);
 const server=createApp({store,origin,secure:false}).listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));t.after(()=>{server.closeAllConnections();server.close();});
 const base='http://127.0.0.1:'+server.address().port;
 const post=(path,body,extra={})=>fetch(base+path,{method:'POST',headers:{origin,'content-type':'application/json',...extra},body:JSON.stringify(body)});
 assert.equal((await post('/api/editor-directory/import',{sourceId,names:['Anju']})).status,401);
 const login=await post('/api/login',{username:'admin',password}),auth=await login.json(),cookie=login.headers.get('set-cookie').split(';')[0];
 assert.equal((await post('/api/editor-directory/import',{sourceId,names:['Anju']},{cookie})).status,403);
 const headers={cookie,'x-csrf-token':auth.csrf},body={sourceId,names:['Anju']};
 assert.equal((await post('/api/editor-directory/import',body,headers)).status,200);
 assert.equal((await (await post('/api/editor-directory/import',body,headers)).json()).created,0);
 const profile=await store.transaction(s=>s.all('user').find(u=>u.name==='Anju'));
 assert.equal((await post('/api/login',{username:profile.username,password:'anything-at-all'})).status,401);
});
