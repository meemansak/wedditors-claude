const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let motionDisabled=reduced;

const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('nav');
menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open)});
nav?.addEventListener('click',e=>{if(e.target.closest('a')){menu.setAttribute('aria-expanded','false');nav.classList.remove('open')}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){menu?.setAttribute('aria-expanded','false');nav?.classList.remove('open')}});
let observer;
if('IntersectionObserver'in window){document.body.classList.toggle('motion',!motionDisabled);observer=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('visible',e.isIntersecting)),{threshold:.04});document.querySelectorAll('.reveal').forEach(e=>observer.observe(e));}
const progress=document.querySelector('.scroll-progress');let ticking=false;
function scrollUpdate(){if(document.body.classList.contains('media-viewer-open')){ticking=false;return;}const range=document.documentElement.scrollHeight-innerHeight;progress.style.transform=`scaleX(${range>0?scrollY/range:0})`;const sceneMoving=updateExperience();const cinemaMoving=updateCinema();if(sceneMoving||cinemaMoving)requestAnimationFrame(scrollUpdate);else ticking=false}
function requestScrollFrame(){if(!ticking){requestAnimationFrame(scrollUpdate);ticking=true}}
addEventListener('scroll',requestScrollFrame,{passive:true});requestScrollFrame();
new MutationObserver(()=>{if(!document.body.classList.contains('media-viewer-open'))requestScrollFrame();}).observe(document.body,{attributes:true,attributeFilter:['class']});
const video=document.querySelector('#hero-video'),toggle=document.querySelector('#video-toggle');
if(video){const sync=()=>{toggle.textContent=video.paused?'Play background film':'Pause background film';toggle.setAttribute('aria-pressed',String(!video.paused))};toggle.addEventListener('click',()=>{if(video.paused)video.play().catch(()=>{toggle.textContent='Retry background film'});else video.pause()});video.addEventListener('play',sync);video.addEventListener('pause',sync);document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()});if('IntersectionObserver'in window){new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)video.pause()},{threshold:0}).observe(video)}}
const dialog=document.querySelector('#film-dialog');let lastTrigger;
let filmMediaReady;
const getFilmMedia=()=>filmMediaReady??=fetch('/film-media.json').then(r=>r.json()).catch(()=>({}));
document.addEventListener('click',async e=>{const trigger=e.target.closest('[data-film]');if(!trigger)return;lastTrigger=trigger;const id=trigger.dataset.film;document.querySelector('#film-title').textContent=trigger.dataset.title;const media=(await getFilmMedia())[id];const externalLink=document.querySelector('#youtube-link');externalLink.parentElement.hidden=!!media?.file;if(media?.file){const player=document.createElement('video');player.controls=true;player.playsInline=true;player.preload='metadata';player.src=media.file;if(media.poster)player.poster=media.poster;player.setAttribute('aria-label',trigger.dataset.title);document.querySelector('#film-player').replaceChildren(player);dialog.showModal();document.body.classList.add('media-viewer-open');player.play().catch(()=>{});return;}const frame=document.createElement('iframe');frame.src=`https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;frame.title=trigger.dataset.title;frame.allow='autoplay; encrypted-media; picture-in-picture';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';document.querySelector('#film-player').replaceChildren(frame);document.querySelector('#youtube-link').href=`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;dialog.showModal();document.body.classList.add('media-viewer-open');video?.pause()});
document.querySelector('.close-film')?.addEventListener('click',()=>dialog.close());dialog?.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});dialog?.addEventListener('close',()=>{document.body.classList.remove('media-viewer-open');document.querySelector('#film-player').replaceChildren();lastTrigger?.focus({preventScroll:true})});
document.querySelectorAll('[data-category]').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));let count=0;document.querySelectorAll('[data-film-category]').forEach(card=>{card.hidden=button.dataset.category!=='All films'&&card.dataset.filmCategory!==button.dataset.category;if(!card.hidden){count++;card.classList.add('visible')}});document.querySelector('.film-count').textContent=`${count} films`;scrollUpdate()}));

