import express from 'express';
import path from 'node:path';
const portIndex=process.argv.indexOf('--port');
const port=Number(portIndex>=0?process.argv[portIndex+1]:process.env.PORT)||4173;
const app=express();app.use('/app-preview',express.static(path.resolve(import.meta.dirname,'../demo-dist')));app.get('/',(req,res)=>res.redirect('/app-preview/'));
app.listen(port,'0.0.0.0',()=>console.log('Static sample app preview ready on port '+port));
