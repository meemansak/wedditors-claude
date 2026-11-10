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