// One shared scroll clock drives both scenes. DOM reads are cached on resize.
const sceneQuery=matchMedia('(prefers-reduced-motion:no-preference)');
const motionQuery=matchMedia('(prefers-reduced-motion:reduce)');
const craft=document.querySelector('.craft-scene'),reel=document.querySelector('.reel-scene');
const acts=[...document.querySelectorAll('.craft-act')],stepButtons=[...document.querySelectorAll('[data-step]')];
let sceneMetrics=[],currentCraft=0,currentReel=0,activeAct=-1,lastTime=0;
const clamp=n=>Math.max(0,Math.min(1,n));
function measureExperience(){const enabled=sceneQuery.matches&&!motionDisabled;document.body.classList.toggle('scene-motion',enabled);document.documentElement.classList.toggle('motion-disabled',motionDisabled);measureCinema();sceneMetrics=[craft,reel].filter(Boolean).map(el=>({el,top:el.getBoundingClientRect().top+scrollY,range:Math.max(1,el.offsetHeight-el.firstElementChild.offsetHeight),offset:parseFloat(getComputedStyle(el.firstElementChild).top)||0,travel:el===reel?Math.max(0,el.querySelector('.reel-track').scrollWidth-el.querySelector('.reel-window').clientWidth):0}));acts.forEach(a=>{if(!enabled)a.removeAttribute('aria-hidden')});requestScrollFrame()}
function updateExperience(){if(!sceneQuery.matches||motionDisabled||!sceneMetrics.length)return false;const now=performance.now();const dt=lastTime?Math.min(60,now-lastTime):16;lastTime=now;const smoothing=1-Math.exp(-dt/100);let moving=false;
 for(const m of sceneMetrics){const p=clamp((scrollY+m.offset-m.top)/m.range);if(m.el===craft){currentCraft+= (p-currentCraft)*smoothing;if(Math.abs(p-currentCraft)<.0005)currentCraft=p;else moving=true;m.el.style.setProperty('--scene-progress',currentCraft.toFixed(5));const idx=Math.min(3,Math.floor(p*4));if(idx!==activeAct){activeAct=idx;acts.forEach((a,i)=>{a.classList.toggle('active',i===idx);a.setAttribute('aria-hidden',String(i!==idx))});stepButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===idx)));document.querySelector('.craft-index').textContent=String(idx+1).padStart(2,'0');document.querySelector('.stage-state').textContent=['STYLE STUDY','INTAKE & PLANNING','EDITING & REVIEW','FINAL DELIVERY'][idx]}document.querySelector('.craft-percentage').textContent=String(Math.round(currentCraft*100)).padStart(2,'0')+'%';}
 else{currentReel+=(p-currentReel)*smoothing;if(Math.abs(p-currentReel)<.0005)currentReel=p;else moving=true;m.el.style.setProperty('--reel-x',(-currentReel*m.travel).toFixed(2)+'px');m.el.style.setProperty('--reel-progress',currentReel.toFixed(5));}}
 return moving;
}
stepButtons.forEach(button=>button.addEventListener('click',()=>{const m=sceneMetrics.find(m=>m.el===craft);if(m&&sceneQuery.matches)window.scrollTo({top:m.top-88+m.range*(Number(button.dataset.step)/3),behavior:'smooth'})}));
addEventListener('resize',measureExperience,{passive:true});addEventListener('load',measureExperience,{once:true});document.fonts?.ready.then(measureExperience);sceneQuery.addEventListener('change',()=>{activeAct=-1;measureExperience()});motionQuery.addEventListener('change',()=>{motionDisabled=motionQuery.matches;applyMotionPreference()});measureExperience();
const motionToggle=document.querySelector('.motion-toggle');function applyMotionPreference(){document.body.classList.toggle('motion',!motionDisabled);motionToggle?.setAttribute('aria-pressed',String(motionDisabled));if(motionToggle)motionToggle.textContent=motionDisabled?'Restore motion':'Reduce motion';if(motionDisabled)video?.pause();activeAct=-1;measureExperience()}motionToggle?.addEventListener('click',()=>{motionDisabled=!motionDisabled;try{sessionStorage.setItem('wedditors-reduced-motion',String(motionDisabled))}catch{}applyMotionPreference()});applyMotionPreference();
const stage=document.querySelector('.film-stage');if(stage&&matchMedia('(pointer:fine)').matches){stage.addEventListener('pointermove',e=>{if(motionDisabled)return;const r=stage.getBoundingClientRect();stage.style.setProperty('--tilt-x',((.5-(e.clientY-r.top)/r.height)*5).toFixed(2)+'deg');stage.style.setProperty('--tilt-y',(((e.clientX-r.left)/r.width-.5)*6).toFixed(2)+'deg')});stage.addEventListener('pointerleave',()=>{stage.style.setProperty('--tilt-x','0deg');stage.style.setProperty('--tilt-y','0deg')})}
const formatButtons=[...document.querySelectorAll('[data-format]')],formatPanels=[...document.querySelectorAll('[data-format-panel]')];
if(formatButtons.length){document.querySelector('.format-section').classList.add('format-enhanced');function selectFormat(index){formatButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));formatPanels.forEach((p,i)=>{p.hidden=i!==index;p.classList.toggle('selected',i===index)})}selectFormat(1);formatButtons.forEach((button,index)=>button.addEventListener('click',()=>selectFormat(index)))}
const requestedFormat=new URLSearchParams(location.search).get('format');if(requestedFormat&&['Trailer / Teaser Cuts','Highlights','Short Films','Documentary Films'].includes(requestedFormat)){const message=document.querySelector('textarea[name="message"]');if(message&&!message.value)message.value='I’m interested in '+requestedFormat+'.';}
const countElements=[...document.querySelectorAll('[data-count]')];if(countElements.length&&!motionDisabled&&'IntersectionObserver'in window){const countObserver=new IntersectionObserver(entries=>{const visible=entries.filter(e=>e.isIntersecting);if(!visible.length)return;visible.forEach(e=>countObserver.unobserve(e.target));const start=performance.now();function tick(now){const p=clamp((now-start)/1100);visible.forEach(({target})=>target.textContent=Math.round(Number(target.dataset.count)*(1-Math.pow(1-p,3))).toLocaleString('en-US'));if(p<1&&!motionDisabled)requestAnimationFrame(tick);else visible.forEach(({target})=>target.textContent=Number(target.dataset.count).toLocaleString('en-US'))}requestAnimationFrame(tick)},{threshold:.5});countElements.forEach(el=>countObserver.observe(el))}
reel?.addEventListener('focusin',e=>{if(!sceneQuery.matches||motionDisabled)return;const card=e.target.closest('.film-card'),m=sceneMetrics.find(m=>m.el===reel);if(!card||!m||!m.travel)return;const r=card.getBoundingClientRect(),windowRect=reel.querySelector('.reel-window').getBoundingClientRect();if(r.left<windowRect.left-2||r.right>windowRect.right+2){const cards=[...reel.querySelectorAll('.film-card')];const p=clamp(cards.indexOf(card)*(card.offsetWidth+32)/m.travel);currentReel=p;window.scrollTo({top:m.top-m.offset+m.range*p,behavior:'instant'});requestScrollFrame()}});

// Keep testimonial audio focused on the video the visitor chooses.
document.addEventListener('play', event => {
  if (!(event.target instanceof HTMLVideoElement) || !event.target.closest('.video-stories')) return;
  document.querySelectorAll('.video-stories video').forEach(video => { if (video !== event.target) video.pause(); });
}, true);

