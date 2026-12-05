import {normalizeInstagram,normalizePhone} from '../backend/enquiry-fields.mjs';

function flag(code){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 const use=document.createElementNS('http://www.w3.org/2000/svg','use');
 svg.setAttribute('aria-hidden','true');
 svg.setAttribute('viewBox','0 0 640 480');
 use.setAttribute('href','/assets/enquiry-flags.svg#'+code);
 svg.classList.add('enquiry-flag');
 svg.append(use);
 return svg;
}

const form=document.querySelector('#enquiry-form[data-enhanced-enquiry]');
const icon=path=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
for(const select of form?.querySelectorAll('[data-country-picker] select, select[name="package"], select[name="discovery"]')??[]){
 const label=select.closest('label');
 const countryPicker=select.closest('[data-country-picker]');
 const picker=countryPicker??document.createElement('div');
 if(!countryPicker){label.before(picker);picker.append(label);}
 const calling=select.name==='phoneRegion';
 const title=calling?'Calling code':countryPicker?'Country':select.name==='package'?'Your partnership':'How did you hear about us?';
 const trigger=document.createElement('button');
 trigger.type='button';
 trigger.className='enquiry-picker-trigger';
 trigger.setAttribute('aria-haspopup','dialog');
 const dialog=document.createElement('dialog');
 dialog.className='enquiry-picker-dialog';
 dialog.setAttribute('aria-label',title);
 const searchLabel=calling?'Country or calling code':'Country name';
 dialog.innerHTML=`<div class="enquiry-picker-head"><h2>${title}</h2><button type="button" class="enquiry-picker-close" aria-label="Close ${title.toLowerCase()} picker">${icon('m6 6 12 12M18 6 6 18')}</button></div>${countryPicker?`<label class="enquiry-picker-search"><span class="visually-hidden">Search by ${searchLabel.toLowerCase()}</span><input type="search" autocomplete="off" placeholder="${searchLabel}" autofocus></label><p class="enquiry-picker-count visually-hidden" aria-live="polite"></p>`:''}<ul></ul>`;
 const search=dialog.querySelector('input'),list=dialog.querySelector('ul'),count=dialog.querySelector('.enquiry-picker-count');
 const rows=[...select.options].slice(countryPicker?1:0).map(option=>{
  const row=document.createElement('li'),button=document.createElement('button');
  button.type='button';
  button.append(document.createTextNode(option.textContent));
  button.addEventListener('click',()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));dialog.close();});
  row.append(button);
  list.append(row);
  return {row,button,code:option.value,callingCode:option.dataset.calling,text:(option.textContent+' '+option.value).toLowerCase()};
 });
 function sync(){
  const option=select.selectedOptions[0];
  trigger.replaceChildren();
  if(countryPicker&&option.value)trigger.append(flag(option.value));
  const text=document.createElement('span');
  text.textContent=calling&&option.value?option.dataset.calling:option.textContent;
  trigger.append(text);
  trigger.insertAdjacentHTML('beforeend',icon('m6 9 6 6 6-6'));
  trigger.setAttribute('aria-label',title+': '+option.textContent);
  rows.forEach(({button,code})=>button.setAttribute('aria-pressed',String(code===option.value)));
 }
 function filter(){
  const query=search.value.trim().toLowerCase();
  let matches=0;
  rows.forEach(({row,text,callingCode})=>{
   row.hidden=calling&&/^\+?\d+$/.test(query)
    ?!callingCode.startsWith(query.startsWith('+')?query:'+'+query)
    :!text.includes(query);
   if(!row.hidden)matches++;
  });
  count.textContent=matches+' matching countries';
 }
 trigger.addEventListener('click',()=>{
  if(dialog.open||document.querySelector('.enquiry-picker-dialog[open]'))return;
  if(countryPicker&&!dialog.dataset.flagsReady){
   rows.forEach(({button,code})=>button.prepend(flag(code)));
   dialog.dataset.flagsReady='true';
  }
  if(search){search.value='';filter();}
  dialog.showModal();
  (search??rows.find(({code})=>code===select.value)?.button)?.focus();
 });
 dialog.querySelector('button').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>trigger.focus());
 search?.addEventListener('input',filter);
 dialog.addEventListener('keydown',event=>{
  if(!['ArrowDown','ArrowUp'].includes(event.key))return;
  const buttons=rows.filter(r=>!r.row.hidden).map(r=>r.row.firstElementChild);
  if(!buttons.length)return;
  event.preventDefault();
  const active=buttons.indexOf(document.activeElement);
  buttons[active<0?(event.key==='ArrowDown'?0:buttons.length-1):Math.max(0,Math.min(buttons.length-1,active+(event.key==='ArrowDown'?1:-1)))].focus();
 });
 select.addEventListener('invalid',event=>{event.preventDefault();trigger.focus();trigger.click();});
 select.addEventListener('change',sync);
 select.tabIndex=-1;
 label.insertAdjacentElement('afterend',trigger);
 picker.append(dialog);
 picker.classList.add('enquiry-picker','is-enhanced');
 select.form.addEventListener('reset',()=>queueMicrotask(sync));
 sync();
}

if(form){
 const {phone,phoneRegion,instagram,firstName,businessCountry,businessCity,discovery}=form.elements;
 const details=form.querySelector('[data-referral-details]');
 const callingCodeCounts=new Map();
 for(const {dataset:{calling}} of phoneRegion.options)if(calling)callingCodeCounts.set(calling,(callingCodeCounts.get(calling)??0)+1);
 let autoCountry='';
 businessCountry.addEventListener('change',()=>{autoCountry='';});
 phoneRegion.addEventListener('change',()=>{
  if(businessCountry.value&&businessCountry.value!==autoCountry)return;
  const selected=phoneRegion.selectedOptions[0];
  const unique=callingCodeCounts.get(selected.dataset.calling)===1;
  businessCountry.value=unique&&[...businessCountry.options].some(option=>option.value===selected.value)?selected.value:'';
  businessCountry.dispatchEvent(new Event('change',{bubbles:true}));
  autoCountry=businessCountry.value;
 });
 function validate(){
  phone.setCustomValidity(!phone.value||!phoneRegion.value||normalizePhone(phone.value,phoneRegion.value)?'':'Enter a valid WhatsApp number for the selected country.');
  instagram.setCustomValidity(!instagram.value||normalizeInstagram(instagram.value)?'':'Enter a valid Instagram handle or profile URL.');
  for(const input of [firstName,businessCity])input.setCustomValidity(input.value&&!input.value.trim()?'Enter a value.':'');
  details.hidden=!['Other','Existing Client / Referral'].includes(discovery.value);
  details.querySelector('input').disabled=details.hidden;
 }
 form.addEventListener('input',validate);
 form.addEventListener('change',validate);
 form.addEventListener('reset',()=>{autoCountry='';queueMicrotask(validate);});
 validate();
}
