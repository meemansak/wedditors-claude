import fs from 'node:fs/promises';
const config=JSON.parse(await fs.readFile('site-content.json','utf8'));
const catalog={};
for(const collection of config.filmCollections){
 const html=await(await fetch('https://www.youtube.com/playlist?list='+collection.playlist)).text();
 const match=html.match(/var ytInitialData\s*=\s*(.*?);<\/script>/s);if(!match)throw Error('YouTube metadata unavailable: '+collection.name);
 const data=JSON.parse(match[1]),videos=new Map();
 function visit(value){if(!value||typeof value!=='object')return;
  const modern=value.lockupViewModel,endpoint=modern?.rendererContext?.commandContext?.onTap?.innertubeCommand?.watchEndpoint;
  if(endpoint?.playlistId===collection.playlist&&/^[\w-]{11}$/.test(endpoint.videoId)){const title=modern.metadata?.lockupMetadataViewModel?.title?.content;if(title)videos.set(endpoint.videoId,{id:endpoint.videoId,title});}
  const legacy=value.playlistVideoRenderer;if(legacy?.isPlayable&&legacy.videoId){const title=legacy.title?.runs?.map(r=>r.text).join('');if(title)videos.set(legacy.videoId,{id:legacy.videoId,title});}
  Object.values(value).forEach(visit);
 }visit(data.contents);
 const stats=data.sidebar?.playlistSidebarRenderer?.items?.[0]?.playlistSidebarPrimaryInfoRenderer?.stats?.[0];
 const count=Number((stats?.runs?.map(r=>r.text).join('')||stats?.simpleText||'').replace(/[^\d]/g,''));
 if(!videos.size||(count&&count!==videos.size))throw Error('Incomplete playlist '+collection.name+': '+videos.size+' / '+count+'; previous catalog preserved.');
 catalog[collection.playlist]=[...videos.values()];console.log(collection.name+': '+videos.size);
}
await fs.writeFile('source/playlist-catalog.json',JSON.stringify(catalog,null,2)+'\n');
