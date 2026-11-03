// One connected, tapered liquid ribbon with spring inertia and restrained iridescent edges.
(() => {
 const pointer=matchMedia('(hover:hover) and (pointer:fine)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const ns='http://www.w3.org/2000/svg',count=26;
 let root,svg,body,rim,inner,sheen,edge,letterLiquid,maskText,baseline,masthead=document.querySelector('.world-masthead'),stops=[],edgeStops=[],points=[],target={x:0,y:0},frame=0,last=0,lastMove=-Infinity,opacity=0,initialized=false,speed=0;
 const enabled=()=>pointer.matches&&!reduce.matches&&!document.hidden&&!document.body.classList.contains('media-viewer-open')&&!document.body.classList.contains('motion-disabled');
 function element(name,attributes={}){const e=document.createElementNS(ns,name);for(const[k,v]of Object.entries(attributes))e.setAttribute(k,v);return e;}
 function clear(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;lastMove=-Infinity;opacity=0;speed=0;initialized=false;if(root){root.hidden=true;[body,rim,inner,letterLiquid].filter(Boolean).forEach(p=>p.setAttribute('d',''));}}
 function create(){
  root=document.createElement('div');root.className='cursor-flow';root.setAttribute('aria-hidden','true');root.hidden=true;
  svg=element('svg',{class:'cursor-liquid',focusable:'false'});const defs=element('defs');
  sheen=element('linearGradient',{id:'cursor-liquid-sheen',gradientUnits:'userSpaceOnUse'});edge=element('linearGradient',{id:'cursor-liquid-edge',gradientUnits:'userSpaceOnUse'});
  ['0%','30%','60%','100%'].forEach(offset=>{const a=element('stop',{offset}),b=element('stop',{offset});stops.push(a);edgeStops.push(b);sheen.append(a);edge.append(b);});defs.append(sheen,edge);
  if(masthead){
   baseline=document.createElement('span');baseline.className='cursor-liquid-baseline';baseline.setAttribute('aria-hidden','true');masthead.append(baseline);
   const mask=element('clipPath',{id:'cursor-letter-mask',clipPathUnits:'userSpaceOnUse'});maskText=element('text');maskText.textContent=masthead.dataset.glow||masthead.textContent.trim();mask.append(maskText);defs.append(mask);
   const iridescent=element('linearGradient',{id:'cursor-letter-sheen',x1:'0%',y1:'0%',x2:'65%',y2:'100%'});
   [['0%','#e3d6a9','.1'],['24%','#c98d75','.58'],['48%','#9dc9c6','.68'],['68%','#819bc6','.55'],['88%','#dbc18e','.6'],['100%','#d8ede7','0']].forEach(([offset,colour,opacity])=>iridescent.append(element('stop',{offset,'stop-color':colour,'stop-opacity':opacity})));defs.append(iridescent);
   letterLiquid=element('path',{class:'cursor-liquid-letters','clip-path':'url(#cursor-letter-mask)',fill:'url(#cursor-letter-sheen)'});alignMask();
  }
  body=element('path',{class:'cursor-liquid-body'});rim=element('path',{class:'cursor-liquid-rim'});inner=element('path',{class:'cursor-liquid-inner'});svg.append(defs,body,rim,inner);if(letterLiquid)svg.append(letterLiquid);root.append(svg);document.body.append(root);
 }
 function surface(value){if(root.dataset.surface===value)return;root.dataset.surface=value;const light=value==='light';
  const colours=light?['#8a948a','#76a6a0','#b2a3ba','#c7ba95']:['#f1ead7','#9fe4dc','#b7bce3','#f0d3a5'];
  stops.forEach((s,i)=>{s.setAttribute('stop-color',colours[i]);s.setAttribute('stop-opacity',String(light?[.04,.12,.055,0][i]:[.04,.19,.08,0][i]));});
  edgeStops.forEach((s,i)=>{s.setAttribute('stop-color',colours[i]);s.setAttribute('stop-opacity',String(light?[.03,.34,.14,0][i]:[.12,.75,.34,0][i]));});
 }
 function alignMask(){if(!maskText)return;const st=getComputedStyle(masthead),r=masthead.getBoundingClientRect();if(letterLiquid)letterLiquid.style.opacity=st.opacity;maskText.setAttribute('x',String(r.left+parseFloat(st.paddingLeft)));maskText.setAttribute('y',String(baseline.getBoundingClientRect().top));maskText.style.fontFamily=st.fontFamily;maskText.style.fontSize=st.fontSize;maskText.style.fontWeight=st.fontWeight;maskText.style.letterSpacing=st.letterSpacing;}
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
  const left=[],right=[],centre=[],wideLeft=[],wideRight=[];let length=0;
  for(let i=0;i<count;i++){
   const p=points[i],prev=points[Math.max(0,i-1)],next=points[Math.min(count-1,i+1)],dx=next.x-prev.x,dy=next.y-prev.y,mag=Math.hypot(dx,dy)||1,t=i/(count-1);
   if(i)length+=Math.hypot(p.x-prev.x,p.y-prev.y);
   const taper=Math.sin(Math.PI*Math.pow(t,.68))*(1-t*.5),width=(2+Math.min(speed,20)*.38)*taper;
   // Curvature and damped spring velocities make the reflection stretch and roll naturally.
   const bend=Math.max(-3,Math.min(3,(p.vx*(-dy/mag)+p.vy*(dx/mag))*.07))*taper;
   const x=p.x-dy/mag*bend,y=p.y+dx/mag*bend,nx=-dy/mag,ny=dx/mag;
   wideLeft.push({x:x+nx*width*5,y:y+ny*width*5});wideRight.push({x:x-nx*width*5,y:y-ny*width*5});
   left.push({x:x+nx*width,y:y+ny*width});right.push({x:x-nx*width,y:y-ny*width});centre.push({x:x+nx*width*.35,y:y+ny*width*.35});
  }
  if(length>2){const outline=curve([...left,...right.reverse(),left[0]])+' Z';body.setAttribute('d',outline);rim.setAttribute('d',curve(left));inner.setAttribute('d',curve(centre));if(letterLiquid)letterLiquid.setAttribute('d',curve([...wideLeft,...wideRight.reverse(),wideLeft[0]])+' Z');}
  else [body,rim,inner].forEach(p=>p.setAttribute('d',''));
  for(const gradient of[sheen,edge]){gradient.setAttribute('x1',String(points[0].x));gradient.setAttribute('y1',String(points[0].y));gradient.setAttribute('x2',String(points.at(-1).x));gradient.setAttribute('y2',String(points.at(-1).y));}
  svg.style.opacity=String(opacity);frame=requestAnimationFrame(tick);
 }
 document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||!enabled()){clear();return;}
  if(!root)create();target={x:e.clientX,y:e.clientY};if(!initialized){points=Array.from({length:count},()=>({...target,vx:0,vy:0}));initialized=true;}
  const header=e.target.closest?.('header'),section=e.target.closest?.('[data-theme]');surface(header?(header.classList.contains('header-light')?'light':'dark'):(section?.dataset.theme||'light'));
  alignMask();root.hidden=false;lastMove=performance.now();if(!frame)frame=requestAnimationFrame(tick);
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',clear,{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 new MutationObserver(()=>{if(!enabled())clear();}).observe(document.body,{attributes:true,attributeFilter:['class']});
 addEventListener('scroll',alignMask,{passive:true});document.fonts?.ready.then(alignMask);
 pointer.addEventListener('change',clear);reduce.addEventListener('change',clear);addEventListener('blur',clear);addEventListener('resize',clear,{passive:true});
})();
