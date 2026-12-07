import fs from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve(process.argv[2] || '.');
const output = path.join(root, '.pages');
// Sub-path the site is served from on GitHub Pages: the repository name (set by the workflow).
const base = process.env.PAGES_BASE || '/Wedditor-Website';
if (!/^\/[A-Za-z0-9._-]+$/.test(base)) throw new Error('Invalid PAGES_BASE');
const config = JSON.parse(await fs.readFile(path.join(root, 'seo-config.json'), 'utf8'));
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
  if(!['.html','.css','.js','.json','.webmanifest'].includes(ext)) continue;
  let text=await fs.readFile(file,'utf8');
  if(ext==='.json'||ext==='.webmanifest') text=JSON.stringify(mapJson(JSON.parse(text)));
  // Keep the static preview out of search and preserve production canonical URLs.
  if(ext==='.html') text=text.replace(/\b(src|href|poster|data-video|data-poster)="\/(?!\/)/g, '$1="'+base+'/').replace(/\b(?:srcset|imagesrcset)="([^"]+)"/g,(tag,candidates)=>tag.replace(candidates,candidates.replace(/(^|,\s*)\/(?!\/)/g,'$1'+base+'/'))).replace(/<meta name="robots" content="index,[^"]*">/g,'<meta name="robots" content="noindex,follow">');
  if(ext==='.css') text=text.replace(/url\((['"]?)\/(?!\/)/g,'url($1'+base+'/');
  if(ext==='.js') text=text.replace(/(['"])\/(assets\/|film-media\.json|films\.json|asset-map\.json|portfolio\/|contact\/)/g,'$1'+base+'/$2');
  await fs.writeFile(file,text);
 }
}
await walk(output);
await fs.writeFile(path.join(output,'.nojekyll'),'');
// Preview only: keep crawlers off it; wedditors.com stays the indexed site.
await fs.writeFile(path.join(output,'robots.txt'),'User-agent: *\nDisallow: /\n');
console.log('GitHub Pages build ready at '+output);
for (const relative of [...Object.keys(config.pages).map(route => route.slice(1)+'index.html'),'404.html']) {
 const html=await fs.readFile(path.join(output,relative),'utf8');
 for (const match of html.matchAll(/(?:src|href|poster)="(\/[^"?#]*)/g)) {
  if (!match[1].startsWith(base+'/')) throw new Error('Unprefixed local URL: '+match[1]);
  const local=path.join(output,match[1].slice(base.length));
  await fs.access(local);
 }
}
console.log('All page routes and local asset references verified.');
