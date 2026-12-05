import fs from 'node:fs/promises';
import path from 'node:path';
import {businessCountries,phoneCountries,discoveryChoices} from '../backend/enquiry-fields.mjs';

const escape = value => value.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export function countryPicker(name,label,options,calling=false){
 const entries=Object.entries(options).map(([code,value])=>({
  code,name:businessCountries[code]??new Intl.DisplayNames(['en'],{type:'region'}).of(code),calling:calling?'+'+value:''
 })).sort((a,b)=>a.name.localeCompare(b.name,'en'));
 return `<div class="enquiry-country" data-country-picker data-kind="${name}">
 <label for="${name}">${label} * <select id="${name}" name="${name}" required><option value="">${calling?'Select calling code':'Select country'}</option>
 ${entries.map(row=>`<option value="${row.code}" data-calling="${row.calling}">${escape(row.name)}${row.calling?' '+row.calling:''}</option>`).join('')}</select></label>
 </div>`;
}

export function contactFields(html){
 return html
 .replace(/<label>First name(?: \*)?<[^]*?<\/label>/,'<label>First Name *<input name="firstName" autocomplete="given-name" placeholder="First name" maxlength="100" required></label>')
 .replace(/<label>Email(?: \*)?<[^]*?<\/label>/,'<label>Email Address *<input name="email" type="email" autocomplete="email" placeholder="you@yourstudio.com" maxlength="254" required></label>')
 .replace(/<label>Phone \(with country code\)<[^]*?<\/label>/,`<fieldset class="enquiry-phone"><legend>WhatsApp Number *</legend><div class="enquiry-phone-fields">${countryPicker('phoneRegion','Calling code',phoneCountries,true)}<label>Number *<input name="phone" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="60" required aria-describedby="phone-help"></label></div><small id="phone-help">Please enter your active WhatsApp number with the correct country code.</small></fieldset>
 <label>Instagram Handle *<input name="instagram" placeholder="@yourstudio" maxlength="220" autocapitalize="none" spellcheck="false" required></label>`)
 .replace('Where do you normally film weddings?','Where do you usually film?')
 .replace('name="location"','name="location" placeholder="Cities, regions or destinations"')
 .replace('<label>Got something to say',`<fieldset><legend>Where are you based?</legend><div class="form-grid">${countryPicker('businessCountry','Country',businessCountries)}<label>City *<input name="businessCity" maxlength="120" autocomplete="address-level2" placeholder="Your city" required></label></div></fieldset>
 <label>How did you hear about us?<select name="discovery"><option value="">Select an option</option>${discoveryChoices.map(choice=>`<option>${escape(choice)}</option>`).join('')}</select></label>
 <label data-referral-details hidden>Referral or other details<input name="referralDetails" maxlength="240"></label><label>Got something to say`)
 .replace('<form id="enquiry-form">','<form id="enquiry-form" data-enhanced-enquiry><p class="form-note">Fields marked * are required.</p>');
}

export async function buildEnquiryAssets(root,dist){
 const {build}=await import('esbuild');
 await build({entryPoints:{'enquiry-enhancements':path.join(root,'tools/enquiry-browser.js'),'attribution':path.join(root,'tools/attribution-browser.js')},outdir:dist,bundle:true,minify:true,target:'es2022'});
 const codes=new Set([...Object.keys(businessCountries),...Object.keys(phoneCountries)]);
 const symbols=await Promise.all([...codes].sort().map(async code=>{
  try{
   const file=({AC:'sh-ac',TA:'sh-ta'})[code]??code.toLowerCase();
   const source=await fs.readFile(path.join(root,'node_modules/flag-icons/flags/4x3',file+'.svg'),'utf8');
   const prefix='flag-'+code+'-';
   const body=source.replace(/^[\s\S]*?<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'')
    .replace(/id="([^"]+)"/g,(_,id)=>`id="${prefix+id}"`)
    .replace(/#([\w-]+)(?=[)"'])/g,(match,id)=>source.includes('id="'+id+'"')?'#'+prefix+id:match);
   const viewBox=source.match(/viewBox="([^"]+)"/)?.[1]??'0 0 640 480';
   return `<symbol id="${code}" viewBox="${viewBox}">${body}</symbol>`;
  }catch(error){throw new Error('Could not build flag for '+code,{cause:error});}
 }));
 await fs.writeFile(path.join(dist,'assets/enquiry-flags.svg'),`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${symbols.join('')}</svg>`);
}
