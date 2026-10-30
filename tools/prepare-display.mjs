import fs from 'node:fs/promises';
import path from 'node:path';
const root=process.argv[2]; const assets=JSON.parse(await fs.readFile(path.join(root,'dist/asset-map.json'),'utf8'));
const names=new Set(['bride-2566244.jpg','Image by Ben Atkins','bride-4239982.jpg','Post Production','love-6600903.jpg','bride-6825609.jpg','Image by Sebastian Romero','Wedding ceremony under canopy','Swapnil Co-Founder Wedditors','Meemansak 2.jpg','Wedding at the countryside']);
await fs.mkdir(path.join(root,'source/originals'),{recursive:true});
for(const a of assets.filter(a=>names.has(a.alt))){const dest=path.join(root,'dist',a.local);await fs.copyFile(dest,path.join(root,'source/originals',a.file));const response=await fetch(a.url+'/v1/fit/w_1200,h_1600,q_85/'+a.file);if(!response.ok)throw Error(a.file+': '+response.status);await fs.writeFile(dest,Buffer.from(await response.arrayBuffer()));}
const logo='https://static.wixstatic.com/media/142b26_897985b6f68e466e8509e43710eb0287~mv2.png/v1/crop/x_595,y_489,w_845,h_845/fill/w_320,h_320,fp_0.50_0.50,q_95/4.png';
const res=await fetch(logo);if(!res.ok)throw Error('Logo '+res.status);await fs.writeFile(path.join(root,'dist/assets/logo.png'),Buffer.from(await res.arrayBuffer()));
console.log('Created cropped original logo and display-size images; originals preserved.');
