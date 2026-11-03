// Global cursor ambience: five transform-only light patches, sleeping after the trail fades.
(() => {
 const pointer=matchMedia('(hover:hover) and (pointer:fine)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
 let root=null,lights=[],points=[],target={x:0,y:0},frame=0,last=0,lastMove=-Infinity,opacity=0,initialized=false;
 const enabled=()=>pointer.matches&&!reduce.matches&&!document.hidden&&!document.body.classList.contains('media-viewer-open')&&!document.body.classList.contains('motion-disabled');
 function clear(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;lastMove=-Infinity;opacity=0;initialized=false;if(root)root.hidden=true;}
 function create(){root=document.createElement('div');root.className='cursor-flow';root.setAttribute('aria-hidden','true');root.hidden=true;lights=Array.from({length:5},()=>{const light=document.createElement('span');light.className='cursor-flow-light';root.append(light);return light;});points=lights.map(()=>({x:0,y:0}));document.body.append(root);}
 function tick(time){
  frame=0;if(!enabled()){clear();return;}
  const dt=Math.min(48,last?time-last:16.67);last=time;
  const strength=time-lastMove<150?1:0;
  opacity+=(strength-opacity)*(1-Math.exp(-dt/(strength?65:200)));
  if(!strength&&opacity<.008){clear();return;}
  points.forEach((p,i)=>{const aim=i?points[i-1]:target,blend=1-Math.exp(-dt/(i?55+i*20:30));p.x+=(aim.x-p.x)*blend;p.y+=(aim.y-p.y)*blend;const scale=1-i*.095;lights[i].style.transform=`translate3d(${(p.x-115).toFixed(1)}px,${(p.y-115).toFixed(1)}px,0) scale(${scale})`;lights[i].style.opacity=(opacity*(.65-i*.11)).toFixed(3);});
  frame=requestAnimationFrame(tick);
 }
 document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||!enabled()){clear();return;}
  if(!root)create();target={x:e.clientX,y:e.clientY};if(!initialized){points.forEach(p=>Object.assign(p,target));initialized=true;}
  const header=e.target.closest?.('header'),section=e.target.closest?.('[data-theme]');
  root.dataset.surface=header?(header.classList.contains('header-light')?'light':'dark'):(section?.dataset.theme||'light');
  root.hidden=false;lastMove=performance.now();if(!frame)frame=requestAnimationFrame(tick);
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',clear,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 new MutationObserver(()=>{if(!enabled())clear();}).observe(document.body,{attributes:true,attributeFilter:['class']});
 pointer.addEventListener('change',clear);reduce.addEventListener('change',clear);addEventListener('blur',clear);addEventListener('resize',clear,{passive:true});
})();