// A single scroll clock for real photography, light and cards.
var cinemaState;
function measureCinema(){
 if(!cinemaState)return;const s=cinemaState,on=s.query.matches&&!motionDisabled;
 document.body.classList.toggle('cinema-motion',on&&!!s.root);document.body.classList.toggle('refinement-motion',on);
 if(s.root){s.top=s.root.getBoundingClientRect().top+scrollY;s.range=Math.max(1,s.root.offsetHeight-s.stage.offsetHeight);const pt=s.root.querySelector('.world-panels').offsetTop;[s.root.querySelector('#about'),s.root.querySelector('#process')].forEach((a,i)=>{if(a){if(on)a.style.removeProperty('top');else a.style.top=(pt+s.panels[i===0?1:3].offsetTop)+'px'}});if(!on)s.panels.forEach(p=>{p.style.removeProperty('opacity');p.style.removeProperty('transform');p.removeAttribute('aria-hidden')})}
 s.themes=[...document.querySelectorAll('main>section[data-theme],.closing,footer,.contact-layout')].map(el=>({el,top:el.getBoundingClientRect().top+scrollY,height:el.offsetHeight}));
 s.fx=[...document.querySelectorAll('.partner-story,.trust-grid article,.review-card,.faq-deck details,.light-switch-close')].map(el=>({el,top:el.getBoundingClientRect().top+scrollY,height:el.offsetHeight,last:-1}));
 s.workflow=[];const deck=document.querySelector('.workflow-deck');if(deck){let top=deck.getBoundingClientRect().top+scrollY;const gap=parseFloat(getComputedStyle(deck).rowGap)||0;[...deck.children].forEach(el=>{s.workflow.push({el,top});top+=el.offsetHeight+gap})}
 if(s.services){s.services.style.setProperty('--service-count',s.servicePanels.length);s.serviceTop=s.services.getBoundingClientRect().top+scrollY;s.serviceRange=Math.max(1,s.services.offsetHeight-s.services.firstElementChild.offsetHeight);s.serviceMetrics=s.servicePanels.map(el=>({el,top:el.getBoundingClientRect().top+scrollY}));if(!on)s.servicePanels.forEach(el=>{el.style.opacity=1;el.classList.add('active');el.removeAttribute('aria-hidden')})}requestScrollFrame();
}
function updateSurfaceTheme(){const s=cinemaState,probe=scrollY+document.querySelector('header').offsetHeight+2;const active=s.themes.find(t=>t.top<=probe&&t.top+t.height>probe)||s.themes[0];if(!active)return;let bg,ink;if(active.el.dataset.theme==='auto'){const style=getComputedStyle(active.el);bg=style.backgroundColor;ink=style.color}else{const light=active.el.dataset.theme!=='dark';bg=active.el.classList.contains('cinema-journey')?'transparent':light?'rgb(244, 241, 232)':'rgb(19, 35, 25)';ink=light?'rgb(19, 35, 25)':'rgb(244, 241, 232)'}if(bg+ink!==s.headerTheme){s.headerTheme=bg+ink;const h=document.querySelector('header');h.style.setProperty('--header-bg',bg);h.style.setProperty('--header-ink',ink);h.classList.toggle('header-light',Number((bg.match(/[\d.]+/g)||[])[0])>130);h.classList.remove('solid')}}
function updateCinema(){if(!cinemaState)return false;const s=cinemaState,on=s.query.matches&&!motionDisabled;let moving=false;
 if(s.root&&on){const target=clamp((scrollY-s.top)/s.range);s.progress+=(target-s.progress)*.12;if(Math.abs(target-s.progress)<.0005)s.progress=target;else moving=true;const p=s.progress,q=p*5,i=Math.min(4,Math.floor(q)),f=q-i,a=i===0?Math.min(1,(1-f)/.15):i===4?Math.min(1,f/.13):Math.min(1,f/.13,(1-f)/.13);s.panels.forEach((el,n)=>{el.style.opacity=n===i?Math.max(0,a):0;el.style.transform=`translateY(${n===i?(1-a)*22:22}px)`;el.classList.toggle('active',n===i);el.setAttribute('aria-hidden',String(n!==i))});s.root.style.setProperty('--masthead-opacity',clamp(1-p/.15));s.root.querySelector('.world-masthead').style.pointerEvents=p<.15?'auto':'none';s.root.style.setProperty('--masthead-y',-p*350+'px');s.root.querySelectorAll('.scene-photo').forEach((photo,n)=>{const local=q-n;const fade=clamp((local+.32)/.64);const opacity=n===0?1:fade*fade*(3-2*fade);photo.style.opacity=opacity;photo.style.transform='scale('+(1.04+clamp((local+.32)/1.64)*.07)+') translate3d(0,'+(-clamp((local+.32)/1.64)*12)+'px,0)'});s.root.style.setProperty('--light-x',p*140-70+'px');if(matchMedia('(hover:none)').matches)s.root.querySelector('.world-masthead').style.setProperty('--glow-x',(15+p*220)+'%')}
 for(const m of s.fx){const p=motionDisabled?1:clamp((scrollY+innerHeight*.86-m.top)/(Math.min(m.height,innerHeight)*.8));if(Math.abs(p-m.last)<.001)continue;m.last=p;const el=m.el;if(el.classList.contains('partner-story')){el.style.setProperty('--portrait-y',(1-p)*55-10+'px');el.style.setProperty('--portrait-rotate',-3+p*3+'deg');el.querySelectorAll('.note-word').forEach((w,i)=>{const x=motionDisabled?1:clamp((p-i*.15)/.45);w.style.setProperty('--word-opacity',.22+.78*x);w.style.setProperty('--word-y',(1-x)*22+'px')})}else if(el.matches('.trust-grid article')){el.style.setProperty('--trust-y',(1-p)*55+'px');el.style.setProperty('--trust-r',(1-p)*-2+'deg');el.style.setProperty('--trust-opacity',.25+.75*p)}else if(el.classList.contains('review-card')){el.style.setProperty('--review-y',(1-p)*45+'px');el.style.setProperty('--review-opacity',.25+.75*p)}else if(el.matches('.faq-deck details')){el.style.setProperty('--faq-y',(1-p)*30+'px');el.style.setProperty('--faq-opacity',.3+.7*p)}else{el.style.setProperty('--close-light',p);el.style.setProperty('--close-scale',.8+p*.4);el.style.setProperty('--close-y',(1-p)*35+'px')}}
 s.workflow.forEach((m,i)=>{const p=motionDisabled?1:clamp((scrollY+innerHeight*.82-m.top)/(innerHeight*.55));m.el.style.setProperty('--card-y',(1-p)*65+'px');m.el.style.setProperty('--card-rx',(1-p)*-12+'deg');m.el.style.setProperty('--card-rz',(i%2?1:-1)*(1-p)*2+'deg');m.el.style.setProperty('--card-scale',.93+.07*p)});
 if(s.services){const light=motionDisabled?1:clamp((scrollY+innerHeight*.68-s.serviceTop)/(innerHeight*.78)),mix=(a,b)=>Math.round(a+(b-a)*light);s.services.style.backgroundColor=`rgb(${mix(244,19)},${mix(241,35)},${mix(232,25)})`;s.services.style.color=light>.55?'rgb(244,241,232)':'rgb(19,35,25)';
  if(on){const target=clamp((scrollY-s.serviceTop)/s.serviceRange);s.serviceProgress+=(target-s.serviceProgress)*.13;if(Math.abs(target-s.serviceProgress)<.0005)s.serviceProgress=target;else moving=true;const q=s.serviceProgress*s.servicePanels.length,i=Math.min(s.servicePanels.length-1,Math.floor(q)),f=q-i,a=i===0?Math.min(1,(1-f)/.3):i===s.servicePanels.length-1?Math.min(1,f/.3):Math.min(1,f/.3,(1-f)/.3);s.servicePanels.forEach((el,n)=>{el.style.opacity=n===i?Math.max(0,a):0;el.classList.toggle('active',n===i);el.setAttribute('aria-hidden',String(n!==i));if(n===i){el.style.setProperty('--sweep',150-f*320+'%');el.style.setProperty('--shine',Math.sin(clamp(f)*Math.PI)*.8);const x=clamp((f-.08)/.45);el.style.setProperty('--image-inset',(1-x)*18+'%');el.style.setProperty('--image-y',(1-x)*(innerWidth<=1000?14:45)+'px');el.style.setProperty('--image-scale',.94+x*.06)}})}else{s.serviceMetrics.forEach(m=>{const p=motionDisabled?1:clamp((scrollY+innerHeight*.8-m.top)/(innerHeight*.8));m.el.style.setProperty('--sweep',150-p*320+'%');m.el.style.setProperty('--image-y',(1-p)*20+'px');m.el.style.setProperty('--image-scale',.97+p*.03)})}}
 updateSurfaceTheme();return moving;
}
const cinemaRoot=document.querySelector('.cinema-journey');
cinemaState={root:cinemaRoot,stage:cinemaRoot?.querySelector('.world-sticky'),panels:[...document.querySelectorAll('.world-panel')],photoA:document.querySelector('.stage-photo-a'),photoB:document.querySelector('.stage-photo-b'),query:matchMedia('(prefers-reduced-motion:no-preference)'),progress:0,serviceProgress:0,pointer:{x:0,y:0},imageIndex:-1,themes:[],fx:[],workflow:[],services:document.querySelector('.service-lightstage'),servicePanels:[...document.querySelectorAll('.service-scene')],serviceMetrics:[],headerTheme:''};
cinemaState.query.addEventListener('change',()=>measureExperience());cinemaRoot?.addEventListener('pointermove',e=>{if(motionDisabled)return;cinemaState.pointer={x:(e.clientX/innerWidth-.5)*2,y:(.5-e.clientY/innerHeight)*2};requestScrollFrame()},{passive:true});
document.querySelectorAll('.format-tile').forEach(tile=>tile.addEventListener('pointermove',e=>{const r=tile.getBoundingClientRect();tile.style.setProperty('--hover-x',(e.clientX-r.left)/r.width*100+'%');tile.style.setProperty('--hover-y',(e.clientY-r.top)/r.height*100+'%')},{passive:true}));
const marquee=document.querySelector('.logo-marquee');if(marquee&&'IntersectionObserver'in window)new IntersectionObserver(entries=>{marquee.querySelector('.logo-track').style.animationPlayState=entries[0].isIntersecting?'running':'paused'}).observe(marquee);
measureExperience();



