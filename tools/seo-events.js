(() => {
 const id=document.querySelector('meta[name="wedditors-ga4"]')?.content;
 if(navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'){
  document.querySelector('[data-analytics-preferences]')?.remove();
  return;
 }
 const notice=document.querySelector('[data-analytics-choice]');
 const preferences=document.querySelector('[data-analytics-preferences]');
 if(!notice||!preferences)return;
 const preferenceKey='wedditors-analytics-choice';
 const seen=new Set();
 let enabled=false;
 let initialized=false;
 const page=location.origin+location.pathname;
 let referrer='';
 try{
  const previous=new URL(document.referrer);
  if(['https:','http:'].includes(previous.protocol))referrer=previous.origin+'/';
 }catch{}
 const send=(event,details={})=>{
  if(enabled)window.gtag('event',event,{page_location:page,page_referrer:referrer,...details});
 };
 function enable(){
  if(!id)return;
  enabled=true;
  window['ga-disable-'+id]=false;
  if(initialized)return;
  initialized=true;
  window.dataLayer=window.dataLayer||[];
  window.gtag=function(){window.dataLayer.push(arguments);};
  window.gtag('js',new Date());
  const params=new URLSearchParams(location.search);
  const fields={campaign_source:'utm_source',campaign_medium:'utm_medium',campaign_name:'utm_campaign',campaign_id:'utm_id'};
  const campaign=Object.fromEntries(Object.entries(fields).flatMap(([field,key])=>{
   const value=params.get(key);
   return value&&/^[a-z\d][a-z\d_-]{0,63}$/i.test(value)?[[field,value]]:[];
  }));
  window.gtag('config',id,{send_page_view:false,page_location:page,page_referrer:referrer,allow_google_signals:false,allow_ad_personalization_signals:false,...campaign});
  const script=document.createElement('script');
  script.async=true;
  script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);
  document.head.append(script);
  send('page_view',campaign);
  if(location.pathname==='/portfolio/')send('portfolio_view');
  if(location.pathname==='/wedding-video-editing-india/')send('india_landing_page_view');
 }
 let preference;
 try{preference=localStorage.getItem(preferenceKey);}catch{}
 if(preference==='allow')enable();
 let openedFromFooter=false;
 function showNotice(){
  notice.hidden=false;
  preferences.setAttribute('aria-expanded','true');
 }
 if(!preference)showNotice();
 preferences.addEventListener('click',()=>{
  openedFromFooter=true;
  showNotice();
  notice.querySelector('button').focus({preventScroll:true});
 });
 notice.addEventListener('click',event=>{
  const choice=event.target.closest('button')?.dataset.analytics;
  if(!choice)return;
  try{localStorage.setItem(preferenceKey,choice);}catch{}
  document.dispatchEvent(new Event('wedditors:analytics-choice'));
  notice.hidden=true;
  preferences.setAttribute('aria-expanded','false');
  if(openedFromFooter){preferences.focus({preventScroll:true});openedFromFooter=false;}
  if(choice==='allow')enable();
  else{enabled=false;if(id)window['ga-disable-'+id]=true;}
 });
 document.addEventListener('click',event=>{
  const link=event.target.closest?.('a[href]');
  if(!link)return;
  const destination=new URL(link.href,location.origin);
  if(['wa.me','api.whatsapp.com'].includes(destination.hostname))send('whatsapp_click');
  if(['instagram.com','www.instagram.com'].includes(destination.hostname))send('instagram_click');
  if(destination.origin===location.origin&&destination.pathname==='/contact/')send('enquiry_cta_click');
 });
 const form=document.querySelector('#enquiry-form');
 form?.elements.package.addEventListener('change',()=>{if(form.elements.package.value)send('package_selection');});
 form?.addEventListener('wedditors:enquiry-saved',event=>{
  const lead=event.detail?.id;
  if(!enabled||typeof lead!=='string'||seen.has(lead))return;
  try{if(sessionStorage.getItem('wedditors-lead-'+lead))return;sessionStorage.setItem('wedditors-lead-'+lead,'1');}catch{}
  seen.add(lead);
  send('generate_lead');
  send('contact_form_success');
 });
})();
