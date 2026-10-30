(() => {
 const form=document.querySelector('#enquiry-form');if(!form)return;
 const status=document.querySelector('#form-status'),button=form.querySelector('[type=submit]');
 let session,busy=false,requestId,lastPayload;
 const getSession=()=>fetch('/api/form-session',{credentials:'same-origin',cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();return(await r.json()).token;});
 session=getSession().catch(()=>null);
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;if(!form.reportValidity())return;
  const fields=new FormData(form),data={};
  for(const name of ['firstName','lastName','company','website','email','phone','portfolio','weddings','availability','edits','location','photo','message','package','companyFax'])data[name]=String(fields.get(name)||'');
  for(const name of ['services','platform'])data[name]=fields.getAll(name).map(String);
  const serialized=JSON.stringify(data);if(lastPayload!==serialized){requestId=crypto.randomUUID();lastPayload=serialized;}
  busy=true;button.disabled=true;button.textContent='Sending…';status.textContent='';status.dataset.state='pending';
  try{
   let token=await session;if(!token)token=await getSession();
   let response=await fetch('/api/enquiries',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Form-Token':token},body:JSON.stringify({...data,requestId}),signal:AbortSignal.timeout(20000)});
   if(response.status===403){session=getSession();token=await session;response=await fetch('/api/enquiries',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Form-Token':token},body:JSON.stringify({...data,requestId}),signal:AbortSignal.timeout(20000)});}
   const result=await response.json();if(!response.ok||result.ok!==true)throw Error(result.message||'We couldn’t save your enquiry. Please try again.');
   status.dataset.state='success';status.textContent='Thank you. Your enquiry has been received. We’ll be in touch soon.';form.reset();requestId=null;lastPayload=null;
  }catch(error){status.dataset.state='error';status.textContent=error.name==='TimeoutError'?'The connection timed out. Please try again; your details are still here.':error.message&&error.message!=='Failed to fetch'?error.message:'We couldn’t connect. Please try again or email contact@wedditors.com.';}
  finally{busy=false;button.disabled=false;button.textContent='Send enquiry';}
 });
})();
