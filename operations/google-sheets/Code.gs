/** Wedditors operations connector. Install as a NEW standalone script.
 * Source workbooks are read-only. Only the dedicated App Updates tab is written.
 * Script Properties: APP_ORIGIN (HTTPS, no trailing /), SYNC_SECRET (same as server).
 * Run syncNow once to authorize and verify, then installThirtyMinuteSync.
 */
const WEDDITORS_CLIENT_MASTER='1--u5wiNF6QpnbUmxBBLz3sp_qNchIeAMW0wlxjk1K4g';
const WEDDITORS_MANAGER='1SPKt-_GNsrgASlLds7ndSiFxcic-kynDt0y4s8auCpU';

function signedAppRequest_(endpoint,payload) {
  const props=PropertiesService.getScriptProperties();
  const origin=props.getProperty('APP_ORIGIN'),secret=props.getProperty('SYNC_SECRET');
  if(!origin||!/^https:\/\/[^/]+$/.test(origin)||!secret||secret.length<32)throw new Error('Set APP_ORIGIN and SYNC_SECRET in Script Properties first.');
  const body=JSON.stringify(payload),time=String(Date.now());
  const signature=Utilities.computeHmacSha256Signature(time+'.'+body,secret,Utilities.Charset.UTF_8).map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('');
  const response=UrlFetchApp.fetch(origin+endpoint,{method:'post',contentType:'application/json',headers:{'X-Sync-Time':time,'X-Sync-Signature':signature},payload:body,muteHttpExceptions:true,followRedirects:false});
  if(response.getResponseCode()!==200)throw new Error('App sync returned HTTP '+response.getResponseCode()+'. Check the app origin, secret and server status.');
  const result=JSON.parse(response.getContentText());if(result.ok!==true)throw new Error('The app did not acknowledge this batch.');return result;
}
function syncNow() {
  const lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
  try {sendProjectCandidates_();writeAppReport_();PropertiesService.getScriptProperties().setProperty('LAST_SUCCESS',new Date().toISOString());}
  finally{lock.releaseLock();}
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
function installThirtyMinuteSync() {
  // Only this connector's own triggers are replaced; existing Sheet scripts stay intact.
  for(const t of ScriptApp.getProjectTriggers())if(t.getHandlerFunction()==='syncNow')ScriptApp.deleteTrigger(t);
  ScriptApp.newTrigger('syncNow').timeBased().everyMinutes(30).create();
}
function pauseSync() {for(const t of ScriptApp.getProjectTriggers())if(t.getHandlerFunction()==='syncNow')ScriptApp.deleteTrigger(t);}
