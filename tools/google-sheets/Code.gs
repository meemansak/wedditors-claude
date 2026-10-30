// Deploy as a Google Apps Script Web App, executed as the owner.
// Store SHEET_ID and WEBHOOK_SECRET in Script Properties, never in this source.
// The public endpoint accepts only requests signed by the private Hostinger server.
function doPost(e) {
 const reply=v=>ContentService.createTextOutput(JSON.stringify(v)).setMimeType(ContentService.MimeType.JSON);
 const lock=LockService.getScriptLock();
 try {
  if(!e||!e.postData||e.postData.contents.length>40000)return reply({ok:false});
  const settings=PropertiesService.getScriptProperties(),secret=settings.getProperty('WEBHOOK_SECRET'),sheetId=settings.getProperty('SHEET_ID');
  if(!secret||!sheetId)return reply({ok:false});
  const request=JSON.parse(e.postData.contents);
  if(typeof request.payload!=='string'||Math.abs(Date.now()-Number(request.timestamp))>300000)return reply({ok:false});
  const expected=Utilities.computeHmacSha256Signature(String(request.timestamp)+'.'+request.payload,secret).map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('');
  if(typeof request.signature!=='string'||request.signature.length!==expected.length)return reply({ok:false});
  let difference=0;for(let i=0;i<expected.length;i++)difference|=expected.charCodeAt(i)^request.signature.charCodeAt(i);if(difference)return reply({ok:false});
  const payload=JSON.parse(request.payload);if(!/^[\da-f-]{36}$/i.test(payload.id)||!payload.data)return reply({ok:false});
  lock.waitLock(20000);
  const sheet=SpreadsheetApp.openById(sheetId).getSheetByName('Enquiries');if(!sheet)return reply({ok:false});
  if(sheet.getLastRow()>1&&sheet.getRange(2,1,sheet.getLastRow()-1,1).createTextFinder(payload.id).matchEntireCell(true).findNext())return reply({ok:true,id:payload.id});
  const d=payload.data;
  const safe=v=>{const s=Array.isArray(v)?v.join(', '):String(v??'');return /^[=+\-@\t\r]/.test(s)?"'"+s:s;};
  const values=[payload.id,payload.createdAt,d.firstName,d.lastName,d.company,d.email,d.phone,d.website,d.portfolio,d.package,d.services,d.weddings,d.availability,d.platform,d.edits,d.location,d.photo,d.message,'New','',''];
  sheet.appendRow(values.map(safe));return reply({ok:true,id:payload.id});
 }catch(error){return reply({ok:false});}finally{if(lock.hasLock())lock.releaseLock();}
}
