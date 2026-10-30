import {readdir,readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
const base=path.resolve(import.meta.dirname,'..');
async function check(dir){for(const entry of await readdir(dir,{withFileTypes:true})){if(['node_modules','.git'].includes(entry.name))continue;const file=path.join(dir,entry.name);if(entry.isDirectory())await check(file);else if(/\.(?:mjs|js)$/.test(entry.name)){const r=spawnSync(process.execPath,['--check',file],{stdio:'inherit'});if(r.status!==0)process.exit(r.status||1);}}}
await check(base);
const manifest=JSON.parse(await readFile(path.join(base,'public/manifest.webmanifest'),'utf8'));for(const icon of manifest.icons)await readFile(path.join(base,'public',icon.src));
for(const name of ['index.html','style.css','app.js','sw.js','manrope.ttf','italiana.ttf'])await readFile(path.join(base,'public',name));
console.log('Server and browser JavaScript, PWA manifest and required assets checked.');
