(() => {
 const root=document.querySelector('[data-grade-comparison]');if(!root)return;
 const panels=[...root.querySelectorAll('[data-grade-panel]')],button=root.querySelector('.grade-playback'),feedback=root.querySelector('.grade-feedback');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let active=panels[0],visible=false,wantsPlay=!reduce.matches,userChoice=false,generation=0,frameId=null,frameVideo=null;
 const videos=panel=>[panel.querySelector('[data-grade-before]'),panel.querySelector('[data-grade-after]')];
 panels.forEach(panel=>{
  const range=panel.querySelector('.grade-reveal'),stage=panel.querySelector('.grade-stage');
  range?.addEventListener('input',()=>{const value=Number(range.value);stage.style.setProperty('--split',value+'%');range.setAttribute('aria-valuetext',`${value}% before, ${100-value}% after`);});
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
 async function play(){
  if(!visible||document.hidden||!wantsPlay)return;
  const token=++generation,[before,after]=videos(active);feedback.hidden=true;[before,after].forEach(video=>{if(video.error)video.load();});
  // Synchronize again once both players have enough data to start.
  try{
   if([before,after].some(v=>v.readyState<3)){root.classList.add('is-loading');feedback.hidden=false;feedback.textContent='Loading comparison…';label();}
   await Promise.all([ready(before),ready(after)]);
   if(token!==generation||!visible||document.hidden||!wantsPlay)return;
   root.classList.remove('is-loading');feedback.hidden=true;sync();
   await Promise.all([before.play(),after.play()]);if(token!==generation||!visible||document.hidden||!wantsPlay){if(token===generation)pause();return;}sync();stopClock();clock();label();
  }
  catch(error){if(token!==generation)return;pause();if(error.name!=='NotAllowedError'&&error.name!=='AbortError'){feedback.hidden=false;feedback.textContent='Playback could not start. Tap play to try again.';}}
 }
 button.addEventListener('click',()=>{userChoice=true;wantsPlay=!(root.classList.contains('is-loading')||videos(active).every(v=>!v.paused));if(wantsPlay){visible=true;play();}else pause();});
 panels.forEach(panel=>{
  const [before,after]=videos(panel);
  after.addEventListener('timeupdate',()=>{if(panel===active)sync();});
  after.addEventListener('waiting',()=>{if(panel===active&&root.classList.contains('is-playing')){before.pause();label();}});
  before.addEventListener('waiting',()=>{if(panel===active&&root.classList.contains('is-playing')){after.pause();label();}});
  before.addEventListener('playing',()=>{if(panel===active&&visible&&wantsPlay&&!document.hidden)after.play().catch(()=>{});});
  after.addEventListener('playing',()=>{if(panel===active&&visible&&wantsPlay&&!document.hidden){before.play().then(()=>{sync();label();if(frameId===null)clock();}).catch(()=>{});}});
 });
 root.querySelectorAll('[data-grade-mode]').forEach(mode=>mode.addEventListener('click',()=>{
  const next=panels.find(panel=>panel.dataset.gradePanel===mode.dataset.gradeMode);if(!next||next===active)return;
  pause();active.hidden=true;active=next;active.hidden=false;
  root.querySelectorAll('[data-grade-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===mode)));
  feedback.hidden=true;label();play();
 }));
 if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)play();else pause();},{threshold:.2}).observe(root);
 // Without IntersectionObserver keep this as an explicit click-to-play comparison.
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else play();});
 reduce.addEventListener('change',()=>{if(!userChoice){wantsPlay=!reduce.matches;if(wantsPlay)play();else pause();}});
 label();
})();
