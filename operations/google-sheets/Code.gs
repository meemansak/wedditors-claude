/** Standalone connector. Set APP_ORIGIN and SYNC_SECRET in Script Properties.
 * Optionally set CLIENT_FOLDER_IDS to comma-separated Drive folder IDs.
 * installWorkspaceSync only sets up the clock. The app controls when data moves.
 */
const EDITOR_WORKBOOK = '1uXEkbJdRNYS1HGoJCa5Zzz46IbuDdBrV5EK2XsM6dC8';
const WEDDITORS_CLIENT_MASTER='1--u5wiNF6QpnbUmxBBLz3sp_qNchIeAMW0wlxjk1K4g';
const WEDDITORS_MANAGER='1SPKt-_GNsrgASlLds7ndSiFxcic-kynDt0y4s8auCpU';
const CURRENCIES = ['INR','USD','EUR','GBP','CAD','AUD','NZD','NPR'];
const normalizedHeader = value => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const closedLabel = value => /\((?:closed|completed)\b/i.test(value);
const stringCell = value => typeof value === 'string' ? value.trim() : '';
const isTrue = value => value === true || value === 1 || /^true$/i.test(String(value));
const hex = bytes => bytes.map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('');

function signedAppRequest_(endpoint,payload) {
  const props=PropertiesService.getScriptProperties();
  const origin=props.getProperty('APP_ORIGIN'),secret=props.getProperty('SYNC_SECRET');
  if(!origin||!/^https:\/\/[^/]+$/.test(origin)||!secret||secret.length<32)throw new Error('Set APP_ORIGIN and SYNC_SECRET in Script Properties first.');
  const body=JSON.stringify(payload),time=String(Date.now());
  const signature=hex(Utilities.computeHmacSha256Signature(time+'.'+body,secret,Utilities.Charset.UTF_8));
  const response=UrlFetchApp.fetch(origin+endpoint,{
    method:'post',contentType:'application/json',payload:body,
    headers:{'X-Sync-Time':time,'X-Sync-Signature':signature},
    muteHttpExceptions:true,followRedirects:false
  });
  if(response.getResponseCode()!==200)throw new Error('Workspace connector HTTP '+response.getResponseCode()+'.');
  const result=JSON.parse(response.getContentText());
  if(result.ok!==true)throw new Error('The app did not acknowledge this request.');
  return result;
}

function sourceCatalog_() {
  const props=PropertiesService.getScriptProperties();
  const roots=String(props.getProperty('CLIENT_FOLDER_IDS')||'').split(',').map(s=>s.trim()).filter(Boolean);
  if(roots.some(id=>!/^[\w-]{8,150}$/.test(id)))throw new Error('Check CLIENT_FOLDER_IDS in Script Properties.');
  const folderFilter=roots.length?' and ('+roots.map(id=>"'"+id+"' in parents").join(' or ')+')':'';
  const files=DriveApp.searchFiles("trashed = false and mimeType = 'application/vnd.google-apps.spreadsheet'"+folderFilter);
  const studios=[];
  while(files.hasNext()){
    const file=files.next(), match=/^(.+?)\s+x\s+wedditors\s*$/i.exec(file.getName());
    if(match)studios.push({bookId:file.getId(),name:match[1].trim(),modified:file.getLastUpdated().toISOString()});
  }
  studios.sort((a,b)=>a.bookId.localeCompare(b.bookId));
  return {studios,editorModified:DriveApp.getFileById(EDITOR_WORKBOOK).getLastUpdated().toISOString()};
}

function projectRows_(sheet, bookId, editor) {
  const height=sheet.getLastRow(), width=sheet.getLastColumn();
  if(!height||!width)return null;
  const values=sheet.getRange(1,1,height,Math.min(width,75)).getValues();
  const nameHeaders=editor?['project name','project couple']:['client s name','clients name','client name','project name','project couple'];
  const headerRow=values.slice(0,5).findIndex(row=>row.some(v=>nameHeaders.includes(normalizedHeader(v))));
  if(headerRow<0)return null;
  const headers=values[headerRow].map(normalizedHeader);
  const column=names=>headers.findIndex(h=>names.includes(h));
  const idx={
    name:column(nameHeaders), key:column(['wedditors project id','canonical key','project id']),
    progress:column(['final editing progress','editing progress','progress']),
    status:column(['project status','editing status','status']),
    closed:column(['client closed','project close','project closed','project closed flag']),
    editor:column(['editor name','assigned editor']), username:column(['login username','username']),
    studio:column(['client studio','studio','client studio name'])
  };
  if(idx.closed<0&&idx.status<0)return null;
  const progressFormats=idx.progress>=0&&height>headerRow+1
    ? sheet.getRange(headerRow+2,idx.progress+1,height-headerRow-1,1).getNumberFormats() : [];
  const tabId=String(sheet.getSheetId()), isKfp=editor&&/^kfp(?:\s|$)/i.test(sheet.getName());
  const costColumns=editor
    ? ['editors amount','editor s amount','editor amount','total cost inr','editor cost','editor s payment'].map(h=>headers.indexOf(h)).filter(i=>i>=0).map(i=>({i,currency:'INR'}))
    : headers.map((h,i)=>({i,code:/^total cost ([a-z]{3})$/.exec(h)?.[1]?.toUpperCase()}))
      .filter(x=>CURRENCIES.includes(x.code)).sort((a,b)=>Number(a.code==='INR')-Number(b.code==='INR')).map(x=>({i:x.i,currency:x.code}));
  const deliverableColumns=headers.map((h,i)=>/\b(teaser|highlight|wedding|ceremony|reception|reels?|events?|speeches|trailer|full lengths?|full film|short film|feature film|traditional film)\b/.test(h)
    && !/^(total|additional|reels status)/.test(h) ? i : -1).filter(i=>i>=0);
  const usernames=new Set(), rows=[];
  for(const [offset,r] of values.slice(headerRow+1).entries()){
    const rawName=stringCell(r[idx.name]);
    if(!rawName||/^(total|subtotal|grand total)\b/i.test(rawName))continue;
    const status=stringCell(r[idx.status]), suffix=editor&&/\s*\(([^()]+)\)\s*$/.exec(rawName);
    const id=stringCell(r[idx.key]), keyParts=id.split('|');
    const canonicalStudio=keyParts.length>1?keyParts[keyParts[0]==='editing'?1:0]:'';
    const studio=editor?(stringCell(r[idx.studio])||canonicalStudio||(suffix?suffix[1].trim():'')):'';
    const name=(suffix?rawName.slice(0,suffix.index):rawName).trim();
    if(!name)continue;
    const key=(id||[bookId,tabId,normalizedHeader(name)].join('|')).slice(0,500);
    const number=r[idx.progress];
    // A decimal fraction is only scaled when the source cell is formatted as a percent.
    let progress=null;
    if(typeof number==='number'&&Number.isFinite(number)&&number>=0){
      const percent=progressFormats[offset]?.[0]?.includes('%')?number*100:number;
      if(percent<=100)progress=Math.round(percent);
    }
    else if(typeof number==='string'&&/^\d+(?:\.\d+)?%?$/.test(number.trim())&&parseFloat(number)<=100)progress=Math.round(parseFloat(number));
    const cost=costColumns.find(x=>typeof r[x.i]==='number'&&Number.isFinite(r[x.i])&&r[x.i]>=0&&r[x.i]<=1e10);
    const deliverables=deliverableColumns.filter(i=>typeof r[i]==='number'&&r[i]>0)
      .map(i=>String(values[headerRow][i]).trim().replace(/\s+/g,' ')+': '+r[i]).join('; ').slice(0,1000);
    if(editor&&idx.username>=0&&/^[a-z0-9_.@+-]{3,100}$/i.test(stringCell(r[idx.username])))usernames.add(stringCell(r[idx.username]).toLowerCase());
    rows.push({
      key,name:name.slice(0,500),status:status.slice(0,200),progress,deliverables,
      closed:/^(?:true|false)$/i.test(String(r[idx.closed]))||r[idx.closed]===1||r[idx.closed]===0
        ? isTrue(r[idx.closed]) : /^(?:client closed|closed)\b/i.test(status),
      price:cost?{amount:Math.round(r[cost.i]*100)/100,currency:cost.currency}:null,
      ...(editor?{tabId,studio:studio.slice(0,200)}:{bookId,editorLabel:stringCell(r[idx.editor]).slice(0,150)})
    });
  }
  return {rows, tabId, label:sheet.getName(), username:isKfp?'':usernames.size===1?[...usernames][0]:''};
}

function collectWorkspace_(catalog) {
  const payload={studios:[],editors:[],clientProjects:[],editorProjects:[]};
  for(const item of catalog.studios){
    payload.studios.push({bookId:item.bookId,name:item.name});
    const tabs=SpreadsheetApp.openById(item.bookId).getSheets().filter(t=>!t.isSheetHidden()&&!closedLabel(t.getName()));
    for(const tab of tabs){
      const result=projectRows_(tab,item.bookId,false);
      if(result)payload.clientProjects.push(...result.rows);
    }
  }
  const workbook=SpreadsheetApp.openById(EDITOR_WORKBOOK);
  for(const tab of workbook.getSheets()){
    if(tab.isSheetHidden()||closedLabel(tab.getName())||/^(?:_|payments$|template\b|summary$)/i.test(tab.getName().trim()))continue;
    const result=projectRows_(tab,EDITOR_WORKBOOK,true);
    if(!result)continue;
    payload.editors.push({tabId:result.tabId,label:result.label,username:result.username});
    payload.editorProjects.push(...result.rows);
  }
  return payload;
}

function syncNow() {
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(1000))return;
  let control;
  try{
    control=signedAppRequest_('/integrations/sheets/control',{});
    if(!control.enabled)return;
    const catalog=sourceCatalog_();
    const fingerprint=hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(catalog),Utilities.Charset.UTF_8));
    if(fingerprint===control.fingerprint)return;
    const snapshot=collectWorkspace_(catalog);
    signedAppRequest_('/integrations/sheets/workspace',{...snapshot,generation:control.generation,fingerprint});
  }catch(error){
    if(control?.enabled){
      try{signedAppRequest_('/integrations/sheets/workspace',{generation:control.generation,error:'Could not read or apply the Sheet snapshot. Check the Apps Script execution log.'});}catch{}
    }
    throw error;
  }finally{lock.releaseLock();}
}

