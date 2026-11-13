import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {renderSeo,seoRobots,seoSitemap,validateSeoConfig} from '../tools/seo.mjs';
const root=new URL('../',import.meta.url),config=JSON.parse(await fs.readFile(new URL('seo-config.json',root),'utf8'));
test('built metadata is complete and follows the configured indexing policy',async()=>{
 assert.equal(typeof validateSeoConfig(config).indexingEnabled,'boolean');
 const titles=new Set();
 for(const route of Object.keys(config.pages)){
  const html=await fs.readFile(new URL('dist/'+route.slice(1)+'index.html',root),'utf8');
  assert.ok(html.includes('<meta name="robots" content="'+(config.indexingEnabled?'index,follow,max-image-preview:large':'noindex,follow')+'">'));
  assert.ok(html.includes('href="'+config.siteOrigin+route+'"'));
  assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
  const title=html.match(/<title>(.*?)<\/title>/)[1];assert.ok(!titles.has(title));titles.add(title);
  for(const property of ['og:title','og:url','og:image','og:description'])assert.ok(html.includes('property="'+property+'"'));
  const data=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);assert.ok(data['@graph'].some(x=>x['@type']==='Organization'));
  assert.doesNotMatch(JSON.stringify(data),/aggregateRating|priceCurrency|"price"/);
 }
 const home=await fs.readFile(new URL('dist/index.html',root),'utf8');assert.doesNotMatch(home,/\$49|Films in 8–10 days/);
});
test('launch switch changes robots while sitemap contains only canonical pages',()=>{
 const production={...config,indexingEnabled:true};
 const sample='<head><title>Old</title><meta name="description" content="old"><meta name="robots" content="noindex,nofollow"><link rel="canonical" href="https://old.example/"></head>';
 assert.match(renderSeo(sample,production,'/'),/index,follow,max-image-preview:large/);
 assert.match(seoRobots(production),/Sitemap: https:\/\/www\.wedditors\.com\/sitemap.xml/);
 const preview={...config,indexingEnabled:false};
 assert.doesNotMatch(seoRobots(preview),/Sitemap:/);assert.match(seoRobots(preview),/Allow: \//);
 const sitemap=seoSitemap(config);assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]),Object.keys(config.pages).map(route=>config.siteOrigin+route));assert.doesNotMatch(sitemap,/404|hostingersite|lastmod|package=/);
});

 test('preview responses stay noindex and index aliases redirect with query preserved',async()=>{
 const {createApp}=await import('./http.mjs');
 const server=createApp({secret:'seo-test',secure:false,origin:'https://wedditors.com'}).listen(0,'127.0.0.1');
 await new Promise(resolve=>server.once('listening',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 try{
 for(const route of ['/','/packages/','/api/health','/missing-page','/app-preview/']){const response=await fetch(base+route);assert.match(response.headers.get('x-robots-tag'),/noindex/);await response.arrayBuffer();}
 for (const route of Object.keys(config.pages)) {
  const aliases = [route+'index.html', ...(route==='/'?[]:[route.slice(0,-1)])];
  for (const alias of aliases) {
   const query='?package=The%20First%20Cut&utm_source=test';
   const response=await fetch(base+alias+query,{redirect:'manual'});
   assert.equal(response.status,301);
   assert.equal(response.headers.get('location'),route+query);
   await response.arrayBuffer();
  }
 }
 if(config.indexingEnabled){
  const canonical=new URL(config.siteOrigin);
  const fromAlternate=await fetch(base+'/contact/?source=test',{headers:{'x-forwarded-host':canonical.hostname.replace(/^www\./,'')},redirect:'manual'});
  assert.equal(fromAlternate.status,301);
  assert.equal(fromAlternate.headers.get('location'),config.siteOrigin+'/contact/?source=test');
  const headers={'x-forwarded-host':canonical.hostname};
  const homepage=await fetch(base+'/',{headers});
  assert.equal(homepage.headers.get('x-robots-tag'),null);
  const outsourcing=await fetch(base+'/outsource-wedding-video-editing/',{headers});
  assert.equal(outsourcing.status,200);
  assert.equal(outsourcing.headers.get('x-robots-tag'),null);
  assert.match(await outsourcing.text(),/Wedding footage handoff checklist/);
  const errorDocument=await fetch(base+'/404.html',{headers});
  assert.equal(errorDocument.status,404);
  assert.match(errorDocument.headers.get('x-robots-tag'),/noindex/);
  assert.match(await errorDocument.text(),/Page not found/);
  const missing=await fetch(base+'/no-such-public-page',{headers});
  assert.equal(missing.status,404);
  assert.match(missing.headers.get('x-robots-tag'),/noindex/);
  const post=await fetch(base+'/api/enquiries',{method:'POST',headers:{...headers,origin:config.siteOrigin,'content-type':'application/json'},body:'{}'});
  assert.equal(post.status,403);
  assert.match((await post.json()).message,/session expired/);
 }
 }finally{await new Promise(resolve=>server.close(resolve));}
 });
