import express from 'express';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {HttpError,fail,token,digest,hashPassword,verifyPassword,text,verifySignature} from './security.mjs';
import {STAGES,ROLES,PERMISSIONS,CURRENCIES,adminUser,displayName,ownUser,updateProfile,payoutDetails,updatePayoutDetails,visible,viewProject,createUser,updateUser,createProject,updateProject,addMessage,review,setFinance,addPayment,detail,audit,importEditorNames} from './domain.mjs';
import {receiveSnapshot,approveImport,exportUpdates} from './sheets.mjs';
import {provisionEditorLogins, setStudioTrash, setProjectTrash} from './administration.mjs';
import {syncStatus, setSyncEnabled, connectorControl, receiveWorkspace, acknowledgeSheetWrite} from './workspace-sync.mjs';

const publicRoot=path.join(path.dirname(fileURLToPath(import.meta.url)),'public');
const cookieName='wedditors_ops';
const cookieOptions=secure=>({httpOnly:true,secure,sameSite:'strict',path:'/',maxAge:12*3600000});
export function createApp({store,origin,secure=true,sheetsSecret='',clock=()=>Date.now()}={}) {
  if(!store||!origin)throw Error('A store and exact PUBLIC_ORIGIN are required.');
  const app=express();app.disable('x-powered-by');app.set('trust proxy',1);
  app.use((req,res,next)=>{
    res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"});
    if(secure)res.set('Strict-Transport-Security','max-age=31536000');
    if(req.path.startsWith('/api')||req.path.startsWith('/integrations'))res.set('Cache-Control','no-store');next();
  });
  const route=(method,url,handler)=>app[method](url,(req,res,next)=>Promise.resolve(handler(req,res)).catch(next));
  route('get','/api/health',async(req,res)=>{await store.verify();res.json({ok:true});});
  app.use('/integrations/sheets',express.text({type:'application/json',limit:'2mb'}));
  const signed=(req)=>{if(!verifySignature(sheetsSecret,req.get('x-sync-time'),req.body,req.get('x-sync-signature')))fail(403,'Invalid sync signature.');let body;try{body=JSON.parse(req.body);}catch{fail(400,'Invalid JSON.');}return body;};
  route('post','/integrations/sheets/snapshot',async(req,res)=>{const body=signed(req);res.json(await store.transaction(s=>{
    if(!syncStatus(s).enabled)fail(409,'Sync is paused in the workspace.');
    return receiveSnapshot(s,body);
  }));});
  route('post','/integrations/sheets/updates',async(req,res)=>{signed(req);res.json(await store.transaction(s=>{
    if(!syncStatus(s).enabled)fail(409,'Sync is paused in the workspace.');
    return exportUpdates(s);
  }));});
  route('post','/integrations/sheets/control',async(req,res)=>{signed(req);res.json(await store.transaction(connectorControl));});
  route('post','/integrations/sheets/write-result',async(req,res)=>{const body=signed(req);res.json(await store.transaction(s=>acknowledgeSheetWrite(s,body)));});
  route('post','/integrations/sheets/workspace',async(req,res)=>{const body=signed(req);res.json(await store.transaction(s=>receiveWorkspace(s,body)));});
  app.use('/api/profile',express.json({limit:'2100kb'}));
  app.use('/api/payout-details',express.json({limit:'2100kb'}));
  app.use('/api',express.json({limit:'32kb'}));
  const rate=new Map();
  app.use('/api',(req,res,next)=>{
    const key=req.ip||'unknown',now=clock();let b=rate.get(key);if(!b||now-b.start>60000){b={start:now,n:0};rate.set(key,b);}if(++b.n>240)return res.status(429).json({error:'Too many requests. Try again shortly.'});
    for(const [k,v] of rate)if(now-v.start>60000)rate.delete(k);next();
  });
  app.use('/api',(req,res,next)=>{if(['POST','PATCH','DELETE','PUT'].includes(req.method)&&req.get('origin')!==origin)return res.status(403).json({error:'Use this app to make changes.'});next();});
  route('post','/api/login',async(req,res)=>{
    const username=text(req.body.username,'username',100,true).toLowerCase();
    const result=await store.transaction(async s=>{
      const key='login-'+digest(username+'|'+req.ip),now=clock();const attempt=s.get(key,'attempt');
      if(attempt&&attempt.until>now&&attempt.count>=8)return {status:429,error:'Too many login attempts. Try again in 15 minutes.'};
      const u=s.all('user').find(u=>u.username===username);
      // Use a dummy scrypt to keep unknown and known account checks comparable.
      const dummy='00000000000000000000000000000000:'+ '00'.repeat(64);
      const matches=await verifyPassword(req.body.password,u?.passwordHash||dummy);
      if(!u||!u.active||!matches||u.role==='client'&&s.get(u.clientId,'client')?.trashedAt){s.put('attempt',{id:key,count:attempt&&attempt.until>now?attempt.count+1:1,until:attempt&&attempt.until>now?attempt.until:now+900000});return {status:401,error:'Incorrect username or password.'};}
      s.remove(key);
      for(const old of s.all('session'))if(old.expiresAt<now)s.remove(old.id);
      for(const old of s.all('attempt'))if(old.until<now)s.remove(old.id);
      const value=token(),csrf=token();s.put('session',{id:digest(value),userId:u.id,csrf,expiresAt:now+12*3600000});audit(s,u,'Signed in');return {value,csrf,user:ownUser(u)};
    });
    if(result.error)return res.status(result.status).json({error:result.error});
    res.cookie(cookieName,result.value,cookieOptions(secure));res.json({user:result.user,csrf:result.csrf});
  });
  const sessionFor=(s,req)=>{
    const value=(req.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);
    const session=value&&s.get(digest(value),'session'),u=session&&s.get(session.userId,'user');
    if(!session||session.expiresAt<clock()||!u?.active||u.role==='client'&&s.get(u.clientId,'client')?.trashedAt)fail(401,'Please sign in.');
    if(!['GET','HEAD'].includes(req.method)&&req.get('x-csrf-token')!==session.csrf)fail(403,'Your session changed. Refresh and try again.');
    if(u.mustChange&&!['/api/me','/api/password','/api/logout'].includes(req.path))fail(403,'Change your temporary password before continuing.');return {session,u};
  };
  const api=(method,url,fn)=>route(method,url,async(req,res)=>{const result=await store.transaction(async s=>{const {u,session}=sessionFor(s,req);return fn(s,u,req,session);});res.json(result??{ok:true});});
  api('get','/api/me',(s,u,req,session)=>({user:ownUser(u),csrf:session.csrf}));
  api('patch','/api/profile',(s,u,req)=>({user:updateProfile(s,u,req.body)}));
  api('get','/api/payout-details/:id',(s,u,req)=>payoutDetails(s,u,req.params.id));
  api('patch','/api/payout-details',(s,u,req)=>updatePayoutDetails(s,u,req.body));
  route('get','/api/payout-qr/:id',async(req,res)=>{
    const image=await store.transaction(s=>{const {u}=sessionFor(s,req);payoutDetails(s,u,req.params.id);return s.get('payout-qr-'+req.params.id,'payoutQr');});
    if(!image)fail(404,'QR image not found.');res.set('Cache-Control','private, no-store');res.type(image.mime).send(Buffer.from(image.data,'base64'));
  });
  route('get','/api/profile/avatar',async(req,res)=>{
    const avatar=await store.transaction(s=>s.get('avatar-'+sessionFor(s,req).u.id,'avatar'));
    if(!avatar)fail(404,'Profile photo not found.');
    res.type(avatar.mime).send(Buffer.from(avatar.data,'base64'));
  });
  api('post','/api/logout',(s,u,req,session)=>{s.remove(session.id);return {ok:true};});
  api('post','/api/password',async(s,u,req,session)=>{
    if(!await verifyPassword(req.body.currentPassword,u.passwordHash))fail(400,'Current password is incorrect.');
    if(req.body.currentPassword===req.body.newPassword)fail(400,'Choose a different password.');u.passwordHash=await hashPassword(req.body.newPassword);u.mustChange=false;
    for(const old of s.all('session'))if(old.userId===u.id&&old.id!==session.id)s.remove(old.id);audit(s,u,'Password changed');return {user:ownUser(u)};
  });
  api('get','/api/bootstrap',(s,u)=>({user:ownUser(u),stages:STAGES,roles:ROLES,permissions:PERMISSIONS,currencies:CURRENCIES,
    clients:['admin','manager'].includes(u.role)?s.all('client').filter(c=>!c.trashedAt):s.all('client').filter(c=>c.id===u.clientId&&!c.trashedAt).map(c=>({id:c.id,name:c.name})),
    trashedClients:u.role==='admin'?s.all('client').filter(c=>c.trashedAt):[],
    users:u.role==='admin'?s.all('user').map(adminUser):['manager','qc','editor'].includes(u.role)?s.all('user').filter(v=>(v.active||v.directoryOnly&&v.directoryStatus==='available')&&v.role!=='client').map(v=>({id:v.id,name:displayName(v),role:v.role,active:v.active,directoryOnly:!!v.directoryOnly,directoryStatus:v.directoryStatus||''})):[],
    projects:s.all('project').filter(p=>visible(u,p,s)).map(p=>viewProject(s,u,p)),
    trashedProjects:u.role==='admin'?s.all('project').filter(p=>p.trashedAt).map(p=>({id:p.id,name:p.name,clientName:s.get(p.clientId,'client')?.name||'',trashedAt:p.trashedAt,studioTrashed:!!s.get(p.clientId,'client')?.trashedAt})):[],
    notifications:s.all('notification').filter(n=>n.userId===u.id&&(!n.projectId||s.get(n.projectId,'project')&&visible(u,s.get(n.projectId,'project'),s))).slice(-100).reverse(),
    imports:u.role==='admin'?s.all('import'):[],sync:u.role==='admin'?{configured:!!sheetsSecret,...syncStatus(s),lastBatches:s.all('syncBatch').slice(-10)}:undefined}));
  api('post','/api/clients',(s,u,req)=>{if(u.role!=='admin')fail(403,'Admin access required.');const name=text(req.body.name,'studio name',200,true);if(s.all('client').some(c=>c.name.toLowerCase()===name.toLowerCase()))fail(409,'Studio already exists.');const c=s.put('client',{name,sop:text(req.body.sop??'','client SOP',6000),createdAt:new Date().toISOString()});audit(s,u,'Studio created','',name);return c;});
  api('patch','/api/clients/:id',(s,u,req)=>{if(u.role!=='admin')fail(403,'Admin access required.');const c=s.get(req.params.id,'client');if(!c)fail(404,'Studio not found.');if(req.body.sop!==undefined)c.sop=text(req.body.sop,'SOP',6000);audit(s,u,'Studio SOP updated','',c.name);return c;});
  api('patch','/api/clients/:id/trash',(s,u,req)=>setStudioTrash(s,u,req.params.id,req.body));
  api('post','/api/editor-logins',(s,u,req)=>provisionEditorLogins(s,u,req.body));
  api('post','/api/sheets/sync',(s,u,req)=>setSyncEnabled(s,u,req.body.enabled,!!sheetsSecret));
  api('post','/api/editor-directory/import',(s,u,req)=>importEditorNames(s,u,req.body));
  api('post','/api/users',(s,u,req)=>createUser(s,u,req.body));
  api('patch','/api/users/:id',(s,u,req)=>updateUser(s,u,req.params.id,req.body));
  api('post','/api/projects',(s,u,req)=>createProject(s,u,req.body));
  api('patch','/api/projects/:id/trash',(s,u,req)=>setProjectTrash(s,u,req.params.id,req.body));
  api('get','/api/projects/:id',(s,u,req)=>detail(s,u,req.params.id));
  api('patch','/api/projects/:id',(s,u,req)=>updateProject(s,u,req.params.id,req.body));
  api('post','/api/projects/:id/messages',(s,u,req)=>addMessage(s,u,req.params.id,req.body));
  api('post','/api/projects/:id/reviews',(s,u,req)=>review(s,u,req.params.id,req.body));
  api('patch','/api/projects/:id/finance',(s,u,req)=>setFinance(s,u,req.params.id,req.body));
  api('post','/api/projects/:id/payments',(s,u,req)=>addPayment(s,u,req.params.id,req.body));
  api('post','/api/notifications/read',(s,u)=>{for(const n of s.all('notification'))if(n.userId===u.id)n.read=true;return {ok:true};});
  api('post','/api/imports/:id',(s,u,req)=>approveImport(s,u,req.params.id,req.body));
  api('get','/api/audit',(s,u)=>{if(u.role!=='admin')fail(403,'Admin access required.');return {entries:s.all('audit').slice(-500).reverse()};});
  app.use('/api',(req,res)=>res.status(404).json({error:'Unknown endpoint.'}));
  app.use('/integrations',(req,res)=>res.status(404).json({error:'Unknown endpoint.'}));
  app.use(express.static(publicRoot,{dotfiles:'deny',etag:true,maxAge:0}));
  app.use((req,res)=>res.status(404).type('text').send('Not found'));
  app.use((error,req,res,next)=>{if(res.headersSent)return next(error);const status=error instanceof HttpError?error.status:error.type==='entity.too.large'?413:error instanceof SyntaxError?400:503;if(status===503)console.error('Operations request failed:',error.code||error.name);res.status(status).json({error:status===503?'The service is temporarily unavailable. Please try again.':status===413?'Request is too large.':status===400&&!(error instanceof HttpError)?'Invalid request.':error.message});});
  return app;
}

