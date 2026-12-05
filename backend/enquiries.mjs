import {createHmac, randomBytes, timingSafeEqual} from 'node:crypto';
import {businessCountries,discoveryChoices,normalizeInstagram,normalizePhone,phoneCountries} from './enquiry-fields.mjs';
import {normalizeAttribution} from './enquiry-attribution.mjs';

export class InputError extends Error {constructor(message,status=400){super(message);this.status=status;}}
const singles={firstName:100,lastName:100,company:180,website:500,email:254,phone:60,phoneRegion:2,instagram:220,businessCountry:2,businessCity:120,discovery:40,referralDetails:240,portfolio:500,weddings:30,availability:1200,edits:10,location:500,photo:10,message:6000,package:80};
const options={services:['Filmmaking only','Film & Photo','Primarily photography, but I offer filmmaking as well'],platform:['Premiere','FCPX','Resolve','Doesn’t matter','Other']};
export function validateEnquiry(raw,{allowLegacy=false}={}){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new InputError('Please complete the form and try again.');
 if(typeof raw.requestId!=='string'||!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(raw.requestId))throw new InputError('Please refresh the page and try again.');
 if(raw.companyFax)throw new InputError('Please try again.',400);
 const data={};
 for(const [key,max]of Object.entries(singles)){
  const value=raw[key]??'';if(typeof value!=='string'||value.length>max||/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(value))throw new InputError(`Please check the ${key} field.`);
  data[key]=value.trim();
 }
 if(!data.firstName||!/^\S+@[^\s@]+\.[^\s@]+$/.test(data.email))throw new InputError('Please enter your first name and a valid email address.');
 data.email=data.email.toLowerCase();
 if(!allowLegacy||raw.formVersion===2){
 const phone=normalizePhone(data.phone,data.phoneRegion);
 if(!phone)throw new InputError('Select a calling code and enter a valid WhatsApp number.');
 data.phone=phone;
 data.phoneCallingCode='+'+phoneCountries[data.phoneRegion];
 data.instagram=normalizeInstagram(data.instagram);
 if(!data.instagram)throw new InputError('Please enter a valid Instagram handle.');
 if(!Object.hasOwn(businessCountries,data.businessCountry)||!data.businessCity)throw new InputError('Please select your business country and enter your city.');
 data.businessCountryName=businessCountries[data.businessCountry];
 }
 if(data.discovery&&!discoveryChoices.includes(data.discovery))throw new InputError('Please check how you heard about us.');
 if(!['Other','Existing Client / Referral'].includes(data.discovery))data.referralDetails='';
 data.attribution=normalizeAttribution(raw.attribution);
 // Accept a website domain without requiring visitors to type the protocol.
 if(data.website&&!/^[a-z][a-z\d+.-]*:/i.test(data.website))data.website='https://'+data.website;
 for(const key of ['website','portfolio'])if(data[key]){try{const u=new URL(data[key]);if(!['https:','http:'].includes(u.protocol))throw Error();if(key==='website'&&(data.website.length>500||u.username||u.password||!u.hostname.includes('.')||u.hostname.split('.').some(label=>! /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))))throw Error();}catch{throw new InputError('Please enter a valid website domain (for example, wedditors.com) and a complete portfolio URL if provided.');}}
 for(const [key,allowed]of Object.entries(options)){
  const values=raw[key]??[];if(!Array.isArray(values)||values.length>allowed.length||values.some(v=>!allowed.includes(v)))throw new InputError(`Please check your ${key} selection.`);
  data[key]=[...new Set(values)];
 }
 if(data.weddings&&!['1–15','15–25','25–40','40–60','60–100','100+'].includes(data.weddings))throw new InputError('Please check weddings per year.');
 if(data.photo&&!['Yes','No'].includes(data.photo))throw new InputError('Please check the photo editing selection.');
 if(data.package&&!['The First Cut','Season Partner','Studio Partnership'].includes(data.package))throw new InputError('Please check your partnership.');
 if(data.edits&&!/^\d{1,6}$/.test(data.edits))throw new InputError('Please enter a valid number of edits.');
 return{requestId:raw.requestId,data};
}
export function createSigner(secret){
 const hash=value=>createHmac('sha256',secret).update(value).digest('hex');
 return{hash,issue(){const nonce=randomBytes(24).toString('hex'),issued=Date.now();return{nonce,token:`${issued}.${hash(nonce+'.'+issued)}`};},verify(token,nonce){
  if(typeof token!=='string'||typeof nonce!=='string')return false;
  const [issued,signature]=token.split('.'),age=Date.now()-Number(issued),expected=hash(nonce+'.'+issued);
  if(!signature||! /^[a-f0-9]{64}$/.test(signature)||!Number.isFinite(age)||age<0||age>2*3600_000)return false;
  return timingSafeEqual(Buffer.from(signature),Buffer.from(expected));
 }};
}
export function createMysqlStore(pool){
 let initialization;
 const ready=()=>initialization??=pool.query(`CREATE TABLE IF NOT EXISTS enquiries (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 request_id CHAR(36) NOT NULL UNIQUE,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 first_name VARCHAR(100) NOT NULL, email VARCHAR(254) NOT NULL,
 payload JSON NOT NULL, fingerprint CHAR(64) NOT NULL, client_hash CHAR(64) NOT NULL,
 status VARCHAR(24) NOT NULL DEFAULT 'new',
 sheets_synced_at DATETIME NULL, sync_attempts INT NOT NULL DEFAULT 0,
 sync_next_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX recent_client(client_hash,created_at), INDEX pending_sync(sheets_synced_at,sync_next_at)
 ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`).catch(error=>{initialization=null;throw error;});
 return{async save({requestId,data},clientHash,fingerprint){
  await ready();
  const [old]=await pool.execute('SELECT fingerprint FROM enquiries WHERE request_id=?',[requestId]);
  if(old.length){if(old[0].fingerprint!==fingerprint)throw new InputError('This submission changed. Please refresh and try again.',409);return requestId;}
  const [count]=await pool.execute('SELECT COUNT(*) AS total FROM enquiries WHERE client_hash=? AND created_at>DATE_SUB(NOW(),INTERVAL 10 MINUTE)',[clientHash]);
  if(Number(count[0].total)>=5)throw new InputError('Please wait a few minutes before sending another enquiry.',429);
  const payload={...data,conversionAt:new Date().toISOString()};
  try{await pool.execute('INSERT INTO enquiries(request_id,first_name,email,payload,fingerprint,client_hash) VALUES(?,?,?,?,?,?)',[requestId,data.firstName,data.email,JSON.stringify(payload),fingerprint,clientHash]);}
  catch(error){if(error.code!=='ER_DUP_ENTRY')throw error;const [rows]=await pool.execute('SELECT fingerprint FROM enquiries WHERE request_id=?',[requestId]);if(rows[0]?.fingerprint!==fingerprint)throw new InputError('Please refresh and try again.',409);}
  return requestId;
 },async pending(){await ready();const [rows]=await pool.query('SELECT request_id,created_at,payload,status,sync_attempts FROM enquiries WHERE sheets_synced_at IS NULL AND sync_next_at<=NOW() ORDER BY id LIMIT 10');return rows;},
 async synced(id){await pool.execute('UPDATE enquiries SET sheets_synced_at=NOW() WHERE request_id=?',[id]);},
 async defer(id,attempts){const delay=Math.min(3600,60*2**Math.min(attempts,6));await pool.execute('UPDATE enquiries SET sync_attempts=sync_attempts+1,sync_next_at=DATE_ADD(NOW(),INTERVAL ? SECOND) WHERE request_id=?',[delay,id]);},
 async verify(){await ready();const [rows]=await pool.query('SELECT 1 AS ready');return !!rows[0].ready;}};
}
export function createSheetWorker(store,{url,secret,fetchImpl=fetch}={}){
 let busy=false;
 return async()=>{
  if(busy||!url||!secret||!store)return;
  busy=true;
  try{for(const row of await store.pending()){
   try{
    const payload={id:row.request_id,createdAt:new Date(row.created_at).toISOString(),data:typeof row.payload==='string'?JSON.parse(row.payload):row.payload,status:row.status};
    const timestamp=String(Date.now()),serialized=JSON.stringify(payload),signature=createHmac('sha256',secret).update(timestamp+'.'+serialized).digest('hex');
    const response=await fetchImpl(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({timestamp,payload:serialized,signature}),signal:AbortSignal.timeout(15000),redirect:'follow'});
    const result=await response.json();if(!response.ok||result.ok!==true||result.id!==row.request_id)throw Error('Sync rejected');
    await store.synced(row.request_id);
   }catch{await store.defer(row.request_id,row.sync_attempts);console.warn('Google Sheets sync deferred; enquiry remains saved.');}
  }}catch{console.warn('Enquiry sync temporarily unavailable.');}finally{busy=false;}
 };
}
