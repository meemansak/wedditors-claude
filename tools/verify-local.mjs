import fs from 'node:fs/promises';
import path from 'node:path';
const root=process.argv[2],base=process.argv[3]||'http://127.0.0.1:4174';
const result={checkedAt:new Date().toISOString(),routes:[],missingLocalAssets:[],filmCounts:{},rangeRequest:null};
for(const route of ['/','/portfolio/','/contact/','/missing-page']){const r=await fetch(base+route);result.routes.push({route,status:r.status});const html=await r.text();for(const m of html.matchAll(/(?:src|href)="(\/[^"#?]*)"/g)){const asset=m[1];if(asset.startsWith('/assets/')||asset.endsWith('.css')||asset.endsWith('.js')){try{await fs.access(path.join(root,'dist',asset))}catch{result.missingLocalAssets.push(asset)}}}}
const range=await fetch(base+'/assets/hero.mp4',{headers:{Range:'bytes=0-1023'}});result.rangeRequest={status:range.status,bytes:(await range.arrayBuffer()).byteLength};
const films=JSON.parse(await fs.readFile(path.join(root,'dist/films.json'),'utf8'));for(const f of films)result.filmCounts[f.category]=(result.filmCounts[f.category]||0)+1;
await fs.writeFile(path.join(root,'source/verification.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
if(result.missingLocalAssets.length||result.routes.some(r=>r.status!==(r.route==='/missing-page'?404:200))||range.status!==206)process.exitCode=1;
