// Browser-only fixture adapter. No authentication, server, database or real data.
import {State} from './demo-state.mjs';
import {STAGES,ROLES,PERMISSIONS,CURRENCIES,visible,publicUser,adminUser,displayName,viewProject,createProject,updateProject,addMessage,review,setFinance,addPayment,detail,updateUser} from './demo-domain.mjs';
const KEY='wedditors-demo-v1';
function seed(){
 const s=new State();s.put('client',{id:'demo-studio',name:'Sample Studio',sop:'Fictional instructions: follow the approved reference and confirm music.'});
 for(const [id,name,role] of [['demo.admin','Demo Admin','admin'],['demo.manager','Demo Manager','manager'],['demo.editor','Demo Editor','editor'],['demo.qc','Demo QC','qc'],['demo.client','Demo Client','client']])s.put('user',{id,username:id,name,role,active:true,clientId:role==='client'?'demo-studio':'',grants:[],denied:[],mustChange:false});
 Object.assign(s.get('demo.editor'),{sourceLabel:'Demo Editor · Premiere',displayName:'Demo Editor'});
 const date=days=>{const d=new Date();d.setDate(d.getDate()+days);return d.toISOString().slice(0,10);};
 for(const [name,stage,progress,deadline,deliverables] of [['Avery & Jordan','Editing',45,5,'90-second teaser · 8-minute highlights'],['Taylor & Morgan','Ready for QC',100,2,'20-minute creative film'],['Casey & Riley','Client Review',100,7,'Highlights · ceremony film'],['Jamie & Quinn','Assigned',0,10,'Teaser · full film']]){
  const p=createProject(s,s.get('demo.admin'),{name,clientId:'demo-studio',editorId:'demo.editor',managerId:'demo.manager',qcId:'demo.qc',deliverables,internalDeadline:date(deadline),clientDeadline:date(deadline+2),internalNotes:'Sample data for trying the app. No real wedding footage is included.',clientBrief:'A natural, story-led film. Keep the speeches clear and let the moments breathe.'});
  Object.assign(s.get(p.id),{stage,progress,clientAmount:45000,clientCurrency:'USD',editorAmount:500000,editorCurrency:'INR',deliveryLink:'https://example.com/sample-film',clientDeliveryLink:stage==='Client Review'?'https://example.com/sample-film':''});
 }
 return s;
}
let state;
try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');state=saved?new State(saved):seed();}catch{state=seed();}
const actor=()=>state.get('demo.'+(localStorage.getItem('wedditors-demo-role')||'admin'),'user')||state.get('demo.admin');
function persist(){try{localStorage.setItem(KEY,JSON.stringify([...state.records.values()]));}catch{}}
export async function demoApi(url,{method='GET',body={}}={}){
 const snapshot=structuredClone([...state.records.values()]),u=actor();
 try{
  let result;
  if(url==='/api/me')result={user:publicUser(u),csrf:'demo-no-auth'};
  else if(url.startsWith('/api/payout-details/')&&method==='GET'){
   const id=url.split('/').at(-1),editor=state.get(id,'user');
   if(!editor||editor.role!=='editor'||!(u.role==='admin'||u.role==='editor'&&u.id===id))throw Error('Payment details not found.');
   const saved=state.get('demo-payout-'+id,'payoutDetails');result={editorId:id,editorName:displayName(editor),upi:saved?.upi||'',accountName:saved?.accountName||'',bank:saved?.bank||'',accountNumber:saved?.accountNumber||'',ifsc:saved?.ifsc||'',qrVersion:''};
  }
  else if(url==='/api/payout-details'&&method==='PATCH'){
   if(u.role!=='editor')throw Error('Editor access required.');
   if(body.qr)throw Error('QR upload is available in the real workspace, not the sample preview.');
   state.put('payoutDetails',{id:'demo-payout-'+u.id,upi:String(body.upi||''),accountName:String(body.accountName||''),bank:String(body.bank||''),accountNumber:String(body.accountNumber||''),ifsc:String(body.ifsc||'')});result={ok:true};
  }
  else if(url==='/api/bootstrap')result={demo:true,user:publicUser(u),stages:STAGES,roles:ROLES,permissions:PERMISSIONS,currencies:CURRENCIES,clients:['admin','manager'].includes(u.role)?state.all('client').filter(c=>!c.trashedAt):state.all('client').filter(c=>c.id===u.clientId&&!c.trashedAt).map(c=>({id:c.id,name:c.name})),trashedClients:u.role==='admin'?state.all('client').filter(c=>c.trashedAt):[],users:u.role==='admin'?state.all('user').map(adminUser):u.role==='client'?[]:state.all('user').filter(a=>a.role!=='client').map(a=>({id:a.id,name:displayName(a),role:a.role})),projects:state.all('project').filter(p=>visible(u,p,state)).map(p=>viewProject(state,u,p)),notifications:state.all('notification').filter(n=>n.userId===u.id).slice(-100).reverse(),imports:[],sync:{configured:false,lastBatches:[]}};
  else if(/^\/api\/projects\/[^/]+\/trash$/.test(url)&&method==='PATCH'){
   if(u.role!=='admin')throw Error('Admin view only.');
   const p=state.get(url.split('/')[3],'project');if(!p)throw Error('Project not found.');
   if(body.trashed&&body.confirmName!==p.name)throw Error('Confirm the project name.');
   if(!body.trashed&&state.get(p.clientId,'client')?.trashedAt)throw Error('Restore the studio first.');
   p.trashedAt=body.trashed?new Date().toISOString():'';p.version++;result={ok:true};
  }
  else if(url==='/api/logout')result={ok:true};
  else if(url==='/api/notifications/read'){for(const n of state.all('notification'))if(n.userId===u.id)n.read=true;result={ok:true};}
  else if(url==='/api/audit'){if(u.role!=='admin')throw Error('Admin view only.');result={entries:state.all('audit').slice(-100).reverse()};}
  else if(method==='PATCH'&&/^\/api\/users\/[^/]+$/.test(url)&&Object.keys(body).length===1&&body.displayName!==undefined)result=await updateUser(state,u,url.split('/').at(-1),body);
  else if(url==='/api/editor-directory/import'||url==='/api/editor-logins'||url.startsWith('/api/users')||url==='/api/password'||url==='/api/profile'||url==='/api/login')throw Error('Account and password management require the real server. Use the demo role selector instead.');
  else if(/^\/api\/clients\/[^/]+\/trash$/.test(url)&&method==='PATCH'){
   if(u.role!=='admin')throw Error('Admin view only.');
   const c=state.get(url.split('/')[3],'client');
   if(!c)throw Error('Studio not found.');
   if(body.trashed&&body.confirmName!==c.name)throw Error('Confirm the studio name.');
   c.trashedAt=body.trashed?new Date().toISOString():'';
   result={ok:true};
  }
  else if(url==='/api/clients'&&method==='POST'){
   if(u.role!=='admin')throw Error('Admin view only.');result=state.put('client',{name:String(body.name||'').slice(0,200),sop:String(body.sop||'').slice(0,6000)});
  }else if(url.startsWith('/api/clients/')&&method==='PATCH'){
   if(u.role!=='admin')throw Error('Admin view only.');const c=state.get(url.split('/').pop(),'client');if(!c)throw Error('Studio not found.');c.sop=String(body.sop||'').slice(0,6000);result=c;
  }else if(url==='/api/projects'&&method==='POST')result=createProject(state,u,body);
  else {
   const match=/^\/api\/projects\/([^/]+)(?:\/(messages|reviews|finance|payments))?$/.exec(url);
   if(!match)throw Error('This integration requires the real server.');
   const [,id,action]=match;
   if(!action&&method==='GET')result=detail(state,u,id);
   else if(!action&&method==='PATCH')result=updateProject(state,u,id,body);
   else if(action==='messages'&&method==='POST')result=addMessage(state,u,id,body);
   else if(action==='reviews'&&method==='POST')result=review(state,u,id,body);
   else if(action==='finance'&&method==='PATCH')result=setFinance(state,u,id,body);
   else if(action==='payments'&&method==='POST')result=addPayment(state,u,id,body);
   else throw Error('Unavailable in this preview.');
  }
  if(url==='/api/bootstrap')result.trashedProjects=u.role==='admin'?state.all('project').filter(p=>p.trashedAt).map(p=>({id:p.id,name:p.name,clientName:state.get(p.clientId,'client')?.name||'',trashedAt:p.trashedAt,studioTrashed:!!state.get(p.clientId,'client')?.trashedAt})):[];
  persist();return structuredClone(result);
 }catch(error){state=new State(snapshot);throw error;}
}

