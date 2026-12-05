(() => {
 const form=document.querySelector('#enquiry-form');
 if(!form)return;
 const select=form.querySelector('select[name="package"]');if(!select)return;
 const requested=new URLSearchParams(location.search).get('package');
 if(!requested||![...select.options].some(option=>option.value===requested))return;
 select.value=requested;
 // Keep the chosen partnership when a successful enquiry resets the form.
 [...select.options].forEach(option=>{option.defaultSelected=option.value===requested;});
 select.dispatchEvent(new Event('change',{bubbles:true}));
})();