// Pointer-led light with a short soft trail. The frame clock sleeps when settled/hidden.
(() => {
 const text=document.querySelector('.world-masthead');if(!text)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const points=Array.from({length:4},()=>({x:0,y:0}));
 let target={x:0,y:0},inside=false,visible=true,blocked=false,initialized=false,frame=0,last=0,opacity=0;
 const enabled=()=>!reduced.matches&&!document.hidden&&visible&&!blocked;
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;}
 function clear(){inside=false;opacity=0;stop();text.style.setProperty('--light-opacity','0');}
 function tick(time){
  frame=0;if(!enabled()){clear();return;}
  const dt=Math.min(48,last?time-last:16.67);last=time;
  opacity+=(Number(inside)-opacity)*(1-Math.exp(-dt/(inside?95:230)));
  let distance=0;
  points.forEach((p,i)=>{const aim=i?points[i-1]:target,blend=1-Math.exp(-dt/(i?100+i*32:48));p.x+=(aim.x-p.x)*blend;p.y+=(aim.y-p.y)*blend;distance+=Math.abs(aim.x-p.x)+Math.abs(aim.y-p.y);text.style.setProperty('--light-x'+i,p.x.toFixed(1)+'px');text.style.setProperty('--light-y'+i,p.y.toFixed(1)+'px');});
  if(!inside&&opacity<.008)opacity=0;
  text.style.setProperty('--light-opacity',opacity.toFixed(3));
  if((inside&&distance>.3)||Math.abs(Number(inside)-opacity)>.008)frame=requestAnimationFrame(tick);else last=0;
 }
 function wake(){if(enabled()&&!frame)frame=requestAnimationFrame(tick);}
 function move(e){if(!enabled())return;const r=text.getBoundingClientRect();target={x:e.clientX-r.left,y:e.clientY-r.top};if(!initialized){points.forEach(p=>Object.assign(p,target));initialized=true;}inside=true;wake();}
 text.addEventListener('pointermove',move,{passive:true});text.addEventListener('pointerdown',move,{passive:true});
 text.addEventListener('pointerleave',()=>{inside=false;wake();},{passive:true});
 text.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'){inside=false;wake();}},{passive:true});
 text.addEventListener('pointercancel',()=>{inside=false;wake();},{passive:true});
 if('IntersectionObserver'in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!visible)clear();},{threshold:0}).observe(text);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 new MutationObserver(()=>{blocked=document.body.classList.contains('media-viewer-open');if(blocked)clear();}).observe(document.body,{attributes:true,attributeFilter:['class']});
 addEventListener('blur',clear);addEventListener('resize',()=>{initialized=false;clear();},{passive:true});reduced.addEventListener('change',clear);
})();

