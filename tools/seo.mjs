import fs from 'node:fs/promises';
import path from 'node:path';

const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function validateSeoConfig(config){
 const origin=new URL(config.siteOrigin);
 if(origin.protocol!=='https:'||origin.origin!==config.siteOrigin||typeof config.indexingEnabled!=='boolean')throw Error('SEO requires an HTTPS origin without a trailing slash and an explicit indexing flag.');
 const titles=new Set(), descriptions=new Set();
 for(const [route,page]of Object.entries(config.pages)){
  if(!/^\/(?:[a-z0-9-]+\/)*$/.test(route)||!page.title||!page.description||titles.has(page.title)||descriptions.has(page.description)||(route!=='/'&&!page.breadcrumb))throw Error('SEO routes, titles and descriptions must be valid and unique, and inner pages need breadcrumb labels.');
  titles.add(page.title);
  descriptions.add(page.description);
 }
 return config;
}
function graphFor(config,route,page){
 const origin=config.siteOrigin,url=origin+route,organizationId=origin+'/#organization',websiteId=origin+'/#website';
 const org=config.organization;
 const serviceId=origin+'/#wedding-film-editing';
 const areaServed=org.markets.map(name=>({'@type':name==='Europe'?'Place':'Country',name}));
 const graph=[
  {'@type':'Organization','@id':organizationId,name:org.name,url:origin+'/',logo:{'@type':'ImageObject',url:origin+org.logo},email:org.email,telephone:org.telephone,sameAs:org.sameAs,description:'White-label wedding film editing and post-production for filmmakers and studios.',areaServed},
  {'@type':'WebSite','@id':websiteId,url:origin+'/',name:org.name,publisher:{'@id':organizationId},inLanguage:'en'},
  {'@type':'WebPage','@id':url+'#webpage',url,name:page.title,description:page.description,isPartOf:{'@id':websiteId},about:{'@id':organizationId},inLanguage:'en'}
 ];
 if(route==='/')graph.push({'@type':'Service','@id':serviceId,name:'Wedding video editing',serviceType:'White-label wedding video editing and post-production',description:'Editing support for wedding teasers, highlights, short films, feature films, reels, ceremonies, vows and speeches.',provider:{'@id':organizationId},areaServed,url:origin+'/#services'});
 else {
  const breadcrumbId=url+'#breadcrumb';
  graph[2].breadcrumb={'@id':breadcrumbId};
  graph.push({'@type':'BreadcrumbList','@id':breadcrumbId,itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:origin+'/'},{'@type':'ListItem',position:2,name:page.breadcrumb,item:url}]});
 }
 if(route==='/outsource-wedding-video-editing/')graph[2].about={'@id':serviceId};
 return{'@context':'https://schema.org','@graph':graph};
}
export function renderSeo(html,config,route,{heroImage,heroSrcset}={}){
 const page=config.pages[route];if(!page)throw Error('Missing SEO page '+route);
 const url=config.siteOrigin+route,image=config.siteOrigin+config.socialImage;
 const headingFont=config.headingFont||'/assets/italiana.ttf',headingMime=headingFont.endsWith('.otf')?'font/otf':headingFont.endsWith('.woff2')?'font/woff2':'font/ttf';
 html=html.replace(/<title>[\s\S]*?<\/title>/,`<title>${escape(page.title)}</title>`)
 .replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${escape(page.description)}">`)
 .replace(/<meta name="robots" content="[^"]*">/,`<meta name="robots" content="${config.indexingEnabled?'index,follow,max-image-preview:large':'noindex,follow'}">`)
 .replace(/<link rel="canonical" href="[^"]*">/,`<link rel="canonical" href="${escape(url)}">`)
 .replace(/<link rel="preload" href="\/assets\/libre-bodoni.ttf"[^>]*>/,`<link rel="preload" href="${escape(headingFont)}" as="font" type="${headingMime}" crossorigin>`);
 const extras=[
  ['og:type','website'],['og:site_name',config.organization.name],['og:title',page.title],['og:description',page.description],['og:url',url],['og:image',image],['og:image:alt',config.socialImageAlt]
 ].map(([property,content])=>`<meta property="${property}" content="${escape(content)}">`).join('')+
 [['twitter:card','summary_large_image'],['twitter:title',page.title],['twitter:description',page.description],['twitter:image',image],['twitter:image:alt',config.socialImageAlt]].map(([name,content])=>`<meta name="${name}" content="${escape(content)}">`).join('')+
 (config.googleSiteVerification?`<meta name="google-site-verification" content="${escape(config.googleSiteVerification)}">`:'')+
 (route==='/'&&heroImage?`<link rel="preload" as="image" ${heroSrcset?`imagesrcset="${escape(heroSrcset)}" imagesizes="100vw"`:`href="${escape(heroImage)}"`} fetchpriority="high">`:'')+
 `<script type="application/ld+json">${JSON.stringify(graphFor(config,route,page)).replaceAll('<','\\u003c')}</script>`;
 return html.replace('</head>',extras+'</head>');
}
export function seoRobots(config){
 // Crawlers must be able to read preview noindex directives. Only production advertises the sitemap.
 return 'User-agent: *\nAllow: /\nDisallow: /api/\n'+(config.indexingEnabled?'\nSitemap: '+config.siteOrigin+'/sitemap.xml\n':'');
}
export function seoSitemap(config){return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+Object.keys(config.pages).map(route=>'  <url><loc>'+escape(config.siteOrigin+route)+'</loc></url>').join('\n')+'\n</urlset>\n';}
export async function applySeo(root,hero={}){
 const config=validateSeoConfig(JSON.parse(await fs.readFile(path.join(root,'seo-config.json'),'utf8'))),dist=path.join(root,'dist');
 // Follow the owner's current heading font rather than preloading a deleted font.
 config.headingFont=(await fs.readFile(path.join(root,'tools/typography.css'),'utf8')).match(/@font-face\s*\{[^}]*src:url\(['"]?([^)'"]+)/)?.[1];
 for(const route of Object.keys(config.pages)){
  const file=path.join(dist,route.slice(1),'index.html');let html=await fs.readFile(file,'utf8');
  html=html.replaceAll('alt="The original Wedditors film-reel model"','alt="A wedding couple photographed outdoors"');
  await fs.writeFile(file,renderSeo(html,config,route,hero));
 }
 const errorFile=path.join(dist,'404.html');let errorHtml=await fs.readFile(errorFile,'utf8');errorHtml=errorHtml.replace(/<link rel="canonical"[^>]*>/,'').replace(/<meta name="robots" content="[^"]*">/,'<meta name="robots" content="noindex,follow">');await fs.writeFile(errorFile,errorHtml);
 await fs.writeFile(path.join(dist,'robots.txt'),seoRobots(config));await fs.writeFile(path.join(dist,'sitemap.xml'),seoSitemap(config));
 console.log('Built SEO metadata, structured data and sitemap; indexing '+(config.indexingEnabled?'enabled for production':'disabled for pre-launch')+'.');
}
