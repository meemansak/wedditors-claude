// Local QA only. This server uses fictional records and resets when restarted.
// Production starts app.mjs and always requires MySQL.
import {memoryStore} from '../store.mjs';
import {createApp} from '../http.mjs';
import {hashPassword} from '../security.mjs';
import {createProject} from '../domain.mjs';
import {existsSync,readFileSync} from 'node:fs';
import express from 'express';
import {token,digest} from '../security.mjs';
const store=memoryStore(),hash=await hashPassword('Preview-Only-2026!');
await store.transaction(s=>{
 s.put('client',{id:'sample-studio',name:'Sample Studio',sop:'Match the approved reference. Confirm music before editing.'});
 for(const [id,name,role] of [['preview.admin','Preview Admin','admin'],['preview.manager','Preview Manager','manager'],['preview.editor','Preview Editor','editor'],['preview.qc','Preview QC','qc'],['preview.client','Preview Client','client']])s.put('user',{id,username:id,name,role,clientId:role==='client'?'sample-studio':'',passwordHash:hash,active:true,mustChange:false,grants:[],denied:[]});
 for(const [name,stage,progress,deadline,deliverables] of [['Avery & Jordan','Editing',45,'2026-11-06','90-second teaser · 8-minute highlights'],['Taylor & Morgan','Ready for QC',100,'2026-11-02','20-minute creative film'],['Casey & Riley','Client Review',100,'2026-11-08','Wedding highlights · ceremony film'],['Jamie & Quinn','Assigned',0,'2026-11-12','Teaser · full film']]){
  const p=createProject(s,s.get('preview.admin'),{name,clientId:'sample-studio',editorId:'preview.editor',managerId:'preview.manager',qcId:'preview.qc',deliverables,internalDeadline:deadline,clientDeadline:deadline,internalNotes:'Fictional QA project. No real client files are included.',clientBrief:'A natural, story-led film. Keep the speeches clear and let the moments breathe.'});
  Object.assign(s.get(p.id),{stage,progress,clientAmount:45000,clientCurrency:'USD',editorAmount:500000,editorCurrency:'INR'});
 }
});
const port=Number(process.argv[process.argv.indexOf('--port')+1])||Number(process.env.PORT)||3000;
// Preview origin is supplied by the reverse proxy; use PUBLIC_ORIGIN when known.
const originFile=new URL('../.private/preview-origin.txt',import.meta.url);
const app=express();
// Public fictional demo personas are available only in this disposable QA server.
// This route does not exist in the production app or production entry point.
app.get('/demo/:role',async(req,res)=>{
 if(!['admin','manager','editor','qc','client'].includes(req.params.role))return res.sendStatus(404);
 const value=token();await store.transaction(s=>s.put('session',{id:digest(value),userId:'preview.'+req.params.role,csrf:token(),expiresAt:Date.now()+3600000}));
 res.cookie('wedditors_ops',value,{httpOnly:true,sameSite:'strict',path:'/'}).redirect('/');
});
app.use(createApp({store,origin:process.env.PUBLIC_ORIGIN||(existsSync(originFile)?readFileSync(originFile,'utf8').trim():'http://localhost:'+port),secure:false}));
app.listen(port,'0.0.0.0',()=>console.log('Fictional QA preview ready; username preview.admin, password Preview-Only-2026!'));
