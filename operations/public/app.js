'use strict';
const root=document.querySelector('#app'),modal=document.querySelector('#modal');
const S={user:null,csrf:'',data:null,page:'overview',project:null,search:'',stage:'',client:'',busy:false,sorts:{},editorFilter:'',moreOpen:false};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',projects:'M3 7h18v14H3z M3 7V4h7l2 3',reviews:'M9 11l3 3 8-8 M20 12v8H4V4h11',payments:'M3 5h18v14H3z M3 9h18 M7 14h3',people:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',studios:'M3 21h18 M5 21V7l7-4 7 4v14 M9 11h1 M14 11h1 M9 15h1 M14 15h1',sheets:'M5 3h14v18H5z M5 9h14 M5 15h14 M11 9v12',activity:'M3 12h4l3-8 4 16 3-8h4',bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',refresh:'M20 7v5h-5 M4 17v-5h5 M6 7a7 7 0 0 1 12-1l2 2 M18 17a7 7 0 0 1-12 1l-2-2',menu:'M3 6h18 M3 12h18 M3 18h18'};
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="${icons[k]||icons.projects}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const has=p=>S.user?.permissions.includes(p),staff=()=>['admin','manager'].includes(S.user.role),admin=()=>S.user.role==='admin';
const canAssign=()=>staff()&&has('project.assign')&&has('project.edit');
const unassignedProjects=()=>canAssign()?(S.data?.projects||[]).filter(p=>!p.editorId&&!['Closed','Delivered'].includes(p.stage)):[];
function refreshUnassignedBadge(){
  const n=unassignedProjects().length;
  for(const [selector,label,mobile] of [['.nav [data-page="unassigned"]','Unassigned',false],['.mobile-dock [data-act="menu"]','More pages',true]]){
    const button=document.querySelector(selector);if(!button)continue;
    button.setAttribute('aria-label',label+(n?' · '+n+(mobile?' unassigned':' pending'):''));
    let count=button.querySelector('.unassigned-count');
    if(n){if(!count){count=document.createElement('b');count.className='unassigned-count'+(mobile?' mobile-count':'');button.append(count);}count.textContent=n;}
    else count?.remove();
  }
}
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
const fmtDate=v=>v?new Date(v.length===10?v+'T12:00:00':v).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'Not set';
const fmtDateTime=v=>v?new Date(v).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true,timeZoneName:'short'}):'Not set';
const cash=(n,c)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:c,maximumFractionDigits:2}).format((n||0)/100);
const nameInitials=v=>v.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const closed=p=>p.stage==='Closed';
const overdue=p=>!closed(p)&&(p.internalDeadline||p.clientDeadline)&&((p.internalDeadline||p.clientDeadline)<today());
const badge=stage=>`<span class="pill ${stage.includes('QC')||stage.includes('Review')?'qc':stage.includes('Client')?'client':stage.includes('Changes')||stage==='On Hold'?'warn':stage==='Delivered'||stage==='Closed'?'done':''}">${esc(stage)}</span>`;
function toast(message){const el=document.querySelector('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),5500);}
async function api(url,{method='GET',body}={}){
 const res=await fetch(url,{method,credentials:'same-origin',cache:'no-store',headers:{...(body?{'Content-Type':'application/json'}:{}),...(S.csrf?{'X-CSRF-Token':S.csrf}:{})},...(body?{body:JSON.stringify(body)}:{})});
 let result;try{result=await res.json();}catch{throw Error('Could not reach the app. Check your connection and try again.');}
 if(!res.ok){if(res.status===401&&url!=='/api/login'){S.user=null;S.csrf='';S.data=null;S.project=null;modal.close();login();}throw Error(result.error||'Please try again.');}return result;
}
function input(key,label,value='',type='text',required=false,extra=''){
  const address=type==='url';
  return `<label class="field"><span>${esc(label)}</span><input name="${key}" type="${address?'text':type}" value="${esc(value)}" ${required?'required':''} ${address?'inputmode="url" spellcheck="false" placeholder="wedditors.com"':''} ${extra}></label>`;
}
function area(key,label,value='',required=false){return `<label class="field"><span>${esc(label)}</span><textarea name="${key}" ${required?'required':''} maxlength="6000">${esc(value)}</textarea></label>`;}
function select(key,label,options,value='',required=false){return `<label class="field"><span>${esc(label)}</span><select name="${key}" ${required?'required':''}>${options.map(o=>{const v=typeof o==='string'?o:o.id,l=typeof o==='string'?o:o.name;return `<option value="${esc(v)}" ${v===value?'selected':''}>${esc(l)}</option>`;}).join('')}</select></label>`;}
const err='<p class="error" role="alert"></p>';
Object.assign(icons,{
  unassigned:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21v-2a6 6 0 0 1 6-6h1 M17 14v6 M14 17h6',
  editors:'M12 20H4V4h16v8 M13 16l6-6 3 3-6 6-4 1z',
  more:'M5 12h1 M11.5 12h1 M18 12h1',
  close:'M6 6l12 12M18 6L6 18'
});
function avatar(){
  return `<span class="avatar">${S.user.avatarVersion?`<img alt="" src="/api/profile/avatar?v=${encodeURIComponent(S.user.avatarVersion)}">`:esc(nameInitials(S.user.name))}</span>`;
}
const sorts={latest:'Latest added',oldest:'Oldest added',alpha:'Alphabetical A–Z',priority:'Priority'};
function sortPicker(defaultLabel='Latest added'){
  return `<select data-sort aria-label="Sort list"><option value="">${esc(defaultLabel)}</option>${Object.entries(sorts).filter(([id])=>id!=='priority'&&sorts[id]!==defaultLabel).map(([id,label])=>`<option value="${id}" ${S.sorts[S.page]===id?'selected':''}>${label}</option>`).join('')}</select>`;
}
function sortRows(rows,fallback='latest',name=item=>item.name){
  const sort=S.sorts[S.page]||fallback;
  const stamp=item=>item.createdAt||item.receivedAt||item.updatedAt||'';
  return [...rows].sort((a,b)=>{
    const alphabetic=String(name(a)||'').localeCompare(String(name(b)||''),undefined,{numeric:true,sensitivity:'base'});
    if(sort==='alpha')return alphabetic;
    if(sort==='priority')return Number(Boolean(overdue(b)))-Number(Boolean(overdue(a)))||stamp(b).localeCompare(stamp(a))||alphabetic;
    return (sort==='oldest'?stamp(a).localeCompare(stamp(b)):stamp(b).localeCompare(stamp(a)))||alphabetic;
  });
}
const listControls=content=>`<div class="filters list-controls">${content}</div>`;
function syncButton(){
  if(!admin())return '';
  return `<button class="btn secondary" data-act="sync-now">${icon('refresh')} Sync now</button>`;
}
function toolbar(...buttons){return `<div class="actions page-actions">${syncButton()}${buttons.join('')}</div>`;}
function syncBanner(){
  const sync=S.data.sync;
  if(!sync?.configured)return '<div class="banner warn">Connect the signed Google Sheets connector to enable Sync now.</div>';
  if(!sync.enabled)return '<div class="banner">Google Sheets sync is paused. Press Sync now to start importing and refreshing linked sheets.</div>';
  const last=sync.completedAt&&new Date(sync.completedAt)>=new Date(sync.requestedAt)?sync.completedAt:'';
  const recent=sync.connectorSeenAt&&Date.now()-Date.parse(sync.connectorSeenAt)<180000;
  const summary=sync.summary;
  const status=summary?.error?esc(summary.error):last?`Last sync ${esc(new Date(last).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}))}. ${summary?.added||0} projects added, ${summary?.updated||0} updated, ${summary?.conflicts||0} conflicts and ${summary?.unmatched||0} unmatched editor rows.`:
    recent?'Waiting for the next Google Sheets refresh.':'Waiting for the Apps Script connector to check in.';
  return `<div class="banner ${summary?.error||!recent||sync.writeConflicts?'warn':''} sync-status"><span>${status} ${sync.pendingWrites?`${sync.pendingWrites} updates waiting to sync.`:''} ${sync.writeConflicts?`${sync.writeConflicts} updates need attention because the Sheet changed.`:''}</span><button class="btn secondary" data-act="sync-pause">Pause sync</button></div>`;
}
function totals(projects,kind){
  const groups=new Map();
  for(const p of projects){
    const value=p[kind+'Finance'];
    if(value&&value.agreed)groups.set(value.currency,(groups.get(value.currency)||0)+value.agreed);
  }
  return [...groups].map(([currency,amount])=>cash(amount,currency)).join(' · ')||'—';
}
function profileForm(){
  const u=S.user;
  formModal('Profile settings','profile',`
    <div class="profile-preview">${avatar()}<span class="small muted">${esc(u.username)}</span></div>
    ${input('name','Display name',u.name,'text',true,'maxlength="150" autocomplete="name"')}
    ${input('email','Email',u.email,'email',false,'maxlength="254" autocomplete="email"')}
    <div class="two-fields">${input('countryCode','Country calling code',u.countryCode,'tel',false,'list="calling-codes" maxlength="4" autocomplete="tel-country-code"')}
    ${input('phone','Contact number',u.phone,'tel',false,'maxlength="25" autocomplete="tel-national"')}</div>
    <datalist id="calling-codes"><option value="+91">India</option><option value="+1">US / Canada</option><option value="+44">United Kingdom</option><option value="+61">Australia</option><option value="+64">New Zealand</option><option value="+977">Nepal</option><option value="+971">UAE</option><option value="+65">Singapore</option><option value="+49">Germany</option><option value="+33">France</option><option value="+92">Pakistan</option><option value="+94">Sri Lanka</option></datalist>
    <label class="field"><span>Profile photo</span><input type="file" name="photo" accept="image/jpeg,image/png,image/webp"><small>JPG, PNG or WebP · up to 1.5 MB</small></label>
    ${u.avatarVersion?'<label class="small"><input name="removePhoto" type="checkbox"> Remove current photo</label>':''}
    ${u.role==='editor'?'<button class="btn secondary" data-act="payout-details" data-id="'+esc(u.id)+'" type="button">Payment details</button> ':''}<button class="btn secondary" data-act="password" type="button">Change password</button>`);
}
async function payoutDetailsForm(id){
 const d=await api('/api/payout-details/'+encodeURIComponent(id));
 const qr=d.qrVersion?`<img class="payout-qr" alt="Payment QR code" src="/api/payout-qr/${encodeURIComponent(id)}?v=${encodeURIComponent(d.qrVersion)}">`:'';
 if(S.user.role==='editor'){
  if(modal.open)modal.close();
  formModal('Your payment details','payout-details',`${input('upi','UPI ID',d.upi,'text',false,'maxlength="150"')}${input('accountName','Account holder name',d.accountName)}${input('bank','Bank name',d.bank)}${input('accountNumber','Account number',d.accountNumber)}${input('ifsc','IFSC / bank code',d.ifsc)}${qr}<label class="field"><span>Payment QR image</span><input type="file" name="qrPhoto" accept="image/jpeg,image/png,image/webp"><small>JPG, PNG or WebP · up to 1.5 MB</small></label>${d.qrVersion?'<label class="small"><input type="checkbox" name="removeQr"> Remove QR image</label>':''}<p class="small muted">Only you and the admin can view these details. Saving does not send a payment.</p>`);
 }else{
  if(modal.open)modal.close();
  const row=(label,value)=>value?`<div class="money-line"><span>${esc(label)}</span><strong>${esc(value)}</strong><button class="btn secondary" data-act="copy-payout" data-value="${esc(value)}">Copy</button></div>`:'';
  showModal('Payment details · '+d.editorName,`${qr}${row('UPI ID',d.upi)}${row('Account holder',d.accountName)}${row('Bank',d.bank)}${row('Account number',d.accountNumber)}${row('IFSC / bank code',d.ifsc)}${!d.upi&&!d.accountNumber&&!d.qrVersion?'<p class="small muted">The editor has not added payment details yet.</p>':''}`);
 }
}
function editorLoginsForm(){
  const roster=S.data.users.filter(u=>u.role==='editor'&&u.directoryOnly&&u.directoryStatus==='available');
  const tanmay=S.data.users.some(u=>u.role==='editor'&&firstName(u)==='tanmay');
  const qcAvailable=tanmay&&!S.data.users.some(u=>u.username==='tanmayqc');
  const rows=sortRows(roster,'alpha').map(u=>`<div class="login-roster-row"><label><input type="checkbox" name="editor" value="${esc(u.id)}" ${firstName(u)==='kfp'?'':'checked'}> ${esc(u.sourceLabel||u.name)}</label>
    ${input('username-'+u.id,'Username for '+(u.sourceLabel||u.name),suggestedUsername(u),'text',false,'autocomplete="off" maxlength="100"')}</div>`).join('');
  if(!rows&&!qcAvailable){toast('There are no available editor logins to set up.');return;}
  formModal('Set up editor logins','editor-logins',`<p class="small muted">Review usernames and select the accounts to enable. Each person must change their temporary password at first sign-in.</p><div class="login-roster">${rows}</div>
    ${roster.some(u=>firstName(u)!=='tanmay')?input('template','Temporary password pattern with {firstname}','','password',false,'autocomplete="new-password" maxlength="128"'):''}
    ${roster.some(u=>firstName(u)==='tanmay')?input('tanmayEditorPassword','Tanmay editor temporary password','','password',false,'autocomplete="new-password" maxlength="128"'):''}
    ${qcAvailable?'<label class="small"><input type="checkbox" name="createTanmayQc"> Create Tanmay’s separate QC login (tanmayqc)</label>'+input('tanmayQcPassword','Tanmay QC temporary password','','password',false,'autocomplete="new-password" maxlength="128"'):''}`);
}
function firstName(u){return (u.sourceLabel||u.name).trim().split(/\s+/)[0].normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');}
function suggestedUsername(u){
  const first=firstName(u);
  if(first==='tanmay')return 'tanmay';
  if(u.sheetUsername)return u.sheetUsername;
  if(first.length>=3)return first;
  return (u.sourceLabel||u.name).trim().normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'.').replace(/^\.|\.$/g,'');
}
function showModal(title,content){modal.innerHTML=`<header class="modal-head"><h2 id="modal-title">${esc(title)}</h2><button data-act="close" aria-label="Close dialog">×</button></header>${content}`;modal.showModal();}
function formModal(title,kind,body,id=''){showModal(title,`<form data-form="${kind}" data-id="${esc(id)}">${body}${err}<div class="modal-footer"><button class="btn secondary" type="button" data-act="close">Cancel</button><button class="btn" type="submit">Save</button></div></form>`);}
const brand=(className='')=>`<a class="wordmark ${className}" href="/"><img src="/w-logo.png" width="765" height="603" alt="">wedditors</a>`;
function login(){root.innerHTML=`<main class="login"><section class="login-story">${brand()}<div><span class="eyebrow">Studio workspace</span><h1>More time<br> for the story.</h1><p>One place for your projects, your team, and every detail in between.</p></div><footer class="small">Made for the people behind the films.</footer></section><div class="login-form"><section><span class="eyebrow muted">Welcome back</span><h2>Your work starts here.</h2><p class="muted">Sign in with the account provided by Wedditors.</p><form data-form="login">${input('username','Username','','text',true,'autocomplete="username" maxlength="100"')}${input('password','Password','','password',true,'autocomplete="current-password" maxlength="128"')}${err}<button class="btn full" type="submit">Sign in</button></form><p class="install-hint">Need access or a password reset? Contact your Wedditors admin.</p></section></div></main>`;}
function passwordScreen(){root.innerHTML=`<main class="login-form initial"><section>${brand()}<h2>Choose your password.</h2><p class="muted small">Replace your temporary password before entering the workspace.</p><form data-form="password">${passwordFields()}${err}<button class="btn full">Save password</button></form></section></main>`;}
function passwordFields(){return `${input('currentPassword','Current password','','password',true,'autocomplete="current-password"')}${input('newPassword','New password (12–128 characters)','','password',true,'autocomplete="new-password" minlength="12" maxlength="128"')}${input('confirmPassword','Confirm new password','','password',true,'autocomplete="new-password" minlength="12" maxlength="128"')}`;}
async function load(){S.data=await api('/api/bootstrap');S.user=S.data.user;render();}
const navItems=()=>[['overview','Overview'],['projects','Projects'],...(canAssign()?[['unassigned','Unassigned']]:[]),...(S.user.role!=='client'?[['reviews','Review queue']]:[]),...((has('finance.client')&& !['editor','qc'].includes(S.user.role))||(has('finance.editor')&&S.user.role!=='client')?[['payments',S.user.role==='editor'?'My payouts':'Payments']]:[]),...(admin()?[['people','People & access'],['studios','Client studios'],['editors','Editors'],['sheets','Google Sheets'],['activity','Activity log']]:[])];
function render(){
  if(!S.user)return login();
  if(S.user.mustChange)return passwordScreen();
  if(!S.data)return;
  const nav=navItems();
  if(!nav.some(([key])=>key===S.page))S.page='overview';
  const mobileKeys=['overview','projects','reviews','payments'].filter(key=>nav.some(([k])=>k===key));
  const pending=unassignedProjects().length;
  const navButton=([key,label],short=label)=>`<button data-act="nav" data-page="${key}" aria-label="${esc(label)}${key==='unassigned'&&pending?' · '+pending+' pending':''}" class="${S.page===key?'active':''}" ${S.page===key?'aria-current="page"':''}>${icon(key)}<span>${esc(short)}</span>${key==='unassigned'&&pending?`<b class="unassigned-count">${pending}</b>`:''}</button>`;
  const profile=avatar();
  root.innerHTML=`<div class="shell">
    <aside class="sidebar ${S.moreOpen?'open':''}" id="workspace-menu">
      <div class="sidebar-head">${brand()}<button class="icon-btn mobile-menu" data-act="menu" aria-label="Close navigation">${icon('close')}</button></div>
      <div class="workspace-label">Studio workspace</div>
      <nav class="nav" aria-label="Main navigation">${nav.map(item=>navButton(item)).join('')}</nav>
      <div class="sidebar-bottom">
        <button class="person profile-button" data-act="profile" aria-label="Profile settings">${profile}<div><strong>${esc(S.user.name)}</strong><small>${esc(S.user.role)} workspace</small></div></button>
        <div class="sidebar-actions"><button data-act="logout">Sign out</button></div>
      </div>
    </aside>
    ${S.moreOpen?'<button class="mobile-scrim" data-act="menu" aria-label="Close navigation"></button>':''}
    <main class="main">
      <header class="topbar">${brand('mobile-brand')}<span class="breadcrumbs">Workspace / ${esc(nav.find(x=>x[0]===S.page)?.[1])}</span>
        <div class="top-actions"><span class="small muted">${fmtDate(today())}</span>
          <button class="icon-btn" data-act="refresh" aria-label="Refresh workspace">${icon('refresh')}</button>
          <button class="icon-btn" data-act="notifications" aria-label="Notifications">${icon('bell')}${S.data.notifications.some(n=>!n.read)?'<span class="dot"></span>':''}</button>
          <button class="icon-btn mobile-profile" data-act="profile" aria-label="Profile settings">${profile}</button>
        </div>
      </header>
      <div id="page"></div>
    </main>
    <nav class="mobile-dock" aria-label="Quick navigation">
      ${mobileKeys.map(key=>navButton(nav.find(([k])=>k===key),{overview:'Home',projects:'Work',reviews:'Review',payments:'Pay'}[key])).join('')}
      <button data-act="menu" aria-label="More pages${pending?' · '+pending+' unassigned':''}" aria-controls="workspace-menu" aria-expanded="${S.moreOpen}" class="${S.moreOpen||!mobileKeys.includes(S.page)?'active':''}">${icon('more')}<span>More</span>${pending?`<b class="unassigned-count mobile-count">${pending}</b>`:''}</button>
    </nav>
  </div>`;
  renderPage();
}
function head(title,subtitle,button=''){return `<header class="page-head"><div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div>${button}</header>`;}
const addProjectButton=()=>staff()&&has('project.create')?'<button class="btn" data-act="new-project">+ New project</button>':'';
function renderPage(){const el=document.querySelector('#page');if(S.project)return projectPage(el);switch(S.page){case 'overview':return overview(el);case 'unassigned':return unassignedPage(el);case 'projects':case 'reviews':return projectsPage(el);case 'payments':return paymentsPage(el);case 'people':case 'editors':return peoplePage(el);case 'studios':return studiosPage(el);case 'sheets':return sheetsPage(el);case 'activity':return activityPage(el);}}
function overview(el){const all=S.data.projects,active=all.filter(p=>!closed(p)),qc=active.filter(p=>['Ready for QC','QC in Progress','QC Recheck','Changes Required'].includes(p.stage)),waiting=active.filter(p=>['Client Review','Client Revisions'].includes(p.stage));el.innerHTML=head(`Hello, ${S.user.name.split(' ')[0]}.`,'A little clarity for everything in progress.',addProjectButton())+(canAssign()&&unassignedProjects().length?`<button class="unassigned-banner" data-act="nav" data-page="unassigned"><span><strong>${unassignedProjects().length} ${unassignedProjects().length===1?'project needs':'projects need'} an editor</strong><small>Review and assign these projects</small></span><span aria-hidden="true">→</span></button>`:'')+`<section class="stats" aria-label="Project summary">${[['Active projects',active.length,'Currently in progress'],['In review',qc.length,'QC and corrections'],['Overdue projects',active.filter(overdue).length,'Past their deadline'],['Client review',waiting.length,'Feedback and approval']].map(([label,value,desc])=>`<div class="stat"><span class="eyebrow">${label}</span><span class="value">${value}</span><span class="small muted">${desc}</span></div>`).join('')}</section><div class="section-head"><h2>Your projects in motion</h2><button class="small" data-act="nav" data-page="projects">View all projects</button></div>${listControls(sortPicker('Priority'))}${projectTable(sortRows(active,'priority').slice(0,8))}<p class="bottom-note">Only projects available to your account appear here. Updates refresh every minute while this app is open.</p>`;}
function unassignedPage(el){
  const rows=sortRows(unassignedProjects(),'priority');
  el.innerHTML=head('Projects needing an editor.', 'Ongoing projects without an assigned editor, ready to review.')+listControls(sortPicker('Priority'))+
    (rows.length?`<div class="cards unassigned-list">${rows.map(p=>`<article class="card"><span class="eyebrow muted">${esc(p.clientName)}</span><h3><button class="row-link" data-act="project" data-id="${esc(p.id)}">${esc(p.name)}</button></h3><p class="small muted">${esc(p.stage)} · ${p.progress}% complete</p>${p.deliverables?`<p class="pre">${esc(p.deliverables)}</p>`:''}<div class="actions"><button class="btn" data-act="assign-editor" data-id="${esc(p.id)}">Assign editor</button><button class="btn secondary" data-act="project" data-id="${esc(p.id)}">View project</button></div></article>`).join('')}</div>`:'<div class="empty"><h2>All assigned.</h2><p>No ongoing projects need an editor right now.</p></div>');
}
function projectTable(projects){if(!projects.length)return `<div class="empty"><h2>A clear workspace.</h2><p>No projects match this view.</p>${addProjectButton()}</div>`;return `<div class="table-wrap project-list"><table><thead><tr><th>Project / studio</th><th>Stage</th>${S.user.role!=='client'?'<th>Editor</th>':''}<th>Progress</th><th>Deadline</th>${S.user.role==='editor'?'<th>Payment</th>':''}</tr></thead><tbody>${projects.map(p=>`<tr><td data-label="Project"><button class="row-link" data-act="project" data-id="${p.id}"><strong>${esc(p.name)}</strong><span class="muted">${esc(p.clientName)}${p.isTrial?' · Trial':''}</span></button></td><td data-label="Stage">${badge(p.stage)}</td>${S.user.role!=='client'?`<td data-label="Editor">${esc(p.editorName)}</td>`:''}<td data-label="Progress" class="progress-cell">${p.progress}%<progress class="progress" max="100" value="${p.progress}" aria-label="${esc(p.name)} progress"></progress></td><td data-label="Deadline" class="${overdue(p)?'danger-text':''}">${fmtDate(p.internalDeadline||p.clientDeadline)}${overdue(p)?'<span class="muted">Overdue</span>':''}</td>${S.user.role==='editor'?`<td data-label="Payment">${p.editorFinance?`${esc(cash(p.editorFinance.agreed,p.editorFinance.currency))}<span class="muted">Paid ${esc(cash(p.editorFinance.paid,p.editorFinance.currency))}</span>`:'—'}</td>`:''}</tr>`).join('')}</tbody></table></div>`;}
function filteredProjects(){return sortRows(S.data.projects.filter(p=>(S.page!=='reviews'||['Manager Review','Ready for QC','QC in Progress','QC Recheck','Changes Required','Client Review','Client Revisions'].includes(p.stage))&&(!S.stage||S.stage==='ongoing'&&!closed(p)||S.stage==='history'&&closed(p)||p.stage===S.stage)&&(!S.client||p.clientId===S.client)&&`${p.name} ${p.clientName} ${p.editorName||''}`.toLowerCase().includes(S.search.toLowerCase())));}
function projectsPage(el){el.innerHTML=(S.page==='projects'&&admin()&&S.client?'<button class="back" data-act="nav" data-page="studios">← Client studios</button>':'')+head(S.page==='reviews'?'Every review, in view.':'The work, all together.',S.page==='reviews'?'Manager review, QC, corrections, and client feedback.':'Open a project for instructions, links, updates, and conversations.',toolbar(addProjectButton()))+`<div class="filters"><input class="search" data-filter="search" placeholder="Search project, studio or editor" aria-label="Search projects" value="${esc(S.search)}"><select data-filter="stage" aria-label="Filter by stage"><option value="">All stages</option><option value="ongoing" ${S.stage==='ongoing'?'selected':''}>Ongoing</option><option value="history" ${S.stage==='history'?'selected':''}>Closed / history</option>${S.data.stages.map(s=>`<option ${s===S.stage?'selected':''}>${esc(s)}</option>`).join('')}</select>${staff()?`<select data-filter="client" aria-label="Filter by studio"><option value="">All studios</option>${S.data.clients.map(c=>`<option value="${c.id}" ${c.id===S.client?'selected':''}>${esc(c.name)}</option>`).join('')}</select>`:''}${sortPicker()}</div><div id="project-table">${projectTable(filteredProjects())}</div>${S.page==='projects'&&admin()?projectTrash():''}`;}
function projectTrash(){const rows=sortRows(S.data.trashedProjects||[]);return `<section class="trash-section"><div class="section-head"><h2>Project Trash</h2><span class="small">${rows.length} projects</span></div>${rows.length?`<div class="cards">${rows.map(p=>`<article class="card"><h3>${esc(p.name)}</h3><p class="small muted">${esc(p.clientName)} · Moved ${fmtDate(p.trashedAt)}</p><div class="actions"><button class="btn secondary" data-act="restore-project" data-id="${esc(p.id)}" ${p.studioTrashed?'disabled':''}>Restore project</button></div>${p.studioTrashed?'<p class="small muted">Restore the studio first.</p>':''}</article>`).join('')}</div>`:'<p class="small muted">No projects in Trash.</p>'}</section>`;}
async function openProject(id){S.project=await api('/api/projects/'+encodeURIComponent(id));modal.close();renderPage();window.scrollTo({top:0,behavior:'instant'});}
function assignments(role,value){return [{id:'',name:'Unassigned'},...S.data.users.filter(u=>u.role===role&&(u.active!==false||role==='editor'&&u.directoryOnly&&u.directoryStatus==='available')).map(u=>({id:u.id,name:u.name}))];}
function projectForm(p={}){
 formModal(p.id?'Edit project':'New project','project',`${input('name','Project / couple',p.name||'','text',true,'maxlength="500"')}${p.id?`<p class="small muted">Studio: ${esc(p.clientName)}. Studio membership stays fixed after creation.</p><br>`:select('clientId','Client studio',[{id:'',name:'Choose studio'},...S.data.clients],p.clientId||'',true)}${input('deliverables','Deliverables',p.deliverables||'','text',false,'placeholder="1 teaser · 1 highlights · 1 full film" maxlength="1000"')}<div class="two-fields">${select('editorId','Editor',assignments('editor'),p.editorId||'')}${select('qcId','QC reviewer',assignments('qc'),p.qcId||'')}${admin()?select('managerId','Manager',assignments('manager'),p.managerId||''):''}${select('priority','Priority',['Low','Normal','High','Ultra High'],p.priority||'Normal')}${input('internalDeadline','Internal deadline',p.internalDeadline||'','date')}${input('clientDeadline','Client deadline',p.clientDeadline||'','date')}</div>${input('software','Required editing software',p.software||'')}${input('footageLink','Footage folder',p.footageLink||'','url')}${input('referenceLink','Reference / SOP link',p.referenceLink||'','url')}${area('clientBrief','Client-visible instructions',p.clientBrief||'')}${area('internalNotes','Internal instructions',p.internalNotes||'')}<label class="small"><input type="checkbox" name="isTrial" ${p.isTrial?'checked':''}> This is a trial project</label>${p.id&&p.editorId?'<p class="small muted">Changing the editor resets the agreed editor amount. Earlier payouts remain in the admin ledger.</p>':''}`,p.id||'');
}
function stageOptions(p){if(staff())return S.data.stages;if(S.user.role==='editor'){const excluded=['Assigned','Ready for QC','QC in Progress','Changes Required','Client Review'];return [...new Set([p.stage,...(p.stage==='Closed'?[]:S.data.stages.filter(stage=>!excluded.includes(stage)))])];}return [p.stage];}
function projectPage(el){const {project:p,messages,reviews,payments,activity}=S.project;const internal=S.user.role!=='client',editable=staff()&&has('project.edit'),progress=internal&&has('project.progress')&&!['qc'].includes(S.user.role);el.innerHTML=`<button class="back" data-act="back">← All projects</button><header class="page-head detail-head"><div><span class="eyebrow muted">${esc(p.clientName)}${p.isTrial?' / Trial project':''}</span><h1>${esc(p.name)}</h1><p>${esc(p.deliverables||'Deliverables to be confirmed')}</p></div><div class="actions">${badge(p.stage)}${editable?'<button class="btn secondary" data-act="edit-project">Edit details</button>':''}${admin()?'<button class="btn danger" data-act="trash-project">Delete project</button>':''}<button class="btn secondary" data-act="reload-project">Refresh</button></div></header><div class="split"><div><section class="panel"><h3>Project details</h3><dl class="info-grid">${internal?`<div><dt>Editor</dt><dd>${esc(p.editorName)}</dd></div><div><dt>QC reviewer</dt><dd>${esc(p.qcName)}</dd></div><div><dt>Priority</dt><dd>${esc(p.priority)}</dd></div><div><dt>Internal deadline</dt><dd>${fmtDate(p.internalDeadline)}</dd></div>`:''}<div><dt>Client deadline</dt><dd>${fmtDate(p.clientDeadline)}</dd></div><div><dt>Progress</dt><dd>${p.progress}%</dd></div>${p.clientBrief?`<div class="wide"><dt>Project instructions</dt><dd class="pre">${esc(p.clientBrief)}</dd></div>`:''}${internal&&p.internalNotes?`<div class="wide"><dt>Internal instructions</dt><dd class="pre">${esc(p.internalNotes)}</dd></div>`:''}${internal&&p.software?`<div><dt>Required software</dt><dd>${esc(p.software)}</dd></div>`:''}</dl><div class="links">${(internal?[['Footage folder',p.footageLink],['Reference / SOP',p.referenceLink],['Delivery / review',p.deliveryLink]]:[['Review your films',p.deliveryLink]]).filter(x=>x[1]).map(([l,url])=>`<a class="btn secondary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${l} ↗</a>`).join('')}</div></section>${reviewPanel(p)}<section class="panel"><h3>Review history</h3>${reviews.length?reviews.map(r=>`<article class="thread"><header><strong>${esc(r.authorName)}</strong><span class="small">${fmtDate(r.createdAt)}</span></header><span class="pill">${r.audience==='client'?'Client review':'QC round '+r.round} · ${esc(r.action)}</span>${r.timecode?`<p class="small">At ${esc(r.timecode)}</p>`:''}<p class="pre">${esc(r.body||'No additional notes.')}</p>${r.link?`<a href="${esc(r.link)}" target="_blank" rel="noopener noreferrer">Open report ↗</a>`:''}</article>`).join(''):'<p class="small muted">Review notes and correction requests will appear here.</p>'}</section><section class="panel"><h3>Project updates & conversation</h3>${internal?`<p class="small muted">${p.sheetSync==='pending'?'Update waiting to sync to Google Sheets.':p.sheetSync==='conflict'?'The Sheet changed too. Ask an admin to review this sync conflict.':p.sheetSync==='linked'?'Linked to the editor Sheet.':'This project has no confirmed editor Sheet link yet.'}</p><br>`:''}${progress||editable?`<h4>Update stage, progress and link</h4><br><form data-form="progress"><div class="two-fields">${select('stage','Project stage',stageOptions(p),p.stage)}${progress?input('progress','Progress %',p.progress,'number',true,'min="0" max="100" step="1"'):''}</div>${has('project.submit')?input('deliveryLink','Delivery / review link',p.deliveryLink,'url'):''}${has('message.internal')?area('updateNote','Notes / feedback (optional)'):''}${err}<button class="btn">Save update</button></form><hr class="conversation-divider">`:''}${messages.length?messages.map(m=>`<article class="thread"><header><strong>${esc(m.authorName)} <span class="small">· ${m.audience==='internal'?'Team only':'Client conversation'}</span></strong><span class="small">${fmtDate(m.createdAt)}</span></header><p class="pre">${esc(m.body)}</p>${m.link?`<a href="${esc(m.link)}" target="_blank" rel="noopener noreferrer">Open attachment link ↗</a>`:''}</article>`).join(''):'<p class="small muted">Keep instructions and updates with the project.</p><br>'}${messageForm()}</section></div><aside>${p.clientFinance?financePanel('client',p.clientFinance,payments):''}${p.editorFinance?financePanel('editor',p.editorFinance,payments):''}${staff()&&has('finance.write')?'<section class="panel"><h3>Manage amounts</h3><p class="small muted">Set agreed amounts, then record receipts and payouts separately.</p><br><button class="btn secondary" data-act="finance">Edit agreed amounts</button></section>':''}<section class="panel"><h3>Project record</h3><p class="small muted">Last updated ${fmtDate(p.updatedAt)}</p><p class="small muted">Revision ${p.version}${internal?' · QC round '+p.qcRound:''}</p><p class="bottom-note">${internal?'Client delivery links are published when the project moves to Client Review. Team messages and QC notes stay internal.':'Your review requests and messages are shared with Wedditors.'}</p></section>${admin()?`<section class="panel"><h3>Recent activity</h3>${activity.slice(-8).reverse().map(a=>`<div class="thread"><p class="small">${esc(a.action)}</p><span class="small muted">${esc(a.actorName)} · ${fmtDate(a.createdAt)}</span></div>`).join('')}</section>`:''}</aside></div>`;}
function reviewPanel(p){const isClient=S.user.role==='client',qc=['Ready for QC','QC in Progress','QC Recheck'].includes(p.stage);if(isClient&&p.stage!=='Client Review'||!isClient&&(!qc||!has('project.qc')))return '';return `<section class="panel"><h3>${isClient?'Your feedback':'Quality review'}</h3><form data-form="review">${select('action','Action',isClient?[{id:'approve',name:'Approve films'},{id:'changes',name:'Request changes'}]:[{id:'start',name:'Start / continue QC'},{id:'changes',name:'Request corrections'},{id:'approve',name:'Approve for client review'}])}${area('body','Notes / changes')}${!isClient?input('timecode','Timestamp (optional)','','text',false,'placeholder="02:35"'):''}${input('link','Report / notes link (optional)','','url')}${err}<button class="btn">Submit review</button></form></section>`;}
function messageForm(){const audiences=[...(S.user.role!=='client'&&has('message.internal')?[{id:'internal',name:'Team only'}]:[]),...(!['editor','qc'].includes(S.user.role)&&has('message.client')?[{id:'client',name:'Client conversation'}]:[])];if(!audiences.length)return '';return `<form data-form="message">${select('audience','Conversation',audiences)}${area('body','Your message','',true)}${input('link','Attachment link (optional)','','url')}${err}<button class="btn">Send message</button></form>`;}
function financePanel(kind,f,payments){return `<section class="panel"><span class="eyebrow muted">${kind==='client'?'Client billing':'Editor payout'}</span><p class="money">${esc(cash(f.agreed,f.currency))}</p><p class="small muted">Agreed project amount</p>${f.sheetPaid?'<p class="small muted">Marked paid in Google Sheets</p>':''}<div class="money-line"><span>${kind==='client'?'Received':'Paid'}</span><span>${esc(cash(f.paid,f.currency))}</span></div><div class="money-line balance"><span>Balance</span><span>${esc(cash(f.agreed-f.paid,f.currency))}</span></div>${staff()&&has('finance.write')?`<br><button class="btn secondary" data-act="payment" data-kind="${kind}">Record ${kind==='client'?'receipt':'payout'}</button>`:''}<div class="ledger">${payments.filter(x=>x.kind===kind).map(x=>`<div><span>${fmtDate(x.paidOn)}</span><strong>${esc(cash(x.amount,x.currency))}</strong><p>${esc(x.note||'Payment recorded')}${admin()&&kind==='editor'&&x.payeeId!==S.project.project.editorId?' · Previous editor':''}</p></div>`).join('')}</div></section>`;}
function paymentsPage(el){const groups=new Map();for(const p of S.data.projects)for(const kind of ['client','editor']){const f=p[kind+'Finance'];if(!f)continue;const key=kind+f.currency;const g=groups.get(key)||{kind,currency:f.currency,agreed:0,paid:0};g.agreed+=f.agreed;g.paid+=f.paid;groups.set(key,g);}el.innerHTML=head(S.user.role==='editor'?'Your work. Your payouts.':'Keep every payment clear.','Agreed amounts and recorded payments for projects visible to you.')+`<div class="cards">${[...groups.values()].map(g=>`<section class="panel"><span class="eyebrow muted">${g.kind==='client'?'Client billing':'Editor payouts'} / ${g.currency}</span><p class="money">${esc(cash(g.agreed-g.paid,g.currency))}</p><p class="small muted">Outstanding balance</p><div class="money-line"><span>Total agreed</span><span>${esc(cash(g.agreed,g.currency))}</span></div><div class="money-line"><span>${g.kind==='client'?'Received':'Paid'}</span><span>${esc(cash(g.paid,g.currency))}</span></div></section>`).join('')}</div>${listControls(sortPicker())}${projectTable(sortRows(S.data.projects.filter(p=>p.clientFinance||p.editorFinance)))}<p class="bottom-note">Currencies are kept separate. Recording a payment here does not move money or connect to Wise.</p>`;}
function peoplePage(el){
  const editors=S.page==='editors';
  const rows=sortRows(S.data.users.filter(u=>!editors||u.role==='editor').filter(u=>{
    if(!S.editorFilter)return true;
    if(S.editorFilter==='working')return u.role==='editor'&&S.data.projects.some(p=>p.editorId===u.id&&!closed(p));
    if(S.editorFilter==='active')return u.active;
    return u.directoryOnly&&u.directoryStatus==='available';
  }));
  const header=head(editors?'Editors':'The people behind the work.',editors?'Assignments, source tabs and agreed payouts.':'Manage accounts and access for the studio.',
    toolbar('<button class="btn secondary" data-act="import-editors">Import editor names</button>',
      '<button class="btn secondary" data-act="editor-logins">Set up editor logins</button>',editors?'':'<button class="btn" data-act="new-user">+ Create account</button>'));
  const filter=`<select data-editor-filter aria-label="Filter by editor access">${[['','All accounts'],['working','Editors with ongoing work'],['active','Active logins'],['directory','Available without login']].map(([v,label])=>`<option value="${v}" ${v===S.editorFilter?'selected':''}>${label}</option>`).join('')}</select>`;
  el.innerHTML=header+listControls(sortPicker()+filter)+`<div class="table-wrap roster-list"><table><thead><tr><th>Display name / username</th><th>Role</th><th>Access</th><th>${editors?'Agreed payouts':'Studio'}</th><th></th></tr></thead><tbody>${rows.map(u=>{
    const projects=S.data.projects.filter(p=>p.editorId===u.id);
    return `<tr><td data-label="Display name"><strong>${esc(u.name)}</strong>${!u.directoryOnly?`<span class="muted">${esc(u.username)}</span>`:''}${u.role==='editor'&&u.sheetName?`<span class="muted">Sheet name · ${esc(u.sheetName)}</span>`:''}</td>
    <td data-label="Role">${esc(u.role)}</td><td data-label="Access"><span class="pill ${u.active?'done':'warn'}">${u.directoryOnly?'No login · '+esc(u.directoryStatus):u.active?'Active':'Locked'}</span></td>
    <td data-label="${editors?'Agreed payouts':'Studio'}">${editors?`${esc(totals(projects,'editor'))}<span class="muted">${projects.filter(p=>!closed(p)).length} ongoing</span>`:esc(S.data.clients.find(c=>c.id===u.clientId)?.name||'Team')}</td>
    <td data-label="Account"><div class="actions">${u.role==='editor'?`<button class="btn secondary" data-act="payout-details" data-id="${esc(u.id)}">Payment details</button><button class="btn secondary" data-act="editor-display-name" data-id="${esc(u.id)}">Edit display name</button>`:''}<button class="btn secondary" data-act="edit-user" data-id="${esc(u.id)}">Manage</button></div></td></tr>`;
  }).join('')}</tbody></table></div>${rows.length?'':'<div class="empty"><h2>No matching accounts.</h2></div>'}`;
}
function editorDisplayNameForm(u){
  if(!u||u.role!=='editor')return;
  formModal('Edit display name','editor-display-name',
    `${input('displayName','Display name',u.name,'text',true,'maxlength="150"')}${sheetNameField(u)}
    <p class="small muted">This is the name the editor sees in the app.</p>`,u.id);
}
function sheetNameField(u){
  return u.sheetName?input('sheetName','Sheet name · admin only',u.sheetName,'text',false,'readonly disabled'):'';
}
const permissionLabels={'project.create':'Create projects','project.edit':'Edit project details','project.assign':'Assign team members','project.progress':'Update stage and progress','project.submit':'Add delivery / review links','project.qc':'Perform quality review','project.review':'Review client deliveries','message.internal':'Message the team','message.client':'Message the client','finance.client':'View client billing','finance.editor':'View editor payout','finance.write':'Manage payments'};
function permissionChoices(u){
 if(u.role==='admin')return '<p class="small muted">Admins have full access.</p>';
 const shown=u.role==='editor'?['project.progress','project.submit','message.internal','finance.editor']:S.data.permissions;
 return '<h3>Permissions</h3><p class="small muted">Checked permissions are allowed. Project access remains limited to the assigned role.</p><br><div class="check-list">'+shown.map(p=>`<label><input type="checkbox" name="allowedPermission" value="${p}" ${u.permissions.includes(p)?'checked':''}> ${esc(permissionLabels[p]||p)}</label>`).join('')+'</div>';
}
function userForm(u){if(!u)return formModal('Create account','user',`${input('name','Name','','text',true)}${input('username','Username','','text',true,'autocomplete="off" minlength="3" maxlength="100"')}${select('role','Role',S.data.roles,'editor')}${select('clientId','Studio (required for client accounts)',[{id:'',name:'No studio / team account'},...S.data.clients])}${input('password','Temporary password','','password',true,'autocomplete="new-password" minlength="12" maxlength="128"')}<p class="small muted">The person must change this password on first sign-in. Share credentials privately.</p>`);
 formModal('Manage '+u.name,'user-edit',`${u.directoryOnly?'<p class="small muted">Choose a username, select Active and set a temporary password to enable login.</p><br>':''}${u.role==='editor'?input('displayName','Display name',u.name,'text',true,'maxlength="150"')+sheetNameField(u)+input('username','Username',u.username.startsWith('imported.editor.')?suggestedUsername(u):u.username,'text',true,'autocomplete="off" minlength="3" maxlength="100"'):input('name','Name',u.name,'text',true)}${select('active','Account access',[{id:'true',name:'Active'},{id:'false',name:'Locked'}],String(u.active))}${input('password','Reset temporary password (optional)','','password',false,'autocomplete="new-password" minlength="12" maxlength="128"')}${permissionChoices(u)}<p class="small muted">Admins retain full access. Saving access changes signs this account out on all devices.</p>`,u.id);
}
function studiosPage(el){
  const active=sortRows(S.data.clients),trashed=sortRows(S.data.trashedClients||[]);
  el.innerHTML=head('Every studio, its own space.','Manage connected workbooks, projects and studio records.',
    toolbar('<button class="btn" data-act="new-studio">+ Add studio</button>'))+listControls(sortPicker())+
    `<div class="cards">${active.map(c=>{
      const projects=S.data.projects.filter(p=>p.clientId===c.id);
      return `<article class="card"><span class="eyebrow muted">${c.sheetBookId?'Sheets connected':'Client studio'}</span><h3><button class="row-link" data-act="studio-projects" data-id="${esc(c.id)}" aria-label="View projects for ${esc(c.name)}">${esc(c.name)}</button></h3>
        <p class="small muted">${projects.filter(p=>!closed(p)).length} ongoing · ${esc(totals(projects,'client'))} agreed</p><p class="pre">${esc(c.sop||'No studio SOP added yet.')}</p>
        <div class="actions"><button class="btn secondary" data-act="studio-projects" data-id="${esc(c.id)}">View projects</button><button class="btn secondary" data-act="studio-sop" data-id="${esc(c.id)}">Edit internal SOP</button><button class="btn danger" data-act="trash-studio" data-id="${esc(c.id)}">Move to Trash</button></div></article>`;
    }).join('')}</div>${active.length?'':'<div class="empty"><h2>Start with a studio.</h2></div>'}
    <section class="trash-section"><div class="section-head"><h2>Trash</h2><span class="small">${trashed.length} studios</span></div>
      ${trashed.length?`<div class="cards">${trashed.map(c=>`<article class="card"><h3>${esc(c.name)}</h3><p class="small muted">Moved ${fmtDate(c.trashedAt)}</p><div class="actions"><button class="btn secondary" data-act="restore-studio" data-id="${esc(c.id)}">Restore studio</button></div></article>`).join('')}</div>`:'<p class="small muted">No studios in Trash.</p>'}</section>`;
}
function sheetsPage(el){
  el.innerHTML=head('Connected, with control.','Discover client workbooks and editor tabs, then refresh projects and agreed amounts.',toolbar())+
    syncBanner()+`<section class="panel"><h3>What sync reads</h3><p class="pre">Client workbooks ending in “x Wedditors” and editor tabs in Wedding Editors are linked by source identity. Project stage and progress changes queue for the editor Sheet; changed or ambiguous rows are flagged for review. Editor payment checkboxes are read from the Sheet. Existing payment entries are retained.</p></section>
    <div class="section-head"><h2>Earlier import review</h2><span class="small">${S.data.imports.filter(r=>r.decision==='pending').length} pending records</span></div>`+
    listControls(sortPicker())+`<div class="table-wrap"><table><thead><tr><th>Project / studio</th><th>Source editor</th><th>Source status</th><th>Decision</th><th></th></tr></thead><tbody>${sortRows(S.data.imports).map(r=>`<tr><td><strong>${esc(r.name)}</strong><span class="muted">${esc(r.clientName)}</span></td><td>${esc(r.editorName||'Unassigned')}</td><td>${esc(r.sourceStatus)}</td><td>${badge(r.decision)}</td><td>${r.decision==='pending'?`<button class="btn secondary" data-act="import" data-id="${esc(r.id)}">Review</button>`:''}</td></tr>`).join('')}</tbody></table></div>`;
}
async function activityPage(el){el.innerHTML=head('A record of every change.','Account access, project updates, reviews, and payment activity.')+listControls(sortPicker())+'<div class="loading">Loading activity…</div>';try{const {entries}=await api('/api/audit');if(S.page!=='activity')return;el.innerHTML=head('A record of every change.','The latest 500 account, project, review, and payment actions. Times use your device’s time zone.')+listControls(sortPicker())+`<div class="table-wrap"><table><thead><tr><th>Date & time</th><th>Person</th><th>Action</th><th>Detail</th></tr></thead><tbody>${sortRows(entries,'latest',a=>a.actorName).map(a=>`<tr><td>${fmtDateTime(a.createdAt)}</td><td>${esc(a.actorName)}</td><td>${esc(a.action)}</td><td class="pre">${esc(a.detail||'')}</td></tr>`).join('')}</tbody></table></div>`;}catch(e){el.querySelector('.loading').textContent=e.message;}}
async function notifications(){showModal('Your notifications',S.data.notifications.length?S.data.notifications.map(n=>`<button class="notice ${n.read?'':'unread'}" data-act="project" data-id="${n.projectId}"><strong>${esc(n.title)}</strong><small>${fmtDate(n.createdAt)}</small></button>`).join(''):'<p class="muted">You’re all caught up.</p>');await api('/api/notifications/read',{method:'POST',body:{}});S.data.notifications.forEach(n=>n.read=true);}
function navigate(page,client=''){
  S.moreOpen=false;S.editorFilter='';S.page=page;S.project=null;
  S.search='';S.stage='';S.client=client;
  render();
}
document.addEventListener('click',async event=>{const button=event.target.closest('[data-act]');if(!button)return;const action=button.dataset.act,id=button.dataset.id;try{switch(action){case 'close':modal.close();break;case 'menu':toggleMobileMenu(!S.moreOpen);break;case 'nav':navigate(button.dataset.page);break;case 'studio-projects':if(admin()&&S.data.clients.some(c=>c.id===id))navigate('projects',id);break;case 'refresh':await load();if(S.project)await openProject(S.project.project.id);toast('Workspace refreshed.');break;case 'project':await openProject(id);break;case 'reload-project':await openProject(S.project.project.id);break;case 'back':S.project=null;await load();break;case 'new-project':projectForm();break;case 'edit-project':projectForm(S.project.project);break;case 'import-editors':formModal('Import editor names','editor-import',area('names','Editor names (one per line)')+'<p class="small muted">Import names from Wedding Editors. Repeated names are skipped. Closed and on-hold labels are retained. No passwords or login access are created.</p>');break;case 'new-user':userForm();break;case 'edit-user':userForm(S.data.users.find(u=>u.id===id));break;case 'new-studio':formModal('Add client studio','studio',input('name','Studio name','','text',true)+area('sop','Internal studio SOP'));break;case 'studio-sop':{const c=S.data.clients.find(x=>x.id===id);formModal('SOP: '+c.name,'studio-sop',area('sop','Internal studio SOP',c.sop),id);break;}case 'profile':if(S.moreOpen)toggleMobileMenu(false);profileForm();break;case 'payout-details':await payoutDetailsForm(id);break;case 'copy-payout':await navigator.clipboard.writeText(button.dataset.value);toast('Copied.');break;
 case 'assign-editor':{
   const p=S.data.projects.find(x=>x.id===id);if(!canAssign()||!p||p.editorId)throw Error('This project changed. Refresh and try again.');
   const choices=assignments('editor');if(choices.length===1)throw Error('Add an available editor before assigning this project.');
   formModal('Assign editor · '+p.name,'assign-editor',select('editorId','Choose an editor',choices,'',true)+'<p class="small muted">The editor will see this project in the app. This assignment does not update the editor name in Google Sheets.</p>',p.id);break;
 }
 case 'editor-logins':editorLoginsForm();break;
 case 'editor-display-name':editorDisplayNameForm(S.data.users.find(u=>u.id===id));break;
 case 'sync-now':case 'sync-pause':{
   button.disabled=true;
   const enabled=action==='sync-now';
   try{await api('/api/sheets/sync',{method:'POST',body:{enabled}});await load();toast(enabled?'Sync requested. Waiting for Google Sheets.':'Google Sheets sync paused.');}
   finally{button.disabled=false;}break;
 }
 case 'trash-project':{
   const p=S.project?.project;if(!admin()||!p)break;
   formModal('Delete '+p.name,'project-trash',`<p class="small muted">This project will move to Project Trash and be hidden from the team. Its messages and payments stay available if restored. Google Sheets will not be deleted.</p><br>`+input('confirmName','Type the project name to confirm','','text',true,'autocomplete="off" maxlength="500"'),p.id);
   modal.querySelector('button[type="submit"]').textContent='Move to Trash';modal.querySelector('button[type="submit"]').classList.add('danger');break;
 }
 case 'restore-project':await api('/api/projects/'+id+'/trash',{method:'PATCH',body:{trashed:false}});await load();toast('Project restored.');break;
 case 'trash-studio':{
   const studio=S.data.clients.find(c=>c.id===id);
   if(!studio)break;
   formModal('Move '+studio.name+' to Trash','studio-trash',
     `<p class="small muted">The studio and its projects will be hidden until restored. Studio client accounts will be signed out.</p><br>`+
     input('confirmName','Type '+studio.name+' to confirm','','text',true,'autocomplete="off" maxlength="200"'),id);
   modal.querySelector('button[type="submit"]').textContent='Move to Trash';
   modal.querySelector('button[type="submit"]').classList.add('danger');break;
 }
 case 'restore-studio':await api('/api/clients/'+id+'/trash',{method:'PATCH',body:{trashed:false}});await load();toast('Studio restored.');break;
 case 'password':modal.close();formModal('Change your password','password',passwordFields());break;case 'notifications':await notifications();break;case 'logout':await api('/api/logout',{method:'POST',body:{}});S.user=null;S.csrf='';S.data=null;S.project=null;login();break;case 'finance':{const p=S.project.project;formModal('Agreed project amounts','finance',`<div class="two-fields">${input('clientAmount','Client amount',(p.clientFinance?.agreed||0)/100,'number',true,'min="0" step="0.01"')}${select('clientCurrency','Client currency',S.data.currencies,p.clientFinance?.currency||'USD')}${input('editorAmount','Editor amount',(p.editorFinance?.agreed||0)/100,'number',true,'min="0" step="0.01"')}${select('editorCurrency','Editor currency',S.data.currencies,p.editorFinance?.currency||'INR')}</div>`);break;}case 'payment':{const kind=button.dataset.kind;formModal(kind==='client'?'Record client receipt':'Record editor payout','payment',`<input type="hidden" name="kind" value="${kind}"><input type="hidden" name="requestId" value="${crypto.randomUUID()}">${input('amount','Amount ('+S.project.project[kind+'Finance'].currency+')','','number',true,'min="0.01" step="0.01"')}${input('paidOn','Payment date',today(),'date',true)}${input('note','Reference / method / notes','','text',false,'maxlength="1000"')}<p class="small muted">Record payments already made. This does not send money. Ledger entries are retained in the audit history.</p>`);break;}case 'import':{const r=S.data.imports.find(x=>x.id===id);formModal('Import '+r.name,'import',`<p class="small muted">Source: ${esc(r.clientName)} · ${esc(r.sourceStatus)}</p><br>${select('action','Decision',[{id:'import',name:'Import as a new Assigned project'},{id:'ignore',name:'Ignore this record'}])}${select('clientId','Map client studio',[{id:'',name:'Choose studio'},...S.data.clients])}${select('editorId','Assign editor',assignments('editor'))}${select('managerId','Assign manager',assignments('manager'))}${select('qcId','Assign QC reviewer',assignments('qc'))}<p class="small muted">Source status is preserved as a note. Review the project stage, amounts and deadlines after import.</p>`,id);break;}}}catch(error){toast(error.message);}});
function toggleMobileMenu(open){
  S.moreOpen=open;
  document.querySelector('.sidebar')?.classList.toggle('open',open);
  const more=document.querySelector('.mobile-dock [data-act="menu"]');
  more?.setAttribute('aria-expanded',String(open));
  more?.classList.toggle('active',open||!document.querySelector(`.mobile-dock [data-page="${S.page}"]`));
  document.querySelector('.mobile-scrim')?.remove();
  if(open){
    const scrim=document.createElement('button');
    scrim.className='mobile-scrim';scrim.dataset.act='menu';scrim.setAttribute('aria-label','Close navigation');
    document.querySelector('.shell').append(scrim);
    document.querySelector('.sidebar .mobile-menu')?.focus();
  }else more?.focus();
}
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&S.moreOpen&&!modal.open)toggleMobileMenu(false);
});
function photoPayload(file){
  if(!file.size||file.size>1500000||!['image/jpeg','image/png','image/webp'].includes(file.type)){
    return Promise.reject(Error('Choose a JPG, PNG or WebP photo up to 1.5 MB.'));
  }
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve({data:String(reader.result).split(',')[1]});
    reader.onerror=()=>reject(Error('Could not read this profile photo.'));
    reader.readAsDataURL(file);
  });
}
document.addEventListener('input',event=>{if(event.target.dataset.filter==='search'){S.search=event.target.value;document.querySelector('#project-table').innerHTML=projectTable(filteredProjects());}});
document.addEventListener('change',event=>{
  if(event.target.hasAttribute('data-sort')){
    S.sorts[S.page]=event.target.value;
    renderPage();
    document.querySelector('[data-sort]')?.focus();
    return;
  }
  if(event.target.hasAttribute('data-editor-filter')){
    S.editorFilter=event.target.value;renderPage();
    document.querySelector('[data-editor-filter]')?.focus();
    return;
  }
  const key=event.target.dataset.filter;
  if(key&&key!=='search'){
    S[key]=event.target.value;
    document.querySelector('#project-table').innerHTML=projectTable(filteredProjects());
  }
});
document.addEventListener('submit',async event=>{
 const form=event.target.closest('[data-form]');if(!form)return;event.preventDefault();const submit=form.querySelector('[type="submit"]')||form.querySelector('button:not([type="button"])');if(submit?.disabled)return;
 if(submit)submit.disabled=true;const error=form.querySelector('.error');error.textContent='';const fd=new FormData(form),data=Object.fromEntries(fd),kind=form.dataset.form;
 try{
  if(kind==='login'){const result=await api('/api/login',{method:'POST',body:data});S.user=result.user;S.csrf=result.csrf;if(S.user.mustChange)passwordScreen();else await load();return;}
  if(kind==='password'){if(data.newPassword!==data.confirmPassword)throw Error('The new passwords do not match.');const result=await api('/api/password',{method:'POST',body:data});S.user=result.user;modal.close();await load();toast('Password changed.');return;}
  if(kind==='profile'){
    const photo=fd.get('photo');
    delete data.photo;
    delete data.removePhoto;
    if(photo?.size)data.avatar=await photoPayload(photo);
    else if(fd.has('removePhoto'))data.avatar=null;
    const result=await api('/api/profile',{method:'PATCH',body:data});
    S.user=result.user;modal.close();await load();toast('Profile saved.');return;
  }
  if(kind==='payout-details'){const photo=fd.get('qrPhoto');delete data.qrPhoto;delete data.removeQr;if(photo?.size)data.qr=await photoPayload(photo);else if(fd.has('removeQr'))data.qr=null;await api('/api/payout-details',{method:'PATCH',body:data});modal.close();toast('Payment details saved.');return;}
  if(kind==='editor-logins'){
    const editors=fd.getAll('editor').map(id=>({id,username:fd.get('username-'+id)}));
    const result=await api('/api/editor-logins',{method:'POST',body:{
      editors,template:data.template||'',tanmayEditorPassword:data.tanmayEditorPassword||'',
      tanmayQcPassword:fd.has('createTanmayQc')?data.tanmayQcPassword||'':''
    }});
    modal.close();await load();toast(`${result.users.length} temporary logins created.`);return;
  }
  if(kind==='assign-editor'){
    const project=S.data.projects.find(x=>x.id===form.dataset.id);if(!project||project.editorId)throw Error('This project changed. Refresh and try again.');
    await api('/api/projects/'+project.id,{method:'PATCH',body:{version:project.version,editorId:data.editorId}});modal.close();await load();toast('Editor assigned.');return;
  }
  if(kind==='project-trash'){await api('/api/projects/'+form.dataset.id+'/trash',{method:'PATCH',body:{trashed:true,confirmName:data.confirmName}});modal.close();S.project=null;S.page='projects';await load();toast('Project moved to Trash.');return;}
  if(kind==='studio-trash')await api('/api/clients/'+form.dataset.id+'/trash',{method:'PATCH',body:{trashed:true,confirmName:data.confirmName}});
  const p=S.project?.project,id=p?.id;
  if(kind==='studio')await api('/api/clients',{method:'POST',body:data});
  if(kind==='studio-sop')await api('/api/clients/'+form.dataset.id,{method:'PATCH',body:data});
  if(kind==='editor-import'){const names=data.names.split(/\r?\n/).map(n=>n.trim()).filter(Boolean);const result=await api('/api/editor-directory/import',{method:'POST',body:{sourceId:'1uXEkbJdRNYS1HGoJCa5Zzz46IbuDdBrV5EK2XsM6dC8',names}});modal.close();await load();toast(result.created+' editor names imported; '+result.skipped+' already present.');return;}
  if(kind==='user')await api('/api/users',{method:'POST',body:data});

  if(kind==='editor-display-name')await api('/api/users/'+form.dataset.id,{method:'PATCH',body:{displayName:data.displayName}});
  if(kind==='user-edit'){const user=S.data.users.find(u=>u.id===form.dataset.id);data.active=data.active==='true';const shown=user.role==='admin'?[]:user.role==='editor'?['project.progress','project.submit','message.internal','finance.editor']:S.data.permissions;const checked=fd.getAll('allowedPermission');data.grants=[...user.grants.filter(x=>!shown.includes(x)),...checked];data.denied=[...user.denied.filter(x=>!shown.includes(x)),...shown.filter(x=>!checked.includes(x))];delete data.allowedPermission;await api('/api/users/'+form.dataset.id,{method:'PATCH',body:data});}
  if(kind==='project'){data.isTrial=fd.has('isTrial');if(form.dataset.id)data.version=p.version;await api('/api/projects'+(form.dataset.id?'/'+form.dataset.id:''),{method:form.dataset.id?'PATCH':'POST',body:data});}
  if(kind==='progress'){data.version=p.version;if(data.progress!==undefined)data.progress=Number(data.progress);await api('/api/projects/'+id,{method:'PATCH',body:data});}
  if(kind==='message')await api('/api/projects/'+id+'/messages',{method:'POST',body:data});
  if(kind==='review'){data.version=p.version;await api('/api/projects/'+id+'/reviews',{method:'POST',body:data});}
  if(kind==='finance'){data.version=p.version;await api('/api/projects/'+id+'/finance',{method:'PATCH',body:data});}
  if(kind==='payment')await api('/api/projects/'+id+'/payments',{method:'POST',body:data});
  if(kind==='import')await api('/api/imports/'+form.dataset.id,{method:'POST',body:data});
  modal.close();await load();if(id&&S.project)await openProject(id);toast(kind==='message'?'Message sent.':'Saved.');
 }catch(e){error.textContent=e.message;}finally{if(submit)submit.disabled=false;}
});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();}});
setInterval(async()=>{if(!S.user||S.user.mustChange||document.hidden)return;try{if(modal.open||S.project){await api('/api/me');const updated=await api('/api/bootstrap');S.data=updated;refreshUnassignedBadge();const bell=document.querySelector('[data-act="notifications"]');if(bell)bell.innerHTML=icon('bell')+(updated.notifications.some(n=>!n.read)?'<span class="dot"></span>':'');}else await load();}catch{}},60000);
async function start(){try{const result=await api('/api/me');S.user=result.user;S.csrf=result.csrf;if(S.user.mustChange)passwordScreen();else await load();}catch{if(!S.user)login();else root.innerHTML='<div class="empty"><h2>Could not open the workspace.</h2><p>Refresh the page to try again.</p></div>';}if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});}
start();

