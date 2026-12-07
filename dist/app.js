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
  if(on){const target=clamp((scrollY-s.serviceTop)/s.serviceRange);s.serviceProgress+=(target-s.serviceProgress)*.13;if(Math.abs(target-s.serviceProgress)<.0005)s.serviceProgress=target;else moving=true;const q=s.serviceProgress*s.servicePanels.length,i=Math.min(s.servicePanels.length-1,Math.floor(q)),f=q-i,a=i===0?Math.min(1,(1-f)/.3):i===s.servicePanels.length-1?Math.min(1,f/.3):Math.min(1,f/.3,(1-f)/.3);s.servicePanels.forEach((el,n)=>{el.style.opacity=n===i?Math.max(0,a):0;el.classList.toggle('active',n===i);el.setAttribute('aria-hidden',String(n!==i));if(n===i){el.style.setProperty('--sweep',150-f*320+'%');el.style.setProperty('--shine',Math.sin(clamp(f)*Math.PI)*.8);const x=clamp((f-.08)/.45);el.style.setProperty('--image-inset',(1-x)*18+'%');el.style.setProperty('--image-y',(1-x)*14+'px');el.style.setProperty('--image-scale',.94+x*.06)}})}else{s.serviceMetrics.forEach(m=>{const p=motionDisabled?1:clamp((scrollY+innerHeight*.8-m.top)/(innerHeight*.8));m.el.style.setProperty('--sweep',150-p*320+'%');m.el.style.setProperty('--image-y',(1-p)*20+'px');m.el.style.setProperty('--image-scale',.97+p*.03)})}}
 updateSurfaceTheme();return moving;
}
const cinemaRoot=document.querySelector('.cinema-journey');
cinemaState={root:cinemaRoot,stage:cinemaRoot?.querySelector('.world-sticky'),panels:[...document.querySelectorAll('.world-panel')],photoA:document.querySelector('.stage-photo-a'),photoB:document.querySelector('.stage-photo-b'),query:matchMedia('(prefers-reduced-motion:no-preference)'),progress:0,serviceProgress:0,pointer:{x:0,y:0},imageIndex:-1,themes:[],fx:[],workflow:[],services:document.querySelector('.service-lightstage'),servicePanels:[...document.querySelectorAll('.service-scene')],serviceMetrics:[],headerTheme:''};
if(cinemaState.services&&'IntersectionObserver' in window){
 const preloadImages=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)return;
  entry.target.querySelectorAll('.service-cinema-image img').forEach(image=>{image.loading='eager';});
  preloadImages.disconnect();
 },{rootMargin:'750px 0px'});
 preloadImages.observe(cinemaState.services);
}
cinemaState.query.addEventListener('change',()=>measureExperience());cinemaRoot?.addEventListener('pointermove',e=>{if(motionDisabled)return;cinemaState.pointer={x:(e.clientX/innerWidth-.5)*2,y:(.5-e.clientY/innerHeight)*2};requestScrollFrame()},{passive:true});
document.querySelectorAll('.format-tile').forEach(tile=>tile.addEventListener('pointermove',e=>{const r=tile.getBoundingClientRect();tile.style.setProperty('--hover-x',(e.clientX-r.left)/r.width*100+'%');tile.style.setProperty('--hover-y',(e.clientY-r.top)/r.height*100+'%')},{passive:true}));
const marquee=document.querySelector('.logo-marquee');if(marquee&&'IntersectionObserver'in window)new IntersectionObserver(entries=>{marquee.querySelector('.logo-track').style.animationPlayState=entries[0].isIntersecting?'running':'paused'}).observe(marquee);
measureExperience();



// Masthead interaction is now handled by the continuous liquid renderer in cursor-flow.js.

(() => {
 const orbit=document.querySelector('.testimonial-orbit');
 if(!orbit)return;
 const cards=[...orbit.querySelectorAll('.orbit-card')],pin=orbit.querySelector('.testimonial-pin');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let current=0,target=0,active=-1,frame=0,top=0,range=1,lastFocus=null;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function measure(){top=orbit.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(pin).top)||0);range=Math.max(1,orbit.offsetHeight-pin.offsetHeight);schedule();}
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
 select.dispatchEvent(new Event('change',{bubbles:true}));
})();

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
 const audioButtons=[...root.querySelectorAll('[data-grade-audio]')];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let active=panels[0],visible=false,wantsPlay=!reduce.matches,userChoice=false,generation=0,frameId=null,frameVideo=null,transitionId=0,animations=[];
 const videos=panel=>[panel.querySelector('[data-grade-before]'),panel.querySelector('[data-grade-after]')];
 let audioSide=null;
 let lastCorrection=-Infinity;
 let modalOpen=document.body.classList.contains('media-viewer-open');
 panels.forEach(panel=>{
  videos(panel).forEach(video=>{video.muted=true;video.addEventListener('error',()=>{if(panel!==active)return;wantsPlay=false;pause();feedback.hidden=false;feedback.textContent='The comparison could not load. Please try playing it again.';});});
 });
 function selectAudio(side){
  audioSide=side;
  // Mute the outgoing track before enabling another, including across formats.
  panels.forEach(panel=>videos(panel).forEach(video=>{
   video.muted=true;
   video.playbackRate=1;
  }));
  if(side)active.querySelector(`[data-grade-${side}]`).muted=false;
  audioButtons.forEach(control=>{
   const audible=active.contains(control)&&control.dataset.gradeAudio===side;
   control.setAttribute('aria-pressed',String(audible));
  });
 }
 audioButtons.forEach(control=>control.addEventListener('click',()=>{
  if(!active.contains(control))return;
  const side=control.dataset.gradeAudio;
  selectAudio(audioSide===side?null:side);
  // A sound tap during loading also authorizes playback with sound.
  if(wantsPlay&&videos(active).some(video=>video.paused)){
   visible=true;
   play(false,true);
  }
 }));
 function stopClock(){if(frameVideo&&frameId!==null)frameVideo.cancelVideoFrameCallback?.(frameId);frameId=null;frameVideo=null;}
 function sync(){
  const [before,after]=videos(active);
  const [leader,follower]=audioSide==='before'?[before,after]:[after,before];
  if(leader.paused||follower.paused||leader.readyState<3||follower.readyState<3||leader.seeking||follower.seeking)return;
  const drift=leader.currentTime-follower.currentTime;
  const now=performance.now();
  if(Math.abs(drift)>.4&&now-lastCorrection>1000){
   // Let matching loops wrap naturally. A seek here would replay the final frames.
   const duration=Math.min(leader.duration,follower.duration);
   if(Number.isFinite(duration)&&Math.abs(drift)>duration-.35)return;
   follower.currentTime=leader.currentTime;
   lastCorrection=now;
  }
  const rate=Math.abs(drift)<.065?1:drift>0?1.04:.96;
  if(follower.playbackRate!==rate)follower.playbackRate=rate;
 }
 function ready(video){
  if(video.readyState>=3)return Promise.resolve();
  return new Promise((resolve,reject)=>{
   const cleanup=()=>{clearTimeout(timer);video.removeEventListener('canplay',loaded);video.removeEventListener('error',failed);};
   const loaded=()=>{cleanup();resolve();},failed=()=>{cleanup();reject(Error('Comparison media unavailable'));};
   const timer=setTimeout(failed,20000);
   video.addEventListener('canplay',loaded,{once:true});video.addEventListener('error',failed,{once:true});
  });
 }
 function preload(panel){
  videos(panel).forEach(video=>{
   if(video.preload==='auto')return;
   video.preload='auto';
   if(video.networkState===HTMLMediaElement.NETWORK_EMPTY)video.load();
  });
 }
 function clock(){
  const after=videos(active)[1];if(!after.requestVideoFrameCallback)return;
  frameVideo=after;frameId=after.requestVideoFrameCallback(()=>{frameId=null;sync();if(!after.paused&&visible)clock();});
 }
 function label(){
  const playing=videos(active).every(video=>!video.paused);
  const running=wantsPlay&&(playing||root.classList.contains('is-loading'));
  button.classList.toggle('is-running',running);
  button.setAttribute('aria-label',running?'Pause comparison':'Play comparison');
  root.classList.toggle('is-playing',playing);
 }
 function pause(){generation++;stopClock();root.classList.remove('is-loading');feedback.hidden=true;panels.forEach(panel=>videos(panel).forEach(v=>{v.pause();v.playbackRate=1;}));label();}
 function pauseAutomatically(){pause();if(audioSide)selectAudio(null);}
 async function play(prepareOnly=false,fromGesture=false){
  if(!visible||document.hidden||modalOpen||(!wantsPlay&&!prepareOnly))return;
  preload(active);
  const token=++generation,[before,after]=videos(active);feedback.hidden=true;[before,after].forEach(video=>{if(video.error)video.load();});
  // Synchronize again once both players have enough data to start.
  try{
   if([before,after].some(v=>v.readyState<3)){root.classList.add('is-loading');feedback.hidden=false;feedback.textContent='Loading comparison…';label();}
   // Invoke play directly from the button event so browsers allow selected audio.
   if(fromGesture)await Promise.all([before.play(),after.play()]);
   else await Promise.all([ready(before),ready(after)]);
   if(token!==generation||!visible||document.hidden||modalOpen)return;
   root.classList.remove('is-loading');feedback.hidden=true;sync();
   if(!wantsPlay){label();return;}
   if(!fromGesture)await Promise.all([before.play(),after.play()]);
   if(token!==generation||!visible||document.hidden||modalOpen||!wantsPlay){if(token===generation)pause();return;}sync();stopClock();clock();label();
  }
  catch(error){if(token!==generation)return;pause();if(error.name!=='AbortError'&&(error.name!=='NotAllowedError'||audioSide)){feedback.hidden=false;feedback.textContent='Playback could not start. Tap play to try again.';}}
 }
 button.addEventListener('click',()=>{
  userChoice=true;
  const running=wantsPlay&&(root.classList.contains('is-loading')||videos(active).every(video=>!video.paused));
  wantsPlay=!running;
  if(wantsPlay){visible=true;play(false,true);}else pause();
 });
 panels.forEach(panel=>{
  videos(panel).forEach(video=>video.addEventListener('timeupdate',()=>{if(panel===active)sync();}));
 });
 function updateModes(){modes.forEach((mode,i)=>{const selected=mode.dataset.gradeMode===active.dataset.gradePanel;mode.setAttribute('aria-pressed',String(selected));if(selected)root.querySelector('.grade-modes')?.style.setProperty('--mode-index',i);});}
 function cancelTransition(){animations.forEach(animation=>animation.cancel());animations=[];}
 const panelFor=mode=>panels.find(panel=>panel.dataset.gradePanel===mode.dataset.gradeMode);
 async function switchMode(next){
  if(!next)return;
  preload(next);
  const ticket=++transitionId,height=canvas.getBoundingClientRect().height;
  cancelTransition();pause();
  if(next===active){canvas.style.height='';play(true);return;}
  const animate=!reduce.matches&&typeof active.animate==='function';
  if(animate){
   canvas.style.height=height+'px';
   const outgoing=active.animate([{opacity:1,transform:'none',filter:'blur(0px)'},{opacity:0,transform:'translateY(-10px) scale(.98)',filter:'blur(3px)'}],{duration:180,easing:'ease-out',fill:'forwards'});
   animations.push(outgoing);await outgoing.finished.catch(()=>{});
   if(ticket!==transitionId)return;
  }
  // The orientations show different films. Each pair keeps its own playback position.
  active.hidden=true;active=next;selectAudio(null);active.hidden=false;updateModes();label();play(true);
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
 modes.forEach(mode=>{
  const panel=panelFor(mode);
  if(!panel)return;
  mode.addEventListener('click',()=>switchMode(panel));
  mode.addEventListener('pointerenter',()=>preload(panel),{once:true});
  mode.addEventListener('focus',()=>preload(panel),{once:true});
 });
 // Set the initial layout before it enters the viewport; later resizes respect the user's choice.
 if(matchMedia('(max-width:700px)').matches){const vertical=panels.find(panel=>panel.dataset.gradePanel==='vertical');if(vertical){active.hidden=true;active=vertical;active.hidden=false;}}
 updateModes();
 addEventListener('resize',()=>{transitionId++;cancelTransition();canvas.style.height='';});
 if('IntersectionObserver'in window){
  const warmup=new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting)return;
   preload(active);
   warmup.disconnect();
  },{rootMargin:'600px 0px'});
  warmup.observe(root);
  new IntersectionObserver(([entry])=>{
   const inView=entry.intersectionRatio>=.2;
   if(inView===visible)return;
   visible=inView;
   if(visible)play();else pauseAutomatically();
  },{threshold:.2}).observe(root);
 }
 // Without IntersectionObserver keep this as an explicit click-to-play comparison.
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAutomatically();else play();});
 new MutationObserver(()=>{const open=document.body.classList.contains('media-viewer-open');if(open===modalOpen)return;modalOpen=open;if(open)pauseAutomatically();else play();}).observe(document.body,{attributes:true,attributeFilter:['class']});
 reduce.addEventListener('change',()=>{if(!userChoice){wantsPlay=!reduce.matches;if(wantsPlay)play();else pauseAutomatically();}});
 label();
})();

