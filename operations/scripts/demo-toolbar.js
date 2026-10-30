// The temporary preview never sends app data to an API.
const picker=document.querySelector('[data-demo-role]');
picker.value=localStorage.getItem('wedditors-demo-role')||'admin';
picker.addEventListener('change',()=>{localStorage.setItem('wedditors-demo-role',picker.value);location.reload();});
document.querySelector('[data-demo-reset]').addEventListener('click',()=>{localStorage.removeItem('wedditors-demo-v1');location.reload();});
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-act]');
 if(button&&['password','new-user','edit-user'].includes(button.dataset.act)){
  event.preventDefault();event.stopImmediatePropagation();const status=document.querySelector('#demo-status');status.textContent='Account and password controls require the real server. Try the sample roles above.';
 }
},true);
