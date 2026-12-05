import {campaignKeys,recordVisit,safePath,touch} from '../backend/enquiry-attribution.mjs';

const key='wedditors-acquisition-v1';
const ttl=90*24*3600*1000;
let referrer='';
try{referrer=new URL(document.referrer).hostname;}catch{}
const internal=referrer==='wedditors.com'||referrer==='www.wedditors.com'||referrer===location.hostname;
const params=new URLSearchParams(location.search);
const visit=touch({path:location.pathname,referrer:internal?'':referrer,params:Object.fromEntries(campaignKeys.map(key=>[key,params.get(key)]))});
function allowAttributionStorage(){
 if(navigator.globalPrivacyControl===true||navigator.doNotTrack==='1')return false;
 try{return localStorage.getItem('wedditors-analytics-choice')==='allow';}catch{return false;}
}
let previous;
try{if(allowAttributionStorage()){const saved=JSON.parse(localStorage.getItem(key));if(saved&&saved.expires>Date.now())previous=saved.value;}}catch{}
const attribution=recordVisit(previous,visit,internal);
window.wedditorsAttribution={...attribution,conversionPage:safePath(location.pathname),market:params.get('market')};
function persistAttribution(){
 try{
  if(!allowAttributionStorage())localStorage.removeItem(key);
  else if(attribution!==previous)localStorage.setItem(key,JSON.stringify({value:attribution,expires:Date.now()+ttl}));
 }catch{}
}
persistAttribution();
document.addEventListener('wedditors:analytics-choice',persistAttribution);
