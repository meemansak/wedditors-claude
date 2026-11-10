const randomUUID=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16);});
import {fail,text,link,money,hashPassword} from './demo-security.mjs';
const queueProjectSheetUpdate=()=>{};
export const EDITOR_STAGES=['Uploaded on Dropbox','Downloading','Downloaded','Waiting on song','On Hold','Editing','Editing Complete','Re-Editing','Re-Editing Complete','Under Review','Under QC Changes',"Client's Notes Recieved","Editing on Client's Notes",'Manager Review','QC Recheck','Client Revisions','Delivered','Closed'];
export const STAGES=[...new Set(['Assigned',...EDITOR_STAGES,'Ready for QC','QC in Progress','Changes Required','Client Review'])];
export const ROLES=['admin','manager','qc','editor','client'];
export const CURRENCIES=['INR','USD','EUR','GBP','CAD','AUD','NZD','NPR'];
export const PERMISSIONS=['project.create','project.edit','project.assign','project.progress','project.submit','project.qc','project.review','message.internal','message.client','finance.client','finance.editor','finance.write'];
const defaults={admin:PERMISSIONS,manager:['project.create','project.edit','project.assign','project.progress','project.submit','message.internal','message.client'],qc:['project.qc','message.internal'],editor:['project.progress','project.submit','message.internal','finance.editor'],client:['project.review','message.client','finance.client']};
export const can=(u,p)=>u.role==='admin'||((u.grants||[]).includes(p)||defaults[u.role]?.includes(p))&&!(u.denied||[]).includes(p);
export function visible(u,p,s) {return !p.trashedAt&&!s?.get(p.clientId,'client')?.trashedAt&&(u.role==='admin'||u.role==='manager'&&p.managerId===u.id||u.role==='qc'&&p.qcId===u.id||u.role==='editor'&&p.editorId===u.id||u.role==='client'&&!!u.clientId&&p.clientId===u.clientId);}
export function access(s,u,id) {const p=s.get(id,'project');if(!p||!visible(u,p,s))fail(404,'Project not found.');return p;}
export function displayName(u) {
  if(!u)return '';
  if(u.displayName)return u.displayName;
  if(u.role==='editor'&&(u.sourceLabel||u.sheetTabLabel))return u.name.trim().split(/\s+/)[0]||'Editor';
  return u.name;
}
export const publicUser=u=>({id:u.id,name:displayName(u),username:u.username,role:u.role,clientId:u.clientId||'',active:u.active,mustChange:u.mustChange,grants:u.grants||[],denied:u.denied||[],directoryOnly:!!u.directoryOnly,directoryStatus:u.directoryStatus||'',createdAt:u.createdAt||'',permissions:PERMISSIONS.filter(p=>can(u,p))});
export const adminUser=u=>({...publicUser(u),name:u.role==='editor'?displayName(u):u.name,sourceLabel:u.sourceLabel||'',sheetName:u.sheetTabLabel||u.sourceLabel||'',sheetUsername:u.sheetUsername||''});
export const ownUser=u=>({...publicUser(u),email:u.email||'',countryCode:u.countryCode||'',phone:u.phone||'',avatarVersion:u.avatarVersion||''});
export function updateProfile(s,u,data) {
  const displayName=text(data.name,'display name',150,true);
  const email=text(data.email??'','email',254);
  const countryCode=text(data.countryCode??'','calling code',4);
  const phone=text(data.phone??'','contact number',25).replace(/[() -]/g,'');
  if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail(400,'Enter a valid email address.');
  if(countryCode&&!/^\+[1-9]\d{0,2}$/.test(countryCode))fail(400,'Enter a calling code such as +91.');
  if(phone&&(!countryCode||!/^\d{4,14}$/.test(phone)||phone.length+countryCode.length-1>15))fail(400,'Enter a valid number and country calling code.');
  Object.assign(u,{displayName,email,countryCode,phone});
  if(data.avatar!==undefined){
    const id='avatar-'+u.id;
    if(data.avatar===null){s.remove(id);u.avatarVersion='';}
    else{
      const a=data.avatar;
      if(!a||typeof a.data!=='string'||a.data.length>2000000||!/^[A-Za-z0-9+/]+={0,2}$/.test(a.data))fail(400,'Choose a profile photo up to 1.5 MB.');
      const bytes=Buffer.from(a.data,'base64');
      const mime=bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))?'image/png':
        bytes.subarray(0,3).equals(Buffer.from('ffd8ff','hex'))?'image/jpeg':
        bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'image/webp':'';
      if(!mime||bytes.length>1500000)fail(400,'Choose a JPG, PNG or WebP photo up to 1.5 MB.');
      s.put('avatar',{id,mime,data:bytes.toString('base64')});
      u.avatarVersion=randomUUID();
    }
  }
  audit(s,u,'Profile updated');
  return ownUser(u);
}
export function payoutDetails(s,actor,id) {
  const editor=s.get(id,'user');
  if(!editor||editor.role!=='editor'||!(actor.role==='admin'||actor.id===id&&actor.role==='editor'))fail(404,'Payment details not found.');
  const entry=s.get('payout-'+id,'payoutDetails');
  return {editorId:id,editorName:displayName(editor),upi:entry?.upi||'',accountName:entry?.accountName||'',bank:entry?.bank||'',accountNumber:entry?.accountNumber||'',ifsc:entry?.ifsc||'',qrVersion:entry?.qrVersion||''};
}
export function updatePayoutDetails(s,u,data) {
  if(u.role!=='editor')fail(403,'Editor access required.');
  const id='payout-'+u.id,entry=s.get(id,'payoutDetails')||s.put('payoutDetails',{id,editorId:u.id});
  for(const [key,label,max] of [['upi','UPI ID',150],['accountName','account holder',150],['bank','bank name',150],['accountNumber','account number',80],['ifsc','IFSC / bank code',40]])entry[key]=text(data[key]??'',label,max);
  if(data.qr!==undefined){
    if(data.qr===null){s.remove('payout-qr-'+u.id);entry.qrVersion='';}
    else{
      const a=data.qr;if(!a||typeof a.data!=='string'||a.data.length>2000000||!/^[A-Za-z0-9+/]+={0,2}$/.test(a.data))fail(400,'Choose a QR image up to 1.5 MB.');
      const bytes=Buffer.from(a.data,'base64');
      const mime=bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))?'image/png':bytes.subarray(0,3).equals(Buffer.from('ffd8ff','hex'))?'image/jpeg':bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'image/webp':'';
      if(!mime||bytes.length>1500000)fail(400,'Choose a JPG, PNG or WebP image up to 1.5 MB.');
      s.put('payoutQr',{id:'payout-qr-'+u.id,mime,data:bytes.toString('base64')});entry.qrVersion=randomUUID();
    }
  }
  audit(s,u,'Payment details updated');return payoutDetails(s,u,u.id);
}
export function audit(s,u,action,projectId='',detail='') {s.put('audit',{actorId:u.id,actorName:u.name,action,projectId,detail,createdAt:new Date().toISOString()});}
export function notify(s,p,title,exclude='',audience='internal') {
  const ids=audience==='client'?s.all('user').filter(u=>u.role==='client'&&u.clientId===p.clientId).map(u=>u.id):[p.editorId,p.qcId,p.managerId,...s.all('user').filter(u=>u.role==='admin').map(u=>u.id)];
  for(const userId of new Set(ids.filter(id=>id&&id!==exclude)))s.put('notification',{userId,projectId:p.id,title,read:false,createdAt:new Date().toISOString()});
}
// Earlier imports embedded Sheet attribution in the editable instructions.
const sheetAttribution=/^(?:Imported source status: .*?\. Source editor: .*?\. Review assignment and deadlines before starting\.|Imported (?:\d{1,2} \w+ \d{4} )?from Wedding Editors, tab .+|Wedding Editors: .*\. Listed editors: .+|Owner mapping, .*?: projects from KFP .+)/i;
function splitProjectNotes(notes) {
  const shared=[],attribution=[];
  for(const line of (notes||'').split(/\r?\n/)){
    const match=line.match(sheetAttribution);
    if(!match){shared.push(line);continue;}
    attribution.push(match[0]);
    if(line.length>match[0].length)shared.push(line.slice(match[0].length).trimStart());
  }
  return {shared:shared.join('\n').trim(),attribution};
}
export function viewProject(s,u,p) {
  const out={id:p.id,name:p.name,clientId:p.clientId,clientName:s.get(p.clientId,'client')?.name||'',deliverables:p.deliverables,stage:p.stage,progress:p.progress,clientDeadline:p.clientDeadline,deliveryLink:u.role==='client'?(p.clientDeliveryLink||''):(p.deliveryLink||''),version:p.version,createdAt:p.createdAt||s.all('audit').find(a=>a.projectId===p.id&&a.action==='Project created')?.createdAt||p.updatedAt,updatedAt:p.updatedAt,clientBrief:p.clientBrief||''};
  if(u.role!=='client')Object.assign(out,{editorId:p.editorId,qcId:p.qcId,managerId:p.managerId,editorName:displayName(s.get(p.editorId,'user'))||'Unassigned',qcName:displayName(s.get(p.qcId,'user'))||'Unassigned',managerName:displayName(s.get(p.managerId,'user'))||'Unassigned',priority:p.priority,internalDeadline:p.internalDeadline,footageLink:p.footageLink,referenceLink:p.referenceLink,internalNotes:u.role==='admin'?p.internalNotes:splitProjectNotes(p.internalNotes).shared,software:p.software,isTrial:p.isTrial,qcRound:p.qcRound||0});
  if(u.role!=='client'){const pending=s.get('sheet-outbox-'+p.id,'sheetOutbox');out.sheetSync=pending?.state||(p.sheetEditorSnapshot?'linked':'unlinked');}
  if(u.role!=='client'&&(can(u,'finance.editor')||['admin','manager'].includes(u.role)&&can(u,'finance.write')))out.editorFinance={agreed:p.editorAmount||0,currency:p.editorCurrency||'INR',paid:Math.max(sumPayments(s,p.id,'editor'),p.sheetEditorPaid?p.editorAmount||0:0),sheetPaid:!!p.sheetEditorPaid};
  if(u.role!=='editor'&&u.role!=='qc'&&(can(u,'finance.client')||['admin','manager'].includes(u.role)&&can(u,'finance.write')))out.clientFinance={agreed:p.clientAmount||0,currency:p.clientCurrency||'USD',paid:sumPayments(s,p.id,'client')};
  if(u.role==='admin')Object.assign(out,{sheetStatus:p.sheetStatus||'',sourceKey:p.sourceKey||''});
  return out;
}
export const sumPayments=(s,id,kind)=>s.all('payment').filter(r=>r.projectId===id&&r.kind===kind&&(kind!=='editor'||r.payeeId===s.get(id,'project')?.editorId)).reduce((a,r)=>a+r.amount,0);
export async function createUser(s,actor,data) {
  if(actor.role!=='admin')fail(403,'Admin access required.');
  const username=text(data.username,'username',100,true).toLowerCase();if(!/^[a-z0-9_.@+-]{3,100}$/.test(username))fail(400,'Use at least three letters, numbers, dots or underscores for the username.');
  if(s.all('user').some(u=>u.username===username))fail(409,'This username already exists.');
  if(!ROLES.includes(data.role))fail(400,'Choose a valid role.');
  if(data.role==='client'&&(!s.get(data.clientId,'client')||s.get(data.clientId,'client').trashedAt))fail(400,'Select an active client studio.');
  const u=s.put('user',{username,name:text(data.name,'name',150,true),role:data.role,clientId:data.role==='client'?data.clientId:'',active:true,mustChange:true,grants:[],denied:[],passwordHash:await hashPassword(data.password),createdAt:new Date().toISOString()});
  audit(s,actor,'Account created','',`${u.name} (${u.role})`);return adminUser(u);
}
export async function updateUser(s,actor,id,data) {
  if(actor.role!=='admin')fail(403,'Admin access required.');const u=s.get(id,'user');if(!u)fail(404,'Account not found.');
  if(data.role!==undefined||data.clientId!==undefined)fail(400,'Account roles and studio membership are fixed. Lock this account and create the appropriate new account.');
  if(data.username!==undefined){
    if(u.role!=='editor')fail(400,'Only editor usernames can be changed here.');
    const username=text(data.username,'username',100,true).toLowerCase();
    if(!/^[a-z0-9_.@+-]{3,100}$/.test(username)||username.startsWith('imported.editor.'))fail(400,'Choose a username with at least three letters, numbers, dots or underscores.');
    if(s.all('user').some(other=>other.id!==u.id&&other.username===username))fail(409,'This username already exists.');
    u.username=username;
  }
  if(data.active===true&&u.directoryOnly&&data.password&&u.username.startsWith('imported.editor.'))fail(400,'Choose a username before enabling this editor login.');
  if(data.displayName!==undefined&&Object.keys(data).length===1){
    u.displayName=text(data.displayName,'display name',150,true);
    audit(s,actor,'Display name updated','',u.name);
    return adminUser(u);
  }
  if(data.active!==undefined) {
    if(data.active&&u.directoryOnly&&!data.password)fail(400,'Set a temporary password when enabling login for an imported editor.');
    if(typeof data.active!=='boolean')fail(400,'Check account status.');
    if(!data.active&&id===actor.id)fail(400,'You cannot lock your own account.');
    if(!data.active&&u.role==='admin'&&s.all('user').filter(x=>x.role==='admin'&&x.active).length<=1)fail(400,'Keep at least one active admin.');u.active=data.active;
  }
  for(const key of ['grants','denied'])if(data[key]!==undefined) {
    if(!Array.isArray(data[key])||data[key].some(v=>!PERMISSIONS.includes(v)))fail(400,'Check permission selections.');u[key]=[...new Set(data[key])];
  }
  if(data.password){u.passwordHash=await hashPassword(data.password);u.mustChange=true;}
  if(u.directoryOnly&&u.active&&data.password)u.directoryOnly=false;
  if(u.role==='editor'&&(data.displayName!==undefined||data.name!==undefined))u.displayName=text(data.displayName??data.name,'display name',150,true);
  else if(data.name!==undefined)u.name=text(data.name,'name',150,true);
  for(const session of s.all('session'))if(session.userId===id)s.remove(session.id);
  audit(s,actor,'Account updated','',u.name);return adminUser(u);
}
function date(value,label) {const v=text(value??'',label,10);if(v&&(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v))fail(400,`Check ${label}.`);return v;}
function assignment(s,id,role) {if(!id)return '';const u=s.get(id,'user');if(!u||(!u.active&&!(role==='editor'&&u.directoryOnly&&u.directoryStatus==='available'))||u.role!==role)fail(400,`Select an active ${role}.`);return id;}
function projectFields(s,u,data,previous) {
  const p={...previous};
  for(const key of ['name','deliverables','clientBrief','internalNotes','software'])if(data[key]!==undefined)p[key]=text(data[key],key,key.includes('Notes')||key.includes('Brief')?6000:1000,key==='name');
  if(u.role!=='admin'&&data.internalNotes!==undefined){
    const {attribution}=splitProjectNotes(previous.internalNotes);
    p.internalNotes=text([...attribution,p.internalNotes].filter(Boolean).join('\n'),'internal notes',6000);
  }
  for(const key of ['footageLink','referenceLink','deliveryLink'])if(data[key]!==undefined)p[key]=link(data[key],key);
  for(const key of ['clientDeadline','internalDeadline'])if(data[key]!==undefined)p[key]=date(data[key],key);
  if(data.priority!==undefined){if(!['Low','Normal','High','Ultra High'].includes(data.priority))fail(400,'Check priority.');p.priority=data.priority;}
  if(data.clientId!==undefined){const studio=s.get(data.clientId,'client');if(!studio||studio.trashedAt)fail(400,'Choose an active client studio.');p.clientId=data.clientId;}
  if(data.isTrial!==undefined){if(typeof data.isTrial!=='boolean')fail(400,'Check trial setting.');p.isTrial=data.isTrial;}
  for(const [key,role] of [['editorId','editor'],['qcId','qc'],['managerId','manager']])if(data[key]!==undefined){if(!can(u,'project.assign'))fail(403,'Assignment access required.');p[key]=assignment(s,data[key],role);}
  if(u.role==='manager')p.managerId=u.id;
  return p;
}
export function createProject(s,u,data) {
  if(!can(u,'project.create')||!['admin','manager'].includes(u.role))fail(403,'Project creation access required.');
  const p=projectFields(s,u,data,{id:randomUUID(),name:'',clientId:'',deliverables:'',clientBrief:'',internalNotes:'',software:'',footageLink:'',referenceLink:'',deliveryLink:'',clientDeadline:'',internalDeadline:'',editorId:'',managerId:'',qcId:'',priority:'Normal',stage:'Assigned',progress:0,isTrial:false,qcRound:0,clientAmount:0,clientCurrency:'USD',editorAmount:0,editorCurrency:'INR',version:1,updatedAt:new Date().toISOString()});
  if(!p.name||!p.clientId)fail(400,'Project name and studio are required.');
  p.createdAt=p.updatedAt;
  s.put('project',p);audit(s,u,'Project created',p.id);notify(s,p,'New assignment: '+p.name,u.id);return viewProject(s,u,p);
}
export function updateProject(s,u,id,data) {
  const old=access(s,u,id);if(data.version!==old.version)fail(409,'This project changed. Refresh it before saving.');
  const metadata=['name','clientId','deliverables','clientBrief','internalNotes','software','footageLink','referenceLink','clientDeadline','internalDeadline','priority','isTrial','editorId','qcId','managerId'];
  if(Object.keys(data).some(k=>!['version','stage','progress','deliveryLink','updateNote',...metadata].includes(k)))fail(400,'Unsupported project field.');
  if(metadata.some(k=>data[k]!==undefined)&&(!can(u,'project.edit')||!['admin','manager'].includes(u.role)))fail(403,'Project management access required.');
  let p=projectFields(s,u,data,old);
  if(p.clientId!==old.clientId)fail(400,'Studio membership is fixed after creation. Create a separate project for a different studio.');
  if(p.editorId!==old.editorId){p.editorAmount=0;p.editorCurrency='INR';delete p.sheetEditorPaid;delete p.sheetEditorSnapshot;}
  if(data.progress!==undefined){if(!can(u,'project.progress')||u.role==='client'||u.role==='qc')fail(403,'Progress access required.');if(typeof data.progress!=='number'||!Number.isInteger(data.progress)||data.progress<0||data.progress>100)fail(400,'Progress must be between 0 and 100.');p.progress=data.progress;}
  if(data.deliveryLink!==undefined&&(!can(u,'project.submit')||u.role==='client'||u.role==='qc'))fail(403,'Submission access required.');
  if(data.stage!==undefined&&data.stage!==old.stage) {
    if(!STAGES.includes(data.stage))fail(400,'Choose a valid stage.');
    if(old.stage==='Closed'&&u.role!=='admin'&&u.role!=='manager')fail(403,'Ask a manager to reopen this project.');
    if(u.role==='editor') {
      if(!can(u,'project.progress')||!EDITOR_STAGES.includes(data.stage))fail(403,'This stage change requires a manager or QC reviewer.');
      if(['Manager Review','QC Recheck'].includes(data.stage)&&(!can(u,'project.submit')||!p.deliveryLink))fail(400,'Add a delivery link before submitting.');
    }else if(u.role==='qc'||u.role==='client')fail(403,'Use the review actions for this role.');
    else if(!can(u,'project.edit'))fail(403,'Project management access required.');
    if(['Ready for QC','QC Recheck','Client Review','Delivered'].includes(data.stage)&&!p.deliveryLink)fail(400,'A delivery link is required for this stage.');
    if(['Ready for QC','QC Recheck'].includes(data.stage)&&!p.qcId)fail(400,'Assign a QC reviewer first.');
    p.stage=data.stage;
    if(p.stage==='Client Review')p.clientDeliveryLink=p.deliveryLink;
    if(['Ready for QC','QC Recheck'].includes(p.stage))p.qcRound++;
  }
  const updateNote=text(data.updateNote??'','update notes',6000);
  if(updateNote){if(!can(u,'message.internal')||u.role==='client')fail(403,'Team messaging access required.');s.put('message',{projectId:id,authorId:u.id,authorName:displayName(u),audience:'internal',body:updateNote,link:'',createdAt:new Date().toISOString()});}
  queueProjectSheetUpdate(s,old,p);
  p.version++;p.updatedAt=new Date().toISOString();s.put('project',p);audit(s,u,'Project updated',id,p.stage);notify(s,p,`${p.name}: ${p.stage}`,u.id);if(p.stage!==old.stage)notify(s,p,`${p.name}: ${p.stage}`,u.id,'client');return viewProject(s,u,p);
}
export function addMessage(s,u,id,data) {
  const p=access(s,u,id),audience=data.audience;
  if(!['internal','client'].includes(audience)||!can(u,'message.'+audience)||u.role==='client'&&audience!=='client'||['editor','qc'].includes(u.role)&&audience!=='internal')fail(403,'You cannot post to this conversation.');
  const msg=s.put('message',{projectId:id,authorId:u.id,authorName:displayName(u),audience,body:text(data.body,'message',6000,true),link:link(data.link),createdAt:new Date().toISOString()});
  notify(s,p,`${p.name}: new ${audience==='internal'?'team':'client'} message`,u.id,audience);if(audience==='client')for(const admin of s.all('user').filter(a=>a.role==='admin'||a.id===p.managerId))s.put('notification',{userId:admin.id,projectId:id,title:`${p.name}: client conversation updated`,read:false,createdAt:msg.createdAt});
  audit(s,u,'Message added',id,audience);return msg;
}
export function review(s,u,id,data) {
  const p=access(s,u,id);if(data.version!==p.version)fail(409,'Project changed. Refresh before reviewing.');
  const client=u.role==='client',permission=client?'project.review':'project.qc';
  if(!can(u,permission)||!['client','qc','admin','manager'].includes(u.role))fail(403,'Review access required.');
  const action=data.action;
  if(client) {
    if(p.stage!=='Client Review'||!['approve','changes'].includes(action))fail(400,'This project is not awaiting client review.');
  }else if(!['Ready for QC','QC in Progress','QC Recheck'].includes(p.stage)||!['start','approve','changes'].includes(action))fail(400,'This project is not awaiting QC.');
  const body=text(data.body??'','review notes',6000,action==='changes');
  if(action==='approve'&&!p.deliveryLink&&!client)fail(400,'A delivery link is required before approving the edit.');
  const timecode=text(data.timecode??'','timecode',30);if(timecode&&!/^\d{1,3}:\d{2}(?::\d{2})?$/.test(timecode))fail(400,'Use mm:ss or hh:mm:ss for a timestamp.');
  s.put('review',{projectId:id,authorId:u.id,authorName:displayName(u),audience:client?'client':'internal',action,body,timecode,link:link(data.link),round:p.qcRound,createdAt:new Date().toISOString()});
  if(client&&action==='changes')s.put('review',{projectId:id,authorId:u.id,authorName:'Client feedback',audience:'internal',action:'client changes',body,timecode,link:link(data.link),round:p.qcRound,createdAt:new Date().toISOString()});
  p.stage=client?(action==='approve'?'Delivered':'Client Revisions'):(action==='start'?'QC in Progress':action==='approve'?'Client Review':'Changes Required');
  if(p.stage==='Client Review')p.clientDeliveryLink=p.deliveryLink;
  p.version++;p.updatedAt=new Date().toISOString();s.put('project',p);audit(s,u,'Review: '+action,id,body);notify(s,p,`${p.name}: ${p.stage}`,u.id);notify(s,p,`${p.name}: ${p.stage}`,u.id,'client');return viewProject(s,u,p);
}
export function setFinance(s,u,id,data) {
  const p=access(s,u,id);if(!can(u,'finance.write')||!['admin','manager'].includes(u.role))fail(403,'Financial editing access required.');
  if(data.version!==p.version)fail(409,'Project changed. Refresh before changing amounts.');
  for(const k of ['client','editor']){
    if(data[k+'Amount']!==undefined)p[k+'Amount']=money(data[k+'Amount'],k+' amount');
    if(data[k+'Currency']!==undefined){if(!CURRENCIES.includes(data[k+'Currency']))fail(400,'Check currency.');if(sumPayments(s,id,k)>0&&p[k+'Currency']!==data[k+'Currency'])fail(400,'Currency cannot change after recording payments.');p[k+'Currency']=data[k+'Currency'];}
  }
  p.version++;p.updatedAt=new Date().toISOString();s.put('project',p);audit(s,u,'Agreed amounts updated',id);return viewProject(s,u,p);
}
export function addPayment(s,u,id,data) {
  const p=access(s,u,id);if(!can(u,'finance.write')||!['admin','manager'].includes(u.role))fail(403,'Payment access required.');
  if(!['client','editor'].includes(data.kind))fail(400,'Choose client receipt or editor payout.');
  const amount=money(data.amount,'payment');if(amount<=0)fail(400,'Payment must be greater than zero.');
  if(data.kind==='editor'&&!p.editorId)fail(400,'Assign an editor before recording a payout.');
  const requestId=text(data.requestId,'payment request ID',100,true);if(!/^[a-f0-9-]{36}$/.test(requestId))fail(400,'Invalid payment request ID.');
  const note=text(data.note??'','payment reference',1000),paidOn=date(data.paidOn,'payment date');if(!paidOn)fail(400,'Payment date required.');
  const existing=s.all('payment').find(r=>r.requestId===requestId);
  if(existing){if(existing.projectId!==id||existing.kind!==data.kind||existing.amount!==amount||existing.note!==note||existing.paidOn!==paidOn)fail(409,'This payment request has already been used.');return existing;}
  const payment=s.put('payment',{requestId,projectId:id,kind:data.kind,payeeId:data.kind==='editor'?p.editorId:p.clientId,amount,currency:p[data.kind+'Currency'],note,paidOn,actorId:u.id,createdAt:new Date().toISOString()});
  audit(s,u,'Payment recorded',id,`${data.kind}: ${payment.currency} ${(amount/100).toFixed(2)}`);notify(s,p,`${p.name}: payment updated`,u.id,data.kind==='client'?'client':'internal');return payment;
}
export function detail(s,u,id) {
  const p=access(s,u,id),audience=r=>r.projectId===id&&(u.role==='client'?r.audience==='client':['editor','qc'].includes(u.role)?r.audience==='internal':true);
  const managesFinance=['admin','manager'].includes(u.role)&&can(u,'finance.write');
  const financeKinds=[u.role!=='editor'&&u.role!=='qc'&&(can(u,'finance.client')||managesFinance)?'client':'',u.role!=='client'&&(can(u,'finance.editor')||managesFinance)?'editor':''];
  const named=r=>r.action==='client changes'?r:{...r,authorName:displayName(s.get(r.authorId,'user'))||r.authorName};
  return {project:viewProject(s,u,p),messages:s.all('message').filter(audience).map(named),reviews:s.all('review').filter(audience).map(named),payments:s.all('payment').filter(r=>r.projectId===id&&financeKinds.includes(r.kind)&&(u.role!=='editor'||r.payeeId===u.id)),activity:u.role==='admin'?s.all('audit').filter(r=>r.projectId===id).slice(-100):[]};
}