function installWorkspaceSync() {
  pauseSync();
  ScriptApp.newTrigger('syncNow').timeBased().everyMinutes(1).create();
}

function pauseSync() {
  for(const trigger of ScriptApp.getProjectTriggers())if(trigger.getHandlerFunction()==='syncNow')ScriptApp.deleteTrigger(trigger);
}

// Optional legacy staging/report, run explicitly by the sheet owner.
function runLegacyStaging() {
  if(!signedAppRequest_('/integrations/sheets/control',{}).enabled)return;
  sendProjectCandidates_();
  writeAppReport_();
}
function sendProjectCandidates_() {
  const sheet=SpreadsheetApp.openById(WEDDITORS_CLIENT_MASTER).getSheetByName('All Client Projects');
  if(!sheet)throw new Error('All Client Projects staging tab is missing.');
  const values=sheet.getDataRange().getValues(),headers=values[3]||[];
  const col=name=>{const i=headers.indexOf(name);if(i<0)throw new Error('Missing source column: '+name);return i;};
  const idx={key:col('Canonical Key'),name:col('Project / Couple'),client:col('Client / Studio'),editor:col('Assigned Editor'),deliverables:col('Deliverables'),status:col('Project Status'),closed:col('Project Closed?'),archive:col('Archive Eligible?')};
  const isTrue=v=>v===true||v===1||String(v).toLowerCase()==='true';
  const candidates=values.slice(4).filter(r=>r[idx.key]&&r[idx.name]&&r[idx.client]&&!isTrue(r[idx.closed])&&!isTrue(r[idx.archive])&&!/^client closed/i.test(String(r[idx.status]))).map(r=>({sourceKey:String(r[idx.key]),name:String(r[idx.name]),clientName:String(r[idx.client]),editorName:String(r[idx.editor]||''),deliverables:String(r[idx.deliverables]||''),sourceStatus:String(r[idx.status]||'')}));
  const props=PropertiesService.getScriptProperties();let offset=Number(props.getProperty('IMPORT_OFFSET'))||0;if(offset>=candidates.length)offset=0;
  const batch=candidates.slice(offset,offset+100);
  if(batch.length){const batchId=Utilities.getUuid();const result=signedAppRequest_('/integrations/sheets/snapshot',{batchId,sourceId:WEDDITORS_CLIENT_MASTER,projects:batch});if(result.batchId!==batchId)throw new Error('Batch acknowledgement did not match.');}
  props.setProperty('IMPORT_OFFSET',String(offset+batch.length>=candidates.length?0:offset+batch.length));
}
function writeAppReport_() {
  const result=signedAppRequest_('/integrations/sheets/updates',{}),book=SpreadsheetApp.openById(WEDDITORS_MANAGER);
  let sheet=book.getSheetByName('App Updates');
  const headers=['App Project ID','Source Key','Project / Couple','Client / Studio','Assigned Editor','App Stage','Progress %','Internal Deadline','Client Deadline','Version','Updated At'];
  if(sheet&&sheet.getLastRow()&&sheet.getRange(1,1).getValue()!==headers[0])throw new Error('App Updates already contains unrelated data. Rename that tab before connecting.');
  if(!sheet)sheet=book.insertSheet('App Updates');
  const safe=v=>/^[=+@-]/.test(String(v))?"'"+String(v):String(v??'');
  const rows=result.projects.map(p=>[p.id,p.sourceKey,p.name,p.client,p.editor,p.stage,p.progress,p.internalDeadline,p.clientDeadline,p.version,p.updatedAt].map(safe));
  const needed=rows.length+1;if(sheet.getMaxRows()<needed)sheet.insertRowsAfter(sheet.getMaxRows(),needed-sheet.getMaxRows());
  const previous=sheet.getLastRow();sheet.getRange(1,1,needed,headers.length).setValues([headers,...rows]);
  if(previous>needed)sheet.getRange(needed+1,1,previous-needed,headers.length).clearContent();
  sheet.setFrozenRows(1);sheet.getRange(1,1,1,headers.length).setBackground('#132319').setFontColor('#f4f1e8');
}
