import {readFileSync} from 'node:fs';
const seoConfig=JSON.parse(readFileSync(new URL('../seo-config.json',import.meta.url),'utf8'));
const canonicalHost=new URL(seoConfig.siteOrigin).hostname;
const alternateHost=canonicalHost.replace(/^www\./,'');
import express from 'express';
import mysql from 'mysql2/promise';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import {createSigner,createMysqlStore,createSheetWorker,validateEnquiry,InputError} from './enquiries.mjs';

export function createApp({store,secret,root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','dist'),secure=process.env.NODE_ENV==='production',origin=process.env.PUBLIC_ORIGIN,wakeSync=()=>{}}={}){
 const app=express(),signer=createSigner(secret||randomBytes(32));
 app.disable('x-powered-by');app.set('trust proxy',1);
 // Keep previews and API responses out of Search even after the production launch switch.
 app.use((req,res,next)=>{if(!seoConfig.indexingEnabled||req.hostname!==canonicalHost||req.path.startsWith('/api/')||req.path.startsWith('/app-preview')||req.path==='/404.html')res.set('X-Robots-Tag','noindex, follow');next();});
 const canonicalPaths = new Map(Object.keys(seoConfig.pages).flatMap(route => {
  const aliases = [[route+'index.html', route]];
  if (route !== '/') aliases.push([route.slice(0,-1), route]);
  return aliases;
 }));
 app.use((req,res,next)=>{
  if (!['GET','HEAD'].includes(req.method)) return next();
  const target = canonicalPaths.get(req.path);
  const alternate = seoConfig.indexingEnabled && alternateHost !== canonicalHost && req.hostname === alternateHost;
  if (target || alternate) {
   const queryStart = req.originalUrl.indexOf('?');
   const query = queryStart === -1 ? '' : req.originalUrl.slice(queryStart);
   return res.redirect(301, (alternate ? seoConfig.siteOrigin : '') + (target || req.path) + query);
  }
  next();
 });
 app.use((req,res,next)=>{res.set('X-Content-Type-Options','nosniff');res.set('Referrer-Policy','strict-origin-when-cross-origin');next();});
 const requests=new Map();
 app.use('/api',(req,res,next)=>{
  res.set('Cache-Control','no-store');const key=signer.hash(req.ip||'unknown'),now=Date.now();let bucket=requests.get(key);
  if(!bucket||now-bucket.start>600_000){bucket={start:now,count:0};requests.set(key,bucket);}
  if(++bucket.count>100)return res.status(429).json({ok:false,message:'Please wait a few minutes and try again.'});
  if(requests.size>10000)for(const [k,b]of requests)if(now-b.start>600_000)requests.delete(k);
  next();
 });
 app.get('/api/form-session',(req,res)=>{const session=signer.issue();res.cookie('wedditors_form',session.nonce,{httpOnly:true,secure,sameSite:'lax',maxAge:7200_000,path:'/api'});res.json({token:session.token});});
 app.get('/api/health',async(req,res)=>{try{if(!store||!await store.verify())throw Error();res.json({ok:true});}catch{res.status(503).json({ok:false});}});
 app.post('/api/enquiries',express.json({limit:'24kb'}),async(req,res)=>{
  try{
   if(!req.is('application/json'))throw new InputError('Please submit the form from this website.',415);
   const expected=seoConfig.indexingEnabled&&req.hostname===canonicalHost
    ?seoConfig.siteOrigin
    :origin||`${req.protocol}://${req.get('host')}`;
   if(req.get('origin')!==expected)throw new InputError('Please submit the form from this website.',403);
   const nonce=(req.get('cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('wedditors_form='))?.slice('wedditors_form='.length);
   if(!signer.verify(req.get('x-form-token'),nonce))throw new InputError('Your form session expired. Please try again.',403);
   const enquiry=validateEnquiry(req.body,{allowLegacy:process.env.ENQUIRY_ALLOW_LEGACY==='true'});
   if(!store)throw Error('Database unavailable');
   const id=await store.save(enquiry,signer.hash(req.ip||'unknown'),signer.hash(JSON.stringify(enquiry.data)));
   res.status(201).json({ok:true,id});setImmediate(wakeSync);
  }catch(error){if(error instanceof InputError)return res.status(error.status).json({ok:false,message:error.message});console.error('Enquiry storage unavailable:',error.code||'storage_error');res.status(503).json({ok:false,message:'We could not save your enquiry. Your details are still here; please try again or email contact@wedditors.com.'});}
 });
 app.use('/api',(req,res)=>res.status(404).json({ok:false}));
 const sendNotFound = (req,res) => res.set('X-Robots-Tag','noindex, follow').status(404).sendFile(path.join(root,'404.html'));
 app.get('/404.html',sendNotFound);
 app.use(express.static(root,{dotfiles:'deny',index:'index.html',maxAge:0}));
 app.use(sendNotFound);
 app.use((error,req,res,next)=>{if(res.headersSent)return next(error);res.status(error.status===413?413:400).json({ok:false,message:'Please check your form and try again.'});});
 return app;
}
export function startServer(){
 let pool,store;
 if(process.env.DB_NAME&&process.env.DB_USER&&process.env.DB_PASSWORD){pool=mysql.createPool({host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT)||3306,user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME,connectionLimit:4,waitForConnections:true,queueLimit:20,charset:'utf8mb4',timezone:'Z'});store=createMysqlStore(pool);}
 const sync=createSheetWorker(store,{url:process.env.SHEETS_WEBHOOK_URL,secret:process.env.SHEETS_WEBHOOK_SECRET});
 const app=createApp({store,secret:process.env.FORM_SESSION_SECRET||process.env.DB_PASSWORD,secure:process.env.NODE_ENV==='production',wakeSync:sync});
 const timer=setInterval(sync,60000);timer.unref();
 const server=app.listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>{console.log('Wedditors server ready');sync();});
 process.on('SIGTERM',()=>{clearInterval(timer);server.close(()=>{pool?.end().finally(()=>process.exit(0))||process.exit(0);});});
}