(() => {
 const orbit=document.querySelector('.testimonial-orbit');
 if(!orbit)return;
 const cards=[...orbit.querySelectorAll('.orbit-card')],pin=orbit.querySelector('.testimonial-pin');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let current=0,target=0,active=-1,frame=0,top=0,range=1,lastFocus=null;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function measure(){top=orbit.getBoundingClientRect().top+scrollY;range=Math.max(1,orbit.offsetHeight-pin.offsetHeight);schedule();}
 function draw(){frame=0;target=clamp((scrollY-top)/range,0,1)*(cards.length-1);current=reduce.matches?target:current+(target-current)*.13;
  if(Math.abs(target-current)<.001)current=target;
  const selected=Math.round(current),spacing=innerWidth<600?innerWidth*.66:Math.min(310,innerWidth*.25);
  cards.forEach((card,i)=>{const d=i-current,a=Math.abs(d);card.style.transform=`translate3d(${d*spacing}px,${Math.min(a,2)*20}px,${-a*160}px) rotateY(${-d*26}deg) rotateZ(${d*2}deg) scale(${1-Math.min(a*.07,.2)})`;card.style.opacity=String(clamp(1-Math.max(0,a-1.2)*.6,.05,1));card.style.zIndex=String(100-Math.round(a*10));card.classList.toggle('is-current',i===selected);card.querySelector('button').tabIndex=i===selected?0:-1;});
  if(active!==selected){active=selected;orbit.querySelector('.orbit-status').textContent='Story '+(selected+1)+' of '+cards.length;orbit.querySelectorAll('[data-orbit-direction]').forEach(b=>{b.disabled=Number(b.dataset.orbitDirection)<0?selected===0:selected===cards.length-1;});}
  if(current!==target)frame=requestAnimationFrame(draw);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(draw);}
 function select(index){scrollTo({top:top+range*clamp(index,0,cards.length-1)/Math.max(1,cards.length-1),behavior:reduce.matches?'instant':'smooth'});}
 orbit.querySelectorAll('[data-orbit-direction]').forEach(b=>b.addEventListener('click',()=>select(active+Number(b.dataset.orbitDirection))));
 orbit.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();select(active+(e.key==='ArrowRight'?1:-1));}});
 // Horizontal touch swipes select a card; vertical movement remains native page scrolling.
 let touchStart=null,suppressTapUntil=0;
 const orbitStage=orbit.querySelector('.orbit-stage');
 orbitStage.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')touchStart={x:e.clientX,y:e.clientY};},{passive:true});
 orbitStage.addEventListener('pointerup',e=>{if(!touchStart)return;const dx=e.clientX-touchStart.x,dy=e.clientY-touchStart.y;touchStart=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3){suppressTapUntil=performance.now()+400;select(active+(dx<0?1:-1));}},{passive:true});
 orbitStage.addEventListener('pointercancel',()=>{touchStart=null;},{passive:true});
 orbitStage.addEventListener('click',e=>{if(performance.now()<suppressTapUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',measure);reduce.addEventListener('change',measure);addEventListener('load',measure);measure();
 const viewer=document.querySelector('.testimonial-viewer'),clip=viewer.querySelector('video'),toggle=viewer.querySelector('.testimonial-toggle'),error=viewer.querySelector('.testimonial-error');
 function sync(){toggle.setAttribute('aria-label',clip.paused?'Play testimonial':'Pause testimonial');toggle.querySelector('span').textContent=clip.paused?'▶':'Ⅱ';viewer.classList.toggle('is-paused',clip.paused);}
 function playPause(){if(clip.paused)clip.play().catch(()=>{sync();error.hidden=false;error.textContent='Playback could not start. Tap play to try again.';});else clip.pause();}
 toggle.addEventListener('click',playPause);clip.addEventListener('click',playPause);clip.addEventListener('play',()=>{error.hidden=true;sync();});clip.addEventListener('pause',sync);clip.addEventListener('ended',sync);clip.addEventListener('error',()=>{error.hidden=false;error.textContent='This clip could not load. Please close it and try again.';});
 document.querySelectorAll('[data-testimonial]').forEach(button=>button.addEventListener('click',()=>{lastFocus=button;clip.src=button.dataset.video;clip.poster=button.dataset.poster;clip.setAttribute('aria-label',button.dataset.name);viewer.setAttribute('aria-label',button.dataset.name+' testimonial');error.hidden=true;viewer.showModal();document.body.classList.add('media-viewer-open');clip.play().catch(sync);sync();}));
 function cleanup(){clip.pause();clip.removeAttribute('src');clip.load();document.body.classList.remove('media-viewer-open');lastFocus?.focus({preventScroll:true});}
 viewer.addEventListener('close',cleanup);viewer.querySelector('[data-close-testimonial]').addEventListener('click',()=>viewer.close());viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close();});
})();
(() => {
 const collections=document.querySelector('.collection-viewer');if(!collections)return;
 let lastFocus=null,lastFilm=null;
 const player=collections.querySelector('.collection-player'),screen=collections.querySelector('.collection-screen'),title=collections.querySelector('h2'),external=collections.querySelector('.collection-external'),grids=[...collections.querySelectorAll('[data-collection-grid]')];
 function stopPlayer(){player.querySelectorAll('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load();});player.replaceChildren();screen.hidden=true;}
 function showCollection(id,name){stopPlayer();title.textContent=name;grids.forEach(grid=>grid.hidden=grid.dataset.collectionGrid!==id);external.href=`https://www.youtube.com/playlist?list=${encodeURIComponent(id)}`;collections.querySelectorAll('[data-playlist-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.playlistTab===id)));collections.scrollTop=0;}
 document.querySelectorAll('[data-playlist]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();lastFocus=a;showCollection(a.dataset.playlist,a.dataset.collectionTitle);collections.showModal();document.body.classList.add('media-viewer-open');}));
 collections.querySelectorAll('[data-playlist-tab]').forEach(b=>b.addEventListener('click',()=>showCollection(b.dataset.playlistTab,b.textContent)));
 collections.querySelectorAll('[data-collection-video]').forEach(button=>button.addEventListener('click',()=>{stopPlayer();lastFilm=button;const iframe=document.createElement('iframe');iframe.src=`https://www.youtube.com/embed/${encodeURIComponent(button.dataset.collectionVideo)}?autoplay=0&rel=0&playsinline=1`;iframe.title=button.dataset.videoTitle;iframe.allow='encrypted-media; picture-in-picture; fullscreen';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';player.replaceChildren(iframe);screen.hidden=false;screen.scrollIntoView({block:'nearest',behavior:'instant'});iframe.focus({preventScroll:true});}));
 collections.querySelector('.collection-back').addEventListener('click',()=>{stopPlayer();lastFilm?.focus({preventScroll:true});});
 function close(){stopPlayer();collections.close();}
 collections.querySelector('[data-close-collection]').addEventListener('click',close);collections.addEventListener('cancel',stopPlayer);collections.addEventListener('click',e=>{if(e.target===collections){const r=collections.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});collections.addEventListener('close',()=>{stopPlayer();document.body.classList.remove('media-viewer-open');lastFocus?.focus({preventScroll:true});});
})();

(() => {
 const clips=[...document.querySelectorAll('.reel-gallery video')];if(!clips.length)return;
 clips.forEach(clip=>clip.addEventListener('play',()=>clips.forEach(other=>{if(other!==clip)other.pause();})));
 if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{if(!isIntersecting)target.pause();}));clips.forEach(clip=>observer.observe(clip));}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clips.forEach(clip=>clip.pause());});
})();

(() => {
 const form=document.querySelector('#enquiry-form');
 if(!form)return;
 const select=form.querySelector('select[name="package"]');if(!select)return;
 const requested=new URLSearchParams(location.search).get('package');
 if(!requested||![...select.options].some(option=>option.value===requested))return;
 select.value=requested;
 // Keep the chosen partnership when a successful enquiry resets the form.
 [...select.options].forEach(option=>{option.defaultSelected=option.value===requested;});
})();

(() => {
 const form=document.querySelector('#enquiry-form');if(!form)return;
 const status=document.querySelector('#form-status'),button=form.querySelector('[type=submit]');
 let session,busy=false,requestId,lastPayload;
 const getSession=()=>fetch('/api/form-session',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)}).then(async r=>{if(!r.ok)throw Error();return(await r.json()).token;});
 session=getSession().catch(()=>null);
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;if(!form.reportValidity())return;
  const fields=new FormData(form),data={};
  for(const name of ['firstName','lastName','company','website','email','phone','portfolio','weddings','availability','edits','location','photo','message','package','companyFax'])data[name]=String(fields.get(name)||'').trim();
  for(const name of ['services','platform'])data[name]=fields.getAll(name).map(String);
  const serialized=JSON.stringify(data);if(lastPayload!==serialized){requestId=crypto.randomUUID();lastPayload=serialized;}
  const controls=[...form.elements].map(element=>({element,disabled:element.disabled}));
  busy=true;controls.forEach(({element})=>element.disabled=true);form.setAttribute('aria-busy','true');button.textContent='Sending…';status.textContent='';status.dataset.state='pending';status.setAttribute('aria-live','polite');
  try{
   let token=await session;if(!token)token=await getSession();
   let response=await fetch('/api/enquiries',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Form-Token':token},body:JSON.stringify({...data,requestId}),signal:AbortSignal.timeout(20000)});
   if(response.status===403){session=getSession();token=await session;response=await fetch('/api/enquiries',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Form-Token':token},body:JSON.stringify({...data,requestId}),signal:AbortSignal.timeout(20000)});}
   const result=await response.json().catch(()=>null);if(!response.ok||result?.ok!==true)throw Error(result?.message||'We couldn’t save your enquiry. Please try again.');
   status.dataset.state='success';status.textContent='Thank you. Your enquiry has been received. We’ll be in touch soon.';form.reset();requestId=null;lastPayload=null;
  }catch(error){status.dataset.state='error';status.setAttribute('aria-live','assertive');status.textContent=['TimeoutError','AbortError'].includes(error.name)?'The connection timed out. Please try again; your details are still here.':error.message&&error.message!=='Failed to fetch'?error.message:'We couldn’t connect. Please try again or email contact@wedditors.com.';}
  finally{busy=false;controls.forEach(({element,disabled})=>element.disabled=disabled);form.setAttribute('aria-busy','false');button.textContent='Send enquiry';}
 });
})();

// Scroll reveals provide touch equivalents for pointer-only film cards.
(() => {
 const cards=[...document.querySelectorAll('.collection-card')];
 if(!cards.length||!('IntersectionObserver' in window))return;
 const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>target.classList.toggle('in-view',isIntersecting)),{threshold:.35});
 cards.forEach(card=>observer.observe(card));
})();

(() => {
 const root=document.querySelector('[data-grade-comparison]');if(!root)return;
 const panels=[...root.querySelectorAll('[data-grade-panel]')],button=root.querySelector('.grade-playback'),feedback=root.querySelector('.grade-feedback'),canvas=root.querySelector('.grade-canvas'),modes=[...root.querySelectorAll('[data-grade-mode]')];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let active=panels[0],visible=false,wantsPlay=!reduce.matches,userChoice=false,generation=0,frameId=null,frameVideo=null,pendingPosition=null,transitionId=0,animations=[];
 const videos=panel=>[panel.querySelector('[data-grade-before]'),panel.querySelector('[data-grade-after]')];
 let modalOpen=document.body.classList.contains('media-viewer-open');
 panels.forEach(panel=>{
  videos(panel).forEach(video=>{video.muted=true;video.addEventListener('error',()=>{if(panel!==active)return;wantsPlay=false;pause();feedback.hidden=false;feedback.textContent='The comparison could not load. Please try playing it again.';});});
 });
 function stopClock(){if(frameVideo&&frameId!==null)frameVideo.cancelVideoFrameCallback?.(frameId);frameId=null;frameVideo=null;}
 function sync(){
  const [before,after]=videos(active);
  if(before.readyState>=2&&after.readyState>=2&&!before.seeking&&Math.abs(before.currentTime-after.currentTime)>.075)before.currentTime=after.currentTime;
 }
 function ready(video){
  if(video.readyState>=3)return Promise.resolve();
  return new Promise((resolve,reject)=>{
   const cleanup=()=>{clearTimeout(timer);video.removeEventListener('canplay',loaded);video.removeEventListener('error',failed);};
   const loaded=()=>{cleanup();resolve();},failed=()=>{cleanup();reject(Error('Comparison media unavailable'));};
   const timer=setTimeout(failed,20000);
   video.addEventListener('canplay',loaded,{once:true});video.addEventListener('error',failed,{once:true});
   video.preload='auto';if(video.networkState!==HTMLMediaElement.NETWORK_LOADING)video.load();
  });
 }
 function clock(){
  const after=videos(active)[1];if(!after.requestVideoFrameCallback)return;
  frameVideo=after;frameId=after.requestVideoFrameCallback(()=>{frameId=null;sync();if(!after.paused&&visible)clock();});
 }
 function label(){const playing=videos(active).every(v=>!v.paused),running=playing||root.classList.contains('is-loading');button.textContent=running?'Pause':'Play comparison';button.setAttribute('aria-label',running?'Pause comparison':'Play comparison');root.classList.toggle('is-playing',playing);}
 function pause(){generation++;stopClock();root.classList.remove('is-loading');feedback.hidden=true;panels.forEach(panel=>videos(panel).forEach(v=>v.pause()));label();}
 async function play(prepareOnly=false){
  if(!visible||document.hidden||modalOpen||(!wantsPlay&&!prepareOnly))return;
  const token=++generation,[before,after]=videos(active);feedback.hidden=true;[before,after].forEach(video=>{if(video.error)video.load();});
  // Synchronize again once both players have enough data to start.
  try{
   if([before,after].some(v=>v.readyState<3)){root.classList.add('is-loading');feedback.hidden=false;feedback.textContent='Loading comparison…';label();}
   await Promise.all([ready(before),ready(after)]);
   if(token!==generation||!visible||document.hidden||modalOpen)return;
   if(pendingPosition!==null){const duration=Math.min(before.duration,after.duration);const time=Number.isFinite(duration)&&duration>0?pendingPosition%duration:pendingPosition;before.currentTime=time;after.currentTime=time;pendingPosition=null;}
   root.classList.remove('is-loading');feedback.hidden=true;sync();
   if(!wantsPlay){label();return;}
   await Promise.all([before.play(),after.play()]);if(token!==generation||!visible||document.hidden||modalOpen||!wantsPlay){if(token===generation)pause();return;}sync();stopClock();clock();label();
  }
  catch(error){if(token!==generation)return;pause();if(error.name!=='NotAllowedError'&&error.name!=='AbortError'){feedback.hidden=false;feedback.textContent='Playback could not start. Tap play to try again.';}}
 }
 button.addEventListener('click',()=>{userChoice=true;wantsPlay=!(root.classList.contains('is-loading')||videos(active).every(v=>!v.paused));if(wantsPlay){visible=true;play();}else pause();});
 panels.forEach(panel=>{
  const [before,after]=videos(panel);
  after.addEventListener('timeupdate',()=>{if(panel===active)sync();});
  after.addEventListener('waiting',()=>{if(panel===active&&root.classList.contains('is-playing')){before.pause();label();}});
  before.addEventListener('waiting',()=>{if(panel===active&&root.classList.contains('is-playing')){after.pause();label();}});
  before.addEventListener('playing',()=>{if(panel===active&&visible&&wantsPlay&&!document.hidden&&!modalOpen)after.play().catch(()=>{});});
  after.addEventListener('playing',()=>{if(panel===active&&visible&&wantsPlay&&!document.hidden&&!modalOpen){before.play().then(()=>{sync();label();if(frameId===null)clock();}).catch(()=>{});}});
 });
 function updateModes(){modes.forEach((mode,i)=>{const selected=mode.dataset.gradeMode===active.dataset.gradePanel;mode.setAttribute('aria-pressed',String(selected));if(selected)root.querySelector('.grade-modes')?.style.setProperty('--mode-index',i);});}
 function cancelTransition(){animations.forEach(animation=>animation.cancel());animations=[];}
 async function switchMode(mode){
  const next=panels.find(panel=>panel.dataset.gradePanel===mode.dataset.gradeMode);if(!next)return;
  const ticket=++transitionId,height=canvas.getBoundingClientRect().height;
  cancelTransition();pause();
  if(next===active){canvas.style.height='';play(true);return;}
  const position=pendingPosition??videos(active)[1].currentTime;
  const animate=!reduce.matches&&typeof active.animate==='function';
  if(animate){
   canvas.style.height=height+'px';
   const outgoing=active.animate([{opacity:1,transform:'none',filter:'blur(0px)'},{opacity:0,transform:'translateY(-10px) scale(.98)',filter:'blur(3px)'}],{duration:180,easing:'ease-out',fill:'forwards'});
   animations.push(outgoing);await outgoing.finished.catch(()=>{});
   if(ticket!==transitionId)return;
  }
  active.hidden=true;active=next;active.hidden=false;pendingPosition=position;updateModes();label();play(true);
  if(animate){
   const target=active.getBoundingClientRect().height+2,easing='cubic-bezier(.22,1,.36,1)';
   animations.push(canvas.animate([{height:height+'px'},{height:target+'px'}],{duration:680,easing,fill:'forwards'}));
   animations.push(active.animate([{opacity:0,transform:'translateY(20px) scale(.96) rotateX(3deg)',filter:'blur(3px)'},{opacity:1,transform:'none',filter:'blur(0px)'}],{duration:600,easing,fill:'forwards'}));
   active.querySelectorAll('.grade-view').forEach((view,i)=>animations.push(view.animate([{transform:`translateX(${i?-14:14}px)`,opacity:.4},{transform:'none',opacity:1}],{duration:620,delay:70,easing,fill:'both'})));
   await Promise.all(animations.map(animation=>animation.finished.catch(()=>{})));
   if(ticket!==transitionId)return;
   cancelTransition();
  }
  canvas.style.height='';
  const rect=root.getBoundingClientRect();if(rect.top<85||rect.bottom>innerHeight-20)root.scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
 }
 modes.forEach(mode=>mode.addEventListener('click',()=>switchMode(mode)));
 // Set the initial layout before it enters the viewport; later resizes respect the user's choice.
 if(matchMedia('(max-width:700px)').matches){const vertical=panels.find(panel=>panel.dataset.gradePanel==='vertical');if(vertical){active.hidden=true;active=vertical;active.hidden=false;}}
 updateModes();
 addEventListener('resize',()=>{transitionId++;cancelTransition();canvas.style.height='';});
 if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)play(pendingPosition!==null);else pause();},{threshold:.2}).observe(root);
 // Without IntersectionObserver keep this as an explicit click-to-play comparison.
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else play();});
 new MutationObserver(()=>{const open=document.body.classList.contains('media-viewer-open');if(open===modalOpen)return;modalOpen=open;if(open)pause();else play();}).observe(document.body,{attributes:true,attributeFilter:['class']});
 reduce.addEventListener('change',()=>{if(!userChoice){wantsPlay=!reduce.matches;if(wantsPlay)play();else pause();}});
 label();
})();

