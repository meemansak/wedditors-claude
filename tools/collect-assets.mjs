import fs from 'node:fs/promises';
import path from 'node:path';
const root=process.argv[2]||process.cwd();
const source=path.join(root,'source'); const assets=path.join(root,'dist/assets');
await fs.mkdir(source,{recursive:true});await fs.mkdir(assets,{recursive:true});
const home=JSON.parse(await fs.readFile('home-inventory.json','utf8'));
const contact=JSON.parse(await fs.readFile('contact-inventory.json','utf8'));
const filmMap=JSON.parse(await fs.readFile('film-map.json','utf8'));
const cats={'tab-comp-mdufzbbz':'Highlights','tab-comp-mebmyl2j':'Short Films','tab-comp-mebn30te':'Documentary Films','tab-comp-mebn5y5s':'Teasers'};
const films=filmMap.map(f=>({...f,category:cats[f.panel]}));
const queue=new Map();
for(const image of [...home.images,...contact.images]){if(!image.src.startsWith('https://static.wixstatic.com/media/'))continue;const url=image.src.split('/v1/')[0]; const file=url.split('/').pop();if(!queue.has(url))queue.set(url,{url,file,alt:image.alt});}
queue.set(home.videos[0].src,{url:home.videos[0].src,file:'hero.mp4',alt:'Original homepage background film'});
const fontUrls=[...new Set(home.fonts.flatMap(t=>[...t.matchAll(/url\(['"]?([^)'"\s]+\.woff2)/g)].map(m=>m[1].startsWith('//')?'https:'+m[1]:m[1])))];
fontUrls.forEach((url,i)=>queue.set(url,{url,file:['ivy-display.woff2','baskervville.woff2','helvetica-roman.woff2','helvetica-ext.woff2','helvetica-full.woff2'][i],alt:'Original site font'}));
const manifest=[];let next=0;const items=[...queue.values()];
async function worker(){while(next<items.length){const item=items[next++];try{const response=await fetch(item.url);if(!response.ok)throw Error(response.status);const bytes=Buffer.from(await response.arrayBuffer());await fs.writeFile(path.join(assets,item.file),bytes);manifest.push({...item,local:'assets/'+item.file,bytes:bytes.length,status:'downloaded'});}catch(e){manifest.push({...item,status:'failed',error:String(e)});}}}
await Promise.all(Array.from({length:5},worker));
for(const file of ['home-inventory.json','home-extra.json','contact-inventory.json','portfolio-inventory.json','film-map.json'])await fs.copyFile(file,path.join(source,file));
await fs.writeFile(path.join(source,'assets.json'),JSON.stringify(manifest,null,2));
await fs.writeFile(path.join(root,'dist/films.json'),JSON.stringify(films,null,2));
await fs.writeFile(path.join(root,'dist/asset-map.json'),JSON.stringify(manifest.filter(a=>a.status==='downloaded'),null,2));
console.log(JSON.stringify({downloaded:manifest.filter(a=>a.status==='downloaded').length,failed:manifest.filter(a=>a.status!=='downloaded'),films:films.length,bytes:manifest.reduce((s,a)=>s+(a.bytes||0),0)}));
