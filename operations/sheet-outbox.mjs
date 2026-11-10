import {randomUUID} from 'node:crypto';

// An update is tied to a specific editor tab and source key, and carries the
// last observed cell values so the connector can refuse conflicting writes.
export function queueProjectSheetUpdate(s,old,p) {
  const base=p.sheetEditorSnapshot;
  if(!base?.key||!base?.tabId||!p.editorId)return;
  const stageChanged=p.stage!==old.stage,progressChanged=p.progress!==old.progress;
  if(!stageChanged&&!progressChanged)return;
  const statuses={Assigned:'Select One','On Hold':'Hold','Manager Review':'Under Review','Changes Required':'Under QC Changes','Client Revisions':"Client's Notes Recieved",Delivered:'Delivered to Client',Closed:'Client Closed - can be deleted'};
  const supported=['Uploaded on Dropbox','Downloading','Downloaded','Waiting on song','Editing','Editing Complete','Re-Editing','Re-Editing Complete','Under Review','Under QC Changes',"Client's Notes Recieved","Editing on Client's Notes"];
  const status=statuses[p.stage]||(supported.includes(p.stage)?p.stage:null);
  const id='sheet-outbox-'+p.id,previous=s.get(id,'sheetOutbox');
  // Never silently replace a conflict: the original expected values remain in
  // force until the connector has explicitly acknowledged the write.
  const expected=previous?.expected||{status:base.status,progress:base.progress,closed:base.closed};
  const fields={...(previous?.fields||{}),...(stageChanged&&status?{status,closed:p.stage==='Closed'}:{}),...(progressChanged?{progress:p.progress}:{})};
  s.put('sheetOutbox',{id,projectId:p.id,key:base.key,tabId:base.tabId,expected,fields,revision:randomUUID(),state:stageChanged&&!status?'conflict':'pending',error:stageChanged&&!status?'This stage has no matching Sheet status.':'',createdAt:new Date().toISOString()});
}