// One connected, tapered liquid ribbon with spring inertia and restrained iridescent edges.
(() => {
 const pointer=matchMedia('(hover:hover) and (pointer:fine)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const ns='http://www.w3.org/2000/svg',count=26;
 let root,svg,body,rim,inner,sheen,edge,stops=[],edgeStops=[],points=[],target={x:0,y:0},frame=0,last=0,lastMove=-Infinity,opacity=0,initialized=false,speed=0;
 const enabled=()=>pointer.matches&&!reduce.matches&&!document.hidden&&!document.body.classList.contains('media-viewer-open')&&!document.body.classList.contains('motion-disabled');
 function element(name,attributes={}){const e=document.createElementNS(ns,name);for(const[k,v]of Object.entries(attributes))e.setAttribute(k,v);return e;}
 function clear(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;lastMove=-Infinity;opacity=0;speed=0;initialized=false;if(root){root.hidden=true;[body,rim,inner].forEach(p=>p.setAttribute('d',''));}}
 function create(){
  root=document.createElement('div');root.className='cursor-flow';root.setAttribute('aria-hidden','true');root.hidden=true;
  svg=element('svg',{class:'cursor-liquid',focusable:'false'});const defs=element('defs');
  sheen=element('linearGradient',{id:'cursor-liquid-sheen',gradientUnits:'userSpaceOnUse'});edge=element('linearGradient',{id:'cursor-liquid-edge',gradientUnits:'userSpaceOnUse'});
  ['0%','30%','60%','100%'].forEach(offset=>{const a=element('stop',{offset}),b=element('stop',{offset});stops.push(a);edgeStops.push(b);sheen.append(a);edge.append(b);});defs.append(sheen,edge);
  body=element('path',{class:'cursor-liquid-body'});rim=element('path',{class:'cursor-liquid-rim'});inner=element('path',{class:'cursor-liquid-inner'});svg.append(defs,body,rim,inner);root.append(svg);document.body.append(root);
 }
 function surface(value){if(root.dataset.surface===value)return;root.dataset.surface=value;const light=value==='light';
  const colours=light?['#8a948a','#76a6a0','#b2a3ba','#c7ba95']:['#f1ead7','#9fe4dc','#b7bce3','#f0d3a5'];
  stops.forEach((s,i)=>{s.setAttribute('stop-color',colours[i]);s.setAttribute('stop-opacity',String(light?[.04,.12,.055,0][i]:[.04,.19,.08,0][i]));});
  edgeStops.forEach((s,i)=>{s.setAttribute('stop-color',colours[i]);s.setAttribute('stop-opacity',String(light?[.03,.34,.14,0][i]:[.12,.75,.34,0][i]));});
 }
 const round=n=>n.toFixed(2);
 function curve(list){if(list.length<2)return'';let d=`M${round(list[0].x)},${round(list[0].y)}`;for(let i=1;i<list.length-1;i++){const p=list[i],next=list[i+1];d+=` Q${round(p.x)},${round(p.y)} ${round((p.x+next.x)/2)},${round((p.y+next.y)/2)}`;}const end=list.at(-1);return d+` L${round(end.x)},${round(end.y)}`;}
 function tick(time){
  frame=0;if(!enabled()){clear();return;}
  const dt=Math.min(32,last?time-last:16.67),step=dt/16.67;last=time;
  const active=time-lastMove<85;opacity+=(Number(active)-opacity)*(1-Math.exp(-dt/(active?65:330)));
  if(!active&&opacity<.006){clear();return;}
  let movement=0;
  points.forEach((p,i)=>{const aim=i?points[i-1]:target,force=i?.24:.38,damping=Math.pow(i?.59:.55,step);p.vx=(p.vx+(aim.x-p.x)*force*step)*damping;p.vy=(p.vy+(aim.y-p.y)*force*step)*damping;p.x+=p.vx*step;p.y+=p.vy*step;if(!i)movement=Math.hypot(p.vx,p.vy);});
  speed+=(Math.min(movement,32)-speed)*.22;
  const left=[],right=[],centre=[];let length=0;
  for(let i=0;i<count;i++){
   const p=points[i],prev=points[Math.max(0,i-1)],next=points[Math.min(count-1,i+1)],dx=next.x-prev.x,dy=next.y-prev.y,mag=Math.hypot(dx,dy)||1,t=i/(count-1);
   if(i)length+=Math.hypot(p.x-prev.x,p.y-prev.y);
   const taper=Math.sin(Math.PI*Math.pow(t,.68))*(1-t*.5),width=(2+Math.min(speed,20)*.38)*taper;
   // Curvature and damped spring velocities make the reflection stretch and roll naturally.
   const bend=Math.max(-3,Math.min(3,(p.vx*(-dy/mag)+p.vy*(dx/mag))*.07))*taper;
   const x=p.x-dy/mag*bend,y=p.y+dx/mag*bend,nx=-dy/mag,ny=dx/mag;
   left.push({x:x+nx*width,y:y+ny*width});right.push({x:x-nx*width,y:y-ny*width});centre.push({x:x+nx*width*.35,y:y+ny*width*.35});
  }
  if(length>2){const outline=curve([...left,...right.reverse(),left[0]])+' Z';body.setAttribute('d',outline);rim.setAttribute('d',curve(left));inner.setAttribute('d',curve(centre));}
  else [body,rim,inner].forEach(p=>p.setAttribute('d',''));
  for(const gradient of[sheen,edge]){gradient.setAttribute('x1',String(points[0].x));gradient.setAttribute('y1',String(points[0].y));gradient.setAttribute('x2',String(points.at(-1).x));gradient.setAttribute('y2',String(points.at(-1).y));}
  svg.style.opacity=String(opacity);frame=requestAnimationFrame(tick);
 }
 document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||!enabled()){clear();return;}
  if(!root)create();target={x:e.clientX,y:e.clientY};if(!initialized){points=Array.from({length:count},()=>({...target,vx:0,vy:0}));initialized=true;}
  const header=e.target.closest?.('header'),section=e.target.closest?.('[data-theme]');surface(header?(header.classList.contains('header-light')?'light':'dark'):(section?.dataset.theme||'light'));
  root.hidden=false;lastMove=performance.now();if(!frame)frame=requestAnimationFrame(tick);
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',clear,{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 new MutationObserver(()=>{if(!enabled())clear();}).observe(document.body,{attributes:true,attributeFilter:['class']});
 pointer.addEventListener('change',clear);reduce.addEventListener('change',clear);addEventListener('blur',clear);addEventListener('resize',clear,{passive:true});
})();
