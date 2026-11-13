import fs from 'node:fs/promises';
import path from 'node:path';

const root=path.resolve(process.argv[2]||process.cwd()),dist=path.join(root,'dist');
const config=JSON.parse(await fs.readFile(path.join(root,'seo-config.json'),'utf8'));
const routes=[...Object.keys(config.pages),'/404.html'];
const pages=new Map(),failures=[],warnings=[];
for(const route of routes){const file=route==='/404.html'?'404.html':route.slice(1)+'index.html';const html=await fs.readFile(path.join(dist,file),'utf8');const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);pages.set(route,{html,ids:new Set(ids)});if(new Set(ids).size!==ids.length)failures.push(`${route}: duplicate IDs`);}
const decode=s=>s.replaceAll('&amp;','&');
for(const [route,{html,ids}]of pages){
 const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]||'';
 if((main.match(/<h1\b/g)||[]).length!==1)failures.push(`${route}: expected one main heading`);
 let level=0;for(const match of main.matchAll(/<h([1-6])\b/g)){const next=Number(match[1]);if(next>level+1)failures.push(`${route}: heading jumps from H${level} to H${next}`);level=next;}
 if(!html.includes('<html lang="en">'))failures.push(`${route}: page language missing`);
 if([...html.matchAll(/<img\b[^>]*>/g)].some(m=>!m[0].includes('alt=')))failures.push(`${route}: image alt attribute missing`);
 for (const [, candidates] of html.matchAll(/\b(?:srcset|imagesrcset)="([^"]+)"/g)) {
  for (const candidate of candidates.split(',')) {
   const [url] = candidate.trim().split(/\s+/);
   if (!url.startsWith('/assets/')) continue;
   try { await fs.access(path.join(dist,url)); } catch { failures.push(`${route}: missing image variant ${url}`); }
  }
 }
 for(const match of html.matchAll(/(?:href|src|poster|data-video|data-poster)="([^"]+)"/g)){
  const value=decode(match[1]);if(!value.startsWith('/')&&!value.startsWith('#'))continue;
  const url=new URL(value,'https://local.invalid'+route);
  if(url.pathname.startsWith('/assets/')||/\.(?:css|js|json)$/.test(url.pathname)){try{await fs.access(path.join(dist,url.pathname));}catch{failures.push(`${route}: missing asset ${url.pathname}`);}continue;}
  const target=pages.get(url.pathname.endsWith('/')||url.pathname==='/404.html'?url.pathname:url.pathname+'/');
  if(!target){failures.push(`${route}: unknown internal route ${value}`);continue;}
  if(url.hash&&!target.ids.has(decodeURIComponent(url.hash.slice(1))))failures.push(`${route}: missing anchor ${value}`);
 }
 for(const match of html.matchAll(/aria-(?:labelledby|controls)="([^"]+)"/g))for(const id of match[1].split(/\s+/))if(!ids.has(id))failures.push(`${route}: missing ARIA target ${id}`);
 if(route!=='/404.html'){
  if(decode(html.match(/<title>([^<]*)<\/title>/)?.[1]||'')!==config.pages[route].title)failures.push(`${route}: unexpected SEO title`);
  if(!html.includes(`rel="canonical" href="${config.siteOrigin+route}"`))failures.push(`${route}: canonical mismatch`);
  const robots=config.indexingEnabled?'index,follow,max-image-preview:large':'noindex,follow';if(!html.includes(`name="robots" content="${robots}"`))failures.push(`${route}: indexing policy mismatch`);
  try{const graph=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);if(!graph['@graph'].some(item=>item['@type']==='Organization'))throw Error();}catch{failures.push(`${route}: invalid business structured data`);}
 }
 if(/<iframe(?![^>]*loading="lazy")/.test(html))warnings.push(`${route}: eager iframe found`);
}
const css=await fs.readFile(path.join(dist,'style.css'),'utf8');
for(const match of css.matchAll(/url\(['"]?(\/assets\/[^'"\)]+)['"]?\)/g)){try{await fs.access(path.join(dist,match[1]));}catch{failures.push(`CSS: missing asset ${match[1]}`);}}
console.log(JSON.stringify({pages:routes.length,failures:[...new Set(failures)],warnings:[...new Set(warnings)]},null,2));
if(failures.length)process.exitCode=1;
