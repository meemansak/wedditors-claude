export const campaignKeys=['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id'];
export function safePath(value){
 if(typeof value!=='string')return '';
 const pathname=value.split(/[?#]/,1)[0];
 return /^\/(?!\/)[a-z\d/_-]{0,180}$/i.test(pathname)?pathname:'';
}
function campaignValue(value){
 return typeof value==='string'&&/^[a-z\d][a-z\d ._~-]{0,119}$/i.test(value)?value:'';
}
function domain(value){
 return typeof value==='string'&&/^(?:[a-z\d-]+\.)+[a-z\d-]+$/i.test(value)&&value.length<=180?value.toLowerCase():'';
}
export function touch({path,referrer='',params={},at=new Date().toISOString()}={}){
 const campaign=Object.fromEntries(campaignKeys.map(key=>[key,campaignValue(params?.[key])]));
 const referringDomain=domain(referrer);
 let source='direct / unattributed',medium='unattributed',confidence='unknown';
 if(campaign.utm_source||campaign.utm_medium||campaign.utm_campaign){
  source=campaign.utm_source.toLowerCase()||'tagged campaign';
  medium=campaign.utm_medium.toLowerCase()||'campaign';
  confidence='tagged';
 }else if(referringDomain){
  const matches=(...hosts)=>hosts.some(host=>referringDomain===host||referringDomain.endsWith('.'+host));
  const search=/(^|\.)google\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/.test(referringDomain)?'google':matches('bing.com')?'bing':matches('duckduckgo.com','search.yahoo.com','yandex.com','baidu.com','ecosia.org')?'other search engine':'';
  source=search||(matches('instagram.com')?'instagram':matches('facebook.com','fb.com')?'facebook':matches('linkedin.com','lnkd.in')?'linkedin':matches('whatsapp.com','wa.me')?'whatsapp':referringDomain);
  medium=search?'organic':['instagram','facebook','linkedin','whatsapp'].includes(source)?'social':'referral';
  confidence='referrer';
 }
 const timestamp=typeof at==='string'&&/^\d{4}-\d\d-\d\dT/.test(at)&&Number.isFinite(Date.parse(at))?new Date(at).toISOString():'';
 return {source,medium,confidence,referringDomain,campaign,path:safePath(path),at:timestamp};
}
export function normalizeAttribution(input){
 if(!input||typeof input!=='object'||Array.isArray(input))return null;
 const sanitize=value=>value&&typeof value==='object'?touch({path:value.path,referrer:value.referringDomain,params:value.campaign,at:value.at}):null;
 const first=sanitize(input.first);
 const recent=sanitize(input.recent);
 const marketPath='/wedding-video-editing-india/';
 const targetMarket=input.market==='india'||[first?.path,recent?.path,safePath(input.conversionPage)].includes(marketPath)?'India':input.market==='international'?'International':'Global / unspecified';
 return {first,recent:recent?.confidence!=='unknown'?recent:null,conversionPage:safePath(input.conversionPage),targetMarket};
}
export function recordVisit(previous,next,internal){
 if(!previous?.first)return {first:next,recent:next.confidence==='unknown'?null:next};
 if(internal||next.confidence==='unknown')return previous;
 return {...previous,recent:next};
}
