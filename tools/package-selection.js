(() => {
 const form=document.querySelector('#enquiry-form');
 if(!form)return;
 const names=['The First Cut','Season Partner','Studio Partnership'];
 const selected=new URLSearchParams(location.search).get('package');
 if(!names.includes(selected))return;
 const label=document.createElement('label');
 label.textContent='Your partnership';
 const input=document.createElement('input');
 input.name='package';input.value=selected;input.defaultValue=selected;input.readOnly=true;
 label.append(input);form.prepend(label);
})();
