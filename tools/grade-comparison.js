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
