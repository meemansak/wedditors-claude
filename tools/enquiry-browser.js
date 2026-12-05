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

for(const picker of document.querySelectorAll('[data-country-picker]')){
 const select=picker.querySelector('select');
 const label=picker.querySelector('label');
 const calling=select.name==='phoneRegion';
 const title=calling?'Calling code':'Country';
 const trigger=document.createElement('button');
 trigger.type='button';
 trigger.className='enquiry-picker-trigger';
 trigger.setAttribute('aria-haspopup','dialog');
 const dialog=document.createElement('dialog');
 dialog.className='enquiry-picker-dialog';
 dialog.setAttribute('aria-label',title);
 dialog.innerHTML='<div class="enquiry-picker-head"><label>Search countries<input type="search" autocomplete="off" autofocus></label><button type="button" class="enquiry-picker-close">Close</button></div><p class="enquiry-picker-count" aria-live="polite"></p><ul></ul>';
 const search=dialog.querySelector('input'),list=dialog.querySelector('ul'),count=dialog.querySelector('p');
 const rows=[...select.options].slice(1).map(option=>{
  const row=document.createElement('li'),button=document.createElement('button');
  button.type='button';
  button.append(document.createTextNode(option.textContent));
  button.addEventListener('click',()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));dialog.close();});
  row.append(button);
  list.append(row);
  return {row,button,code:option.value,text:(option.textContent+' '+option.value).toLowerCase()};
 });
 function sync(){
  const option=select.selectedOptions[0];
  trigger.replaceChildren();
  if(option.value)trigger.append(flag(option.value));
  trigger.append(document.createTextNode((calling&&option.value?option.dataset.calling:option.textContent)+' ▾'));
  trigger.setAttribute('aria-label',title+': '+option.textContent);
 }
 function filter(){
  const query=search.value.trim().toLowerCase();
  let matches=0;
  rows.forEach(({row,text})=>{row.hidden=!text.includes(query);if(!row.hidden)matches++;});
  count.textContent=matches+' matching countries';
 }
 trigger.addEventListener('click',()=>{
  if(!dialog.dataset.flagsReady){
   rows.forEach(({button,code})=>button.prepend(flag(code)));
   dialog.dataset.flagsReady='true';
  }
  search.value='';
  filter();
  if(!dialog.open)dialog.showModal();
  search.focus();
 });
 dialog.querySelector('button').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>trigger.focus());
 search.addEventListener('input',filter);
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
 picker.classList.add('is-enhanced');
 select.form.addEventListener('reset',()=>queueMicrotask(sync));
 sync();
}

const form=document.querySelector('#enquiry-form[data-enhanced-enquiry]');
if(form){
 const {phone,phoneRegion,instagram,firstName,businessCity,discovery}=form.elements;
 const details=form.querySelector('[data-referral-details]');
 function validate(){
  phone.setCustomValidity(!phone.value||!phoneRegion.value||normalizePhone(phone.value,phoneRegion.value)?'':'Enter a valid WhatsApp number for the selected country.');
  instagram.setCustomValidity(!instagram.value||normalizeInstagram(instagram.value)?'':'Enter a valid Instagram handle or profile URL.');
  for(const input of [firstName,businessCity])input.setCustomValidity(input.value&&!input.value.trim()?'Enter a value.':'');
  details.hidden=!['Other','Existing Client / Referral'].includes(discovery.value);
  details.querySelector('input').disabled=details.hidden;
 }
 form.addEventListener('input',validate);
 form.addEventListener('change',validate);
 form.addEventListener('reset',()=>queueMicrotask(validate));
 validate();
}
