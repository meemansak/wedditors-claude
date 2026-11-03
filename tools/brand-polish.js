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
