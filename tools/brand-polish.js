// Only illuminate the letters near the pointer; no full-word flashing or idle loop.
const luxuryMasthead=document.querySelector('.world-masthead');
if(luxuryMasthead){
 const lightAtPointer=e=>{if(e.pointerType==='touch')return;const r=luxuryMasthead.getBoundingClientRect();luxuryMasthead.style.setProperty('--glow-x',(e.clientX-r.left)+'px');luxuryMasthead.style.setProperty('--glow-y',(e.clientY-r.top)+'px');luxuryMasthead.style.setProperty('--glow-opacity','1')};
 luxuryMasthead.addEventListener('pointermove',lightAtPointer,{passive:true});
 luxuryMasthead.addEventListener('pointerleave',()=>luxuryMasthead.style.setProperty('--glow-opacity','0'),{passive:true});
}