// Directory imports never grant login access or copy payment/contact data.
export function importEditorNames(s,actor,data) {
  if(actor.role!=='admin')fail(403,'Admin access required.');
  const sourceId=text(data.sourceId,'source workbook ID',150,true);
  if(sourceId!=='1uXEkbJdRNYS1HGoJCa5Zzz46IbuDdBrV5EK2XsM6dC8')fail(400,'Use the Wedding Editors source workbook.');
  if(!Array.isArray(data.names)||!data.names.length||data.names.length>250)fail(400,'Send 1 to 250 editor names.');
  // Validate the entire input before writing, including for nontransactional callers.
  const names=data.names.map(v=>text(v,'editor name',150,true).normalize('NFC').trim());
  let created=0,skipped=0;
  for(const name of names) {
    const sourceKey=name.toLocaleLowerCase('en-US').replace(/\s+/g,' ');
    const existing=s.all('user').find(u=>u.role==='editor'&&((u.sourceId===sourceId&&u.sourceKey===sourceKey)||u.name.normalize('NFC').toLocaleLowerCase('en-US').replace(/\s+/g,' ').trim()===sourceKey));
    if(existing){skipped++;continue;}
    const directoryStatus=/\(clos|\(c\s*$/i.test(name)||/\(completed\)/i.test(name)?'archived':/\(hold|\(ho\s*$/i.test(name)?'on-hold':'available';
    const username='imported.editor.'+randomUUID().replaceAll('-','').slice(0,24);
    if(s.all('user').some(u=>u.username===username))fail(409,'An imported username is already in use.');
    s.put('user',{name,username,role:'editor',clientId:'',active:false,mustChange:true,grants:[],denied:[],directoryOnly:true,directoryStatus,sourceId,sourceKey,sourceLabel:name,createdAt:new Date().toISOString()});
    audit(s,actor,'Editor name imported','',name);created++;
  }
  return {ok:true,created,skipped};
}