;
// Native WebGL surface study: fixed glyphs, advected reflection paint and separate edge/fill shading.
(async () => {
 const masthead=document.querySelector('.world-masthead');if(!masthead)return;
 const fine=matchMedia('(hover:hover) and (pointer:fine)'),reduce=matchMedia('(prefers-reduced-motion:reduce)'),forced=matchMedia('(forced-colors:active)');
 const touch=matchMedia('(max-width:700px) and (hover:none) and (pointer:coarse)');
 if((!fine.matches&&!touch.matches)||reduce.matches||forced.matches)return;
 await document.fonts.ready;
 const canvas=document.createElement('canvas');canvas.className='flowmap-canvas';canvas.setAttribute('aria-hidden','true');canvas.dataset.flowmapState='initializing';
 const baseline=document.createElement('span');baseline.className='flowmap-baseline';baseline.setAttribute('aria-hidden','true');masthead.append(baseline,canvas);
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
 if(!gl){canvas.dataset.flowmapState='fallback';canvas.remove();baseline.remove();return;}
 const half=gl.getExtension('OES_texture_half_float'),halfLinear=gl.getExtension('OES_texture_half_float_linear');
 let fieldType=half&&halfLinear?half.HALF_FLOAT_OES:gl.UNSIGNED_BYTE;gl.getExtension('EXT_color_buffer_half_float');
 const vertex=`attribute vec2 aPosition;varying vec2 vUv;void main(){vUv=aPosition*.5+.5;gl_Position=vec4(aPosition,0.,1.);}`;
 const update=`precision highp float;
 varying vec2 vUv;uniform sampler2D uField;uniform vec2 uTexel,uSize,uMouse,uPrevious,uVelocity;uniform float uInject,uDecay,uDt;
 vec4 unpack(vec4 p){return(p*255.-128.)/127.;}vec4 pack(vec4 p){return(clamp(p,-.95,.95)*127.+128.)/255.;}
 void main(){
  vec4 old=unpack(texture2D(uField,vUv));
  vec2 source=vUv-old.xy*(.65*uDt/uSize);
  vec4 centre=unpack(texture2D(uField,source));
  vec4 neighbours=unpack(texture2D(uField,source-vec2(uTexel.x,0.)))+unpack(texture2D(uField,source+vec2(uTexel.x,0.)))+unpack(texture2D(uField,source-vec2(0.,uTexel.y)))+unpack(texture2D(uField,source+vec2(0.,uTexel.y)));
  vec4 paint=mix(centre,neighbours*.25,1.-exp(-uDt/150.));
  vec2 velocity=paint.xy*uDecay;
  float quick=max(0.,paint.z)*exp(-uDt/105.),soft=max(0.,paint.w)*exp(-uDt/315.);
  vec2 p=vUv*uSize,start=uPrevious*uSize,end=uMouse*uSize,segment=end-start;
  float t=clamp(dot(p-start,segment)/(dot(segment,segment)+.01),0.,1.);
  float d=length(p-(start+segment*t)),radius=mix(20.,39.,clamp(length(uVelocity),0.,1.));
  float falloff=d*d/(radius*radius);
  float brush=exp(-falloff)*uInject;
  float spread=exp(-falloff*.72)*uInject;
  velocity=mix(velocity,uVelocity,brush*.35);
  quick=max(quick,brush*.9);soft=max(soft,spread*.65);
  gl_FragColor=pack(vec4(velocity,quick,soft));
 }`;
 const display=`precision highp float;
 varying vec2 vUv;uniform sampler2D uField,uLetters,uHalo;uniform vec2 uSize,uFlowPixel;uniform float uRest;
 vec4 unpack(vec4 p){return(p*255.-128.)/127.;}
 void main(){
  float mask=texture2D(uLetters,vUv).a;
  vec4 flow=unpack(texture2D(uField,vUv));
  float glow=smoothstep(.025,.8,max(0.,flow.z))*(1.-uRest);
  float trace=smoothstep(.025,.54,max(0.,flow.w))*(1.-uRest);
  vec3 lightGreen=vec3(.66,.85,.71);
  // Add a soft fringe without blurring the sharp glyph mask.
  float halo=(glow+trace*.3)*.13*texture2D(uHalo,vUv).a*(1.-mask);
  // Transparent pixels must also carry zero RGB when the canvas is composited.
  if(mask==0.){gl_FragColor=vec4(lightGreen*halo,halo);return;}
  vec2 pixel=1.1/uSize;
  vec4 sides=vec4(texture2D(uLetters,vUv+vec2(pixel.x,0.)).a,texture2D(uLetters,vUv-vec2(pixel.x,0.)).a,texture2D(uLetters,vUv+vec2(0.,pixel.y)).a,texture2D(uLetters,vUv-vec2(0.,pixel.y)).a);
  float edge=smoothstep(0.,1.,mask-min(min(sides.x,sides.y),min(sides.z,sides.w)));
  vec3 silver=vec3(.71,.75,.73);
  vec3 base=mix(vec3(.49,.54,.52),silver,smoothstep(.05,.96,vUv.y));
  // A darker centre and a lighter leading edge give the fading trail depth.
  vec2 lightStep=uFlowPixel*vec2(.7,-.7);
  float slope=unpack(texture2D(uField,vUv-lightStep)).w-unpack(texture2D(uField,vUv+lightStep)).w;
  float ridge=smoothstep(-.07,.1,slope);
  vec3 liquid=mix(vec3(.29,.51,.39),lightGreen,ridge);
  vec3 colour=mix(mix(base,silver,edge*.82),liquid,trace*.88);
  colour=mix(colour,lightGreen,glow*.43);
  float alpha=mask*(.37+edge*.22+trace*(.12+ridge*.18)+glow*.1);
  halo*=1.-alpha;
  gl_FragColor=vec4(colour*alpha+lightGreen*halo,alpha+halo);
 }`;
 let fieldProgram,displayProgram,quad,letterTexture,haloTexture,targets=[],front=0,frame=0,last=0,lastInput=-Infinity;
 let width=1,height=1,fw=256,fh=64,visible=true,lost=false,mouse=null,painted=null,velocity={x:0,y:0},pending=false,lastSample=null;
 const maskCanvas=document.createElement('canvas'),ctx=maskCanvas.getContext('2d');
 const haloCanvas=document.createElement('canvas'),haloCtx=haloCanvas.getContext('2d');
 const maxTextureSize=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 function compile(type,source){const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader;}
 function program(source,names){const p=gl.createProgram(),v=compile(gl.VERTEX_SHADER,vertex),f=compile(gl.FRAGMENT_SHADER,source);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return{p,attribute:gl.getAttribLocation(p,'aPosition'),uniforms:Object.fromEntries(names.map(name=>[name,gl.getUniformLocation(p,name)]))};}
 function texture(){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;}
 function bind(program){gl.useProgram(program.p);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(program.attribute);gl.vertexAttribPointer(program.attribute,2,gl.FLOAT,false,0,0);}
 function field(unit,t){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);}
 function allowed(){return!lost&&visible&&!document.hidden&&(fine.matches||touch.matches)&&!reduce.matches&&!forced.matches&&!document.body.classList.contains('media-viewer-open');}
 function draw(rest=1){if(lost)return;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);bind(displayProgram);const u=displayProgram.uniforms;field(0,targets[front].texture);field(1,letterTexture);field(2,haloTexture);gl.uniform1i(u.uField,0);gl.uniform1i(u.uLetters,1);gl.uniform1i(u.uHalo,2);gl.uniform2f(u.uSize,width,height);gl.uniform2f(u.uFlowPixel,1/fw,1/fh);gl.uniform1f(u.uRest,rest);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
 function clearField(){
  if(lost)return;
  gl.clearColor(128/255,128/255,128/255,128/255);
  targets.forEach(t=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo);gl.clear(gl.COLOR_BUFFER_BIT);});
  gl.clearColor(0,0,0,0);
  front=0;
 }
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;pending=false;lastSample=mouse=painted=null;velocity={x:0,y:0};if(!lost&&targets.length){clearField();draw();}canvas.dataset.flowmapState=lost?'fallback':'idle';}
 function showStaticLetters(){
  lost=true;
  stop();
  canvas.hidden=true;
  masthead.classList.remove('flowmap-ready');
 }
 function tick(time){
  frame=0;
  const age=time-lastInput;
  if(!allowed()||age>=880){stop();return;}
  const dt=Math.min(32,last?time-last:16.67);
  last=time;
  const u=fieldProgram.uniforms,next=1-front;
  const start=painted||mouse;
  const dx=mouse.x-start.x,dy=mouse.y-start.y;
  const ratio=Math.min(1,54/(Math.hypot(dx*width,dy*height)||1));
  const strength=pending?Math.min(1,.44+Math.hypot(velocity.x,velocity.y)*.70):0;
  gl.bindFramebuffer(gl.FRAMEBUFFER,targets[next].fbo);
  gl.viewport(0,0,fw,fh);
  bind(fieldProgram);
  field(0,targets[front].texture);
  gl.uniform1i(u.uField,0);
  gl.uniform2f(u.uTexel,1/fw,1/fh);
  gl.uniform2f(u.uSize,width,height);
  gl.uniform2f(u.uMouse,mouse.x,mouse.y);
  gl.uniform2f(u.uPrevious,mouse.x-dx*ratio,mouse.y-dy*ratio);
  gl.uniform2f(u.uVelocity,velocity.x,velocity.y);
  gl.uniform1f(u.uInject,strength);
  gl.uniform1f(u.uDecay,Math.exp(-dt/155));
  gl.uniform1f(u.uDt,dt);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  front=next;
  pending=false;
  painted=mouse;
  draw(Math.max(0,(age-530)/350));
  canvas.dataset.flowmapState='active';
  frame=requestAnimationFrame(tick);
 }
 function resize(){
  if(lost)return;
  if(gl.isContextLost()){showStaticLetters();return;}
  stop();const st=getComputedStyle(masthead),rect=masthead.getBoundingClientRect();width=rect.width;height=rect.height;
  if(!width||!height)return;
  const maxMaskPixels=8_000_000;
  const dpr=Math.min(devicePixelRatio||1,maxTextureSize/(2*Math.max(width,height)),Math.sqrt(maxMaskPixels/(4*width*height)));
  canvas.width=Math.max(1,Math.floor(width*dpr));canvas.height=Math.max(1,Math.floor(height*dpr));
  // A linear sample at each output pixel centre averages its four mask samples.
  maskCanvas.width=canvas.width*2;maskCanvas.height=canvas.height*2;
  ctx.setTransform(maskCanvas.width/width,0,0,maskCanvas.height/height,0,0);
  ctx.font=`${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;ctx.fillStyle='white';ctx.textBaseline='alphabetic';ctx.fontKerning='normal';
  const x=parseFloat(st.paddingLeft)||0,y=baseline.getBoundingClientRect().top-rect.top,text=masthead.dataset.glow||'WEDDITORS';
  if('letterSpacing'in ctx){ctx.letterSpacing=st.letterSpacing;ctx.fillText(text,x,y);}else{const spacing=parseFloat(st.letterSpacing)||0;for(let i=0;i<text.length;i++){const advance=ctx.measureText(text.slice(0,i+1)).width-ctx.measureText(text[i]).width;ctx.fillText(text[i],x+advance+i*spacing,y);}}
  haloCanvas.width=Math.min(canvas.width,Math.ceil(width));
  haloCanvas.height=Math.min(canvas.height,Math.ceil(height));
  haloCtx.filter=`blur(${2.7*haloCanvas.width/width}px)`;
  haloCtx.drawImage(maskCanvas,0,0,haloCanvas.width,haloCanvas.height);
  gl.activeTexture(gl.TEXTURE0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.bindTexture(gl.TEXTURE_2D,letterTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,maskCanvas);
  gl.bindTexture(gl.TEXTURE_2D,haloTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,haloCanvas);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  fh=Math.max(32,Math.round(fw*height/width));targets.forEach(t=>{gl.deleteFramebuffer(t.fbo);gl.deleteTexture(t.texture);});targets=[];
  function allocate(){for(let i=0;i<2;i++){const tex=texture();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,fw,fh,0,gl.RGBA,fieldType,null);const fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);targets.push({texture:tex,fbo});if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return false;}return true;}
  if(!allocate()){
   targets.forEach(t=>{gl.deleteFramebuffer(t.fbo);gl.deleteTexture(t.texture);});
   targets=[];
   fieldType=gl.UNSIGNED_BYTE;
   if(!allocate()){showStaticLetters();return;}
  }
  canvas.dataset.flowmapPrecision=fieldType===gl.UNSIGNED_BYTE?'rgba8':'half-float';
  clearField();draw();masthead.classList.add('flowmap-ready');canvas.dataset.flowmapState='idle';canvas.dataset.flowmapResolution=`${fw}x${fh}`;
 }
 try{fieldProgram=program(update,['uField','uTexel','uSize','uMouse','uPrevious','uVelocity','uInject','uDecay','uDt']);displayProgram=program(display,['uField','uLetters','uHalo','uSize','uFlowPixel','uRest']);quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);letterTexture=texture();haloTexture=texture();resize();}
 catch(error){console.warn('Flowmap preview uses static lettering:',error.message);masthead.classList.remove('flowmap-ready');canvas.remove();baseline.remove();return;}
 function paintAt(clientX,clientY){
  if(!allowed())return;
  const bounds=masthead.getBoundingClientRect(),margin=28;
  if(clientX<bounds.left-margin||clientX>bounds.right+margin||clientY<bounds.top-margin||clientY>bounds.bottom+margin){
   lastSample=painted=null;
   return;
  }
  const now=performance.now(),position={x:(clientX-bounds.left)/width,y:1-(clientY-bounds.top)/height};
  const elapsed=lastSample?now-lastSample.time:Infinity;
  if(elapsed>130){
   painted=null;
   velocity={x:0,y:0};
  }else{
   const step=Math.max(8,elapsed),response=1-Math.exp(-step/32);
   const targetX=Math.max(-1,Math.min(1,(position.x-lastSample.x)*width*.32/step));
   const targetY=Math.max(-1,Math.min(1,(position.y-lastSample.y)*height*.32/step));
   velocity.x+=(targetX-velocity.x)*response;
   velocity.y+=(targetY-velocity.y)*response;
  }
  mouse=position;
  lastSample={...position,time:now};
  pending=true;
  lastInput=now;
  if(!frame)frame=requestAnimationFrame(tick);
 }
 addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'&&fine.matches)paintAt(e.clientX,e.clientY);
 },{passive:true});
 addEventListener('touchmove',e=>{
  if(!touch.matches||e.touches.length!==1)return;
  const {clientX,clientY}=e.touches[0];
  paintAt(clientX,clientY);
 },{passive:true});
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!visible)stop();},{threshold:0}).observe(masthead);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});new MutationObserver(()=>{if(!allowed())stop();}).observe(document.body,{attributes:true,attributeFilter:['class']});
 addEventListener('blur',stop);addEventListener('resize',resize,{passive:true});
 addEventListener('scroll',()=>{if(frame)stop();},{passive:true});
 for(const preference of [fine,touch,reduce,forced])preference.addEventListener('change',stop);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();showStaticLetters();});
 canvas.addEventListener('webglcontextrestored',()=>{canvas.dataset.flowmapState='fallback';});
})();

;
/*!
 * GSAP 3.15.1
 * https://gsap.com
 *
 * @license Copyright 2026, GreenSock. All rights reserved.
 * Subject to the terms at https://gsap.com/standard-license.
 * @author: Jack Doyle, jack@greensock.com
 */

!function(t,e){"object"==typeof exports&&"undefined"!=typeof module?e(exports):"function"==typeof define&&define.amd?define(["exports"],e):e((t=t||self).window=t.window||{})}(this,function(e){"use strict";function _inheritsLoose(t,e){t.prototype=Object.create(e.prototype),(t.prototype.constructor=t).__proto__=e}function _assertThisInitialized(t){if(void 0===t)throw new ReferenceError("this hasn't been initialised - super() hasn't been called");return t}function r(t){return"string"==typeof t}function s(t){return"function"==typeof t}function t(t){return"number"==typeof t}function u(t){return void 0===t}function v(t){return"object"==typeof t}function w(t){return!1!==t}function x(){return"undefined"!=typeof window}function y(t){return s(t)||r(t)}function R(t){return(i=bt(t,ht))&&Fe}function S(t,e){return console.warn("Invalid property",t,"set to",e,"Missing plugin? gsap.registerPlugin()")}function T(t,e){return!e&&console.warn(t)}function U(t,e){return t&&(ht[t]=e)&&i&&(i[t]=e)||ht}function V(){return 0}function ga(t){var e,r,i=t[0];if(v(i)||s(i)||(t=[t]),!(e=(i._gsap||{}).harness)){for(r=yt.length;r--&&!yt[r].targetTest(i););e=yt[r]}for(r=t.length;r--;)t[r]&&(t[r]._gsap||(t[r]._gsap=new qt(t[r],e)))||t.splice(r,1);return t}function ha(t){return t._gsap||ga(Pt(t))[0]._gsap}function ia(t,e,r){return(r=t[e])&&s(r)?t[e]():u(r)&&t.getAttribute&&t.getAttribute(e)||r}function ja(t,e){return(t=t.split(",")).forEach(e)||t}function ka(t){return Math.round(1e5*t)/1e5||0}function la(t){return Math.round(1e7*t)/1e7||0}function ma(t,e){var r=e.charAt(0),i=parseFloat(e.substr(2));return t=parseFloat(t),"+"===r?t+i:"-"===r?t-i:"*"===r?t*i:t/i}function na(t,e){for(var r=e.length,i=0;t.indexOf(e[i])<0&&++i<r;);return i<r}function oa(){var t,e,r=pt.length,i=pt.slice(0);for(_t={},t=pt.length=0;t<r;t++)(e=i[t])&&e._lazy&&(e.render(e._lazy[0],e._lazy[1],!0)._lazy=0)}function pa(t){return!!(t._initted||t._startAt||t.add)}function qa(t,e,r,i){pt.length&&!L&&oa(),t.render(e,r,i||!!(L&&e<0&&pa(t))),pt.length&&!L&&oa()}function ra(t){var e=parseFloat(t);return(e||0===e)&&(t+"").match(ot).length<2?e:r(t)?t.trim():t}function sa(t){return t}function ta(t,e){for(var r in e)r in t||(t[r]=e[r]);return t}function wa(t,e){for(var r in e)"__proto__"!==r&&"constructor"!==r&&"prototype"!==r&&(t[r]=v(e[r])?wa(t[r]||(t[r]={}),e[r]):e[r]);return t}function xa(t,e){var r,i={};for(r in t)r in e||(i[r]=t[r]);return i}function ya(t){var e=t.parent||I,r=t.keyframes?function _setKeyframeDefaults(i){return function(t,e){for(var r in e)r in t||"duration"===r&&i||"ease"===r||(t[r]=e[r])}}(K(t.keyframes)):ta;if(w(t.inherit))for(;e;)r(t,e.vars.defaults),e=e.parent||e._dp;return t}function Aa(t,e,r,i,n){void 0===r&&(r="_first"),void 0===i&&(i="_last");var a,s=t[i];if(n)for(a=e[n];s&&s[n]>a;)s=s._prev;return s?(e._next=s._next,s._next=e):(e._next=t[r],t[r]=e),e._next?e._next._prev=e:t[i]=e,e._prev=s,e.parent=e._dp=t,e}function Ba(t,e,r,i){void 0===r&&(r="_first"),void 0===i&&(i="_last");var n=e._prev,a=e._next;n?n._next=a:t[r]===e&&(t[r]=a),a?a._prev=n:t[i]===e&&(t[i]=n),e._next=e._prev=e.parent=null}function Ca(t,e){t.parent&&(!e||t.parent.autoRemoveChildren)&&t.parent.remove&&t.parent.remove(t),t._act=0}function Da(t,e){if(t&&(!e||e._end>t._dur||e._start<0))for(var r=t;r;)r._dirty=1,r=r.parent;return t}function Fa(t,e,r,i){return t._startAt&&(L?t._startAt.revert(ft):t.vars.immediateRender&&!t.vars.autoRevert||t._startAt.render(e,!0,i))}function Ha(t){return t._repeat?wt(t._tTime,t=t.duration()+t._rDelay)*t:0}function Ja(t,e){return(t-e._start)*e._ts+(0<=e._ts?0:e._dirty?e.totalDuration():e._tDur)}function Ka(t){return t._end=la(t._start+(t._tDur/Math.abs(t._ts||t._rts||X)||0))}function La(t,e){var r=t._dp;return r&&r.smoothChildTiming&&t._ts&&(t._start=la(r._time-(0<t._ts?e/t._ts:((t._dirty?t.totalDuration():t._tDur)-e)/-t._ts)),Ka(t),r._dirty||Da(r,t)),t}function Ma(t,e){var r;if((e._time||!e._dur&&e._initted||e._start<t._time&&(e._dur||!e.add))&&(r=Ja(t.rawTime(),e),(!e._dur||Mt(0,e.totalDuration(),r)-e._tTime>X)&&e.render(r,!0)),Da(t,e)._dp&&t._initted&&t._time>=t._dur&&t._ts){if(t._dur<t.duration())for(r=t;r._dp;)0<=r.rawTime()&&r.totalTime(r._tTime),r=r._dp;t._zTime=-X}}function Na(e,r,i,n){return r.parent&&Ca(r),r._start=la((t(i)?i:!i&&xt(r)&&(!e._last||e._last._start>=e._time)?e._last?e._last._start:e._time:i||e!==I?Ot(e,i,r):e._time)+r._delay),r._end=la(r._start+(r.totalDuration()/Math.abs(r.timeScale())||0)),Aa(e,r,"_first","_last",e._sort?"_start":0),xt(r)||(e._recent=r),n||Ma(e,r),e._ts<0&&La(e,e._tTime),e}function Oa(t,e){return(ht.ScrollTrigger||S("scrollTrigger",e))&&ht.ScrollTrigger.create(e,t)}function Pa(t,e,r,i,n){return $t(t,e,n),t._initted?!r&&t._pt&&!L&&(t._dur&&!1!==t.vars.lazy||!t._dur&&t.vars.lazy)&&f!==Lt.frame?(pt.push(t),t._lazy=[n,i],1):void 0:1}function Ua(t,e,r,i){var n=t._repeat,a=la(e)||0,s=t._tTime/t._tDur;return s&&!i&&(t._time*=a/t._dur),t._dur=a,t._tDur=n?n<0?1e10:la(a*(n+1)+t._rDelay*n):a,0<s&&!i&&La(t,t._tTime=t._tDur*s),t.parent&&Ka(t),r||Da(t.parent,t),t}function Va(t){return t instanceof Gt?Da(t):Ua(t,t._dur)}function Ya(e,r,i){var n,a,s=t(r[1]),o=(s?2:1)+(e<2?0:1),u=r[o];if(s&&(u.duration=r[1]),u.parent=i,e){for(n=u,a=i;a&&!("immediateRender"in n);)n=a.vars.defaults||{},a=w(a.vars.inherit)&&a.parent;u.immediateRender=w(n.immediateRender),e<2?u.runBackwards=1:u.startAt=r[o-1]}return new te(r[0],u,r[1+o])}function Za(t,e){return t||0===t?e(t):e}function _a(t,e){return r(t)&&(e=ut.exec(t))?e[1]:""}function cb(t,e){return t&&v(t)&&"length"in t&&(!e&&!t.length||t.length-1 in t&&v(t[0]))&&!t.nodeType&&t!==h}function fb(r){return r=Pt(r)[0]||T("Invalid scope")||{},function(t){var e=r.current||r.nativeElement||r;return Pt(t,e.querySelectorAll?e:e===r?T("Invalid scope")||a.createElement("div"):r)}}function gb(t){return t.sort(function(){return.5-Math.random()})}function hb(t){if(s(t))return t;var p=v(t)?t:{each:t},_=jt(p.ease),m=p.from||0,g=parseFloat(p.base)||0,y={},e=0<m&&m<1,T=isNaN(m)||e,b=p.axis,w=m,x=m;return r(m)?w=x={center:.5,edges:.5,end:1}[m]||0:!e&&T&&(w=m[0],x=m[1]),function(t,e,r){var i,n,a,s,o,u,h,l,f,c=(r||p).length,d=y[c];if(!d){if(!(f="auto"===p.grid?0:(p.grid||[1,q])[1])){for(h=-q;h<(h=r[f++].getBoundingClientRect().left)&&f<c;);f<c&&f--}for(d=y[c]=[],i=T?Math.min(f,c)*w-.5:m%f,n=f===q?0:T?c*x/f-.5:m/f|0,l=q,u=h=0;u<c;u++)a=u%f-i,s=n-(u/f|0),d[u]=o=b?Math.abs("y"===b?s:a):H(a*a+s*s),h<o&&(h=o),o<l&&(l=o);"random"===m&&gb(d),d.max=h-l,d.min=l,d.v=c=(parseFloat(p.amount)||parseFloat(p.each)*(c<f?c-1:b?"y"===b?c/f:f:Math.max(f,c/f))||0)*("edges"===m?-1:1),d.b=c<0?g-c:g,d.u=_a(p.amount||p.each)||0,_=_&&c<0?Yt(_):_}return c=(d[t]-d.min)/d.max||0,la(d.b+(_?_(c):c)*d.v)+d.u}}function ib(i){var n=Math.pow(10,((i+"").split(".")[1]||"").length);return function(e){var r=la(Math.round(parseFloat(e)/i)*i*n);return(r-r%1)/n+(t(e)?0:_a(e))}}function jb(h,e){var l,f,r=K(h);return!r&&v(h)&&(l=r=h.radius||q,h.values?(h=Pt(h.values),(f=!t(h[0]))&&(l*=l)):h=ib(h.increment)),Za(e,r?s(h)?function(t){return f=h(t),Math.abs(f-t)<=l?f:t}:function(e){for(var r,i,n=parseFloat(f?e.x:e),a=parseFloat(f?e.y:0),s=q,o=0,u=h.length;u--;)(r=f?(r=h[u].x-n)*r+(i=h[u].y-a)*i:Math.abs(h[u]-n))<s&&(s=r,o=u);return o=!l||s<=l?h[o]:e,f||o===e||t(e)?o:o+_a(e)}:ib(h))}function kb(t,e,r,i){return Za(K(t)?!e:!0===r?!!(r=0):!i,function(){return K(t)?t[~~(Math.random()*t.length)]:(r=r||1e-5)&&(i=r<1?Math.pow(10,(r+"").length-2):1)&&Math.floor(Math.round((t-r/2+Math.random()*(e-t+.99*r))/r)*r*i)/i})}function ob(e,r,t){return Za(t,function(t){return e[~~r(t)]})}function rb(t){return t.replace(tt,function(t){var e=t.indexOf("[")+1,r=t.substring(e||7,e?t.indexOf("]"):t.length-1).split(et);return kb(e?r:+r[0],e?0:+r[1],+r[2]||1e-5)})}function ub(t,e,r){var i,n,a,s=t.labels,o=q;for(i in s)(n=s[i]-e)<0==!!r&&n&&o>(n=Math.abs(n))&&(a=i,o=n);return a}function wb(t){return Ca(t),t.scrollTrigger&&t.scrollTrigger.kill(!!L),t.progress()<1&&At(t,"onInterrupt"),t}function zb(t){if(t)if(t=!t.name&&t.default||t,x()||t.headless){var e=t.name,r=s(t),i=e&&!r&&t.init?function(){this._props=[]}:t,n={init:V,render:_e,add:Ht,kill:Te,modifier:ve,rawVars:0},a={targetTest:0,get:0,getSetter:ue,aliases:{},register:0};if(It(),t!==i){if(mt[e])return;ta(i,ta(xa(t,n),a)),bt(i.prototype,bt(n,xa(t,a))),mt[i.prop=e]=i,t.targetTest&&(yt.push(i),dt[e]=1),e=("css"===e?"CSS":e.charAt(0).toUpperCase()+e.substr(1))+"Plugin"}U(e,i),t.register&&t.register(Fe,i,we)}else Dt.push(t)}function Cb(t,e,r){return(6*(t+=t<0?1:1<t?-1:0)<1?e+(r-e)*t*6:t<.5?r:3*t<2?e+(r-e)*(2/3-t)*6:e)*zt+.5|0}function Db(e,r,i){var n,a,s,o,u,h,l,f,c,d,p=e?t(e)?[e>>16,e>>8&zt,e&zt]:0:Rt.black;if(!p){if(","===e.substr(-1)&&(e=e.substr(0,e.length-1)),Rt[e])p=Rt[e];else if("#"===e.charAt(0)){if(e.length<6&&(e="#"+(n=e.charAt(1))+n+(a=e.charAt(2))+a+(s=e.charAt(3))+s+(5===e.length?e.charAt(4)+e.charAt(4):"")),9===e.length)return[(p=parseInt(e.substr(1,6),16))>>16,p>>8&zt,p&zt,parseInt(e.substr(7),16)/255];p=[(e=parseInt(e.substr(1),16))>>16,e>>8&zt,e&zt]}else if("hsl"===e.substr(0,3))if(p=d=e.match(rt),r){if(~e.indexOf("="))return p=e.match(it),i&&p.length<4&&(p[3]=1),p}else o=+p[0]%360/360,u=p[1]/100,n=2*(h=p[2]/100)-(a=h<=.5?h*(u+1):h+u-h*u),3<p.length&&(p[3]*=1),p[0]=Cb(o+1/3,n,a),p[1]=Cb(o,n,a),p[2]=Cb(o-1/3,n,a);else p=e.match(rt)||Rt.transparent;p=p.map(Number)}return r&&!d&&(n=p[0]/zt,a=p[1]/zt,s=p[2]/zt,h=((l=Math.max(n,a,s))+(f=Math.min(n,a,s)))/2,l===f?o=u=0:(c=l-f,u=.5<h?c/(2-l-f):c/(l+f),o=l===n?(a-s)/c+(a<s?6:0):l===a?(s-n)/c+2:(n-a)/c+4,o*=60),p[0]=~~(o+.5),p[1]=~~(100*u+.5),p[2]=~~(100*h+.5)),i&&p.length<4&&(p[3]=1),p}function Eb(t){var r=[],i=[],n=-1;return t.split(Et).forEach(function(t){var e=t.match(nt)||[];r.push.apply(r,e),i.push(n+=e.length+1)}),r.c=i,r}function Fb(t,e,r){var i,n,a,s,o="",u=(t+o).match(Et),h=e?"hsla(":"rgba(",l=0;if(!u)return t;if(u=u.map(function(t){return(t=Db(t,e,1))&&h+(e?t[0]+","+t[1]+"%,"+t[2]+"%,"+t[3]:t.join(","))+")"}),r&&(a=Eb(t),(i=r.c).join(o)!==a.c.join(o)))for(s=(n=t.replace(Et,"1").split(nt)).length-1;l<s;l++)o+=n[l]+(~i.indexOf(l)?u.shift()||h+"0,0,0,0)":(a.length?a:u.length?u:r).shift());if(!n)for(s=(n=t.split(Et)).length-1;l<s;l++)o+=n[l]+u[l];return o+n[s]}function Ib(t){var e,r=t.join(" ");if(Et.lastIndex=0,Et.test(r))return e=Ft.test(r),t[1]=Fb(t[1],e),t[0]=Fb(t[0],e,Eb(t[1])),!0}function Rb(t){var e=(t+"").split("("),r=Bt[e[0]];return r&&1<e.length&&r.config?r.config.apply(null,~t.indexOf("{")?[function _parseObjectInString(t){for(var e,r,i,n={},a=t.substr(1,t.length-3).split(":"),s=a[0],o=1,u=a.length;o<u;o++)r=a[o],e=o!==u-1?r.lastIndexOf(","):r.length,i=r.substr(0,e),n[s]=isNaN(i)?i.replace(Ut,"").trim():+i,s=r.substr(e+1).trim();return n}(e[1])]:function _valueInParentheses(t){var e=t.indexOf("(")+1,r=t.indexOf(")"),i=t.indexOf("(",e);return t.substring(e,~i&&i<r?t.indexOf(")",r+1):r)}(t).split(",").map(ra)):Bt._CE&&Nt.test(t)?Bt._CE("",t):r}function Ub(t,e,r,i){void 0===r&&(r=function easeOut(t){return 1-e(1-t)}),void 0===i&&(i=function easeInOut(t){return t<.5?e(2*t)/2:1-e(2*(1-t))/2});var n,a={easeIn:e,easeOut:r,easeInOut:i};return ja(t,function(t){for(var e in Bt[t]=ht[t]=a,Bt[n=t.toLowerCase()]=r,a)Bt[n+("easeIn"===e?".in":"easeOut"===e?".out":".inOut")]=Bt[t+"."+e]=a[e]}),a}function Vb(e){return function(t){return t<.5?(1-e(1-2*t))/2:.5+e(2*(t-.5))/2}}function Wb(r,t,e){function Gm(t){return 1===t?1:i*Math.pow(2,-10*t)*Q((t-a)*n)+1}var i=1<=t?t:1,n=(e||(r?.3:.45))/(t<1?t:1),a=n/G*(Math.asin(1/i)||0),s="out"===r?Gm:"in"===r?function(t){return 1-Gm(1-t)}:Vb(Gm);return n=G/n,s.config=function(t,e){return Wb(r,t,e)},s}function Xb(e,r){function Om(t){return t?--t*t*((r+1)*t+r)+1:0}void 0===r&&(r=1.70158);var t="out"===e?Om:"in"===e?function(t){return 1-Om(1-t)}:Vb(Om);return t.config=function(t){return Xb(e,t)},t}var F,L,l,I,h,n,a,i,o,f,c,d,p,_,m,g,b,k,O,M,C,P,A,D,z,E,B,N,Y={autoSleep:120,force3D:"auto",nullTargetWarn:1,units:{lineHeight:""}},j={duration:.5,overwrite:!1,delay:0},q=1e8,X=1/q,G=2*Math.PI,Z=G/4,W=0,H=Math.sqrt,$=Math.cos,Q=Math.sin,J="function"==typeof ArrayBuffer&&ArrayBuffer.isView||function(){},K=Array.isArray,tt=/random\([^)]+\)/g,et=/,\s*/g,rt=/(?:-?\.?\d|\.)+/gi,it=/[-+=.]*\d+[.e\-+]*\d*[e\-+]*\d*/g,nt=/[-+=.]*\d+[.e-]*\d*[a-z%]*/g,at=/[-+=.]*\d+\.?\d*(?:e-|e\+)?\d*/gi,st=/[+-]=-?[.\d]+/,ot=/[^,'"\[\]\s]+/gi,ut=/^[+\-=e\s\d]*\d+[.\d]*([a-z]*|%)\s*$/i,ht={},lt={suppressEvents:!0,isStart:!0,kill:!1},ft={suppressEvents:!0,kill:!1},ct={suppressEvents:!0},dt={},pt=[],_t={},mt={},gt={},vt=30,yt=[],Tt="",bt=function _merge(t,e){for(var r in e)t[r]=e[r];return t},wt=function _animationCycle(t,e){var r=Math.floor(t=la(t/e));return t&&r===t?r-1:r},xt=function _isFromOrFromStart(t){var e=t.data;return"isFromStart"===e||"isStart"===e},kt={_start:0,endTime:V,totalDuration:V},Ot=function _parsePosition(t,e,i){var n,a,s,o=t.labels,u=t._recent||kt,h=t.duration()>=q?u.endTime(!1):t._dur;return r(e)&&(isNaN(e)||e in o)?(a=e.charAt(0),s="%"===e.substr(-1),n=e.indexOf("="),"<"===a||">"===a?(0<=n&&(e=e.replace(/=/,"")),("<"===a?u._start:u.endTime(0<=u._repeat))+(parseFloat(e.substr(1))||0)*(s?(n<0?u:i).totalDuration()/100:1)):n<0?(e in o||(o[e]=h),o[e]):(a=parseFloat(e.charAt(n-1)+e.substr(n+1)),s&&i&&(a=a/100*(K(i)?i[0]:i).totalDuration()),1<n?_parsePosition(t,e.substr(0,n-1),i)+a:h+a)):null==e?h:+e},Mt=function _clamp(t,e,r){return r<t?t:e<r?e:r},Ct=[].slice,Pt=function toArray(t,e,i){return l&&!e&&l.selector?l.selector(t):!r(t)||i||!n&&It()?K(t)?function _flatten(t,e,i){return void 0===i&&(i=[]),t.forEach(function(t){return r(t)&&!e||cb(t,1)?i.push.apply(i,Pt(t)):i.push(t)})||i}(t,i):cb(t)?Ct.call(t,0):t?[t]:[]:Ct.call((e||a).querySelectorAll(t),0)},St=function mapRange(e,t,r,i,n){var a=t-e,s=i-r;return Za(n,function(t){return r+((t-e)/a*s||0)})},At=function _callback(t,e,r){var i,n,a,s=t.vars,o=s[e],u=l,h=t._ctx;if(o)return i=s[e+"Params"],n=s.callbackScope||t,r&&pt.length&&oa(),h&&(l=h),a=i?o.apply(n,i):o.call(n),l=u,a},Dt=[],zt=255,Rt={aqua:[0,zt,zt],lime:[0,zt,0],silver:[192,192,192],black:[0,0,0],maroon:[128,0,0],teal:[0,128,128],blue:[0,0,zt],navy:[0,0,128],white:[zt,zt,zt],olive:[128,128,0],yellow:[zt,zt,0],orange:[zt,165,0],gray:[128,128,128],purple:[128,0,128],green:[0,128,0],red:[zt,0,0],pink:[zt,192,203],cyan:[0,zt,zt],transparent:[zt,zt,zt,0]},Et=function(){var t,e="(?:\\b(?:(?:rgb|rgba|hsl|hsla)\\(.+?\\))|\\B#(?:[0-9a-f]{3,4}){1,2}\\b";for(t in Rt)e+="|"+t+"\\b";return new RegExp(e+")","gi")}(),Ft=/hsl[a]?\(/,Lt=(O=Date.now,M=500,C=33,P=O(),A=P,z=D=1e3/240,g={time:0,frame:0,tick:function tick(){zl(!0)},deltaRatio:function deltaRatio(t){return b/(1e3/(t||60))},wake:function wake(){o&&(!n&&x()&&(h=n=window,a=h.document||{},ht.gsap=Fe,(h.gsapVersions||(h.gsapVersions=[])).push(Fe.version),R(i||h.GreenSockGlobals||!h.gsap&&h||{}),Dt.forEach(zb)),m="undefined"!=typeof requestAnimationFrame&&requestAnimationFrame,p&&g.sleep(),_=m||function(t){return setTimeout(t,z-1e3*g.time+1|0)},d=1,zl(2))},sleep:function sleep(){(m?cancelAnimationFrame:clearTimeout)(p),d=0,_=V},lagSmoothing:function lagSmoothing(t,e){M=t||1/0,C=Math.min(e||33,M)},fps:function fps(t){D=1e3/(t||240),z=1e3*g.time+D},add:function add(n,t,e){var a=t?function(t,e,r,i){n(t,e,r,i),g.remove(a)}:n;return g.remove(n),E[e?"unshift":"push"](a),It(),a},remove:function remove(t,e){~(e=E.indexOf(t))&&E.splice(e,1)&&e<=k&&k--},_listeners:E=[]}),It=function _wake(){return!d&&Lt.wake()},Bt={},Nt=/^[\d.\-M][\d.\-,\s]/,Ut=/["']/g,Yt=function _invertEase(e){return function(t){return 1-e(1-t)}},jt=function _parseEase(t,e){return t&&(s(t)?t:Bt[t]||Rb(t))||e};function zl(t){var e,r,i,n,a=O()-A,s=!0===t;if((M<a||a<0)&&(P+=a-C),(0<(e=(i=(A+=a)-P)-z)||s)&&(n=++g.frame,b=i-1e3*g.time,g.time=i/=1e3,z+=e+(D<=e?0:D-e),r=1),s||(p=_(zl)),r)for(k=0;k<E.length;k++)E[k](i,b,n,t)}function dn(t){return t<N?B*t*t:t<.7272727272727273?B*Math.pow(t-1.5/2.75,2)+.75:t<.9090909090909092?B*(t-=2.25/2.75)*t+.9375:B*Math.pow(t-2.625/2.75,2)+.984375}ja("Linear,Quad,Cubic,Quart,Quint,Strong",function(t,e){var r=e<5?e+1:e;Ub(t+",Power"+(r-1),e?function(t){return Math.pow(t,r)}:function(t){return t},function(t){return 1-Math.pow(1-t,r)},function(t){return t<.5?Math.pow(2*t,r)/2:1-Math.pow(2*(1-t),r)/2})}),Bt.Linear.easeNone=Bt.none=Bt.Linear.easeIn,Ub("Elastic",Wb("in"),Wb("out"),Wb()),B=7.5625,N=1/2.75,Ub("Bounce",function(t){return 1-dn(1-t)},dn),Ub("Expo",function(t){return Math.pow(2,10*(t-1))*t+t*t*t*t*t*t*(1-t)}),Ub("Circ",function(t){return-(H(1-t*t)-1)}),Ub("Sine",function(t){return 1===t?1:1-$(t*Z)}),Ub("Back",Xb("in"),Xb("out"),Xb()),Bt.SteppedEase=Bt.steps=ht.SteppedEase={config:function config(t,e){void 0===t&&(t=1);var r=1/t,i=t+(e?0:1),n=e?1:0;return function(t){return((i*Mt(0,.99999999,t)|0)+n)*r}}},j.ease=Bt["quad.out"],ja("onComplete,onUpdate,onStart,onRepeat,onReverseComplete,onInterrupt",function(t){return Tt+=t+","+t+"Params,"});var Vt,qt=function GSCache(t,e){this.id=W++,(t._gsap=this).target=t,this.harness=e,this.get=e?e.get:ia,this.set=e?e.getSetter:ue},Xt=((Vt=Animation.prototype).delay=function delay(t){return t||0===t?(this.parent&&this.parent.smoothChildTiming&&this.startTime(this._start+t-this._delay),this._delay=t,this):this._delay},Vt.duration=function duration(t){return arguments.length?this.totalDuration(0<this._repeat?t+(t+this._rDelay)*this._repeat:t):this.totalDuration()&&this._dur},Vt.totalDuration=function totalDuration(t){return arguments.length?(this._dirty=0,Ua(this,this._repeat<0?t:(t-this._repeat*this._rDelay)/(this._repeat+1))):this._tDur},Vt.totalTime=function totalTime(t,e){if(It(),!arguments.length)return this._tTime;var r=this._dp;if(r&&r.smoothChildTiming&&this._ts){for(La(this,t),!r._dp||r.parent||Ma(r,this);r&&r.parent;)r.parent._time!==r._start+(0<=r._ts?r._tTime/r._ts:(r.totalDuration()-r._tTime)/-r._ts)&&r.totalTime(r._tTime,!0),r=r.parent;!this.parent&&this._dp.autoRemoveChildren&&(0<this._ts&&t<this._tDur||this._ts<0&&0<t||!this._tDur&&!t)&&Na(this._dp,this,this._start-this._delay)}return(this._tTime!==t||!this._dur&&!e||this._initted&&Math.abs(this._zTime)===X||!this._initted&&this._dur&&t||!t&&!this._initted&&(this.add||this._ptLookup))&&(this._ts||(this._pTime=t),qa(this,t,e)),this},Vt.time=function time(t,e){return arguments.length?this.totalTime(Math.min(this.totalDuration(),t+Ha(this))%(this._dur+this._rDelay)||(t?this._dur:0),e):this._time},Vt.totalProgress=function totalProgress(t,e){return arguments.length?this.totalTime(this.totalDuration()*t,e):this.totalDuration()?Math.min(1,this._tTime/this._tDur):0<=this.rawTime()&&this._initted?1:0},Vt.progress=function progress(t,e){return arguments.length?this.totalTime(this.duration()*(!this._yoyo||1&this.iteration()?t:1-t)+Ha(this),e):this.duration()?Math.min(1,this._time/this._dur):0<this.rawTime()?1:0},Vt.iteration=function iteration(t,e){var r=this.duration()+this._rDelay;return arguments.length?this.totalTime(this._time+(t-1)*r,e):this._repeat?wt(this._tTime,r)+1:1},Vt.timeScale=function timeScale(t,e){if(!arguments.length)return this._rts===-X?0:this._rts;if(this._rts===t)return this;var r=this.parent&&this._ts?Ja(this.parent._time,this):this._tTime,i=this._rts<0;this._rts=+t||0,this._ts=this._ps||t===-X?0:this._rts;var n=this.totalDuration();return(i!=this._rts<0||0<r&&r<n)&&this.totalTime(Mt(-Math.abs(this._delay),n,r),!1!==e),Ka(this),function _recacheAncestors(t){for(var e=t.parent;e&&e.parent;)e._dirty=1,e.totalDuration(),e=e.parent;return t}(this)},Vt.paused=function paused(t){if(!arguments.length)return this._ps;if(this._ps!==t)if(this._ps=t)this._pTime=this._tTime||Math.max(-this._delay,this.rawTime()),this._ts=this._act=0;else{It(),this._ts=this._rts;var e,r=this.parent&&!this.parent.smoothChildTiming?this.rawTime():this._tTime||this._pTime,i=1===this.progress()&&Math.abs(this._zTime)!==X;if(i)for(this._tTime-=X,e=this._first;e;){if(!e._dur&&e._zTime<0&&e._ts&&e._start<=r+X){i=!1;break}e=e._next}this.totalTime(r,i)}return this},Vt.startTime=function startTime(t){if(arguments.length){this._start=la(t);var e=this.parent||this._dp;return!e||!e._sort&&this.parent||Na(e,this,this._start-this._delay),this}return this._start},Vt.endTime=function endTime(t){return this._start+(w(t)?this.totalDuration():this.duration())/Math.abs(this._ts||1)},Vt.rawTime=function rawTime(t){var e=this.parent||this._dp;return e?t&&(!this._ts||this._repeat&&this._time&&this.totalProgress()<1)?this._tTime%(this._dur+this._rDelay):this._ts?Ja(e.rawTime(t),this):this._tTime:this._tTime},Vt.revert=function revert(t){void 0===t&&(t=ct);var e=L;return L=t,pa(this)&&(this.timeline&&this.timeline.revert(t),this.totalTime(-.01,t.suppressEvents)),"nested"!==this.data&&!1!==t.kill&&this.kill(),L=e,this},Vt.globalTime=function globalTime(t){for(var e=this,r=arguments.length?t:e.rawTime();e;)r=e._start+r/(Math.abs(e._ts)||1),e=e._dp;return!this.parent&&this._sat?this._sat.globalTime(t):r},Vt.repeat=function repeat(t){return arguments.length?(this._repeat=t===1/0?-2:t,Va(this)):-2===this._repeat?1/0:this._repeat},Vt.repeatDelay=function repeatDelay(t){if(arguments.length){var e=this._time;return this._rDelay=t,Va(this),e?this.time(e):this}return this._rDelay},Vt.yoyo=function yoyo(t){return arguments.length?(this._yoyo=t,this):this._yoyo},Vt.seek=function seek(t,e){return this.totalTime(Ot(this,t),w(e))},Vt.restart=function restart(t,e){return this.play().totalTime(t?-this._delay:0,w(e)),this._dur||(this._zTime=-X),this},Vt.play=function play(t,e){return null!=t&&this.seek(t,e),this.reversed(!1).paused(!1)},Vt.reverse=function reverse(t,e){return null!=t&&this.seek(t||this.totalDuration(),e),this.reversed(!0).paused(!1)},Vt.pause=function pause(t,e){return null!=t&&this.seek(t,e),this.paused(!0)},Vt.resume=function resume(){return this.paused(!1)},Vt.reversed=function reversed(t){return arguments.length?(!!t!==this.reversed()&&this.timeScale(-this._rts||(t?-X:0)),this):this._rts<0},Vt.invalidate=function invalidate(){return this._initted=this._act=0,this._zTime=-X,this},Vt.isActive=function isActive(){var t,e=this.parent||this._dp,r=this._start;return!(e&&!(this._ts&&this._initted&&e.isActive()&&(t=e.rawTime(!0))>=r&&t<this.endTime(!0)-X))},Vt.eventCallback=function eventCallback(t,e,r){var i=this.vars;return 1<arguments.length?(e?(i[t]=e,r&&(i[t+"Params"]=r),"onUpdate"===t&&(this._onUpdate=e)):delete i[t],this):i[t]},Vt.then=function then(t){var i=this,n=i._prom;return new Promise(function(e){function Fo(){var t=i.then;i.then=null,n&&n(),s(r)&&(r=r(i))&&(r.then||r===i)&&(i.then=t),e(r),i.then=t}var r=s(t)?t:sa;i._initted&&1===i.totalProgress()&&0<=i._ts||!i._tTime&&i._ts<0?Fo():i._prom=Fo})},Vt.kill=function kill(){wb(this)},Animation);function Animation(t){this.vars=t,this._delay=+t.delay||0,(this._repeat=t.repeat===1/0?-2:t.repeat||0)&&(this._rDelay=t.repeatDelay||0,this._yoyo=!!t.yoyo||!!t.yoyoEase),this._ts=1,Ua(this,+t.duration,1,1),this.data=t.data,l&&(this._ctx=l).data.push(this),d||Lt.wake()}ta(Xt.prototype,{_time:0,_start:0,_end:0,_tTime:0,_tDur:0,_dirty:0,_repeat:0,_yoyo:!1,parent:null,_initted:!1,_rDelay:0,_ts:1,_dp:0,ratio:0,_zTime:-X,_prom:0,_ps:!1,_rts:1});var Gt=function(i){function Timeline(t,e){var r;return void 0===t&&(t={}),(r=i.call(this,t)||this).labels={},r.smoothChildTiming=!!t.smoothChildTiming,r.autoRemoveChildren=!!t.autoRemoveChildren,r._sort=w(t.sortChildren),I&&Na(t.parent||I,_assertThisInitialized(r),e),t.reversed&&r.reverse(),t.paused&&r.paused(!0),t.scrollTrigger&&Oa(_assertThisInitialized(r),t.scrollTrigger),r}_inheritsLoose(Timeline,i);var e=Timeline.prototype;return e.to=function to(t,e,r){return Ya(0,arguments,this),this},e.from=function from(t,e,r){return Ya(1,arguments,this),this},e.fromTo=function fromTo(t,e,r,i){return Ya(2,arguments,this),this},e.set=function set(t,e,r){return e.duration=0,e.parent=this,ya(e).repeatDelay||(e.repeat=0),e.immediateRender=!!e.immediateRender,new te(t,e,Ot(this,r),1),this},e.call=function call(t,e,r){return Na(this,te.delayedCall(0,t,e),r)},e.staggerTo=function staggerTo(t,e,r,i,n,a,s){return r.duration=e,r.stagger=r.stagger||i,r.onComplete=a,r.onCompleteParams=s,r.parent=this,new te(t,r,Ot(this,n)),this},e.staggerFrom=function staggerFrom(t,e,r,i,n,a,s){return r.runBackwards=1,ya(r).immediateRender=w(r.immediateRender),this.staggerTo(t,e,r,i,n,a,s)},e.staggerFromTo=function staggerFromTo(t,e,r,i,n,a,s,o){return i.startAt=r,ya(i).immediateRender=w(i.immediateRender),this.staggerTo(t,e,i,n,a,s,o)},e.render=function render(t,e,r){var i,n,a,s,o,u,h,l,f,c,d,p,_=this._time,m=this._dirty?this.totalDuration():this._tDur,g=this._dur,v=t<=0?0:la(t),y=this._zTime<0!=t<0&&(this._initted||!g);if(this!==I&&m<v&&0<=t&&(v=m),v!==this._tTime||r||y){if(_!==this._time&&g&&(v+=this._time-_,t+=this._time-_),i=v,f=this._start,u=!(l=this._ts),y&&(g||(_=this._zTime),!t&&e||(this._zTime=t)),this._repeat){if(d=this._yoyo,o=g+this._rDelay,this._repeat<-1&&t<0)return this.totalTime(100*o+t,e,r);if(i=la(v%o),v===m?(s=this._repeat,i=g):((s=~~(c=la(v/o)))&&s===c&&(i=g,s--),g<i&&(i=g)),c=wt(this._tTime,o),!_&&this._tTime&&c!==s&&this._tTime-c*o-this._dur<=0&&(c=s),d&&1&s&&(i=g-i,p=1),s!==c&&!this._lock){var T=d&&1&c,b=T===(d&&1&s);if(s<c&&(T=!T),_=T?0:v%g?g:v,this._lock=1,this.render(_||(p?0:la(s*o)),e,!g)._lock=0,this._tTime=v,!e&&this.parent&&At(this,"onRepeat"),this.vars.repeatRefresh&&!p&&(this.invalidate()._lock=1,c=s),_&&_!==this._time||u!=!this._ts||this.vars.onRepeat&&!this.parent&&!this._act)return this;if(g=this._dur,m=this._tDur,b&&(this._lock=2,_=T?g:-1e-4,this.render(_,!0),this.vars.repeatRefresh&&!p&&this.invalidate()),this._lock=0,!this._ts&&!u)return this}}if(this._hasPause&&!this._forcing&&this._lock<2&&(h=function _findNextPauseTween(t,e,r){var i;if(e<r)for(i=t._first;i&&i._start<=r;){if("isPause"===i.data&&i._start>e)return i;i=i._next}else for(i=t._last;i&&i._start>=r;){if("isPause"===i.data&&i._start<e)return i;i=i._prev}}(this,la(_),la(i)))&&(v-=i-(i=h._start)),this._tTime=v,this._time=i,this._act=!!l,this._initted||(this._onUpdate=this.vars.onUpdate,this._initted=1,this._zTime=t,_=0),!_&&v&&g&&!e&&!c&&(At(this,"onStart"),this._tTime!==v))return this;if(_<=i&&0<=t)for(n=this._first;n;){if(a=n._next,(n._act||i>=n._start)&&n._ts&&h!==n){if(n.parent!==this)return this.render(t,e,r);if(n.render(0<n._ts?(i-n._start)*n._ts:(n._dirty?n.totalDuration():n._tDur)+(i-n._start)*n._ts,e,r),i!==this._time||!this._ts&&!u){h=0,a&&(v+=this._zTime=-X);break}}n=a}else{n=this._last;for(var w=t<0?t:i;n;){if(a=n._prev,(n._act||w<=n._end)&&n._ts&&h!==n){if(n.parent!==this)return this.render(t,e,r);if(n.render(0<n._ts?(w-n._start)*n._ts:(n._dirty?n.totalDuration():n._tDur)+(w-n._start)*n._ts,e,r||L&&pa(n)),i!==this._time||!this._ts&&!u){h=0,a&&(v+=this._zTime=w?-X:X);break}}n=a}}if(h&&!e&&(this.pause(),h.render(_<=i?0:-X)._zTime=_<=i?1:-1,this._ts))return this._start=f,Ka(this),this.render(t,e,r);this._onUpdate&&!e&&At(this,"onUpdate",!0),(v===m&&this._tTime>=this.totalDuration()||!v&&_)&&(f!==this._start&&Math.abs(l)===Math.abs(this._ts)||this._lock||(!t&&g||!(v===m&&0<this._ts||!v&&this._ts<0)||Ca(this,1),e||t<0&&!_||!v&&!_&&m||(At(this,v===m&&0<=t?"onComplete":"onReverseComplete",!0),!this._prom||v<m&&0<this.timeScale()||this._prom())))}return this},e.add=function add(e,i){var n=this;if(t(i)||(i=Ot(this,i,e)),!(e instanceof Xt)){if(K(e))return e.forEach(function(t){return n.add(t,i)}),this;if(r(e))return this.addLabel(e,i);if(!s(e))return this;e=te.delayedCall(0,e)}return this!==e?Na(this,e,i):this},e.getChildren=function getChildren(t,e,r,i){void 0===t&&(t=!0),void 0===e&&(e=!0),void 0===r&&(r=!0),void 0===i&&(i=-q);for(var n=[],a=this._first;a;)a._start>=i&&(a instanceof te?e&&n.push(a):(r&&n.push(a),t&&n.push.apply(n,a.getChildren(!0,e,r)))),a=a._next;return n},e.getById=function getById(t){for(var e=this.getChildren(1,1,1),r=e.length;r--;)if(e[r].vars.id===t)return e[r]},e.remove=function remove(t){return r(t)?this.removeLabel(t):s(t)?this.killTweensOf(t):(t.parent===this&&Ba(this,t),t===this._recent&&(this._recent=this._last),Da(this))},e.totalTime=function totalTime(t,e){return arguments.length?(this._forcing=1,!this._dp&&this._ts&&(this._start=la(Lt.time-(0<this._ts?t/this._ts:(this.totalDuration()-t)/-this._ts))),i.prototype.totalTime.call(this,t,e),this._forcing=0,this):this._tTime},e.addLabel=function addLabel(t,e){return this.labels[t]=Ot(this,e),this},e.removeLabel=function removeLabel(t){return delete this.labels[t],this},e.addPause=function addPause(t,e,r){var i=te.delayedCall(0,e||V,r);return i.data="isPause",this._hasPause=1,Na(this,i,Ot(this,t))},e.removePause=function removePause(t){var e=this._first;for(t=Ot(this,t);e;)e._start===t&&"isPause"===e.data&&Ca(e),e=e._next},e.killTweensOf=function killTweensOf(t,e,r){for(var i=this.getTweensOf(t,r),n=i.length;n--;)Zt!==i[n]&&i[n].kill(t,e);return this},e.getTweensOf=function getTweensOf(e,r){for(var i,n=[],a=Pt(e),s=this._first,o=t(r);s;)s instanceof te?na(s._targets,a)&&(o?(!Zt||s._initted&&s._ts)&&s.globalTime(0)<=r&&s.globalTime(s.totalDuration())>r:!r||s.isActive())&&n.push(s):(i=s.getTweensOf(a,r)).length&&n.push.apply(n,i),s=s._next;return n},e.tweenTo=function tweenTo(t,e){e=e||{};var r,i=this,n=Ot(i,t),a=e.startAt,s=e.onStart,o=e.onStartParams,u=e.immediateRender,h=te.to(i,ta({ease:e.ease||"none",lazy:!1,immediateRender:!1,time:n,overwrite:"auto",duration:e.duration||Math.abs((n-(a&&"time"in a?a.time:i._time))/i.timeScale())||X,onStart:function onStart(){if(i.pause(),!r){var t=e.duration||Math.abs((n-(a&&"time"in a?a.time:i._time))/i.timeScale());h._dur!==t&&Ua(h,t,0,1).render(h._time,!0,!0),r=1}s&&s.apply(h,o||[])}},e));return u?h.render(0):h},e.tweenFromTo=function tweenFromTo(t,e,r){return this.tweenTo(e,ta({startAt:{time:Ot(this,t)}},r))},e.recent=function recent(){return this._recent},e.nextLabel=function nextLabel(t){return void 0===t&&(t=this._time),ub(this,Ot(this,t))},e.previousLabel=function previousLabel(t){return void 0===t&&(t=this._time),ub(this,Ot(this,t),1)},e.currentLabel=function currentLabel(t){return arguments.length?this.seek(t,!0):this.previousLabel(this._time+X)},e.shiftChildren=function shiftChildren(t,e,r){void 0===r&&(r=0);var i,n=this._first,a=this.labels;for(t=la(t);n;)n._start>=r&&(n._start+=t,n._end+=t),n=n._next;if(e)for(i in a)a[i]>=r&&(a[i]+=t);return Da(this)},e.invalidate=function invalidate(t){var e=this._first;for(this._lock=0;e;)e.invalidate(t),e=e._next;return i.prototype.invalidate.call(this,t)},e.clear=function clear(t){void 0===t&&(t=!0);for(var e,r=this._first;r;)e=r._next,this.remove(r),r=e;return this._dp&&(this._time=this._tTime=this._pTime=0),t&&(this.labels={}),Da(this)},e.totalDuration=function totalDuration(t){var e,r,i,n=0,a=this,s=a._last,o=q;if(arguments.length)return a.timeScale((a._repeat<0?a.duration():a.totalDuration())/(a.reversed()?-t:t));if(a._dirty){for(i=a.parent;s;)e=s._prev,s._dirty&&s.totalDuration(),o<(r=s._start)&&a._sort&&s._ts&&!a._lock?(a._lock=1,Na(a,s,r-s._delay,1)._lock=0):o=r,r<0&&s._ts&&(n-=r,(!i&&!a._dp||i&&i.smoothChildTiming)&&(a._start+=la(r/a._ts),a._time-=r,a._tTime-=r),a.shiftChildren(-r,!1,-Infinity),o=0),s._end>n&&s._ts&&(n=s._end),s=e;Ua(a,a===I&&a._time>n?a._time:n,1,1),a._dirty=0}return a._tDur},Timeline.updateRoot=function updateRoot(t){if(I._ts&&(qa(I,Ja(t,I)),f=Lt.frame),Lt.frame>=vt){vt+=Y.autoSleep||120;var e=I._first;if((!e||!e._ts)&&Y.autoSleep&&Lt._listeners.length<2){for(;e&&!e._ts;)e=e._next;e||Lt.sleep()}}},Timeline}(Xt);ta(Gt.prototype,{_lock:0,_hasPause:0,_forcing:0});function cc(t,e,i,n,a,o){var u,h,l,f;if(mt[t]&&!1!==(u=new mt[t]).init(a,u.rawVars?e[t]:function _processVars(t,e,i,n,a){if(s(t)&&(t=Qt(t,a,e,i,n)),!v(t)||t.style&&t.nodeType||K(t)||J(t))return r(t)?Qt(t,a,e,i,n):t;var o,u={};for(o in t)u[o]=Qt(t[o],a,e,i,n);return u}(e[t],n,a,o,i),i,n,o)&&(i._pt=h=new we(i._pt,a,t,0,1,u.render,u,0,u.priority),i!==c))for(l=i._ptLookup[i._targets.indexOf(a)],f=u._props.length;f--;)l[u._props[f]]=h;return u}function ic(t,r,e,i){var n,a,s=r.ease||i||"power1.inOut";if(K(r))a=e[t]||(e[t]=[]),r.forEach(function(t,e){return a.push({t:e/(r.length-1)*100,v:t,e:s})});else for(n in r)a=e[n]||(e[n]=[]),"ease"===n||a.push({t:parseFloat(t),v:r[n],e:s})}var Zt,Wt,Ht=function _addPropTween(t,e,i,n,a,o,u,h,l,f){s(n)&&(n=n(a||0,t,o));var c,d=t[e],p="get"!==i?i:s(d)?l?t[e.indexOf("set")||!s(t["get"+e.substr(3)])?e:"get"+e.substr(3)](l):t[e]():d,_=s(d)?l?se:ae:ie;if(r(n)&&(~n.indexOf("random(")&&(n=rb(n)),"="===n.charAt(1)&&(!(c=ma(p,n)+(_a(p)||0))&&0!==c||(n=c))),!f||p!==n||Wt)return isNaN(p*n)||""===n?(d||e in t||S(e,n),function _addComplexStringPropTween(t,e,r,i,n,a,s){var o,u,h,l,f,c,d,p,_=new we(this._pt,t,e,0,1,pe,null,n),m=0,g=0;for(_.b=r,_.e=i,r+="",(d=~(i+="").indexOf("random("))&&(i=rb(i)),a&&(a(p=[r,i],t,e),r=p[0],i=p[1]),u=r.match(at)||[];o=at.exec(i);)l=o[0],f=i.substring(m,o.index),h?h=(h+1)%5:"rgba("===f.substr(-5)&&(h=1),l!==u[g++]&&(c=parseFloat(u[g-1])||0,_._pt={_next:_._pt,p:f||1===g?f:",",s:c,c:"="===l.charAt(1)?ma(c,l)-c:parseFloat(l)-c,m:h&&h<4?Math.round:0},m=at.lastIndex);return _.c=m<i.length?i.substring(m,i.length):"",_.fp=s,(st.test(i)||d)&&(_.e=0),this._pt=_}.call(this,t,e,p,n,_,h||Y.stringFilter,l)):(c=new we(this._pt,t,e,+p||0,n-(p||0),"boolean"==typeof d?de:fe,0,_),l&&(c.fp=l),u&&c.modifier(u,this,t),this._pt=c)},$t=function _initTween(t,e,r){var i,n,a,s,o,u,h,l,f,c,d,p,_,m=t.vars,g=m.ease,v=m.startAt,y=m.immediateRender,T=m.lazy,b=m.onUpdate,x=m.runBackwards,k=m.yoyoEase,O=m.keyframes,M=m.autoRevert,C=t._dur,P=t._startAt,S=t._targets,A=t.parent,D=A&&"nested"===A.data?A.vars.targets:S,z="auto"===t._overwrite&&!F,R=t.timeline,E=m.easeReverse||k;if(!R||O&&g||(g="none"),t._ease=jt(g,j.ease),t._rEase=E&&(jt(E)||t._ease),t._from=!R&&!!m.runBackwards,t._from&&(t.ratio=1),!R||O&&!m.stagger){if(p=(l=S[0]?ha(S[0]).harness:0)&&m[l.prop],i=xa(m,dt),P&&(P._zTime<0&&P.progress(1),e<0&&x&&y&&!M?P.render(-1,!0):P.revert(x&&C?ft:lt),P._lazy=0),v){if(Ca(t._startAt=te.set(S,ta({data:"isStart",overwrite:!1,parent:A,immediateRender:!0,lazy:!P&&w(T),startAt:null,delay:0,onUpdate:b&&function(){return At(t,"onUpdate")},stagger:0},v))),t._startAt._dp=0,t._startAt._sat=t,e<0&&(L||!y&&!M)&&t._startAt.revert(ft),y&&C&&e<=0&&r<=0)return void(e&&(t._zTime=e))}else if(x&&C&&!P)if(e&&(y=!1),a=ta({overwrite:!1,data:"isFromStart",lazy:y&&!P&&w(T),immediateRender:y,stagger:0,parent:A},i),p&&(a[l.prop]=p),Ca(t._startAt=te.set(S,a)),t._startAt._dp=0,t._startAt._sat=t,e<0&&(L?t._startAt.revert(ft):t._startAt.render(-1,!0)),t._zTime=e,y){if(!e)return}else _initTween(t._startAt,X,X);for(t._pt=t._ptCache=0,T=C&&w(T)||T&&!C,n=0;n<S.length;n++){if(h=(o=S[n])._gsap||ga(S)[n]._gsap,t._ptLookup[n]=c={},_t[h.id]&&pt.length&&oa(),d=D===S?n:D.indexOf(o),l&&!1!==(f=new l).init(o,p||i,t,d,D)&&(t._pt=s=new we(t._pt,o,f.name,0,1,f.render,f,0,f.priority),f._props.forEach(function(t){c[t]=s}),f.priority&&(u=1)),!l||p)for(a in i)mt[a]&&(f=cc(a,i,t,d,o,D))?f.priority&&(u=1):c[a]=s=Ht.call(t,o,a,"get",i[a],d,D,0,m.stringFilter);t._op&&t._op[n]&&t.kill(o,t._op[n]),z&&t._pt&&(Zt=t,I.killTweensOf(o,c,t.globalTime(e)),_=!t.parent,Zt=0),t._pt&&T&&(_t[h.id]=1)}u&&be(t),t._onInit&&t._onInit(t)}t._onUpdate=b,t._initted=(!t._op||t._pt)&&!_,O&&e<=0&&R.render(q,!0,!0)},Qt=function _parseFuncOrString(t,e,i,n,a){return s(t)?t.call(e,i,n,a):r(t)&&~t.indexOf("random(")?rb(t):t},Jt=Tt+"repeat,repeatDelay,yoyo,repeatRefresh,yoyoEase,easeReverse,autoRevert",Kt={};ja(Jt+",id,stagger,delay,duration,paused,scrollTrigger",function(t){return Kt[t]=1}),Jt=Jt.split(",");var te=function(E){function Tween(e,r,i,n){var a;"number"==typeof r&&(i.duration=r,r=i,i=null);var s,o,u,h,l,f,c,d,p=(a=E.call(this,n?r:ya(r))||this).vars,_=p.duration,m=p.delay,g=p.immediateRender,b=p.stagger,x=p.overwrite,k=p.keyframes,O=p.defaults,M=p.scrollTrigger,C=r.parent||I,P=(K(e)||J(e)?t(e[0]):"length"in r)?[e]:Pt(e);if(a._targets=P.length?ga(P):T("GSAP target "+e+" not found. https://gsap.com",!Y.nullTargetWarn)||[],a._ptLookup=[],a._overwrite=x,k||b||y(_)||y(m)){var S=(r=a.vars).easeReverse||r.yoyoEase;if((s=a.timeline=new Gt({data:"nested",defaults:O||{},targets:C&&"nested"===C.data?C.vars.targets:P})).kill(),s.parent=s._dp=_assertThisInitialized(a),s._start=0,b||y(_)||y(m)){if(h=P.length,c=b&&hb(b),v(b))for(l in b)~Jt.indexOf(l)&&((d=d||{})[l]=b[l]);for(o=0;o<h;o++)(u=xa(r,Kt)).stagger=0,S&&(u.easeReverse=S),d&&bt(u,d),f=P[o],u.duration=+Qt(_,_assertThisInitialized(a),o,f,P),u.delay=(+Qt(m,_assertThisInitialized(a),o,f,P)||0)-a._delay,!b&&1===h&&u.delay&&(a._delay=m=u.delay,a._start+=m,u.delay=0),s.to(f,u,c?c(o,f,P):0),s._ease=Bt.none;s.duration()?_=m=0:a.timeline=0}else if(k){ya(ta(s.vars.defaults,{ease:"none"})),s._ease=jt(k.ease||r.ease||"none");var A,D,z,R=0;if(K(k))k.forEach(function(t){return s.to(P,t,">")}),s.duration();else{for(l in u={},k)"ease"===l||"easeEach"===l||ic(l,k[l],u,k.easeEach);for(l in u)for(A=u[l].sort(function(t,e){return t.t-e.t}),o=R=0;o<A.length;o++)(z={ease:(D=A[o]).e,duration:(D.t-(o?A[o-1].t:0))/100*_})[l]=D.v,s.to(P,z,R),R+=z.duration;s.duration()<_&&s.to({},{duration:_-s.duration()})}}_||a.duration(_=s.duration())}else a.timeline=0;return!0!==x||F||(Zt=_assertThisInitialized(a),I.killTweensOf(P),Zt=0),Na(C,_assertThisInitialized(a),i),r.reversed&&a.reverse(),r.paused&&a.paused(!0),(g||!_&&!k&&a._start===la(C._time)&&w(g)&&function _hasNoPausedAncestors(t){return!t||t._ts&&_hasNoPausedAncestors(t.parent)}(_assertThisInitialized(a))&&"nested"!==C.data)&&(a._tTime=-X,a.render(Math.max(0,-m)||0)),M&&Oa(_assertThisInitialized(a),M),a}_inheritsLoose(Tween,E);var e=Tween.prototype;return e.render=function render(t,e,r){var i,n,a,s,o,u,h,l,f=this._time,c=this._tDur,d=this._dur,p=t<0,_=c-X<t&&!p?c:t<X?0:t;if(d){if(_!==this._tTime||!t||r||!this._initted&&this._tTime||this._startAt&&this._zTime<0!=p||this._lazy){if(i=_,l=this.timeline,this._repeat){if(s=d+this._rDelay,this._repeat<-1&&p)return this.totalTime(100*s+t,e,r);if(i=la(_%s),_===c?(a=this._repeat,i=d):(a=~~(o=la(_/s)))&&a===o?(i=d,a--):d<i&&(i=d),(u=this._yoyo&&1&a)&&(i=d-i),o=wt(this._tTime,s),i===f&&!r&&this._initted&&a===o)return this._tTime=_,this;a!==o&&this.vars.repeatRefresh&&!u&&!this._lock&&i!==s&&this._initted&&(this._lock=r=1,this.render(la(s*a),!0).invalidate()._lock=0)}if(!this._initted){if(Pa(this,p?t:i,r,e,_))return this._tTime=0,this;if(!(f===this._time||r&&this.vars.repeatRefresh&&a!==o))return this;if(d!==this._dur)return this.render(t,e,r)}if(this._rEase){var m=i<f;if(m!==this._inv){var g=m?f:d-f;this._inv=m,this._from&&(this.ratio=1-this.ratio),this._invRatio=this.ratio,this._invTime=f,this._invRecip=g?(m?-1:1)/g:0,this._invScale=m?-this.ratio:1-this.ratio,this._invEase=m?this._rEase:this._ease}this.ratio=h=this._invRatio+this._invScale*this._invEase((i-this._invTime)*this._invRecip)}else this.ratio=h=this._ease(i/d);if(this._from&&(this.ratio=h=1-h),this._tTime=_,this._time=i,!this._act&&this._ts&&(this._act=1,this._lazy=0),!f&&_&&!e&&!o&&(At(this,"onStart"),this._tTime!==_))return this;for(n=this._pt;n;)n.r(h,n.d),n=n._next;l&&l.render(t<0?t:l._dur*l._ease(i/this._dur),e,r)||this._startAt&&(this._zTime=t),this._onUpdate&&!e&&(p&&Fa(this,t,0,r),At(this,"onUpdate")),this._repeat&&a!==o&&this.vars.onRepeat&&!e&&this.parent&&At(this,"onRepeat"),_!==this._tDur&&_||this._tTime!==_||(p&&!this._onUpdate&&Fa(this,t,0,!0),!t&&d||!(_===this._tDur&&0<this._ts||!_&&this._ts<0)||Ca(this,1),e||p&&!f||!(_||f||u)||(At(this,_===c?"onComplete":"onReverseComplete",!0),!this._prom||_<c&&0<this.timeScale()||this._prom()))}}else!function _renderZeroDurationTween(t,e,r,i){var n,a,s,o=t.ratio,u=e<0||!e&&(!t._start&&function _parentPlayheadIsBeforeStart(t){var e=t.parent;return e&&e._ts&&e._initted&&!e._lock&&(e.rawTime()<0||_parentPlayheadIsBeforeStart(e))}(t)&&(t._initted||!xt(t))||(t._ts<0||t._dp._ts<0)&&!xt(t))?0:1,h=t._rDelay,l=0;if(h&&t._repeat&&(l=Mt(0,t._tDur,e),a=wt(l,h),t._yoyo&&1&a&&(u=1-u),a!==wt(t._tTime,h)&&(o=1-u,t.vars.repeatRefresh&&t._initted&&t.invalidate())),u!==o||L||i||t._zTime===X||!e&&t._zTime){if(!t._initted&&Pa(t,e,i,r,l))return;for(s=t._zTime,t._zTime=e||(r?X:0),r=r||e&&!s,t.ratio=u,t._from&&(u=1-u),t._time=0,t._tTime=l,n=t._pt;n;)n.r(u,n.d),n=n._next;e<0&&Fa(t,e,0,!0),t._onUpdate&&!r&&At(t,"onUpdate"),l&&t._repeat&&!r&&t.parent&&At(t,"onRepeat"),(e>=t._tDur||e<0)&&t.ratio===u&&(u&&Ca(t,1),r||L||(At(t,u?"onComplete":"onReverseComplete",!0),t._prom&&t._prom()))}else t._zTime||(t._zTime=e)}(this,t,e,r);return this},e.targets=function targets(){return this._targets},e.invalidate=function invalidate(t){return t&&this.vars.runBackwards||(this._startAt=0),this._pt=this._op=this._onUpdate=this._lazy=this.ratio=0,this._ptLookup=[],this.timeline&&this.timeline.invalidate(t),E.prototype.invalidate.call(this,t)},e.resetTo=function resetTo(t,e,r,i,n){d||Lt.wake(),this._ts||this.play();var a,s=Math.min(this._dur,(this._dp._time-this._start)*this._ts);return this._initted||$t(this,s),a=this._ease(s/this._dur),function _updatePropTweens(t,e,r,i,n,a,s,o){var u,h,l,f,c=(t._pt&&t._ptCache||(t._ptCache={}))[e];if(!c)for(c=t._ptCache[e]=[],l=t._ptLookup,f=t._targets.length;f--;){if((u=l[f][e])&&u.d&&u.d._pt)for(u=u.d._pt;u&&u.p!==e&&u.fp!==e;)u=u._next;if(!u)return Wt=1,t.vars[e]="+=0",$t(t,s),Wt=0,o?T(e+" not eligible for reset. Try splitting into individual properties"):1;c.push(u)}for(f=c.length;f--;)(u=(h=c[f])._pt||h).s=!i&&0!==i||n?u.s+(i||0)+a*u.c:i,u.c=r-u.s,h.e&&(h.e=ka(r)+_a(h.e)),h.b&&(h.b=u.s+_a(h.b))}(this,t,e,r,i,a,s,n)?this.resetTo(t,e,r,i,1):(La(this,0),this.parent||Aa(this._dp,this,"_first","_last",this._dp._sort?"_start":0),this.render(0))},e.kill=function kill(t,e){if(void 0===e&&(e="all"),!(t||e&&"all"!==e))return this._lazy=this._pt=0,this.parent?wb(this):this.scrollTrigger&&this.scrollTrigger.kill(!!L),this;if(this.timeline){var i=this.timeline.totalDuration();return this.timeline.killTweensOf(t,e,Zt&&!0!==Zt.vars.overwrite)._first||wb(this),this.parent&&i!==this.timeline.totalDuration()&&Ua(this,this._dur*this.timeline._tDur/i,0,1),this}var n,a,s,o,u,h,l,f=this._targets,c=t?Pt(t):f,d=this._ptLookup,p=this._pt;if((!e||"all"===e)&&function _arraysMatch(t,e){for(var r=t.length,i=r===e.length;i&&r--&&t[r]===e[r];);return r<0}(f,c))return"all"===e&&(this._pt=0),wb(this);for(n=this._op=this._op||[],"all"!==e&&(r(e)&&(u={},ja(e,function(t){return u[t]=1}),e=u),e=function _addAliasesToVars(t,e){var r,i,n,a,s=t[0]?ha(t[0]).harness:0,o=s&&s.aliases;if(!o)return e;for(i in r=bt({},e),o)if(i in r)for(n=(a=o[i].split(",")).length;n--;)r[a[n]]=r[i];return r}(f,e)),l=f.length;l--;)if(~c.indexOf(f[l]))for(u in a=d[l],"all"===e?(n[l]=e,o=a,s={}):(s=n[l]=n[l]||{},o=e),o)(h=a&&a[u])&&("kill"in h.d&&!0!==h.d.kill(u)||Ba(this,h,"_pt"),delete a[u]),"all"!==s&&(s[u]=1);return this._initted&&!this._pt&&p&&wb(this),this},Tween.to=function to(t,e,r){return new Tween(t,e,r)},Tween.from=function from(t,e){return Ya(1,arguments)},Tween.delayedCall=function delayedCall(t,e,r,i){return new Tween(e,0,{immediateRender:!1,lazy:!1,overwrite:!1,delay:t,onComplete:e,onReverseComplete:e,onCompleteParams:r,onReverseCompleteParams:r,callbackScope:i})},Tween.fromTo=function fromTo(t,e,r){return Ya(2,arguments)},Tween.set=function set(t,e){return e.duration=0,e.repeatDelay||(e.repeat=0),new Tween(t,e)},Tween.killTweensOf=function killTweensOf(t,e,r){return I.killTweensOf(t,e,r)},Tween}(Xt);ta(te.prototype,{_targets:[],_lazy:0,_startAt:0,_op:0,_onInit:0}),ja("staggerTo,staggerFrom,staggerFromTo",function(r){te[r]=function(){var t=new Gt,e=Ct.call(arguments,0);return e.splice("staggerFromTo"===r?5:4,0,0),t[r].apply(t,e)}});function qc(t,e,r){return t.setAttribute(e,r)}function yc(t,e,r,i){i.mSet(t,e,i.m.call(i.tween,r,i.mt),i)}var ie=function _setterPlain(t,e,r){return t[e]=r},ae=function _setterFunc(t,e,r){return t[e](r)},se=function _setterFuncWithParam(t,e,r,i){return t[e](i.fp,r)},ue=function _getSetter(t,e){return s(t[e])?ae:u(t[e])&&t.setAttribute?qc:ie},fe=function _renderPlain(t,e){return e.set(e.t,e.p,Math.round(1e6*(e.s+e.c*t))/1e6,e)},de=function _renderBoolean(t,e){return e.set(e.t,e.p,!!(e.s+e.c*t),e)},pe=function _renderComplexString(t,e){var r=e._pt,i="";if(!t&&e.b)i=e.b;else if(1===t&&e.e)i=e.e;else{for(;r;)i=r.p+(r.m?r.m(r.s+r.c*t):Math.round(1e4*(r.s+r.c*t))/1e4)+i,r=r._next;i+=e.c}e.set(e.t,e.p,i,e)},_e=function _renderPropTweens(t,e){for(var r=e._pt;r;)r.r(t,r.d),r=r._next},ve=function _addPluginModifier(t,e,r,i){for(var n,a=this._pt;a;)n=a._next,a.p===i&&a.modifier(t,e,r),a=n},Te=function _killPropTweensOf(t){for(var e,r,i=this._pt;i;)r=i._next,i.p===t&&!i.op||i.op===t?Ba(this,i,"_pt"):i.dep||(e=1),i=r;return!e},be=function _sortPropTweensByPriority(t){for(var e,r,i,n,a=t._pt;a;){for(e=a._next,r=i;r&&r.pr>a.pr;)r=r._next;(a._prev=r?r._prev:n)?a._prev._next=a:i=a,(a._next=r)?r._prev=a:n=a,a=e}t._pt=i},we=(PropTween.prototype.modifier=function modifier(t,e,r){this.mSet=this.mSet||this.set,this.set=yc,this.m=t,this.mt=r,this.tween=e},PropTween);function PropTween(t,e,r,i,n,a,s,o,u){this.t=e,this.s=i,this.c=n,this.p=r,this.r=a||fe,this.d=s||this,this.set=o||ie,this.pr=u||0,(this._next=t)&&(t._prev=this)}ja(Tt+"parent,duration,ease,delay,overwrite,runBackwards,startAt,yoyo,immediateRender,repeat,repeatDelay,data,paused,reversed,lazy,callbackScope,stringFilter,id,yoyoEase,stagger,inherit,repeatRefresh,keyframes,autoRevert,scrollTrigger,easeReverse",function(t){return dt[t]=1}),ht.TweenMax=ht.TweenLite=te,ht.TimelineLite=ht.TimelineMax=Gt,I=new Gt({sortChildren:!1,defaults:j,autoRemoveChildren:!0,id:"root",smoothChildTiming:!0}),Y.stringFilter=Ib;function Gc(t){return(Oe[t]||Me).map(function(t){return t()})}function Hc(){var t=Date.now(),o=[];2<t-Ce&&(Gc("matchMediaInit"),ke.forEach(function(t){var e,r,i,n,a=t.queries,s=t.conditions;for(r in a)(e=h.matchMedia(a[r]).matches)&&(i=1),e!==s[r]&&(s[r]=e,n=1);n&&(t.revert(),i&&o.push(t))}),Gc("matchMediaRevert"),o.forEach(function(e){return e.onMatch(e,function(t){return e.add(null,t)})}),Ce=t,Gc("matchMedia"))}var xe,ke=[],Oe={},Me=[],Ce=0,Pe=0,Se=((xe=Context.prototype).add=function add(t,i,n){function Lw(){var t,e=l,r=a.selector;return e&&e!==a&&e.data.push(a),n&&(a.selector=fb(n)),l=a,t=i.apply(a,arguments),s(t)&&a._r.push(t),l=e,a.selector=r,a.isReverted=!1,t}s(t)&&(n=i,i=t,t=s);var a=this;return a.last=Lw,t===s?Lw(a,function(t){return a.add(null,t)}):t?a[t]=Lw:Lw},xe.ignore=function ignore(t){var e=l;l=null,t(this),l=e},xe.getTweens=function getTweens(){var e=[];return this.data.forEach(function(t){return t instanceof Context?e.push.apply(e,t.getTweens()):t instanceof te&&!(t.parent&&"nested"===t.parent.data)&&e.push(t)}),e},xe.clear=function clear(){this._r.length=this.data.length=0},xe.kill=function kill(i,t){var n=this;if(i?function(){for(var t,e=n.getTweens(),r=n.data.length;r--;)"isFlip"===(t=n.data[r]).data&&(t.revert(),t.getChildren(!0,!0,!1).forEach(function(t){return e.splice(e.indexOf(t),1)}));for(e.map(function(t){return{g:t._dur||t._delay||t._sat&&!t._sat.vars.immediateRender?t.globalTime(0):-1/0,t:t}}).sort(function(t,e){return e.g-t.g||-1/0}).forEach(function(t){return t.t.revert(i)}),r=n.data.length;r--;)(t=n.data[r])instanceof Gt?"nested"!==t.data&&(t.scrollTrigger&&t.scrollTrigger.revert(),t.kill()):t instanceof te||!t.revert||t.revert(i);n._r.forEach(function(t){return t(i,n)}),n.isReverted=!0}():this.data.forEach(function(t){return t.kill&&t.kill()}),this.clear(),t){for(var e=ke.length;e--;)ke[e].id===this.id&&ke.splice(e,1);this._mqs&&this._mqs.forEach(function(t){return t.removeListener?t.removeListener(Hc):t.removeEventListener("change",Hc)}),this._mqs=null}},xe.revert=function revert(t){this.kill(t||{})},Context);function Context(t,e){this.selector=e&&fb(e),this.data=[],this._r=[],this.isReverted=!1,this.id=Pe++,t&&this.add(t)}var De,Re=((De=MatchMedia.prototype).add=function add(t,e,r){v(t)||(t={matches:t});var i,n,a,s=new Se(0,r||this.scope),o=s.conditions={};for(n in l&&!s.selector&&(s.selector=l.selector),this.contexts.push(s),e=s.add("onMatch",e),s.queries=t)"all"===n?a=1:(i=h.matchMedia(t[n]))&&(ke.indexOf(s)<0&&ke.push(s),(o[n]=i.matches)&&(a=1),i.addListener?i.addListener(Hc):i.addEventListener("change",Hc),(s._mqs||(s._mqs=[])).push(i));return a&&e(s,function(t){return s.add(null,t)}),this},De.revert=function revert(t){this.kill(t||{})},De.kill=function kill(e){this.contexts.forEach(function(t){return t.kill(e,!0)})},MatchMedia);function MatchMedia(t){this.contexts=[],this.scope=t,l&&l.data.push(this)}var Ee={registerPlugin:function registerPlugin(){for(var t=arguments.length,e=new Array(t),r=0;r<t;r++)e[r]=arguments[r];e.forEach(function(t){return zb(t)})},timeline:function timeline(t){return new Gt(t)},getTweensOf:function getTweensOf(t,e){return I.getTweensOf(t,e)},getProperty:function getProperty(i,t,e,n){r(i)&&(i=Pt(i)[0]);var a=ha(i||{}).get,s=e?sa:ra;return"native"===e&&(e=""),i?t?s((mt[t]&&mt[t].get||a)(i,t,e,n)):function(t,e,r){return s((mt[t]&&mt[t].get||a)(i,t,e,r))}:i},quickSetter:function quickSetter(r,e,i){if(1<(r=Pt(r)).length){var n=r.map(function(t){return Fe.quickSetter(t,e,i)}),a=n.length;return function(t){for(var e=a;e--;)n[e](t)}}r=r[0]||{};var s=mt[e],o=ha(r),u=o.harness&&(o.harness.aliases||{})[e]||e,h=s?function(t){var e=new s;c._pt=0,e.init(r,i?t+i:t,c,0,[r]),e.render(1,e),c._pt&&_e(1,c)}:o.set(r,u);return s?h:function(t){return h(r,u,i?t+i:t,o,1)}},quickTo:function quickTo(t,i,e){function ey(t,e,r){return n.resetTo(i,t,e,r)}var r,n=Fe.to(t,ta(((r={})[i]="+=0.1",r.paused=!0,r.stagger=0,r),e||{}));return ey.tween=n,ey},isTweening:function isTweening(t){return 0<I.getTweensOf(t,!0).length},defaults:function defaults(t){return t&&t.ease&&(t.ease=jt(t.ease,j.ease)),wa(j,t||{})},config:function config(t){return wa(Y,t||{})},registerEffect:function registerEffect(t){var i=t.name,n=t.effect,e=t.plugins,a=t.defaults,r=t.extendTimeline;(e||"").split(",").forEach(function(t){return t&&!mt[t]&&!ht[t]&&T(i+" effect requires "+t+" plugin.")}),gt[i]=function(t,e,r){return n(Pt(t),ta(e||{},a),r)},r&&(Gt.prototype[i]=function(t,e,r){return this.add(gt[i](t,v(e)?e:(r=e)&&{},this),r)})},registerEase:function registerEase(t,e){Bt[t]=jt(e)},parseEase:function parseEase(t,e){return arguments.length?jt(t,e):Bt},getById:function getById(t){return I.getById(t)},exportRoot:function exportRoot(t,e){void 0===t&&(t={});var r,i,n=new Gt(t);for(n.smoothChildTiming=w(t.smoothChildTiming),I.remove(n),n._dp=0,n._time=n._tTime=I._time,r=I._first;r;)i=r._next,!e&&!r._dur&&r instanceof te&&r.vars.onComplete===r._targets[0]||Na(n,r,r._start-r._delay),r=i;return Na(I,n,0),n},context:function context(t,e){return t?new Se(t,e):l},matchMedia:function matchMedia(t){return new Re(t)},matchMediaRefresh:function matchMediaRefresh(){return ke.forEach(function(t){var e,r,i=t.conditions;for(r in i)i[r]&&(i[r]=!1,e=1);e&&t.revert()})||Hc()},addEventListener:function addEventListener(t,e){var r=Oe[t]||(Oe[t]=[]);~r.indexOf(e)||r.push(e)},removeEventListener:function removeEventListener(t,e){var r=Oe[t],i=r&&r.indexOf(e);0<=i&&r.splice(i,1)},utils:{wrap:function wrap(e,t,r){var i=t-e;return K(e)?ob(e,wrap(0,e.length),t):Za(r,function(t){return(i+(t-e)%i)%i+e})},wrapYoyo:function wrapYoyo(e,t,r){var i=t-e,n=2*i;return K(e)?ob(e,wrapYoyo(0,e.length-1),t):Za(r,function(t){return e+(i<(t=(n+(t-e)%n)%n||0)?n-t:t)})},distribute:hb,random:kb,snap:jb,normalize:function normalize(t,e,r){return St(t,e,0,1,r)},getUnit:_a,clamp:function clamp(e,r,t){return Za(t,function(t){return Mt(e,r,t)})},splitColor:Db,toArray:Pt,selector:fb,mapRange:St,pipe:function pipe(){for(var t=arguments.length,e=new Array(t),r=0;r<t;r++)e[r]=arguments[r];return function(t){return e.reduce(function(t,e){return e(t)},t)}},unitize:function unitize(e,r){return function(t){return e(parseFloat(t))+(r||_a(t))}},interpolate:function interpolate(e,i,t,n){var a=isNaN(e+i)?0:function(t){return(1-t)*e+t*i};if(!a){var s,o,u,h,l,f=r(e),c={};if(!0===t&&(n=1)&&(t=null),f)e={p:e},i={p:i};else if(K(e)&&!K(i)){for(u=[],h=e.length,l=h-2,o=1;o<h;o++)u.push(interpolate(e[o-1],e[o]));h--,a=function func(t){t*=h;var e=Math.min(l,~~t);return u[e](t-e)},t=i}else n||(e=bt(K(e)?[]:{},e));if(!u){for(s in i)Ht.call(c,e,s,"get",i[s]);a=function func(t){return _e(t,c)||(f?e.p:e)}}}return Za(t,a)},shuffle:gb},install:R,effects:gt,ticker:Lt,updateRoot:Gt.updateRoot,plugins:mt,globalTimeline:I,core:{PropTween:we,globals:U,Tween:te,Timeline:Gt,Animation:Xt,getCache:ha,_removeLinkedListItem:Ba,reverting:function reverting(){return L},context:function context(t){return t&&l&&(l.data.push(t),t._ctx=l),l},suppressOverwrites:function suppressOverwrites(t){return F=t}}};ja("to,from,fromTo,delayedCall,set,killTweensOf",function(t){return Ee[t]=te[t]}),Lt.add(Gt.updateRoot),c=Ee.to({},{duration:0});function Lc(t,e){for(var r=t._pt;r&&r.p!==e&&r.op!==e&&r.fp!==e;)r=r._next;return r}function Nc(t,a){return{name:t,headless:1,rawVars:1,init:function init(t,n,e){e._onInit=function(t){var e,i;if(r(n)&&(e={},ja(n,function(t){return e[t]=1}),n=e),a){for(i in e={},n)e[i]=a(n[i]);n=e}!function _addModifiers(t,e){var r,i,n,a=t._targets;for(r in e)for(i=a.length;i--;)(n=(n=t._ptLookup[i][r])&&n.d)&&(n._pt&&(n=Lc(n,r)),n&&n.modifier&&n.modifier(e[r],t,a[i],r))}(t,n)}}}}var Fe=Ee.registerPlugin({name:"attr",init:function init(t,e,r,i,n){var a,s,o;for(a in this.tween=r,e)o=t.getAttribute(a)||"",(s=this.add(t,"setAttribute",(o||0)+"",e[a],i,n,0,0,a)).op=a,s.b=o,this._props.push(a)},render:function render(t,e){for(var r=e._pt;r;)L?r.set(r.t,r.p,r.b,r):r.r(t,r.d),r=r._next}},{name:"endArray",headless:1,init:function init(t,e){for(var r=e.length;r--;)this.add(t,r,t[r]||0,e[r],0,0,0,0,0,1)}},Nc("roundProps",ib),Nc("modifiers"),Nc("snap",jb))||Ee;te.version=Gt.version=Fe.version="3.15.1",o=1,x()&&It();function xd(t,e){return e.set(e.t,e.p,Math.round(1e4*(e.s+e.c*t))/1e4+e.u,e)}function yd(t,e){return e.set(e.t,e.p,1===t?e.e:Math.round(1e4*(e.s+e.c*t))/1e4+e.u,e)}function zd(t,e){return e.set(e.t,e.p,t?Math.round(1e4*(e.s+e.c*t))/1e4+e.u:e.b,e)}function Ad(t,e){return e.set(e.t,e.p,1===t?e.e:t?Math.round(1e4*(e.s+e.c*t))/1e4+e.u:e.b,e)}function Bd(t,e){var r=e.s+e.c*t;e.set(e.t,e.p,~~(r+(r<0?-.5:.5))+e.u,e)}function Cd(t,e){return e.set(e.t,e.p,t?e.e:e.b,e)}function Dd(t,e){return e.set(e.t,e.p,1!==t?e.b:e.e,e)}function Ed(t,e,r){return t.style[e]=r}function Fd(t,e,r){return t.style.setProperty(e,r)}function Gd(t,e,r){return t._gsap[e]=r}function Hd(t,e,r){return t._gsap.scaleX=t._gsap.scaleY=r}function Id(t,e,r,i,n){var a=t._gsap;a.scaleX=a.scaleY=r,a.renderTransform(n,a)}function Jd(t,e,r,i,n){var a=t._gsap;a[e]=r,a.renderTransform(n,a)}function Md(t,e){var r=this,i=this.target,n=i.style,a=i._gsap;if(t in ur&&n){if(this.tfm=this.tfm||{},"transform"===t)return _r.transform.split(",").forEach(function(t){return Md.call(r,t,e)});if(~(t=_r[t]||t).indexOf(",")?t.split(",").forEach(function(t){return r.tfm[t]=wr(i,t)}):this.tfm[t]=a.x?a[t]:wr(i,t),t===gr&&(this.tfm.zOrigin=a.zOrigin),0<=this.props.indexOf(mr))return;a.svg&&(this.svgo=i.getAttribute("data-svg-origin"),this.props.push(gr,e,"")),t=mr}(n||e)&&this.props.push(t,e,n[t])}function Nd(t){t.translate&&(t.removeProperty("translate"),t.removeProperty("scale"),t.removeProperty("rotate"))}function Od(){var t,e,r=this.props,i=this.target,n=i.style,a=i._gsap;for(t=0;t<r.length;t+=3)r[t+1]?2===r[t+1]?i[r[t]](r[t+2]):i[r[t]]=r[t+2]:r[t+2]?n[r[t]]=r[t+2]:n.removeProperty("--"===r[t].substr(0,2)?r[t]:r[t].replace(cr,"-$1").toLowerCase());if(this.tfm){for(e in this.tfm)a[e]=this.tfm[e];a.svg&&(a.renderTransform(),i.setAttribute("data-svg-origin",this.svgo||"")),(t=je())&&t.isStart||n[mr]||(Nd(n),a.zOrigin&&n[gr]&&(n[gr]+=" "+a.zOrigin+"px",a.zOrigin=0,a.renderTransform()),a.uncache=1)}}function Pd(t,e){var r={target:t,props:[],revert:Od,save:Md};return t._gsap||Fe.core.getCache(t),e&&t.style&&t.nodeType&&e.split(",").forEach(function(t){return r.save(t)}),r}function Rd(t,e){var r=Ie.createElementNS?Ie.createElementNS((e||"http://www.w3.org/1999/xhtml").replace(/^https/,"http"),t):Ie.createElement(t);return r&&r.style?r:Ie.createElement(t)}function Sd(t,e,r){var i=getComputedStyle(t);return i[e]||i.getPropertyValue(e.replace(cr,"-$1").toLowerCase())||i.getPropertyValue(e)||!r&&Sd(t,yr(e)||e,1)||""}function Vd(){(function _windowExists(){return"undefined"!=typeof window})()&&window.document&&(Le=window,Ie=Le.document,Be=Ie.documentElement,Ue=Rd("div")||{style:{}},Rd("div"),mr=yr(mr),gr=mr+"Origin",Ue.style.cssText="border-width:0;line-height:0;position:absolute;padding:0",Ve=!!yr("perspective"),je=Fe.core.reverting,Ne=1)}function Wd(t){var e,r=t.ownerSVGElement,i=Rd("svg",r&&r.getAttribute("xmlns")||"http://www.w3.org/2000/svg"),n=t.cloneNode(!0);n.style.display="block",i.appendChild(n),Be.appendChild(i);try{e=n.getBBox()}catch(t){}return i.removeChild(n),Be.removeChild(i),e}function Xd(t,e){for(var r=e.length;r--;)if(t.hasAttribute(e[r]))return t.getAttribute(e[r])}function Yd(e){var r,i;try{r=e.getBBox()}catch(t){r=Wd(e),i=1}return r&&(r.width||r.height)||i||(r=Wd(e)),!r||r.width||r.x||r.y?r:{x:+Xd(e,["x","cx","x1"])||0,y:+Xd(e,["y","cy","y1"])||0,width:0,height:0}}function Zd(t){return!(!t.getCTM||t.parentNode&&!t.ownerSVGElement||!Yd(t))}function $d(t,e){if(e){var r,i=t.style;e in ur&&e!==gr&&(e=mr),i.removeProperty?("ms"!==(r=e.substr(0,2))&&"webkit"!==e.substr(0,6)||(e="-"+e),i.removeProperty("--"===r?e:e.replace(cr,"-$1").toLowerCase())):i.removeAttribute(e)}}function _d(t,e,r,i,n,a){var s=new we(t._pt,e,r,0,1,a?Dd:Cd);return(t._pt=s).b=i,s.e=n,t._props.push(r),s}function ce(t,e,r,i){var n,a,s,o,u=parseFloat(r)||0,h=(r+"").trim().substr((u+"").length)||"px",l=Ue.style,f=dr.test(e),c="svg"===t.tagName.toLowerCase(),d=(c?"client":"offset")+(f?"Width":"Height"),p="px"===i,_="%"===i;if(i===h||!u||Tr[i]||Tr[h])return u;if("px"===h||p||(u=ce(t,e,r,"px")),o=t.getCTM&&Zd(t),(_||"%"===h)&&(ur[e]||~e.indexOf("adius")))return n=o?t.getBBox()[f?"width":"height"]:t[d],ka(_?u/n*100:u/100*n);if(l[f?"width":"height"]=100+(p?h:i),a="rem"!==i&&~e.indexOf("adius")||"em"===i&&t.appendChild&&!c?t:t.parentNode,o&&(a=(t.ownerSVGElement||{}).parentNode),a&&a!==Ie&&a.appendChild||(a=Ie.body),(s=a._gsap)&&_&&s.width&&f&&s.time===Lt.time&&!s.uncache)return ka(u/s.width*100);if(!_||"height"!==e&&"width"!==e)!_&&"%"!==h||br[Sd(a,"display")]||(l.position=Sd(t,"position")),a===t&&(l.position="static"),a.appendChild(Ue),n=Ue[d],a.removeChild(Ue),l.position="absolute";else{var m=t.style[e];t.style[e]=100+i,n=t[d],m?t.style[e]=m:$d(t,e)}return f&&_&&((s=ha(a)).time=Lt.time,s.width=a[d]),ka(p?n*u/100:n&&u?100/n*u:0)}function ee(t,e,r,i){if(!r||"none"===r){var n=yr(e,t,1),a=n&&Sd(t,n,1);a&&a!==r?(e=n,r=a):"borderColor"===e&&(r=Sd(t,"borderTopColor"))}var s,o,u,h,l,f,c,d,p,_,m,g=new we(this._pt,t.style,e,0,1,pe),v=0,y=0;if(g.b=r,g.e=i,r+="","var(--"===(i+="").substring(0,6)&&(i=Sd(t,i.substring(4,i.indexOf(")")))),"auto"===i&&(f=t.style[e],t.style[e]=i,i=Sd(t,e)||i,f?t.style[e]=f:$d(t,e)),Ib(s=[r,i]),i=s[1],u=(r=s[0]).match(nt)||[],(i.match(nt)||[]).length){for(;o=nt.exec(i);)c=o[0],p=i.substring(v,o.index),l?l=(l+1)%5:"rgba("!==p.substr(-5)&&"hsla("!==p.substr(-5)||(l=1),c!==(f=u[y++]||"")&&(h=parseFloat(f)||0,m=f.substr((h+"").length),"="===c.charAt(1)&&(c=ma(h,c)+m),d=parseFloat(c),_=c.substr((d+"").length),v=nt.lastIndex-_.length,_||(_=_||Y.units[e]||m,v===i.length&&(i+=_,g.e+=_)),m!==_&&(h=ce(t,e,f,_)||0),g._pt={_next:g._pt,p:p||1===y?p:",",s:h,c:d-h,m:l&&l<4||"zIndex"===e?Math.round:0});g.c=v<i.length?i.substring(v,i.length):""}else g.r="display"===e&&"none"===i?Dd:Cd;return st.test(i)&&(g.e=0),this._pt=g}function ge(t){var e=t.split(" "),r=e[0],i=e[1]||"50%";return"top"!==r&&"bottom"!==r&&"left"!==i&&"right"!==i||(t=r,r=i,i=t),e[0]=xr[r]||r,e[1]=xr[i]||i,e.join(" ")}function he(t,e){if(e.tween&&e.tween._time===e.tween._dur){var r,i,n,a=e.t,s=a.style,o=e.u,u=a._gsap;if("all"===o||!0===o)s.cssText="",i=1;else for(n=(o=o.split(",")).length;-1<--n;)r=o[n],ur[r]&&(i=1,r="transformOrigin"===r?gr:mr),$d(a,r);i&&($d(a,mr),u&&(u.svg&&a.removeAttribute("transform"),s.scale=s.rotate=s.translate="none",Cr(a,1),u.uncache=1,Nd(s)))}}function le(t){return"matrix(1, 0, 0, 1, 0, 0)"===t||"none"===t||!t}function me(t){var e=Sd(t,mr);return le(e)?Or:e.substr(7).match(it).map(ka)}function ne(t,e){var r,i,n,a,s=t._gsap||ha(t),o=t.style,u=me(t);return s.svg&&t.getAttribute("transform")?"1,0,0,1,0,0"===(u=[(n=t.transform.baseVal.consolidate().matrix).a,n.b,n.c,n.d,n.e,n.f]).join(",")?Or:u:(u!==Or||t.offsetParent||t===Be||s.svg||(n=o.display,o.display="block",(r=t.parentNode)&&(t.offsetParent||t.getBoundingClientRect().width)||(a=1,i=t.nextElementSibling,Be.appendChild(t)),u=me(t),n?o.display=n:$d(t,"display"),a&&(i?r.insertBefore(t,i):r?r.appendChild(t):Be.removeChild(t))),e&&6<u.length?[u[0],u[1],u[4],u[5],u[12],u[13]]:u)}function oe(t,e,r,i,n,a){var s,o,u,h=t._gsap,l=n||ne(t,!0),f=h.xOrigin||0,c=h.yOrigin||0,d=h.xOffset||0,p=h.yOffset||0,_=l[0],m=l[1],g=l[2],v=l[3],y=l[4],T=l[5],b=e.split(" "),w=parseFloat(b[0])||0,x=parseFloat(b[1])||0;r?l!==Or&&(o=_*v-m*g)&&(u=w*(-m/o)+x*(_/o)-(_*T-m*y)/o,w=w*(v/o)+x*(-g/o)+(g*T-v*y)/o,x=u):(w=(s=Yd(t)).x+(~b[0].indexOf("%")?w/100*s.width:w),x=s.y+(~(b[1]||b[0]).indexOf("%")?x/100*s.height:x)),i||!1!==i&&h.smooth?(y=w-f,T=x-c,h.xOffset=d+(y*_+T*g)-y,h.yOffset=p+(y*m+T*v)-T):h.xOffset=h.yOffset=0,h.xOrigin=w,h.yOrigin=x,h.smooth=!!i,h.origin=e,h.originIsAbsolute=!!r,t.style[gr]="0px 0px",a&&(_d(a,h,"xOrigin",f,w),_d(a,h,"yOrigin",c,x),_d(a,h,"xOffset",d,h.xOffset),_d(a,h,"yOffset",p,h.yOffset)),t.setAttribute("data-svg-origin",w+" "+x)}function re(t,e,r){var i=_a(e);return ka(parseFloat(e)+parseFloat(ce(t,"x",r+"px",i)))+i}function ye(t,e,i,n,a){var s,o,u=360,h=r(a),l=parseFloat(a)*(h&&~a.indexOf("rad")?hr:1)-n,f=n+l+"deg";return h&&("short"===(s=a.split("_")[1])&&(l%=u)!==l%180&&(l+=l<0?u:-u),"cw"===s&&l<0?l=(l+36e9)%u-~~(l/u)*u:"ccw"===s&&0<l&&(l=(l-36e9)%u-~~(l/u)*u)),t._pt=o=new we(t._pt,e,i,n,l,yd),o.e=f,o.u="deg",t._props.push(i),o}function ze(t,e){for(var r in e)t[r]=e[r];return t}function Ae(t,e,r){var i,n,a,s,o,u,h,l=ze({},r._gsap),f=r.style;for(n in l.svg?(a=r.getAttribute("transform"),r.setAttribute("transform",""),f[mr]=e,i=Cr(r,1),$d(r,mr),r.setAttribute("transform",a)):(a=getComputedStyle(r)[mr],f[mr]=e,i=Cr(r,1),f[mr]=a),ur)(a=l[n])!==(s=i[n])&&"perspective,force3D,transformOrigin,svgOrigin".indexOf(n)<0&&(o=_a(a)!==(h=_a(s))?ce(r,n,a,h):parseFloat(a),u=parseFloat(s),t._pt=new we(t._pt,i,n,o,u-o,xd),t._pt.u=h||0,t._props.push(n));ze(i,l)}var Le,Ie,Be,Ne,Ue,Ye,je,Ve,qe=Bt.Power0,Xe=Bt.Power1,Ge=Bt.Power2,Ze=Bt.Power3,We=Bt.Power4,He=Bt.Linear,$e=Bt.Quad,Qe=Bt.Cubic,Je=Bt.Quart,Ke=Bt.Quint,tr=Bt.Strong,er=Bt.Elastic,rr=Bt.Back,ir=Bt.SteppedEase,nr=Bt.Bounce,ar=Bt.Sine,sr=Bt.Expo,or=Bt.Circ,ur={},hr=180/Math.PI,lr=Math.PI/180,fr=Math.atan2,cr=/([A-Z])/g,dr=/(left|right|width|margin|padding|x)/i,pr=/[\s,\(]\S/,_r={autoAlpha:"opacity,visibility",scale:"scaleX,scaleY",alpha:"opacity"},mr="transform",gr=mr+"Origin",vr="O,Moz,ms,Ms,Webkit".split(","),yr=function _checkPropPrefix(t,e,r){var i=(e||Ue).style,n=5;if(t in i&&!r)return t;for(t=t.charAt(0).toUpperCase()+t.substr(1);n--&&!(vr[n]+t in i););return n<0?null:(3===n?"ms":0<=n?vr[n]:"")+t},Tr={deg:1,rad:1,turn:1},br={grid:1,flex:1},wr=function _get(t,e,r,i){var n;return Ne||Vd(),e in _r&&"transform"!==e&&~(e=_r[e]).indexOf(",")&&(e=e.split(",")[0]),ur[e]&&"transform"!==e?(n=Cr(t,i),n="transformOrigin"!==e?n[e]:n.svg?n.origin:Pr(Sd(t,gr))+" "+n.zOrigin+"px"):(n=t.style[e])&&"auto"!==n&&!i&&!~(n+"").indexOf("calc(")||(n=kr[e]&&kr[e](t,e,r)||Sd(t,e)||ia(t,e)||("opacity"===e?1:0)),r&&!~(n+"").trim().indexOf(" ")?ce(t,e,n,r)+r:n},xr={top:"0%",bottom:"100%",left:"0%",right:"100%",center:"50%"},kr={clearProps:function clearProps(t,e,r,i,n){if("isFromStart"!==n.data){var a=t._pt=new we(t._pt,e,r,0,0,he);return a.u=i,a.pr=-10,a.tween=n,t._props.push(r),1}}},Or=[1,0,0,1,0,0],Mr={},Cr=function _parseTransform(t,e){var r=t._gsap||new qt(t);if("x"in r&&!e&&!r.uncache)return r;var i,n,a,s,o,u,h,l,f,c,d,p,_,m,g,v,y,T,b,w,x,k,O,M,C,P,S,A,D,z,R,E,F=t.style,L=r.scaleX<0,I="deg",B=getComputedStyle(t),N=Sd(t,gr)||"0";return i=n=a=u=h=l=f=c=d=0,s=o=1,r.svg=!(!t.getCTM||!Zd(t)),B.translate&&("none"===B.translate&&"none"===B.scale&&"none"===B.rotate||(F[mr]=("none"!==B.translate?"translate3d("+(B.translate+" 0 0").split(" ").slice(0,3).join(", ")+") ":"")+("none"!==B.rotate?"rotate("+B.rotate+") ":"")+("none"!==B.scale?"scale("+B.scale.split(" ").join(",")+") ":"")+("none"!==B[mr]?B[mr]:"")),F.scale=F.rotate=F.translate="none"),m=ne(t,r.svg),r.svg&&(M=r.uncache?(C=t.getBBox(),N=r.xOrigin-C.x+"px "+(r.yOrigin-C.y)+"px",""):!e&&t.getAttribute("data-svg-origin"),oe(t,M||N,!!M||r.originIsAbsolute,!1!==r.smooth,m)),p=r.xOrigin||0,_=r.yOrigin||0,m!==Or&&(T=m[0],b=m[1],w=m[2],x=m[3],i=k=m[4],n=O=m[5],6===m.length?(s=Math.sqrt(T*T+b*b),o=Math.sqrt(x*x+w*w),u=T||b?fr(b,T)*hr:0,(f=w||x?fr(w,x)*hr+u:0)&&(o*=Math.abs(Math.cos(f*lr))),r.svg&&(i-=p-(p*T+_*w),n-=_-(p*b+_*x))):(E=m[6],z=m[7],S=m[8],A=m[9],D=m[10],R=m[11],i=m[12],n=m[13],a=m[14],h=(g=fr(E,D))*hr,g&&(M=k*(v=Math.cos(-g))+S*(y=Math.sin(-g)),C=O*v+A*y,P=E*v+D*y,S=k*-y+S*v,A=O*-y+A*v,D=E*-y+D*v,R=z*-y+R*v,k=M,O=C,E=P),l=(g=fr(-w,D))*hr,g&&(v=Math.cos(-g),R=x*(y=Math.sin(-g))+R*v,T=M=T*v-S*y,b=C=b*v-A*y,w=P=w*v-D*y),u=(g=fr(b,T))*hr,g&&(M=T*(v=Math.cos(g))+b*(y=Math.sin(g)),C=k*v+O*y,b=b*v-T*y,O=O*v-k*y,T=M,k=C),h&&359.9<Math.abs(h)+Math.abs(u)&&(h=u=0,l=180-l),s=ka(Math.sqrt(T*T+b*b+w*w)),o=ka(Math.sqrt(O*O+E*E)),g=fr(k,O),f=2e-4<Math.abs(g)?g*hr:0,d=R?1/(R<0?-R:R):0),r.svg&&(M=t.getAttribute("transform"),r.forceCSS=t.setAttribute("transform","")||!le(Sd(t,mr)),M&&t.setAttribute("transform",M))),90<Math.abs(f)&&Math.abs(f)<270&&(L?(s*=-1,f+=u<=0?180:-180,u+=u<=0?180:-180):(o*=-1,f+=f<=0?180:-180)),e=e||r.uncache,r.x=i-((r.xPercent=i&&(!e&&r.xPercent||(Math.round(t.offsetWidth/2)===Math.round(-i)?-50:0)))?t.offsetWidth*r.xPercent/100:0)+"px",r.y=n-((r.yPercent=n&&(!e&&r.yPercent||(Math.round(t.offsetHeight/2)===Math.round(-n)?-50:0)))?t.offsetHeight*r.yPercent/100:0)+"px",r.z=a+"px",r.scaleX=ka(s),r.scaleY=ka(o),r.rotation=ka(u)+I,r.rotationX=ka(h)+I,r.rotationY=ka(l)+I,r.skewX=f+I,r.skewY=c+I,r.transformPerspective=d+"px",(r.zOrigin=parseFloat(N.split(" ")[2])||!e&&r.zOrigin||0)&&(F[gr]=Pr(N)),r.xOffset=r.yOffset=0,r.force3D=Y.force3D,r.renderTransform=r.svg?Er:Ve?Rr:Sr,r.uncache=0,r},Pr=function _firstTwoOnly(t){return(t=t.split(" "))[0]+" "+t[1]},Sr=function _renderNon3DTransforms(t,e){e.z="0px",e.rotationY=e.rotationX="0deg",e.force3D=0,Rr(t,e)},Ar="0deg",Dr="0px",zr=") ",Rr=function _renderCSSTransforms(t,e){var r=e||this,i=r.xPercent,n=r.yPercent,a=r.x,s=r.y,o=r.z,u=r.rotation,h=r.rotationY,l=r.rotationX,f=r.skewX,c=r.skewY,d=r.scaleX,p=r.scaleY,_=r.transformPerspective,m=r.force3D,g=r.target,v=r.zOrigin,y="",T="auto"===m&&t&&1!==t||!0===m;if(v&&(l!==Ar||h!==Ar)){var b,w=parseFloat(h)*lr,x=Math.sin(w),k=Math.cos(w);w=parseFloat(l)*lr,b=Math.cos(w),a=re(g,a,x*b*-v),s=re(g,s,-Math.sin(w)*-v),o=re(g,o,k*b*-v+v)}_!==Dr&&(y+="perspective("+_+zr),(i||n)&&(y+="translate("+i+"%, "+n+"%) "),!T&&a===Dr&&s===Dr&&o===Dr||(y+=o!==Dr||T?"translate3d("+a+", "+s+", "+o+") ":"translate("+a+", "+s+zr),u!==Ar&&(y+="rotate("+u+zr),h!==Ar&&(y+="rotateY("+h+zr),l!==Ar&&(y+="rotateX("+l+zr),f===Ar&&c===Ar||(y+="skew("+f+", "+c+zr),1===d&&1===p||(y+="scale("+d+", "+p+zr),g.style[mr]=y||"translate(0, 0)"},Er=function _renderSVGTransforms(t,e){var r,i,n,a,s,o=e||this,u=o.xPercent,h=o.yPercent,l=o.x,f=o.y,c=o.rotation,d=o.skewX,p=o.skewY,_=o.scaleX,m=o.scaleY,g=o.target,v=o.xOrigin,y=o.yOrigin,T=o.xOffset,b=o.yOffset,w=o.forceCSS,x=parseFloat(l),k=parseFloat(f);c=parseFloat(c),d=parseFloat(d),(p=parseFloat(p))&&(d+=p=parseFloat(p),c+=p),c||d?(c*=lr,d*=lr,r=Math.cos(c)*_,i=Math.sin(c)*_,n=Math.sin(c-d)*-m,a=Math.cos(c-d)*m,d&&(p*=lr,s=Math.tan(d-p),n*=s=Math.sqrt(1+s*s),a*=s,p&&(s=Math.tan(p),r*=s=Math.sqrt(1+s*s),i*=s)),r=ka(r),i=ka(i),n=ka(n),a=ka(a)):(r=_,a=m,i=n=0),(x&&!~(l+"").indexOf("px")||k&&!~(f+"").indexOf("px"))&&(x=ce(g,"x",l,"px"),k=ce(g,"y",f,"px")),(v||y||T||b)&&(x=ka(x+v-(v*r+y*n)+T),k=ka(k+y-(v*i+y*a)+b)),(u||h)&&(s=g.getBBox(),x=ka(x+u/100*s.width),k=ka(k+h/100*s.height)),s="matrix("+r+","+i+","+n+","+a+","+x+","+k+")",g.setAttribute("transform",s),w&&(g.style[mr]=s)};ja("padding,margin,Width,Radius",function(e,r){var t="Right",i="Bottom",n="Left",o=(r<3?["Top",t,i,n]:["Top"+n,"Top"+t,i+t,i+n]).map(function(t){return r<2?e+t:"border"+t+e});kr[1<r?"border"+e:e]=function(e,t,r,i,n){var a,s;if(arguments.length<4)return a=o.map(function(t){return wr(e,t,r)}),5===(s=a.join(" ")).split(a[0]).length?a[0]:s;a=(i+"").split(" "),s={},o.forEach(function(t,e){return s[t]=a[e]=a[e]||a[(e-1)/2|0]}),e.init(t,s,n)}});var Fr,Lr,Ir,Br={name:"css",register:Vd,targetTest:function targetTest(t){return t.style&&t.nodeType},init:function init(t,e,i,n,a){var s,o,u,h,l,f,c,d,p,_,m,g,v,y,T,b,w,x=this._props,k=t.style,O=i.vars.startAt;for(c in Ne||Vd(),this.styles=this.styles||Pd(t),b=this.styles.props,this.tween=i,e)if("autoRound"!==c&&(o=e[c],!mt[c]||!cc(c,e,i,n,t,a)))if(l=typeof o,f=kr[c],"function"===l&&(l=typeof(o=o.call(i,n,t,a))),"string"===l&&~o.indexOf("random(")&&(o=rb(o)),f)f(this,t,c,o,i)&&(T=1);else if("--"===c.substr(0,2))s=(getComputedStyle(t).getPropertyValue(c)+"").trim(),o+="",Et.lastIndex=0,Et.test(s)||(d=_a(s),(p=_a(o))?d!==p&&(s=ce(t,c,s,p)+p):d&&(o+=d)),this.add(k,"setProperty",s,o,n,a,0,0,c),x.push(c),b.push(c,0,k[c]);else if("undefined"!==l){if(O&&c in O?(s="function"==typeof O[c]?O[c].call(i,n,t,a):O[c],r(s)&&~s.indexOf("random(")&&(s=rb(s)),_a(s+"")||"auto"===s||(s+=Y.units[c]||_a(wr(t,c))||""),"="===(s+"").charAt(1)&&(s=wr(t,c))):s=wr(t,c),h=parseFloat(s),(_="string"===l&&"="===o.charAt(1)&&o.substr(0,2))&&(o=o.substr(2)),u=parseFloat(o),c in _r&&("autoAlpha"===c&&(1===h&&"hidden"===wr(t,"visibility")&&u&&(h=0),b.push("visibility",0,k.visibility),_d(this,k,"visibility",h?"inherit":"hidden",u?"inherit":"hidden",!u)),"scale"!==c&&"transform"!==c&&~(c=_r[c]).indexOf(",")&&(c=c.split(",")[0])),m=c in ur){if(this.styles.save(c),w=o,"string"===l&&"var(--"===o.substring(0,6)){if("calc("===(o=Sd(t,o.substring(4,o.indexOf(")")))).substring(0,5)){var M=t.style.perspective;t.style.perspective=o,o=Sd(t,"perspective"),M?t.style.perspective=M:$d(t,"perspective")}u=parseFloat(o)}if(g||((v=t._gsap).renderTransform&&!e.parseTransform||Cr(t,e.parseTransform),y=!1!==e.smoothOrigin&&v.smooth,(g=this._pt=new we(this._pt,k,mr,0,1,v.renderTransform,v,0,-1)).dep=1),"scale"===c)this._pt=new we(this._pt,v,"scaleY",v.scaleY,(_?ma(v.scaleY,_+u):u)-v.scaleY||0,xd),this._pt.u=0,x.push("scaleY",c),c+="X";else{if("transformOrigin"===c){b.push(gr,0,k[gr]),o=ge(o),v.svg?oe(t,o,0,y,0,this):((p=parseFloat(o.split(" ")[2])||0)!==v.zOrigin&&_d(this,v,"zOrigin",v.zOrigin,p),_d(this,k,c,Pr(s),Pr(o)));continue}if("svgOrigin"===c){oe(t,o,1,y,0,this);continue}if(c in Mr){ye(this,v,c,h,_?ma(h,_+o):o);continue}if("smoothOrigin"===c){_d(this,v,"smooth",v.smooth,o);continue}if("force3D"===c){v[c]=o;continue}if("transform"===c){Ae(this,o,t);continue}}}else c in k||(c=yr(c)||c);if(m||(u||0===u)&&(h||0===h)&&!pr.test(o)&&c in k)u=u||0,(d=(s+"").substr((h+"").length))!==(p=_a(o)||(c in Y.units?Y.units[c]:d))&&(h=ce(t,c,s,p)),this._pt=new we(this._pt,m?v:k,c,h,(_?ma(h,_+u):u)-h,m||"px"!==p&&"zIndex"!==c||!1===e.autoRound?xd:Bd),this._pt.u=p||0,m&&w!==o?(this._pt.b=s,this._pt.e=w,this._pt.r=Ad):d!==p&&"%"!==p&&(this._pt.b=s,this._pt.r=zd);else if(c in k)ee.call(this,t,c,s,_?_+o:o);else if(c in t)this.add(t,c,s||t[c],_?_+o:o,n,a);else if("parseTransform"!==c){S(c,o);continue}m||(c in k?b.push(c,0,k[c]):"function"==typeof t[c]?b.push(c,2,t[c]()):b.push(c,1,s||t[c])),x.push(c)}T&&be(this)},render:function render(t,e){if(e.tween._time||!je())for(var r=e._pt;r;)r.r(t,r.d),r=r._next;else e.styles.revert()},get:wr,aliases:_r,getSetter:function getSetter(t,e,r){var i=_r[e];return i&&i.indexOf(",")<0&&(e=i),e in ur&&e!==gr&&(t._gsap.x||wr(t,"x"))?r&&Ye===r?"scale"===e?Hd:Gd:(Ye=r||{})&&("scale"===e?Id:Jd):t.style&&!u(t.style[e])?Ed:~e.indexOf("-")?Fd:ue(t,e)},core:{_removeProperty:$d,_getMatrix:ne}};Fe.utils.checkPrefix=yr,Fe.core.getStyleSaver=Pd,Ir=ja((Fr="x,y,z,scale,scaleX,scaleY,xPercent,yPercent")+","+(Lr="rotation,rotationX,rotationY,skewX,skewY")+",transform,transformOrigin,svgOrigin,force3D,smoothOrigin,transformPerspective",function(t){ur[t]=1}),ja(Lr,function(t){Y.units[t]="deg",Mr[t]=1}),_r[Ir[13]]=Fr+","+Lr,ja("0:translateX,1:translateY,2:translateZ,8:rotate,8:rotationZ,8:rotateZ,9:rotateX,10:rotateY",function(t){var e=t.split(":");_r[e[1]]=Ir[e[0]]}),ja("x,y,z,top,right,bottom,left,width,height,fontSize,padding,margin,perspective",function(t){Y.units[t]="px"}),Fe.registerPlugin(Br);var Nr=Fe.registerPlugin(Br)||Fe,Ur=Nr.core.Tween;e.Back=rr,e.Bounce=nr,e.CSSPlugin=Br,e.Circ=or,e.Cubic=Qe,e.Elastic=er,e.Expo=sr,e.Linear=He,e.Power0=qe,e.Power1=Xe,e.Power2=Ge,e.Power3=Ze,e.Power4=We,e.Quad=$e,e.Quart=Je,e.Quint=Ke,e.Sine=ar,e.SteppedEase=ir,e.Strong=tr,e.TimelineLite=Gt,e.TimelineMax=Gt,e.TweenLite=te,e.TweenMax=Ur,e.default=Nr,e.gsap=Nr;if (typeof(window)==="undefined"||window!==e){Object.defineProperty(e,"__esModule",{value:!0})} else {delete e.default}});

;
/*!
 * Observer 3.15.1
 * https://gsap.com
 *
 * @license Copyright 2026, GreenSock. All rights reserved.
 * Subject to the terms at https://gsap.com/standard-license.
 * @author: Jack Doyle, jack@greensock.com
 */

!function(e,t){"object"==typeof exports&&"undefined"!=typeof module?t(exports):"function"==typeof define&&define.amd?define(["exports"],t):t((e=e||self).window=e.window||{})}(this,function(a){"use strict";function _defineProperties(e,t){for(var n=0;n<t.length;n++){var r=t[n];r.enumerable=r.enumerable||!1,r.configurable=!0,"value"in r&&(r.writable=!0),Object.defineProperty(e,r.key,r)}}function r(){return Me||"undefined"!=typeof window&&(Me=window.gsap)&&Me.registerPlugin&&Me}var Me,De,Ee,Pe,Oe,Ae,ze,Ye,Xe,t,Te,ke,Ce,o=1,He=[];a._scrollers=[],a._proxies=[];function x(e,t){return~a._proxies.indexOf(e)&&a._proxies[a._proxies.indexOf(e)+1][t]}function y(e){return!!~t.indexOf(e)}function z(e,t,n,r,o){return e.addEventListener(t,n,{passive:!1!==r,capture:!!o})}function A(e,t,n,r){return e.removeEventListener(t,n,!!r)}function D(){return Te&&Te.isPressed||a._scrollers.cache++}function E(n,r){function ra(e){if(e||0===e){o&&"manual"!==Ee.history.scrollRestoration&&(Ee.history.scrollRestoration="manual");var t=Te&&Te.isPressed;e=ra.v=Math.round(e)||(Te&&Te.iOS?1:0),n(e),ra.cacheID=a._scrollers.cache,t&&i("ss",e)}else(r||a._scrollers.cache!==ra.cacheID||i("ref"))&&(ra.cacheID=a._scrollers.cache,ra.v=n());return ra.v+ra.offset}return ra.offset=0,n&&ra}function H(e,t){return(t&&t._ctx&&t._ctx.selector||Me.utils.toArray)(e)[0]||("string"==typeof e&&!1!==Me.config().nullTargetWarn?console.warn("Element not found:",e):null)}function J(t,e){var n=e.s,r=e.sc;y(t)&&(t=Pe.scrollingElement||Oe);var o=a._scrollers.indexOf(t),i=r===Ge.sc?1:2;~o||(o=a._scrollers.push(t)-1),a._scrollers[o+i]||z(t,"scroll",D);var s=a._scrollers[o+i],c=s||(a._scrollers[o+i]=E(x(t,n),!0)||(y(t)?r:E(function(e){return arguments.length?t[n]=e:t[n]})));return c.target=t,s||(c.smooth="smooth"===Me.getProperty(t,"scrollBehavior")),c}function K(e,t,o){function Ta(e,t){var n=Le();t||r<n-c?(s=i,i=e,a=c,c=n):o?i+=e:i=s+(e-s)/(n-a)*(c-a)}var i=e,s=e,c=Le(),a=c,r=t||50,l=Math.max(500,3*r);return{update:Ta,reset:function reset(){s=i=o?0:i,a=c=0},getVelocity:function getVelocity(e){var t=a,n=s,r=Le();return!e&&0!==e||e===i||Ta(e),c===a||l<r-a?0:(i+(o?n:-n))/((o?r:c)-t)*1e3}}}function L(e,t){return t&&!e._gsapAllow&&!1!==e.cancelable&&e.preventDefault(),e.changedTouches?e.changedTouches[0]:e}function M(e){var t=Math.max.apply(Math,e),n=Math.min.apply(Math,e);return Math.abs(t)>=Math.abs(n)?t:n}function N(){(Xe=Me.core.globals().ScrollTrigger)&&Xe.core&&function _integrate(){var e=Xe.core,n=e.bridge||{},t=e._scrollers,r=e._proxies;t.push.apply(t,a._scrollers),r.push.apply(r,a._proxies),a._scrollers=t,a._proxies=r,i=function _bridge(e,t){return n[e](t)}}()}function O(e){return Me=e||r(),!De&&Me&&"undefined"!=typeof document&&document.body&&(Ee=window,Oe=(Pe=document).documentElement,Ae=Pe.body,t=[Ee,Pe,Oe,Ae],Me.utils.clamp,Ce=Me.core.context||function(){},Ye="onpointerenter"in Ae?"pointer":"mouse",ze=c.isTouch=Ee.matchMedia&&Ee.matchMedia("(hover: none), (pointer: coarse)").matches?1:"ontouchstart"in Ee||0<navigator.maxTouchPoints||0<navigator.msMaxTouchPoints?2:0,ke=c.eventTypes=("ontouchstart"in Oe?"touchstart,touchmove,touchcancel,touchend":"onpointerdown"in Oe?"pointerdown,pointermove,pointercancel,pointerup":"mousedown,mousemove,mouseup,mouseup").split(","),setTimeout(function(){return o=0},500),De=1),Xe||N(),De}var Le=Date.now,i=function _bridge(e,t){return t},n="scrollLeft",s="scrollTop",Se={s:n,p:"left",p2:"Left",os:"right",os2:"Right",d:"width",d2:"Width",a:"x",sc:E(function(e){return arguments.length?Ee.scrollTo(e,Ge.sc()):Ee.pageXOffset||Pe[n]||Oe[n]||Ae[n]||0})},Ge={s:s,p:"top",p2:"Top",os:"bottom",os2:"Bottom",d:"height",d2:"Height",a:"y",op:Se,sc:E(function(e){return arguments.length?Ee.scrollTo(Se.sc(),e):Ee.pageYOffset||Pe[s]||Oe[s]||Ae[s]||0})};Se.op=Ge,a._scrollers.cache=0;var c=(Observer.prototype.init=function init(e){De||O(Me)||console.warn("Please gsap.registerPlugin(Observer)"),Xe||N();var o=e.tolerance,s=e.dragMinimum,t=e.type,i=e.target,n=e.lineHeight,r=e.debounce,c=e.preventDefault,a=e.onStop,l=e.onStopDelay,u=e.ignore,f=e.wheelSpeed,d=e.event,g=e.onDragStart,p=e.onDragEnd,h=e.onDrag,v=e.onPress,_=e.onRelease,x=e.onRight,m=e.onLeft,b=e.onUp,w=e.onDown,E=e.onChangeX,P=e.onChangeY,Y=e.onChange,X=e.onToggleX,T=e.onToggleY,k=e.onHover,C=e.onHoverEnd,S=e.onMove,G=e.ignoreCheck,F=e.isNormalizer,I=e.onGestureStart,R=e.onGestureEnd,V=e.onWheel,W=e.onEnable,j=e.onDisable,B=e.onClick,q=e.scrollSpeed,U=e.capture,Q=e.allowClicks,Z=e.lockAxis,$=e.onLockAxis;function tc(){return me=Le()}function uc(e,t){return(ce.event=e)&&u&&function _isWithin(e,t){for(var n=t.length;n--;)if(t[n]===e||t[n].contains(e))return!0;return!1}(e.target,u)||t&&he&&"touch"!==e.pointerType||G&&G(e,t)}function wc(){var e=ce.deltaX=M(_e),t=ce.deltaY=M(xe),n=Math.abs(e)>=o,r=Math.abs(t)>=o;Y&&(n||r)&&Y(ce,e,t,_e,xe),n&&(x&&0<ce.deltaX&&x(ce),m&&ce.deltaX<0&&m(ce),E&&E(ce),X&&ce.deltaX<0!=ae<0&&X(ce),ae=ce.deltaX,_e[0]=_e[1]=_e[2]=0),r&&(w&&0<ce.deltaY&&w(ce),b&&ce.deltaY<0&&b(ce),P&&P(ce),T&&ce.deltaY<0!=le<0&&T(ce),le=ce.deltaY,xe[0]=xe[1]=xe[2]=0),(re||ne)&&(S&&S(ce),ne&&(g&&1===ne&&g(ce),h&&h(ce),ne=0),re=!1),ie&&!(ie=!1)&&$&&$(ce),oe&&(V(ce),oe=!1),ee=0}function xc(e,t,n){_e[n]+=e,xe[n]+=t,ce._vx.update(e),ce._vy.update(t),r?ee=ee||requestAnimationFrame(wc):wc()}function yc(e,t){Z&&!se&&(ce.axis=se=Math.abs(e)>Math.abs(t)?"x":"y",ie=!0),"y"!==se&&(_e[2]+=e,ce._vx.update(e,!0)),"x"!==se&&(xe[2]+=t,ce._vy.update(t,!0)),r?ee=ee||requestAnimationFrame(wc):wc()}function zc(e){if(!uc(e,1)){var t=(e=L(e,c)).clientX,n=e.clientY,r=t-ce.x,o=n-ce.y,i=ce.isDragging;ce.x=t,ce.y=n,(i||(r||o)&&(Math.abs(ce.startX-t)>=s||Math.abs(ce.startY-n)>=s))&&(ne=ne||(i?2:1),i||(ce.isDragging=!0),yc(r,o))}}function Cc(e){return e.touches&&1<e.touches.length&&(ce.isGesturing=!0)&&I(e,ce.isDragging)}function Dc(){return(ce.isGesturing=!1)||R(ce)}function Ec(e){if(!uc(e)){var t=fe(),n=de();xc((t-ge)*q,(n-pe)*q,1),ge=t,pe=n,a&&te.restart(!0)}}function Fc(e){if(!uc(e)){e=L(e,c),V&&(oe=!0);var t=(1===e.deltaMode?n:2===e.deltaMode?Ee.innerHeight:1)*f;xc(e.deltaX*t,e.deltaY*t,0),a&&!F&&te.restart(!0)}}function Gc(e){if(!uc(e)){var t=e.clientX,n=e.clientY,r=t-ce.x,o=n-ce.y;ce.x=t,ce.y=n,re=!0,a&&te.restart(!0),(r||o)&&yc(r,o)}}function Hc(e){ce.event=e,k(ce)}function Ic(e){ce.event=e,C(ce)}function Jc(e){return uc(e)||L(e,c)&&B(ce)}this.target=i=H(i)||Oe,this.vars=e,u=u&&Me.utils.toArray(u),o=o||1e-9,s=s||0,f=f||1,q=q||1,t=t||"wheel,touch,pointer",r=!1!==r,n=n||parseFloat(Ee.getComputedStyle(Ae).lineHeight)||22;var ee,te,ne,re,oe,ie,se,ce=this,ae=0,le=0,ue=e.passive||!c&&!1!==e.passive,fe=J(i,Se),de=J(i,Ge),ge=fe(),pe=de(),he=~t.indexOf("touch")&&!~t.indexOf("pointer")&&"pointerdown"===ke[0],ve=y(i),ye=i.ownerDocument||Pe,_e=[0,0,0],xe=[0,0,0],me=0,be=ce.onPress=function(e){uc(e,1)||e&&e.button||(ce.axis=se=null,te.pause(),ce.isPressed=!0,e=L(e),ae=le=0,ce.startX=ce.x=e.clientX,ce.startY=ce.y=e.clientY,ce._vx.reset(),ce._vy.reset(),z(F?i:ye,ke[1],zc,ue,!0),ce.deltaX=ce.deltaY=0,v&&v(ce))},we=ce.onRelease=function(t){if(!uc(t,1)){A(F?i:ye,ke[1],zc,!0);var e=!isNaN(ce.y-ce.startY),n=ce.isDragging,r=n&&(3<Math.abs(ce.x-ce.startX)||3<Math.abs(ce.y-ce.startY)),o=L(t);!r&&e&&(ce._vx.reset(),ce._vy.reset(),c&&Q&&Me.delayedCall(.08,function(){if(300<Le()-me&&!t.defaultPrevented)if(t.target.click)t.target.click();else if(ye.createEvent){var e=ye.createEvent("MouseEvents");e.initMouseEvent("click",!0,!0,Ee,1,o.screenX,o.screenY,o.clientX,o.clientY,!1,!1,!1,!1,0,null),t.target.dispatchEvent(e)}})),ce.isDragging=ce.isGesturing=ce.isPressed=!1,a&&n&&!F&&te.restart(!0),ne&&wc(),p&&n&&p(ce),_&&_(ce,r)}};te=ce._dc=Me.delayedCall(l||.25,function onStopFunc(){ce._vx.reset(),ce._vy.reset(),te.pause(),a&&a(ce)}).pause(),ce.deltaX=ce.deltaY=0,ce._vx=K(0,50,!0),ce._vy=K(0,50,!0),ce.scrollX=fe,ce.scrollY=de,ce.isDragging=ce.isGesturing=ce.isPressed=!1,Ce(this),ce.enable=function(e){return ce.isEnabled||(z(ve?ye:i,"scroll",D),0<=t.indexOf("scroll")&&z(ve?ye:i,"scroll",Ec,ue,U),0<=t.indexOf("wheel")&&z(i,"wheel",Fc,ue,U),(0<=t.indexOf("touch")&&ze||0<=t.indexOf("pointer"))&&(z(i,ke[0],be,ue,U),z(ye,ke[2],we),z(ye,ke[3],we),Q&&z(i,"click",tc,!0,!0),B&&z(i,"click",Jc),I&&z(ye,"gesturestart",Cc),R&&z(ye,"gestureend",Dc),k&&z(i,Ye+"enter",Hc),C&&z(i,Ye+"leave",Ic),S&&z(i,Ye+"move",Gc)),ce.isEnabled=!0,ce.isDragging=ce.isGesturing=ce.isPressed=re=ne=!1,ce._vx.reset(),ce._vy.reset(),ge=fe(),pe=de(),e&&e.type&&be(e),W&&W(ce)),ce},ce.disable=function(){ce.isEnabled&&(He.filter(function(e){return e!==ce&&y(e.target)}).length||A(ve?ye:i,"scroll",D),ce.isPressed&&(ce._vx.reset(),ce._vy.reset(),A(F?i:ye,ke[1],zc,!0)),A(ve?ye:i,"scroll",Ec,U),A(i,"wheel",Fc,U),A(i,ke[0],be,U),A(ye,ke[2],we),A(ye,ke[3],we),A(i,"click",tc,!0),A(i,"click",Jc),A(ye,"gesturestart",Cc),A(ye,"gestureend",Dc),A(i,Ye+"enter",Hc),A(i,Ye+"leave",Ic),A(i,Ye+"move",Gc),ce.isEnabled=ce.isPressed=ce.isDragging=!1,j&&j(ce))},ce.kill=ce.revert=function(){ce.disable();var e=He.indexOf(ce);0<=e&&He.splice(e,1),Te===ce&&(Te=0)},He.push(ce),F&&y(i)&&(Te=ce),ce.enable(d)},function _createClass(e,t,n){return t&&_defineProperties(e.prototype,t),n&&_defineProperties(e,n),e}(Observer,[{key:"velocityX",get:function get(){return this._vx.getVelocity()}},{key:"velocityY",get:function get(){return this._vy.getVelocity()}}]),Observer);function Observer(e){this.init(e)}c.version="3.15.1",c.create=function(e){return new c(e)},c.register=O,c.getAll=function(){return He.slice()},c.getById=function(t){return He.filter(function(e){return e.vars.id===t})[0]},r()&&Me.registerPlugin(c),a.Observer=c,a._getProxyProp=x,a._getScrollFunc=J,a._getTarget=H,a._getVelocityProp=K,a._horizontal=Se,a._isViewport=y,a._vertical=Ge,a.default=c;if (typeof(window)==="undefined"||window!==a){Object.defineProperty(a,"__esModule",{value:!0})} else {delete a.default}});

;
(() => {
  const gsap = window.gsap;
  const Observer = window.Observer;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  if (!gsap || !Observer || !fine.matches || reduced.matches) return;

  gsap.registerPlugin(Observer);
  const maxLength = 48;
  const maxAge = 130;
  const size = 112;
  const centre = size / 2;
  const canvas = document.createElement('canvas');
  canvas.className = 'cursor-trail';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.trailState = 'idle';
  canvas.hidden = true;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = canvas.height = Math.round(size * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  document.body.append(canvas);

  const positionX = gsap.quickSetter(canvas, 'x', 'px');
  const positionY = gsap.quickSetter(canvas, 'y', 'px');
  const setOpacity = gsap.quickSetter(canvas, 'opacity');
  let points = [];
  let fade;

  function clear() {
    fade?.kill();
    points = [];
    canvas.hidden = true;
    canvas.dataset.trailState = 'idle';
  }

  function allowed() {
    return fine.matches && !reduced.matches && !document.hidden &&
      !document.body.matches('.media-viewer-open, .motion-disabled');
  }

  function soften() {
    if (canvas.hidden) return;
    fade?.kill();
    fade = gsap.to(canvas, { opacity: 0, duration: .16, ease: 'power2.out', onComplete: clear });
  }

  function move({ event }) {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    if (!allowed() || event.target.closest?.('input, textarea, select, [contenteditable]')) {
      clear();
      return;
    }

    const head = { x: event.clientX, y: event.clientY, time: performance.now() };
    const previous = points[0];
    const step = previous ? Math.hypot(head.x - previous.x, head.y - previous.y) : 0;
    if (previous && step < 1.5) return;
    // Start a fresh trace on re-entry or a pointer jump across the window.
    if (step > 140 || (previous && head.time - previous.time > maxAge)) clear();
    points.unshift(head);

    let length = 0;
    let count = 1;
    for (let i = 1; i < points.length && i < 24; i++) {
      const point = points[i];
      if (head.time - point.time > maxAge) break;
      const before = points[i - 1];
      const distance = Math.hypot(point.x - before.x, point.y - before.y);
      count++;
      if (length + distance >= maxLength) {
        const fraction = (maxLength - length) / distance;
        points[i] = { x: before.x + (point.x - before.x) * fraction,
          y: before.y + (point.y - before.y) * fraction, time: point.time };
        length = maxLength;
        break;
      }
      length += distance;
    }
    points.length = count;
    if (length < 6) return;

    const header = event.target.closest?.('header');
    const section = event.target.closest?.('[data-theme]');
    const dark = header ? !header.classList.contains('header-light') :
      section?.dataset.theme === 'dark' || !!event.target.closest?.('footer');
    const tail = points.at(-1);
    const x = point => centre + point.x - head.x;
    const y = point => centre + point.y - head.y;
    ctx.clearRect(0, 0, size, size);
    const tint = ctx.createLinearGradient(x(tail), y(tail), centre, centre);
    tint.addColorStop(0, 'transparent');
    tint.addColorStop(.5, dark ? '#9fbebc35' : '#5078762e');
    tint.addColorStop(.88, dark ? '#e7d5aeaa' : '#345c5980');
    tint.addColorStop(1, dark ? '#f8e8c8ca' : '#355c5999');

    ctx.beginPath();
    ctx.moveTo(x(tail), y(tail));
    for (let i = points.length - 2; i > 0; i--) {
      const point = points[i], next = points[i - 1];
      ctx.quadraticCurveTo(x(point), y(point), (x(point) + x(next)) / 2, (y(point) + y(next)) / 2);
    }
    const near = points[1];
    const headGap = Math.min(.45, 5 / Math.hypot(near.x - head.x, near.y - head.y));
    ctx.lineTo(centre + (near.x - head.x) * headGap, centre + (near.y - head.y) * headGap);
    ctx.strokeStyle = tint;
    ctx.lineWidth = 4.5;
    ctx.globalAlpha = .23;
    ctx.stroke();
    ctx.lineWidth = 1.25;
    ctx.globalAlpha = 1;
    ctx.stroke();

    fade?.kill();
    setOpacity(1);
    positionX(head.x - centre);
    positionY(head.y - centre);
    canvas.hidden = false;
    canvas.dataset.trailState = 'active';
  }

  Observer.create({
    target: document.documentElement,
    type: 'pointer',
    onMove: move,
    onDrag: move,
    onStop: soften,
    onStopDelay: .055
  });
  document.documentElement.addEventListener('pointerleave', clear, { passive: true });
  document.addEventListener('visibilitychange', clear);
  addEventListener('blur', clear);
  addEventListener('scroll', clear, { passive: true });
  fine.addEventListener('change', clear);
  reduced.addEventListener('change', clear);
  new MutationObserver(() => { if (!allowed()) clear(); })
    .observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();

;
(() => {
 const id=document.querySelector('meta[name="wedditors-ga4"]')?.content;
 if(navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'){
  document.querySelector('[data-analytics-preferences]')?.remove();
  return;
 }
 const notice=document.querySelector('[data-analytics-choice]');
 const preferences=document.querySelector('[data-analytics-preferences]');
 if(!notice||!preferences)return;
 const preferenceKey='wedditors-analytics-choice';
 const seen=new Set();
 let enabled=false;
 let initialized=false;
 const page=location.origin+location.pathname;
 let referrer='';
 try{
  const previous=new URL(document.referrer);
  if(['https:','http:'].includes(previous.protocol))referrer=previous.origin+'/';
 }catch{}
 const send=(event,details={})=>{
  if(enabled)window.gtag('event',event,{page_location:page,page_referrer:referrer,...details});
 };
 function enable(){
  if(!id)return;
  enabled=true;
  window['ga-disable-'+id]=false;
  if(initialized)return;
  initialized=true;
  window.dataLayer=window.dataLayer||[];
  window.gtag=function(){window.dataLayer.push(arguments);};
  window.gtag('js',new Date());
  const params=new URLSearchParams(location.search);
  const fields={campaign_source:'utm_source',campaign_medium:'utm_medium',campaign_name:'utm_campaign',campaign_id:'utm_id'};
  const campaign=Object.fromEntries(Object.entries(fields).flatMap(([field,key])=>{
   const value=params.get(key);
   return value&&/^[a-z\d][a-z\d_-]{0,63}$/i.test(value)?[[field,value]]:[];
  }));
  window.gtag('config',id,{send_page_view:false,page_location:page,page_referrer:referrer,allow_google_signals:false,allow_ad_personalization_signals:false,...campaign});
  const script=document.createElement('script');
  script.async=true;
  script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);
  document.head.append(script);
  send('page_view',campaign);
  if(location.pathname==='/portfolio/')send('portfolio_view');
  if(location.pathname==='/wedding-video-editing-india/')send('india_landing_page_view');
 }
 let preference;
 try{preference=localStorage.getItem(preferenceKey);}catch{}
 if(preference==='allow')enable();
 let openedFromFooter=false;
 function showNotice(){
  notice.hidden=false;
  preferences.setAttribute('aria-expanded','true');
 }
 if(!preference)showNotice();
 preferences.addEventListener('click',()=>{
  openedFromFooter=true;
  showNotice();
  notice.querySelector('button').focus({preventScroll:true});
 });
 notice.addEventListener('click',event=>{
  const choice=event.target.closest('button')?.dataset.analytics;
  if(!choice)return;
  try{localStorage.setItem(preferenceKey,choice);}catch{}
  document.dispatchEvent(new Event('wedditors:analytics-choice'));
  notice.hidden=true;
  preferences.setAttribute('aria-expanded','false');
  if(openedFromFooter){preferences.focus({preventScroll:true});openedFromFooter=false;}
  if(choice==='allow')enable();
  else{enabled=false;if(id)window['ga-disable-'+id]=true;}
 });
 document.addEventListener('click',event=>{
  const link=event.target.closest?.('a[href]');
  if(!link)return;
  const destination=new URL(link.href,location.origin);
  if(['wa.me','api.whatsapp.com'].includes(destination.hostname))send('whatsapp_click');
  if(['instagram.com','www.instagram.com'].includes(destination.hostname))send('instagram_click');
  if(destination.origin===location.origin&&destination.pathname==='/contact/')send('enquiry_cta_click');
 });
 const form=document.querySelector('#enquiry-form');
 form?.elements.package.addEventListener('change',()=>{if(form.elements.package.value)send('package_selection');});
 form?.addEventListener('wedditors:enquiry-saved',event=>{
  const lead=event.detail?.id;
  if(!enabled||typeof lead!=='string'||seen.has(lead))return;
  try{if(sessionStorage.getItem('wedditors-lead-'+lead))return;sessionStorage.setItem('wedditors-lead-'+lead,'1');}catch{}
  seen.add(lead);
  send('generate_lead');
  send('contact_form_success');
 });
})();

;
(function(){var e=`1.3.30`;function t(e,t,n){return Math.max(e,Math.min(t,n))}function n(e,t,n){return(1-n)*e+n*t}function r(e,t,r,i){return n(e,t,1-Math.exp(-r*i))}function i(e,t){return(e%t+t)%t}var a=class{isRunning=!1;value=0;from=0;to=0;currentTime=0;lerp;duration;easing;onUpdate;advance(e){if(!this.isRunning)return;let n=!1;if(this.duration&&this.easing){this.currentTime+=e;let r=t(0,this.currentTime/this.duration,1);n=r>=1;let i=n?1:this.easing(r);this.value=this.from+(this.to-this.from)*i}else this.lerp?(this.value=r(this.value,this.to,this.lerp*60,e),Math.abs(this.to-this.value)<.05&&(this.value=this.to,n=!0)):(this.value=this.to,n=!0);n&&this.stop(),this.onUpdate?.(this.value,n)}stop(){this.isRunning=!1}fromTo(e,t,{lerp:n,duration:r,easing:i,onStart:a,onUpdate:o}){this.from=this.value=e,this.to=t,this.lerp=n,this.duration=r,this.easing=i,this.currentTime=0,this.isRunning=!0,a?.(),this.onUpdate=o}};function o(e,t){let n;return function(...r){clearTimeout(n),n=setTimeout(()=>{n=void 0,e.apply(this,r)},t)}}var s=class{wrapper;content;width=0;height=0;scrollHeight=0;scrollWidth=0;debouncedResize;wrapperResizeObserver;contentResizeObserver;constructor(e,t,{autoResize:n=!0,debounce:r=250}={}){this.wrapper=e,this.content=t,n&&(this.debouncedResize=o(this.resize,r),this.wrapper instanceof Window?window.addEventListener(`resize`,this.debouncedResize):(this.wrapperResizeObserver=new ResizeObserver(this.debouncedResize),this.wrapperResizeObserver.observe(this.wrapper)),this.contentResizeObserver=new ResizeObserver(this.debouncedResize),this.contentResizeObserver.observe(this.content)),this.resize()}destroy(){this.wrapperResizeObserver?.disconnect(),this.contentResizeObserver?.disconnect(),this.wrapper===window&&this.debouncedResize&&window.removeEventListener(`resize`,this.debouncedResize)}resize=()=>{this.onWrapperResize(),this.onContentResize()};onWrapperResize=()=>{this.wrapper instanceof Window?(this.width=window.innerWidth,this.height=window.innerHeight):(this.width=this.wrapper.clientWidth,this.height=this.wrapper.clientHeight)};onContentResize=()=>{this.wrapper instanceof Window?(this.scrollHeight=this.content.scrollHeight,this.scrollWidth=this.content.scrollWidth):(this.scrollHeight=this.wrapper.scrollHeight,this.scrollWidth=this.wrapper.scrollWidth)};get limit(){return{x:this.scrollWidth-this.width,y:this.scrollHeight-this.height}}},c=class{events={};emit(e,...t){let n=this.events[e]||[];for(let e=0,r=n.length;e<r;e++)n[e]?.(...t)}on(e,t){return this.events[e]?this.events[e].push(t):this.events[e]=[t],()=>{this.events[e]=this.events[e]?.filter(e=>t!==e)}}off(e,t){this.events[e]=this.events[e]?.filter(e=>t!==e)}destroy(){this.events={}}};let l={passive:!1};function u(e,t){return e===1?16.666666666666668:e===2?t:1}var d=class{element;options;touchStart={x:0,y:0};lastDelta={x:0,y:0};window={width:0,height:0};emitter=new c;constructor(e,t={wheelMultiplier:1,touchMultiplier:1}){this.element=e,this.options=t,window.addEventListener(`resize`,this.onWindowResize),this.onWindowResize(),this.element.addEventListener(`wheel`,this.onWheel,l),this.element.addEventListener(`touchstart`,this.onTouchStart,l),this.element.addEventListener(`touchmove`,this.onTouchMove,l),this.element.addEventListener(`touchend`,this.onTouchEnd,l)}on(e,t){return this.emitter.on(e,t)}destroy(){this.emitter.destroy(),window.removeEventListener(`resize`,this.onWindowResize),this.element.removeEventListener(`wheel`,this.onWheel,l),this.element.removeEventListener(`touchstart`,this.onTouchStart,l),this.element.removeEventListener(`touchmove`,this.onTouchMove,l),this.element.removeEventListener(`touchend`,this.onTouchEnd,l)}onTouchStart=e=>{let{clientX:t,clientY:n}=e.targetTouches?e.targetTouches[0]:e;this.touchStart.x=t,this.touchStart.y=n,this.lastDelta={x:0,y:0},this.emitter.emit(`scroll`,{deltaX:0,deltaY:0,event:e})};onTouchMove=e=>{let{clientX:t,clientY:n}=e.targetTouches?e.targetTouches[0]:e,r=-(t-this.touchStart.x)*this.options.touchMultiplier,i=-(n-this.touchStart.y)*this.options.touchMultiplier;this.touchStart.x=t,this.touchStart.y=n,this.lastDelta={x:r,y:i},this.emitter.emit(`scroll`,{deltaX:r,deltaY:i,event:e})};onTouchEnd=e=>{this.emitter.emit(`scroll`,{deltaX:this.lastDelta.x,deltaY:this.lastDelta.y,event:e})};onWheel=e=>{let{deltaX:t,deltaY:n,deltaMode:r}=e,i=u(r,this.window.width),a=u(r,this.window.height);t*=i,n*=a,t*=this.options.wheelMultiplier,n*=this.options.wheelMultiplier,this.emitter.emit(`scroll`,{deltaX:t,deltaY:n,event:e})};onWindowResize=()=>{this.window={width:window.innerWidth,height:window.innerHeight}}};let f=e=>Math.min(1,1.001-2**(-10*e)),p=/* @__PURE__ */ new WeakMap;var m=class n{_isScrolling=!1;_isStopped=!1;_isLocked=!1;_isManuallyLocked=!1;_preventNextNativeScrollEvent=!1;_resetVelocityTimeout=null;_rafId=null;_isDraggingSelection=!1;nestedInstances=/* @__PURE__ */ new Set;_nestedSweepFrame=0;_adopter=null;reducedMotionMediaQuery=window.matchMedia(`(prefers-reduced-motion: reduce)`);isTouching;isIos;time=0;userData={};lastVelocity=0;velocity=0;direction=0;options;targetScroll;animatedScroll;animate=new a;emitter=new c;dimensions;virtualScroll;static get(e){return p.get(e)}constructor({wrapper:t=window,content:n=document.documentElement,eventsTarget:r=t,smoothWheel:i=!0,syncTouch:a=!1,syncTouchLerp:o=.075,touchInertiaExponent:c=1.7,duration:l,easing:u,lerp:m=.1,infinite:h=!1,orientation:g=`vertical`,gestureOrientation:_=g===`horizontal`?`both`:`vertical`,touchMultiplier:v=1,wheelMultiplier:y=1,autoResize:b=!0,prevent:x,virtualScroll:S,overscroll:C=!0,autoRaf:w=!1,anchors:T=!1,autoToggle:E=!1,allowNestedScroll:D=!1,__experimental__naiveDimensions:O=!1,naiveDimensions:k=O,stopInertiaOnNavigate:A=!1,respectReducedMotion:j=!0}={}){window.lenisVersion=e,window.lenis||(window.lenis={}),window.lenis.version=e,g===`horizontal`&&(window.lenis.horizontal=!0),a===!0&&(window.lenis.touch=!0),this.isIos=/(iPad|iPhone|iPod)/g.test(navigator.userAgent),t&&t!==document.documentElement||(t=window),typeof l==`number`&&typeof u!=`function`?u=f:typeof u==`function`&&typeof l!=`number`&&(l=1),this.options={wrapper:t,content:n,eventsTarget:r,smoothWheel:i,syncTouch:a,syncTouchLerp:o,touchInertiaExponent:c,duration:l,easing:u,lerp:m,infinite:h,gestureOrientation:_,orientation:g,touchMultiplier:v,wheelMultiplier:y,autoResize:b,prevent:x,virtualScroll:S,overscroll:C,autoRaf:w,anchors:T,autoToggle:E,allowNestedScroll:D,naiveDimensions:k,stopInertiaOnNavigate:A,respectReducedMotion:j},this.dimensions=new s(t,n,{autoResize:b}),this.updateClassName(),this.targetScroll=this.animatedScroll=this.actualScroll,this.options.wrapper.addEventListener(`scroll`,this.onNativeScroll),this.options.wrapper.addEventListener(`scrollend`,this.onScrollEnd,{capture:!0}),(this.options.anchors||this.options.stopInertiaOnNavigate)&&this.options.wrapper.addEventListener(`click`,this.onClick),this.options.wrapper.addEventListener(`pointerdown`,this.onPointerDown),this.virtualScroll=new d(r,{touchMultiplier:v,wheelMultiplier:y}),this.virtualScroll.on(`scroll`,this.onVirtualScroll),this.options.autoToggle&&(this.checkOverflow(),this.rootElement.addEventListener(`transitionend`,this.onTransitionEnd)),p.set(this.rootElement,this)}destroy(){for(let e of this.nestedInstances)e.destroy();this.nestedInstances.clear(),p.get(this.rootElement)===this&&p.delete(this.rootElement),this.emitter.destroy(),this._resetVelocityTimeout!==null&&(clearTimeout(this._resetVelocityTimeout),this._resetVelocityTimeout=null),this.options.wrapper.removeEventListener(`scroll`,this.onNativeScroll),this.options.wrapper.removeEventListener(`scrollend`,this.onScrollEnd,{capture:!0}),this.options.wrapper.removeEventListener(`pointerdown`,this.onPointerDown),(this.options.anchors||this.options.stopInertiaOnNavigate)&&this.options.wrapper.removeEventListener(`click`,this.onClick),this.options.autoToggle&&this.rootElement.removeEventListener(`transitionend`,this.onTransitionEnd),this.virtualScroll.destroy(),this.dimensions.destroy(),this.cleanUpClassName(),this._rafId&&cancelAnimationFrame(this._rafId)}on(e,t){return this.emitter.on(e,t)}off(e,t){return this.emitter.off(e,t)}onScrollEnd=e=>{e instanceof CustomEvent||(this.isScrolling===`smooth`||this.isScrolling===!1)&&e.stopPropagation()};dispatchScrollendEvent=()=>{this.options.wrapper.dispatchEvent(new CustomEvent(`scrollend`,{bubbles:this.options.wrapper===window,detail:{lenisScrollEnd:!0}}))};get overflow(){let e=this.isHorizontal?`overflow-x`:`overflow-y`;return getComputedStyle(this.rootElement)[e]}checkOverflow(){[`hidden`,`clip`].includes(this.overflow)?this.internalStop():this.internalStart()}onTransitionEnd=e=>{e.propertyName?.includes(`overflow`)&&e.target===this.rootElement&&this.checkOverflow()};setScroll(e){this.isHorizontal?this.options.wrapper.scrollTo({left:e,behavior:`instant`}):this.options.wrapper.scrollTo({top:e,behavior:`instant`})}onClick=e=>{let t=e.composedPath().filter(e=>e instanceof HTMLAnchorElement&&e.href).map(e=>new URL(e.href)),n=new URL(window.location.href);if(this.options.anchors){let e=t.find(e=>n.host===e.host&&n.pathname===e.pathname&&e.hash);if(e){let t=typeof this.options.anchors==`object`&&this.options.anchors?this.options.anchors:void 0,n=decodeURIComponent(e.hash);this.scrollTo(n,t);return}}this.options.stopInertiaOnNavigate&&t.some(e=>n.host===e.host&&n.pathname!==e.pathname)&&this.internalReset()};onPointerDown=e=>{e.button===1&&this.internalReset()};isTouchOnSelectionHandle(e){let t=window.getSelection();if(!t||t.isCollapsed||t.rangeCount===0)return!1;let n=e.targetTouches[0]??e.changedTouches[0];if(!n)return!1;let r=t.getRangeAt(0).getClientRects();if(r.length===0)return!1;let i=r[0],a=r[r.length-1],o=Math.hypot(n.clientX-i.left,n.clientY-i.top)<=40,s=Math.hypot(n.clientX-a.right,n.clientY-a.bottom)<=40;return o||s}onVirtualScroll=e=>{if(typeof this.options.virtualScroll==`function`&&this.options.virtualScroll(e)===!1)return;let{deltaX:t,deltaY:n,event:r}=e;if(this.emitter.emit(`virtual-scroll`,{deltaX:t,deltaY:n,event:r}),r.ctrlKey||r.lenisStopPropagation)return;let i=r.type.includes(`touch`),a=r.type.includes(`wheel`);if(i&&this.isIos&&(r.type===`touchstart`&&(this._isDraggingSelection=this.isTouchOnSelectionHandle(r)),this._isDraggingSelection)){r.type===`touchend`&&(this._isDraggingSelection=!1);return}this.isTouching=r.type===`touchstart`||r.type===`touchmove`;let o=t===0&&n===0;if(this.options.syncTouch&&i&&r.type===`touchstart`&&o&&!this.isStopped&&!this.isLocked){this.internalReset();return}let s=this.options.gestureOrientation===`vertical`&&n===0||this.options.gestureOrientation===`horizontal`&&t===0,c=this.options.allowNestedScroll===`smooth`;if(o||s&&!c)return;let l=Math.abs(t)>=Math.abs(n)?`horizontal`:`vertical`;if(this._adopter&&l!==(this.isHorizontal?`horizontal`:`vertical`))return;let u=r.composedPath();u=u.slice(0,u.indexOf(this.rootElement));let d=this.options.prevent,f=e=>typeof d==`function`&&d?.(e)||e.hasAttribute?.(`data-lenis-prevent`)||l===`vertical`&&e.hasAttribute?.(`data-lenis-prevent-vertical`)||l===`horizontal`&&e.hasAttribute?.(`data-lenis-prevent-horizontal`)||i&&e.hasAttribute?.(`data-lenis-prevent-touch`)||a&&e.hasAttribute?.(`data-lenis-prevent-wheel`),p=u.find(e=>e instanceof HTMLElement&&(f(e)||this.options.allowNestedScroll&&this.hasNestedScroll(e,{deltaX:t,deltaY:n})));if(p){c&&(a&&this.options.smoothWheel||i&&this.options.syncTouch)&&!u.slice(u.indexOf(p)).some(e=>e instanceof HTMLElement&&f(e))&&this.isNestedAdoptable(p)&&this.adoptNestedScroller(p,e);return}if(s)return;let m=this.options.syncTouch&&i||this.options.smoothWheel&&a,h=!m&&r.type===`touchmove`&&!r.cancelable;if(this.isStopped||this.isLocked&&!h){r.cancelable&&r.preventDefault();return}if(!m){this.isScrolling=`native`,this.isLocked=!1,this.animate.stop(),this.settleNativeScrollLater(),r.lenisStopPropagation=!0;return}let g=n;this.options.gestureOrientation===`both`?g=Math.abs(n)>Math.abs(t)?n:t:this.options.gestureOrientation===`horizontal`&&(g=t),(!this.options.overscroll||this.options.infinite||this.options.wrapper!==window&&this.limit>0&&(this.animatedScroll>0&&this.animatedScroll<this.limit||this.animatedScroll===0&&(this._adopter?g:n)>0||this.animatedScroll===this.limit&&(this._adopter?g:n)<0))&&(r.lenisStopPropagation=!0),r.cancelable&&r.preventDefault();let _=i&&this.options.syncTouch,v=i&&r.type===`touchend`;v&&(g=Math.sign(g)*Math.abs(this.velocity)**this.options.touchInertiaExponent),this.scrollTo(this.targetScroll+g,{programmatic:!1,..._?{lerp:v?this.options.syncTouchLerp:1}:{lerp:this.options.lerp,duration:this.options.duration,easing:this.options.easing}})};resize(){this.sweepNestedInstances(),this.dimensions.resize(),this.animatedScroll=this.targetScroll=this.actualScroll,this.emit()}emit(){this.emitter.emit(`scroll`,this)}onNativeScroll=()=>{if(this._resetVelocityTimeout!==null&&(clearTimeout(this._resetVelocityTimeout),this._resetVelocityTimeout=null),this._preventNextNativeScrollEvent)this._preventNextNativeScrollEvent=!1;else if(this.isScrolling===!1||this.isScrolling===`native`){let e=this.animatedScroll;this.animatedScroll=this.targetScroll=this.actualScroll,this.lastVelocity=this.velocity,this.velocity=this.animatedScroll-e,this.direction=Math.sign(this.animatedScroll-e),this.isStopped||(this.isScrolling=`native`),this.emit(),this.settleNativeScrollLater()}};settleNativeScrollLater(){this._resetVelocityTimeout!==null&&clearTimeout(this._resetVelocityTimeout),this._resetVelocityTimeout=setTimeout(()=>{this._resetVelocityTimeout=null,this.isScrolling!==`smooth`&&(this.isScrolling!==!1||this.velocity!==0)&&(this.lastVelocity=this.velocity,this.velocity=0,this.isScrolling=!1,this.emit())},400)}internalReset(){this.isLocked=!1,this.isScrolling=!1,this.animatedScroll=this.targetScroll=this.actualScroll,this.lastVelocity=this.velocity=0,this.animate.stop()}reset(){this.internalReset(),this.emit()}start(){this.isStopped&&(this.options.autoToggle?this.rootElement.style.removeProperty(`overflow`):this.internalStart())}internalStart(){this.isStopped&&(this.internalReset(),this.isStopped=!1,this.emit())}stop(){this.isStopped||(this.options.autoToggle?this.rootElement.style.setProperty(`overflow`,`clip`):this.internalStop())}internalStop(){this.isStopped||(this.internalReset(),this.isStopped=!0,this.emit())}lock(){this._isManuallyLocked=!0,this.updateClassName()}unlock(){this._isManuallyLocked=!1,this._isLocked=!1,this.updateClassName()}raf=e=>{let t=this.time||e;if(this.time=e,this.animate.advance((e-t)*.001),this.nestedInstances.size>0){for(let n of this.nestedInstances)n.time=t,n.raf(e);++this._nestedSweepFrame>=60&&(this._nestedSweepFrame=0,this.sweepNestedInstances())}this.options.autoRaf&&(this._rafId=this.isAnimating?requestAnimationFrame(this.raf):null)};get isAnimating(){if(this.animate.isRunning)return!0;for(let e of this.nestedInstances)if(e.isAnimating)return!0;return!1}startRaf(){if(this._adopter)return this._adopter.startRaf();this.options.autoRaf&&this._rafId===null&&(this._rafId=requestAnimationFrame(e=>{this.time=e-1e3/60,this.raf(e)}))}scrollTo(e,{offset:n=0,immediate:r=!1,lock:i=!1,programmatic:a=!0,lerp:o=a?this.options.lerp:void 0,duration:s=a?this.options.duration:void 0,easing:c=a?this.options.easing:void 0,onStart:l,onComplete:u,force:d=!1,userData:p}={}){if(this.prefersReducedMotion&&(a?r=!0:(o=1,s=void 0,c=void 0)),(this.isStopped||this._isLocked)&&!d)return;let m=e,h=n;if(typeof m==`string`&&[`top`,`left`,`start`,`#`].includes(m))m=0;else if(typeof m==`string`&&[`bottom`,`right`,`end`].includes(m))m=this.limit;else{let e=null;if(typeof m==`string`?(e=m.startsWith(`#`)?document.getElementById(m.slice(1)):document.querySelector(m),e||(m===`#top`?m=0:console.warn(`Lenis: Target not found`,m))):m instanceof Element&&(e=m),e){if(this.options.wrapper!==window){let e=this.rootElement.getBoundingClientRect();h-=this.isHorizontal?e.left:e.top}let t=e.getBoundingClientRect(),n=getComputedStyle(e),r=this.isHorizontal?Number.parseFloat(n.scrollMarginLeft):Number.parseFloat(n.scrollMarginTop),i=getComputedStyle(this.rootElement),a=this.isHorizontal?Number.parseFloat(i.scrollPaddingLeft):Number.parseFloat(i.scrollPaddingTop);m=(this.isHorizontal?t.left:t.top)+this.animatedScroll-(Number.isNaN(r)?0:r)-(Number.isNaN(a)?0:a)}}if(typeof m==`number`){if(m+=h,this.options.infinite){if(a){this.targetScroll=this.animatedScroll=this.scroll;let e=m-this.animatedScroll;e>this.limit/2?m-=this.limit:e<-this.limit/2&&(m+=this.limit)}}else m=t(0,m,this.limit);m===this.targetScroll?(l?.(this),u?.(this)):(this.userData=p??{},r?(this.animatedScroll=this.targetScroll=m,this.setScroll(this.scroll),this.internalReset(),this.preventNextNativeScrollEvent(),this.emit(),u?.(this),this.userData={},requestAnimationFrame(()=>{this.dispatchScrollendEvent()})):(a||(this.targetScroll=m),typeof s==`number`&&typeof c!=`function`?c=f:typeof c==`function`&&typeof s!=`number`&&(s=1),this.animate.fromTo(this.animatedScroll,m,{duration:s,easing:c,lerp:o,onStart:()=>{i&&(this.isLocked=!0),this.isScrolling=`smooth`,l?.(this)},onUpdate:(e,t)=>{this.isScrolling=`smooth`,this.lastVelocity=this.velocity,this.velocity=e-this.animatedScroll,this.direction=Math.sign(this.velocity),this.animatedScroll=e,this.setScroll(this.scroll),a&&(this.targetScroll=e),t||this.emit(),t&&(this.internalReset(),this.emit(),u?.(this),this.userData={},requestAnimationFrame(()=>{this.dispatchScrollendEvent()}),this.preventNextNativeScrollEvent())}}),this.startRaf()))}}preventNextNativeScrollEvent(){this._preventNextNativeScrollEvent=!0,requestAnimationFrame(()=>{this._preventNextNativeScrollEvent=!1})}sweepNestedInstances(){for(let e of this.nestedInstances)e.rootElement.isConnected||(this.nestedInstances.delete(e),e.destroy())}isNestedAdoptable(e){return!(p.has(e)||e instanceof HTMLInputElement||e instanceof HTMLTextAreaElement||e instanceof HTMLSelectElement||e.isContentEditable)}adoptNestedScroller(e,t){let r=getComputedStyle(e),i=[`auto`,`overlay`,`scroll`].includes(r.overflowX)&&e.scrollWidth>e.clientWidth,a=[`auto`,`overlay`,`scroll`].includes(r.overflowY)&&e.scrollHeight>e.clientHeight,o=i&&!a?`horizontal`:`vertical`,s=window.lenis?.horizontal,c=new n({wrapper:e,content:e.firstElementChild??e,eventsTarget:e,orientation:o,gestureOrientation:o,smoothWheel:this.options.smoothWheel,syncTouch:this.options.syncTouch,syncTouchLerp:this.options.syncTouchLerp,touchInertiaExponent:this.options.touchInertiaExponent,duration:this.options.duration,easing:this.options.easing,lerp:this.options.lerp,touchMultiplier:this.options.touchMultiplier,wheelMultiplier:this.options.wheelMultiplier,autoResize:this.options.autoResize,prevent:this.options.prevent,overscroll:this.options.overscroll,allowNestedScroll:this.options.allowNestedScroll,naiveDimensions:this.options.naiveDimensions,respectReducedMotion:this.options.respectReducedMotion,infinite:!1,anchors:!1,autoToggle:!1,stopInertiaOnNavigate:!1,autoRaf:!1});c._adopter=this,window.lenis&&(window.lenis.horizontal=s),this.nestedInstances.add(c),t.event.type.includes(`touch`)&&(c.virtualScroll.touchStart.x=this.virtualScroll.touchStart.x,c.virtualScroll.touchStart.y=this.virtualScroll.touchStart.y,c.virtualScroll.lastDelta.x=this.virtualScroll.lastDelta.x,c.virtualScroll.lastDelta.y=this.virtualScroll.lastDelta.y),c.onVirtualScroll(t)}hasNestedScroll(e,{deltaX:t,deltaY:n}){let r=Date.now();e._lenis||={};let i=e._lenis,a,o,s,c,l,u,d,f,p,m;if(r-(i.time??0)>2e3){i.time=Date.now();let t=window.getComputedStyle(e);if(i.computedStyle=t,a=[`auto`,`overlay`,`scroll`].includes(t.overflowX),o=[`auto`,`overlay`,`scroll`].includes(t.overflowY),l=[`auto`].includes(t.overscrollBehaviorX),u=[`auto`].includes(t.overscrollBehaviorY),i.hasOverflowX=a,i.hasOverflowY=o,!(a||o))return!1;d=e.scrollWidth,f=e.scrollHeight,p=e.clientWidth,m=e.clientHeight,s=d>p,c=f>m,i.isScrollableX=s,i.isScrollableY=c,i.scrollWidth=d,i.scrollHeight=f,i.clientWidth=p,i.clientHeight=m,i.hasOverscrollBehaviorX=l,i.hasOverscrollBehaviorY=u}else s=i.isScrollableX,c=i.isScrollableY,a=i.hasOverflowX,o=i.hasOverflowY,d=i.scrollWidth,f=i.scrollHeight,p=i.clientWidth,m=i.clientHeight,l=i.hasOverscrollBehaviorX,u=i.hasOverscrollBehaviorY;if(!(a&&s||o&&c))return!1;let h=Math.abs(t)>=Math.abs(n)?`horizontal`:`vertical`,g,_,v,y,b,x;if(h===`horizontal`)g=Math.round(e.scrollLeft),_=d-p,v=t,y=a,b=s,x=l;else if(h===`vertical`)g=Math.round(e.scrollTop),_=f-m,v=n,y=o,b=c,x=u;else return!1;return!x&&(g>=_||g<=0)||(v>0?g<_:g>0)&&y&&b}get rootElement(){return this.options.wrapper===window?document.documentElement:this.options.wrapper}get limit(){return this.options.naiveDimensions?this.isHorizontal?this.rootElement.scrollWidth-this.rootElement.clientWidth:this.rootElement.scrollHeight-this.rootElement.clientHeight:this.dimensions.limit[this.isHorizontal?`x`:`y`]}get isHorizontal(){return this.options.orientation===`horizontal`}get actualScroll(){let e=this.options.wrapper;return this.isHorizontal?e.scrollX??e.scrollLeft:e.scrollY??e.scrollTop}get scroll(){return this.options.infinite?i(this.animatedScroll,this.limit):this.animatedScroll}get progress(){return this.limit===0?1:this.scroll/this.limit}get isScrolling(){return this._isScrolling}set isScrolling(e){this._isScrolling!==e&&(this._isScrolling=e,this.updateClassName())}get isStopped(){return this._isStopped}set isStopped(e){this._isStopped!==e&&(this._isStopped=e,this.updateClassName())}get isLocked(){return this._isLocked||this._isManuallyLocked}set isLocked(e){this._isLocked!==e&&(this._isLocked=e,this.updateClassName())}get isSmooth(){return this.isScrolling===`smooth`}get prefersReducedMotion(){return this.options.respectReducedMotion&&this.reducedMotionMediaQuery.matches}get className(){let e=`lenis`;return this.options.autoToggle&&(e+=` lenis-autoToggle`),this.isStopped&&(e+=` lenis-stopped`),this.isLocked&&(e+=` lenis-locked`),this.isScrolling&&(e+=` lenis-scrolling`),this.isScrolling===`smooth`&&(e+=` lenis-smooth`),e}updateClassName(){this.cleanUpClassName(),this.className.split(` `).forEach(e=>{this.rootElement.classList.add(e)})}cleanUpClassName(){for(let e of Array.from(this.rootElement.classList))(e===`lenis`||e.startsWith(`lenis-`))&&this.rootElement.classList.remove(e)}};globalThis.Lenis=m,globalThis.Lenis.prototype=m.prototype})();
//# sourceMappingURL=lenis.min.js.map
;
// Premium layer (Claude upgrade, Dec 2026). Runs after every earlier layer.
// Effects follow the brand idea of an edit suite: a timecode loader that cuts open,
// headlines that rise into frame, magnetic controls and inertial scrolling.
(() => {
  const d = document, html = d.documentElement, body = d.body;
  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = reducedQuery.matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const gsap = window.gsap;
  html.classList.add('pm-js');

  // ---------- 1. Loader (first visit per session only; markup injected at build) ----------
  const loader = d.querySelector('.pm-loader');
  const finishLoader = () => {
    if (!html.classList.contains('pm-loading')) { loader?.remove(); return; }
    try { sessionStorage.setItem('wd-intro', '1'); } catch {}
    loader.classList.add('pm-cut');
    setTimeout(() => { html.classList.remove('pm-loading'); loader.remove(); }, 1150);
    setTimeout(() => d.dispatchEvent(new CustomEvent('pm:revealed')), 350);
  };
  if (loader && html.classList.contains('pm-loading') && !reduced) {
    const tc = loader.querySelector('.pm-timecode-value');
    const bar = loader.querySelector('.pm-loader-bar > span');
    const start = performance.now(), minTime = 1250, endFrames = 2 * 25 + 14; // 00:00:02:14
    const fontsReady = Promise.race([d.fonts?.ready ?? Promise.resolve(), new Promise(r => setTimeout(r, 1500))]);
    let fontsDone = false; fontsReady.then(() => { fontsDone = true; });
    const pad = n => String(n).padStart(2, '0');
    const tick = now => {
      const t = Math.min(1, (now - start) / minTime);
      const eased = 1 - Math.pow(1 - t, 3);
      const f = Math.round(endFrames * eased);
      tc.textContent = `00:00:${pad(Math.floor(f / 25))}:${pad(f % 25)}`;
      bar.style.scale = `${eased} 1`;
      if (t < 1 || !fontsDone) requestAnimationFrame(tick); else finishLoader();
    };
    requestAnimationFrame(tick);
  } else {
    html.classList.remove('pm-loading');
    loader?.remove();
    requestAnimationFrame(() => d.dispatchEvent(new CustomEvent('pm:revealed')));
  }

  if (reduced) return; // Everything below is motion only.

  // ---------- 2. Inertial scrolling (desktop pointer only; touch stays native) ----------
  let lenis;
  if (fine && window.Lenis) {
    lenis = new window.Lenis({
      lerp: 0.1,
      wheelMultiplier: 1,
      anchors: { offset: -80 },
      prevent: node => !!node.closest?.('dialog, [role="dialog"], [data-lenis-prevent], nav.open, .comparison-wrap, textarea, select')
    });
    window.wedditorsLenis = lenis;
    const raf = time => { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    const sync = () => {
      const locked = body.classList.contains('media-viewer-open') || !!d.querySelector('dialog[open]') || html.classList.contains('pm-loading');
      locked ? lenis.stop() : lenis.start();
    };
    new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['class'] });
    d.querySelectorAll('dialog').forEach(dl => new MutationObserver(sync).observe(dl, { attributes: true, attributeFilter: ['open'] }));
    sync();
    // Layout heights change after fonts and lazy media load.
    d.fonts?.ready.then(() => lenis.resize());
    addEventListener('load', () => lenis.resize());
  }

  // ---------- 3. Header steps aside while reading ----------
  const header = d.querySelector('header');
  const nav = d.querySelector('nav');
  if (header) {
    let lastY = scrollY, acc = 0;
    addEventListener('scroll', () => {
      const y = scrollY, dy = y - lastY; lastY = y;
      if (nav?.classList.contains('open') || header.contains(d.activeElement) || y < 160) { header.classList.remove('pm-hide'); acc = 0; return; }
      acc = Math.sign(dy) === Math.sign(acc) ? acc + dy : dy;
      if (acc > 40) header.classList.add('pm-hide');
      else if (acc < -12) header.classList.remove('pm-hide');
    }, { passive: true });
    header.addEventListener('focusin', () => header.classList.remove('pm-hide'));
  }

  // ---------- 4. Word-mask headline reveals ----------
  const skipHeading = h => h.closest('.world-panel, .service-lightstage, dialog, aside, .collection-viewer, .media-viewer, .orbit-stage') ||
    h.hasAttribute('aria-label') || h.querySelector('[data-count], .note-word, img, svg') || h.id === 'film-title';
  const splitWords = el => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          if (!parts.some(p => p.trim())) return;
          const frag = d.createDocumentFragment();
          parts.forEach(part => {
            if (!part) return;
            if (!part.trim()) { frag.append(part); return; }
            const w = d.createElement('span'); w.className = 'pm-w';
            const inner = d.createElement('span'); inner.className = 'pm-wi'; inner.style.setProperty('--i', i++);
            inner.textContent = part; w.append(inner); frag.append(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') walk(child);
      });
    };
    walk(el);
  };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('pm-in'); io.unobserve(e.target); }
  }), { threshold: 0.01, rootMargin: '0px 0px -8% 0px' }) : null;
  if (io) {
    d.querySelectorAll('main h2, .page-intro h1, .contact-aside h1').forEach(h => {
      if (skipHeading(h) || getComputedStyle(h).backgroundClip === 'text') return;
      splitWords(h);
      io.observe(h);
    });
    // Editorial photographs "develop" into frame. Only standalone imagery without its own motion.
    d.querySelectorAll('.founder-photos img, .regional-story img, .studio-note figure img, .page-intro + * .hero-image img').forEach(img => {
      if (img.closest('.partner-story')) return;
      img.classList.add('pm-develop');
      io.observe(img);
    });
  }

  // ---------- 5. Rolling labels + magnetic pull ----------
  if (fine) {
    d.querySelectorAll('.button, .world-link, .nav-contact, .package-preview a, .first-film .button').forEach(el => {
      if (el.classList.contains('pm-rolling')) return;
      [...el.childNodes].forEach(n => {
        if (n.nodeType !== 3 || !n.textContent.trim()) return;
        const text = n.textContent.trim();
        const roll = d.createElement('span'); roll.className = 'pm-roll';
        const inner = d.createElement('span'); inner.className = 'pm-roll-in'; inner.dataset.text = text; inner.textContent = text;
        roll.append(inner);
        n.replaceWith(roll);
      });
      el.classList.add('pm-rolling');
      if (!gsap || el.closest('nav')) return;
      el.classList.add('pm-magnetic');
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { '--mx': `${(e.clientX - r.left - r.width / 2) * 0.28}px`, '--my': `${(e.clientY - r.top - r.height / 2) * 0.38}px`, duration: 0.45, ease: 'power3.out', overwrite: true });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { '--mx': '0px', '--my': '0px', duration: 1.1, ease: 'elastic.out(1, 0.4)', overwrite: true }));
    });
  }

  // ---------- 6. Cursor label over films (desktop) ----------
  if (fine && gsap) {
    const cursor = d.createElement('div');
    cursor.className = 'pm-cursor'; cursor.setAttribute('aria-hidden', 'true');
    const dot = d.createElement('span'); dot.className = 'pm-cursor-dot'; cursor.append(dot);
    body.append(cursor);
    const toX = gsap.quickTo(cursor, 'x', { duration: 0.45, ease: 'power3' });
    const toY = gsap.quickTo(cursor, 'y', { duration: 0.45, ease: 'power3' });
    const targets = '[data-cursor], [data-film], .collection-card, .orbit-card, .film-thumb';
    const labelFor = el => el.dataset.cursor || (el.matches('.collection-card') ? 'Explore' : 'Play');
    d.querySelectorAll(targets).forEach(el => el.classList.add('pm-cursor-target'));
    addEventListener('pointermove', e => {
      toX(e.clientX); toY(e.clientY);
      const t = e.target.closest?.(targets);
      if (t && !body.classList.contains('media-viewer-open')) { dot.textContent = labelFor(t); cursor.classList.add('pm-on'); }
      else cursor.classList.remove('pm-on');
    }, { passive: true });
    d.addEventListener('pointerleave', () => cursor.classList.remove('pm-on'));
  }

  // ---------- 7. Film grain ----------
  const grain = d.createElement('div');
  grain.className = 'pm-grain'; grain.setAttribute('aria-hidden', 'true');
  body.append(grain);
})();
