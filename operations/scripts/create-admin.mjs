// Secrets are read from the private environment, never command-line arguments.
import {mysqlStore} from '../store.mjs';
import {createUser} from '../domain.mjs';
if(!process.env.ADMIN_USERNAME||!process.env.ADMIN_PASSWORD)throw Error('Set ADMIN_USERNAME, ADMIN_PASSWORD and ADMIN_NAME in your private environment.');
const store=await mysqlStore();
try{await store.transaction(s=>createUser(s,{id:'local-admin',name:'Server administrator',role:'admin'},{username:process.env.ADMIN_USERNAME,password:process.env.ADMIN_PASSWORD,name:process.env.ADMIN_NAME||'Administrator',role:'admin'}));console.log('Admin created. A password change is required at first sign-in.');}finally{await store.close();}
