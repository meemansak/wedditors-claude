import {mysqlStore} from './store.mjs';
import {createApp} from './http.mjs';
import {createUser} from './domain.mjs';
const origin=process.env.PUBLIC_ORIGIN;
if(!origin||new URL(origin).origin!==origin||!origin.startsWith('https://'))throw Error('Set PUBLIC_ORIGIN to the exact HTTPS app address, without a trailing slash.');
const store=await mysqlStore();
if(process.env.BOOTSTRAP_ADMIN_USERNAME&&process.env.BOOTSTRAP_ADMIN_PASSWORD)await store.transaction(async s=>{
  if(s.all('user').length===0)await createUser(s,{id:'setup',name:'Initial setup',role:'admin'},{username:process.env.BOOTSTRAP_ADMIN_USERNAME,password:process.env.BOOTSTRAP_ADMIN_PASSWORD,name:process.env.BOOTSTRAP_ADMIN_NAME||'Meemansak',role:'admin'});
});
const server=createApp({store,origin,secure:true,sheetsSecret:process.env.SHEETS_SYNC_SECRET||''}).listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('Wedditors operations ready'));
process.on('SIGTERM',()=>server.close(async()=>{await store.close();process.exit(0);}));
