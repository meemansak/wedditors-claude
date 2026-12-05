(() => {
 const form=document.querySelector('#enquiry-form');if(!form)return;
 const status=document.querySelector('#form-status'),button=form.querySelector('[type=submit]');
 let session,busy=false,requestId,lastPayload,attributionSnapshot;
 const getSession=()=>fetch('/api/form-session',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)}).then(async r=>{if(!r.ok)throw Error();return(await r.json()).token;});
 session=getSession().catch(()=>null);
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;if(!form.reportValidity())return;
  const fields=new FormData(form),data={};
  for(const name of ['firstName','lastName','company','website','email','phone','phoneRegion','instagram','businessCountry','businessCity','discovery','referralDetails','portfolio','weddings','availability','edits','location','photo','message','package','companyFax'])data[name]=String(fields.get(name)||'').trim();
  for(const name of ['services','platform'])data[name]=fields.getAll(name).map(String);
  const serialized=JSON.stringify(data);if(lastPayload!==serialized){requestId=crypto.randomUUID();lastPayload=serialized;attributionSnapshot=window.wedditorsAttribution??null;}
  data.attribution=attributionSnapshot;
  data.formVersion=2;
  const controls=[...form.elements].map(element=>({element,disabled:element.disabled}));
  busy=true;controls.forEach(({element})=>element.disabled=true);form.setAttribute('aria-busy','true');button.textContent='Sending…';status.textContent='';status.dataset.state='pending';status.setAttribute('aria-live','polite');
  try{
   let token=await session;if(!token)token=await getSession();
   let response=await fetch('/api/enquiries',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Form-Token':token},body:JSON.stringify({...data,requestId}),signal:AbortSignal.timeout(20000)});
   if(response.status===403){session=getSession();token=await session;response=await fetch('/api/enquiries',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Form-Token':token},body:JSON.stringify({...data,requestId}),signal:AbortSignal.timeout(20000)});}
   const result=await response.json().catch(()=>null);if(!response.ok||result?.ok!==true)throw Error(result?.message||'We couldn’t save your enquiry. Please try again.');
   status.dataset.state='success';status.textContent='Thank you. Your enquiry has been received. We’ll be in touch soon.';form.reset();requestId=null;lastPayload=null;
   form.dispatchEvent(new CustomEvent('wedditors:enquiry-saved',{detail:{id:result.id}}));
  }catch(error){status.dataset.state='error';status.setAttribute('aria-live','assertive');status.textContent=['TimeoutError','AbortError'].includes(error.name)?'The connection timed out. Please try again; your details are still here.':error.message&&error.message!=='Failed to fetch'?error.message:'We couldn’t connect. Please try again or email contact@wedditors.com.';}
  finally{busy=false;controls.forEach(({element,disabled})=>element.disabled=disabled);form.setAttribute('aria-busy','false');button.textContent='Send enquiry';}
 });
})();
