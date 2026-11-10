import test from 'node:test';
import assert from 'node:assert/strict';
import {memoryStore} from '../store.mjs';
import {createProject, importEditorNames, ownUser, updateProfile, visible} from '../domain.mjs';
import {provisionEditorLogins, setStudioTrash} from '../administration.mjs';
import {verifyPassword} from '../security.mjs';
import {connectorControl, EDITOR_BOOK, receiveWorkspace, setSyncEnabled} from '../workspace-sync.mjs';

const admin={id:'admin',name:'Admin',role:'admin'};

test('workspace sync is opt-in, reconciles existing rows and cannot resurrect a trashed studio',async()=>{
  const store=memoryStore();
  await store.transaction(s=>{
    s.put('client',{id:'studio',name:'Happy Soul'});
    createProject(s,admin,{name:'Sample Wedding',clientId:'studio'});
  });
  const snapshot={
    studios:[{name:'Happy Soul',bookId:'studio-book'},{name:'New Studio',bookId:'new-book'}],
    editors:[{label:'KFP 2025-26 Season',tabId:'123'}],
    clientProjects:[{key:'sample-key',bookId:'studio-book',name:'Sample Wedding',closed:true,status:'Closed',price:{amount:520,currency:'CAD'}}],
    editorProjects:[{key:'editor-key',tabId:'123',studio:'HS',name:'Sample Wedding',closed:false,status:'Editing',progress:30,price:{amount:4200,currency:'INR'}}],
    fingerprint:'one'
  };
  await assert.rejects(store.transaction(s=>receiveWorkspace(s,snapshot)),/paused/);
  const generation=await store.transaction(s=>{setSyncEnabled(s,admin,true,true);return connectorControl(s).generation;});
  await store.transaction(s=>{
    const result=receiveWorkspace(s,{...snapshot,generation});
    assert.equal(result.summary.studios,1);
    assert.equal(result.summary.editors,1);
    assert.equal(result.summary.added,0);
    const p=s.all('project')[0],editor=s.get(p.editorId,'user');
    assert.equal(editor.sourceLabel,'KFP');
    assert.equal(editor.active,false);
    assert.equal(p.stage,'Assigned');
    assert.equal(p.progress,30);
    assert.equal(p.clientAmount,52000);
    assert.equal(p.clientCurrency,'CAD');
    assert.equal(p.editorAmount,420000);
    assert.equal(s.all('payment').length,0);
    assert.equal(receiveWorkspace(s,{...snapshot,generation}).duplicate,true);
    p.clientAmount=65000;
    receiveWorkspace(s,{...snapshot,generation,fingerprint:'two',clientProjects:[{...snapshot.clientProjects[0],price:{amount:600,currency:'CAD'}}]});
    assert.equal(p.clientAmount,65000);
    assert.equal(s.all('project').length,1);
    setStudioTrash(s,admin,'studio',{trashed:true,confirmName:'Happy Soul'});
    receiveWorkspace(s,{...snapshot,generation,fingerprint:'three'});
    assert.equal(s.all('client').length,2);
    assert.equal(visible(admin,p,s),false);
    setStudioTrash(s,admin,'studio',{trashed:false});
    assert.equal(visible(admin,p,s),true);
    setSyncEnabled(s,admin,false,true);
  });
  await assert.rejects(store.transaction(s=>receiveWorkspace(s,{...snapshot,generation})),/paused/);
});

test('provisioning preserves assignment identity and separates Tanmay’s roles',async()=>{
  const store=memoryStore();
  await store.transaction(s=>importEditorNames(s,admin,{sourceId:EDITOR_BOOK,names:['Tanmay QC & Editing fullfilm','Sample Editor']}));
  const editorId=await store.transaction(s=>s.all('user').find(u=>u.name.startsWith('Tanmay')).id);
  await store.transaction(async s=>{
    const sample=s.all('user').find(u=>u.name==='Sample Editor');
    const result=await provisionEditorLogins(s,admin,{
      editors:[{id:editorId,username:'tanmay'},{id:sample.id,username:'sample'}],
      template:'temporary-{firstname}-pass',tanmayEditorPassword:'test-71',tanmayQcPassword:'qc-example-pass-9'
    });
    const editor=s.get(editorId,'user'), qc=s.all('user').find(u=>u.username==='tanmayqc');
    assert.equal(editor.role,'editor');
    assert.equal(qc.role,'qc');
    assert.equal(result.users.some(u=>u.passwordHash!==undefined),false);
    assert.equal(await verifyPassword('test-71',editor.passwordHash),true);
    assert.equal(await verifyPassword('test-71',qc.passwordHash),false);
    assert.equal(qc.mustChange,true);
    updateProfile(s,editor,{name:'My Display Name',email:'example@example.test',countryCode:'+91',phone:'5555 123456'});
    assert.equal(ownUser(editor).name,'My Display Name');
    assert.equal(editor.name,'Tanmay QC & Editing fullfilm');
    assert.equal(editor.sourceLabel,'Tanmay QC & Editing fullfilm');
  });
});
