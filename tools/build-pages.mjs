import fs from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve(process.argv[2] || '.');
const output = path.join(root, '.pages');
const base = '/Wedditor-Website';
if (output !== path.resolve(root, '.pages')) throw new Error('Invalid output directory');
await fs.mkdir(output, {recursive:true});
await fs.cp(path.join(root,'dist'), output, {recursive:true});
const prefix = value => typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? base + value : value;
function mapJson(value) { if (typeof value === 'string') return prefix(value); if (Array.isArray(value)) return value.map(mapJson); if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,mapJson(item)])); return value; }
async function walk(dir) {
 for (const item of await fs.readdir(dir,{withFileTypes:true})) {
  const file=path.join(dir,item.name);
  if(item.isDirectory()) {await walk(file);continue;}
  const ext=path.extname(file);
  if(!['.html','.css','.js','.json'].includes(ext)) continue;
  let text=await fs.readFile(file,'utf8');
  if(ext==='.json') text=JSON.stringify(mapJson(JSON.parse(text)));
  if(ext==='.html') text=text.replace(/\b(src|href|poster|data-video|data-poster)="\/(?!\/)/g, '$1="'+base+'/').replace(/https:\/\/www\.wedditors\.com(?=["<])/g,'https://meemansak.github.io'+base+'/').replace(/https:\/\/www\.wedditors\.com\/(portfolio|contact|packages)/g,'https://meemansak.github.io'+base+'/$1');
  if(ext==='.css') text=text.replace(/url\((['"]?)\/(?!\/)/g,'url($1'+base+'/');
  if(ext==='.js') text=text.replace(/(['"])\/(assets\/|film-media\.json|films\.json|asset-map\.json|portfolio\/|contact\/)/g,'$1'+base+'/$2');
  await fs.writeFile(file,text);
 }
}
await walk(output);
await fs.writeFile(path.join(output,'.nojekyll'),'');
console.log('GitHub Pages build ready at '+output);
for (const relative of ['index.html','portfolio/index.html','contact/index.html','packages/index.html','404.html']) {
 const html=await fs.readFile(path.join(output,relative),'utf8');
 for (const match of html.matchAll(/(?:src|href|poster)="(\/[^"?#]*)/g)) {
  if (!match[1].startsWith(base+'/')) throw new Error('Unprefixed local URL: '+match[1]);
  const local=path.join(output,match[1].slice(base.length));
  await fs.access(local);
 }
}
console.log('All page routes and local asset references verified.');
