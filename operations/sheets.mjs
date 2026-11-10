import {createProject,viewProject,audit} from './domain.mjs';
import {fail,text} from './security.mjs';

export const SOURCE_IDS={client:'1--u5wiNF6QpnbUmxBBLz3sp_qNchIeAMW0wlxjk1K4g',manager:'1SPKt-_GNsrgASlLds7ndSiFxcic-kynDt0y4s8auCpU',qc:'1mhlq-XjMzIDMY6R68Ov0kz3azeeexM70etaD5KW7lJc'};
// Imports are explicitly reviewed. Existing Apps Script automations keep running
// without a second writer silently changing their rows.
export function receiveSnapshot(s,body) {
  if(!body||!Array.isArray(body.projects)||body.projects.length>1000)fail(400,'Send up to 1000 project records per batch.');
  const batchId=text(body.batchId,'batch ID',100,true),sourceId=text(body.sourceId,'source spreadsheet ID',150,true);
  if(!Object.values(SOURCE_IDS).includes(sourceId))fail(400,'Unrecognized source spreadsheet.');
  if(s.all('syncBatch').some(b=>b.batchId===batchId))return {ok:true,batchId,duplicate:true};
  let count=0;
  for(const row of body.projects) {
    const sourceKey=text(row.sourceKey,'stable source key',500,true),name=text(row.name,'project name',500,true),clientName=text(row.clientName,'studio name',250,true);
    const old=s.all('import').find(r=>r.sourceId===sourceId&&r.sourceKey===sourceKey);
    s.put('import',{id:old?.id,sourceId,sourceKey,name,clientName,editorName:text(row.editorName||'','editor',200),deliverables:text(row.deliverables||'','deliverables',2000),sourceStatus:text(row.sourceStatus||'','source status',200),receivedAt:new Date().toISOString(),decision:old?.decision||'pending',projectId:old?.projectId||''});count++;
  }
  s.put('syncBatch',{batchId,sourceId,count,createdAt:new Date().toISOString()});
  // Bound connector replay bookkeeping; timestamps also expire in five minutes.
  const batches=s.all('syncBatch');for(const b of batches.slice(0,-500))s.remove(b.id);
  return {ok:true,batchId,count};
}
export function approveImport(s,u,id,data) {
  if(u.role!=='admin')fail(403,'Admin access required.');const r=s.get(id,'import');if(!r)fail(404,'Import record not found.');
  if(!['import','ignore'].includes(data.action))fail(400,'Choose import or ignore.');
  if(data.action==='ignore'){r.decision='ignored';s.put('import',r);audit(s,u,'Import ignored','',r.name);return {ok:true};}
  if(r.decision==='imported')return {project:viewProject(s,u,s.get(r.projectId,'project'))};
  const studio=s.get(data.clientId,'client');
  if(!studio||studio.trashedAt)fail(400,'Map this record to an active client studio first.');
  const existing=s.all('project').find(p=>p.clientId===studio.id&&(
    p.sourceKey===r.sourceKey&&p.sourceId===r.sourceId||p.sheetClientKey===r.sourceKey||p.sheetEditorKey===r.sourceKey
  ));
  if(existing){r.projectId=existing.id;r.decision='imported';s.put('import',r);return {project:viewProject(s,u,existing)};}
  const p=createProject(s,u,{name:r.name,clientId:data.clientId,deliverables:r.deliverables,editorId:data.editorId||'',managerId:data.managerId||'',qcId:data.qcId||'',internalNotes:`Imported source status: ${r.sourceStatus}. Source editor: ${r.editorName}. Review assignment and deadlines before starting.`});
  const full=s.get(p.id,'project');full.sourceKey=r.sourceKey;full.sourceId=r.sourceId;s.put('project',full);
  r.projectId=p.id;r.decision='imported';s.put('import',r);audit(s,u,'Project imported',p.id,r.sourceKey);return {project:viewProject(s,u,full)};
}
export function exportUpdates(s) {
  // No revenue, payouts, links, notes or credentials in this reporting export.
  return {ok:true,updatedAt:new Date().toISOString(),projects:s.all('project').filter(p=>!s.get(p.clientId,'client')?.trashedAt).map(p=>({id:p.id,sourceKey:p.sourceKey||'',name:p.name,client:s.get(p.clientId,'client')?.name||'',editor:s.get(p.editorId,'user')?.sourceLabel||s.get(p.editorId,'user')?.name||'',stage:p.stage,progress:p.progress,internalDeadline:p.internalDeadline,clientDeadline:p.clientDeadline,version:p.version,updatedAt:p.updatedAt}))};
}
