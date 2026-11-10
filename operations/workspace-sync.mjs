import {randomUUID} from 'node:crypto';
import {audit, createProject, CURRENCIES, importEditorNames, sumPayments} from './domain.mjs';
import {requireAdmin} from './administration.mjs';
import {fail, money, text} from './security.mjs';

export const EDITOR_BOOK = '1uXEkbJdRNYS1HGoJCa5Zzz46IbuDdBrV5EK2XsM6dC8';
const CONTROL = 'workspace-sync';
const SYSTEM = {id:CONTROL, role:'admin', name:'Google Sheets'};
const empty = {enabled:false, generation:'', connectorSeenAt:'', requestedAt:'', completedAt:'', summary:null};
const getControl = s => s.get(CONTROL, 'syncControl') || s.put('syncControl', {id:CONTROL, ...empty});
const normalized = value => String(value || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const studioAliases = new Map([
  ['hs', 'happy soul'], ['happy soul', 'happy soul'], ['happysoul', 'happy soul'],
  ['dream artz', 'dreamartz'], ['michael k', 'michael kleinsasser'], ['brent', 'lively film creations'],
  ['hannah', 'hanna keiser'], ['jeanes', 'jeanes media'], ['georgia', 'georgia burns']
]);
const studioName = v => studioAliases.get(normalized(v)) || normalized(v);
const title = row => normalized(row.name);
const nonempty = (v,label,max) => text(v,label,max,true);
const optional = (v,label,max) => text(v??'',label,max);
const hasClosedLabel = value => /\((?:closed|completed)\b/i.test(value);
const price = value => {
  if (value == null) return null;
  if (!CURRENCIES.includes(value.currency)) fail(400, 'Unsupported Sheet currency.');
  return {amount:money(value.amount,'Sheet amount'),currency:value.currency};
};

export function syncStatus(s) {
  const c = s.get(CONTROL, 'syncControl') || empty;
  return {enabled:c.enabled, connectorSeenAt:c.connectorSeenAt, requestedAt:c.requestedAt, completedAt:c.completedAt, summary:c.summary,pendingWrites:s.all('sheetOutbox').filter(x=>x.state==='pending').length,writeConflicts:s.all('sheetOutbox').filter(x=>x.state==='conflict').length};
}

export function setSyncEnabled(s, actor, enabled, configured) {
  requireAdmin(actor);
  if (typeof enabled !== 'boolean') fail(400, 'Choose start or pause.');
  if (enabled && !configured) fail(409, 'Connect the signed Google Sheets connector first.');
  const c = getControl(s);
  c.generation = randomUUID();
  c.enabled = enabled;
  c.fingerprint = '';
  c.requestedAt = enabled ? new Date().toISOString() : '';
  if (enabled) c.summary = null;
  audit(s, actor, enabled ? 'Sheets sync requested' : 'Sheets sync paused');
  return syncStatus(s);
}

export function connectorControl(s) {
  const c = getControl(s);
  c.connectorSeenAt = new Date().toISOString();
  return {ok:true, enabled:c.enabled, generation:c.generation, fingerprint:c.fingerprint||'',writes:c.enabled?s.all('sheetOutbox').filter(x=>x.state==='pending'&&!s.get(x.projectId,'project')?.trashedAt).slice(0,50).map(({id,revision,key,tabId,expected,fields})=>({id,revision,key,tabId,expected,fields})):[]};
}

export function acknowledgeSheetWrite(s,data) {
  const c=getControl(s);
  if(!c.enabled||data.generation!==c.generation)fail(409,'Sync is paused or a newer sync was requested.');
  const item=s.get(data.id,'sheetOutbox');
  if(!item||item.revision!==data.revision)return {ok:true,stale:true};
  if(data.result==='conflict'){item.state='conflict';item.error=optional(data.reason,'sync conflict',350);return {ok:true};}
  if(data.result!=='applied')fail(400,'Unknown write result.');
  const p=s.get(item.projectId,'project');
  if(p?.sheetEditorSnapshot){Object.assign(p.sheetEditorSnapshot,item.fields);p.sheetApplied||={};if(item.fields.progress!==undefined)p.sheetApplied.progress=item.fields.progress;if(item.fields.status!==undefined)p.sheetApplied.stage=p.stage;}
  s.remove(item.id);c.fingerprint='';return {ok:true};
}

function readRow(row, editor) {
  if (typeof row?.closed !== 'boolean' || (row.progress != null && (!Number.isInteger(row.progress) || row.progress < 0 || row.progress > 100))) {
    fail(400, 'Check Sheet project status and progress.');
  }
  return {
    name:nonempty(row.name,'project name',500), key:nonempty(row.key,'source row key',500), closed:row.closed,
    status:optional(row.status,'source status',200), progress:row.progress??null, price:price(row.price),
    deliverables:optional(row.deliverables,'deliverables',1000),
    ...(editor ? {tabId:nonempty(row.tabId,'editor tab ID',100),studio:optional(row.studio,'studio',200),syncVersion:row.syncVersion===1?1:0,paid:typeof row.paid==='boolean'?row.paid:null}
      : {bookId:nonempty(row.bookId,'client spreadsheet ID',150),editorLabel:optional(row.editorLabel,'editor name',150)})
  };
}

function registerEditors(s, editors, summary) {
  const byTab = new Map();
  for (const tab of editors) {
    const label = nonempty(tab.label,'editor tab name',150);
    const tabId = nonempty(tab.tabId,'editor tab ID',100);
    if (byTab.has(tabId)) fail(400, 'Duplicate editor tab in snapshot.');
    if (hasClosedLabel(label)) continue;
    const isKfp = /^kfp(?:\s|$)/i.test(label), keyLabel = isKfp ? 'KFP' : label;
    let user = s.all('user').find(u=>u.role==='editor'&&(u.sourceTabId===tabId || normalized(u.sourceLabel||u.name)===normalized(keyLabel)));
    if (!user) {
      const result = importEditorNames(s,SYSTEM,{sourceId:EDITOR_BOOK,names:[keyLabel]});
      summary.editors += result.created;
      user = s.all('user').find(u=>u.role==='editor' && normalized(u.sourceLabel||u.name)===normalized(keyLabel));
    }
    if (!user) continue;
    user.sourceTabId = tabId;
    user.sourceId = EDITOR_BOOK;
    user.sourceLabel = isKfp ? 'KFP' : label;
    user.sheetTabLabel = label;
    if (tab.username && /^[a-z0-9_.@+-]{3,100}$/i.test(tab.username)) user.sheetUsername = tab.username.toLowerCase();
    byTab.set(tabId,user);
  }
  return byTab;
}

function registerStudios(s, studios, summary) {
  const byBook = new Map();
  for (const source of studios) {
    const name = nonempty(source.name,'studio name',200), bookId = nonempty(source.bookId,'client spreadsheet ID',150);
    if (byBook.has(bookId)) fail(400,'Duplicate client workbook in snapshot.');
    const known = s.all('client').filter(c=>studioName(c.name)===studioName(name));
    let c = s.all('client').find(c=>c.sheetBookId===bookId);
    if (!c && known.length===1 && !known[0].sheetBookId) c=known[0];
    else if (!c && known.length) {summary.conflicts++; continue;}
    if (!c) {
      c=s.put('client',{name,sop:'',createdAt:new Date().toISOString()});
      summary.studios++;
    }
    c.sheetBookId=bookId;
    byBook.set(bookId,c);
  }
  return byBook;
}

function matchProject(projects, studio, row, field) {
  const exact = projects.filter(p=>p.clientId===studio.id && (p[field]===row.key || p.sourceKey===row.key));
  if(exact.length) return exact.length===1 ? exact[0] : false;
  const sameName = projects.filter(p=>p.clientId===studio.id && title(p)===title(row) && !p[field]);
  if(sameName.length===1 && projects.filter(p=>p.clientId===studio.id && title(p)===title(row)).length===1) return sameName[0];
  return projects.some(p=>p.clientId===studio.id&&title(p)===title(row)) ? false : null;
}

function workflowStage(status) {
  const key=normalized(status);
  const stages={'uploaded on dropbox':'Uploaded on Dropbox','downloading':'Downloading','downloaded':'Downloaded','waiting on song':'Waiting on song','on hold':'On Hold','hold':'On Hold','editing':'Editing','editing complete':'Editing Complete','re editing':'Re-Editing','re editing complete':'Re-Editing Complete','under review':'Under Review','under qc changes':'Under QC Changes',"client s notes recieved":"Client's Notes Recieved","editing on client s notes":"Editing on Client's Notes",'delivered to client':'Delivered','client closed can be deleted':'Closed'};
  return stages[key]||'Assigned';
}

function applyPrice(s,p,kind,incoming,summary) {
  if (!incoming) return;
  const amount=kind+'Amount', currency=kind+'Currency';
  const baseline=p.sheetApplied?.[amount];
  if (p[amount]===incoming.amount&&p[currency]===incoming.currency) {
    p.sheetApplied[amount]={amount:p[amount],currency:p[currency]};
    return;
  }
  if ((p[amount]||0)!==(baseline?.amount||0) || (baseline && p[currency]!==baseline.currency)
      || (p[currency]!==incoming.currency && sumPayments(s,p.id,kind)>0)) {summary.conflicts++;return;}
  p[amount]=incoming.amount;
  p[currency]=incoming.currency;
  p.sheetApplied[amount]={amount:p[amount],currency:p[currency]};
}

function applySources(s,p,client,editor,editorUser,summary,isNew) {
  const before=JSON.stringify(p);
  const source=editor||client;
  p.sheetApplied||={};
  if (client) p.sheetClientKey=client.key;
  if (editor) p.sheetEditorKey=editor.key;
  const editorId=editorUser?.id;
  if (editorId && editorId!==p.editorId) {
    if (p.editorId && (p.editorAmount || sumPayments(s,p.id,'editor') || p.editorId!==p.sheetApplied.editorId)) summary.conflicts++;
    else {p.editorId=editorId;p.sheetApplied.editorId=editorId;}
  } else if (editorId && editorId===p.editorId) p.sheetApplied.editorId=editorId;
  if(editor && editor.syncVersion===1 && editorId && editorId===p.editorId){
    p.sheetEditorSnapshot={key:editor.key,tabId:editor.tabId,status:editor.status,progress:editor.progress,closed:editor.closed};
    if(editor.paid!==null)p.sheetEditorPaid=editor.paid;
  }
  const priorClosed=p.sheetClosed;
  p.sheetClosed=source.closed;
  p.sheetStatus=source.status;
  const unsent=s.get('sheet-outbox-'+p.id,'sheetOutbox');
  if (!unsent && source.closed && p.stage!=='Closed') {
    p.sheetStageBeforeClose=p.stage;
    p.stage='Closed';
  } else if (!unsent && !source.closed && priorClosed===true && p.stage==='Closed') {
    p.stage=workflowStage(source.status);
    p.sheetApplied.stage=p.stage;
    delete p.sheetStageBeforeClose;
  } else if (!unsent && !source.closed && (isNew || p.stage===workflowStage(source.status) || p.stage===p.sheetApplied.stage)) {
    p.stage=workflowStage(source.status);
    p.sheetApplied.stage=p.stage;
  }
  if (!unsent && source.progress!==null && (isNew||p.progress===p.sheetApplied.progress||p.progress===source.progress||!p.progress&&p.sheetApplied.progress===undefined)) {
    p.progress=source.progress;
    p.sheetApplied.progress=source.progress;
  }
  applyPrice(s,p,'client',client?.price,summary);
  if(editorId===p.editorId)applyPrice(s,p,'editor',editor?.price,summary);
  if (JSON.stringify(p)!==before) {
    p.version++;
    p.updatedAt=new Date().toISOString();
    if(!isNew)summary.updated++;
  }
}

export function receiveWorkspace(s, data) {
  const c = getControl(s);
  if (!c.enabled || data?.generation!==c.generation) fail(409,'Sync is paused or a newer sync was requested.');
  if (data.error) {
    c.summary={error:optional(data.error,'connector error',350)};
    return {ok:true};
  }
  const fingerprint=nonempty(data.fingerprint,'source fingerprint',128);
  if (c.fingerprint===fingerprint) return {ok:true,duplicate:true,summary:c.summary};
  const groups=[['studios',150],['editors',250],['clientProjects',4000],['editorProjects',5000]];
  for(const [key,max] of groups) if(!Array.isArray(data[key])||data[key].length>max)fail(400,'The Sheet snapshot exceeds supported bounds.');
  const clients=data.clientProjects.map(row=>readRow(row,false));
  const editors=data.editorProjects.map(row=>readRow(row,true));
  const summary={studios:0,editors:0,added:0,updated:0,conflicts:0,unmatched:0};
  const books=registerStudios(s,data.studios,summary), tabs=registerEditors(s,data.editors,summary);
  const projects=s.all('project');
  const assignments=new Set(), used=new Set();
  const clientNameCounts=new Map();
  const clientKeyCounts=new Map();
  const clientKey=row=>row.bookId+'|'+row.key;
  for(const row of clients){
    clientNameCounts.set(title(row),(clientNameCounts.get(title(row))||0)+1);
    clientKeyCounts.set(clientKey(row),(clientKeyCounts.get(clientKey(row))||0)+1);
  }
  function editorFor(row,studio) {
    const candidates=editors.filter(e=>tabs.has(e.tabId) && (
      e.key===row.key || title(e)===title(row) && (
        e.studio ? studioName(e.studio)===studioName(studio.name) :
        clientNameCounts.get(title(row))===1
      )));
    if (candidates.length<=1) return candidates[0];
    const exact=candidates.filter(e=>e.key===row.key);
    if (exact.length===1) return exact[0];
    summary.conflicts++;
    for(const e of candidates)used.add(e);
    // A duplicated editor row cannot decide closure, progress or payouts.
    return {ambiguous:true};
  }
  function merge(studio,client,editor) {
    if(studio.trashedAt)return;
    const source=editor||client;
    const field=client?'sheetClientKey':'sheetEditorKey';
    const matchable=projects.filter(p=>!p.trashedAt||p.sourceKey||p.sheetClientKey||p.sheetEditorKey);
    let p=matchProject(matchable,studio,client||editor,field);
    if(p===false||p&&assignments.has(p.id)){summary.conflicts++;return;}
    if(p?.trashedAt){assignments.add(p.id);return;}
    let user=editor ? tabs.get(editor.tabId) : undefined;
    if(!user&&client?.editorLabel) user=s.all('user').find(u=>u.role==='editor'&&normalized(u.sourceLabel||u.name)===normalized(client.editorLabel));
    if(user&&!user.active&&!(user.directoryOnly&&user.directoryStatus==='available')) user=undefined;
    const isNew=!p;
    if(!p){
      if(source.closed)return;
      const view=createProject(s,SYSTEM,{name:(client||editor).name,clientId:studio.id,deliverables:client?.deliverables||editor?.deliverables||'',editorId:user?.id||''});
      p=s.get(view.id,'project');projects.push(p);summary.added++;
    }
    assignments.add(p.id);
    applySources(s,p,client,editor,user,summary,isNew);
    for(const imp of s.all('import').filter(i=>i.decision==='pending' && (i.sourceKey===client?.key || i.sourceKey===editor?.key || title(i)===title(p)&&studioName(i.clientName)===studioName(studio.name)))) {
      imp.decision='imported';
      imp.projectId=p.id;
    }
  }
  for(const row of clients){
    const studio=books.get(row.bookId);
    if(!studio)continue;
    if(clientKeyCounts.get(clientKey(row))>1){summary.conflicts++;continue;}
    const editor=editorFor(row,studio);
    if(editor?.ambiguous)continue;
    if(editor)used.add(editor);
    merge(studio,row,editor);
  }
  for(const row of editors){
    if(used.has(row)||!tabs.has(row.tabId))continue;
    const studios=s.all('client').filter(studio=>row.studio?studioName(studio.name)===studioName(row.studio):
      projects.some(p=>p.clientId===studio.id&&(p.sourceKey===row.key||p.sheetEditorKey===row.key||title(p)===title(row))));
    if(studios.length!==1){if(!row.closed)summary.unmatched++;continue;}
    merge(studios[0],null,row);
  }
  c.fingerprint=fingerprint;
  c.completedAt=new Date().toISOString();
  c.summary=summary;
  audit(s,SYSTEM,'Sheets sync completed','',`${summary.added} added, ${summary.updated} updated, ${summary.conflicts} conflicts, ${summary.unmatched} unmatched`);
  return {ok:true,summary};
}
