const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function gradeComparison(content){
 const variants=Object.entries(content.media||{}).filter(([mode,v])=>['landscape','vertical'].includes(mode)&&v?.before&&v?.after);
 if(!variants.length)return '';
 const switcher=variants.length>1?`<div class="grade-modes" role="group" aria-label="Comparison orientation">${variants.map(([mode],i)=>`<button type="button" data-grade-mode="${mode}" aria-pressed="${i===0}" aria-controls="grade-${mode}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${mode==='vertical'?'<rect x="6" y="2" width="12" height="20" rx="2"/>':'<rect x="2" y="5" width="20" height="14" rx="2"/>'}</svg><span>${mode==='vertical'?'Vertical':'Landscape'}</span></button>`).join('')}</div>`:'';
 const panels=variants.map(([mode,v],i)=>{
  const video=(side,file,poster)=>`<video class="${side==='before'?'grade-raw':'grade-finished'}" data-grade-${side} src="${esc(file)}"${poster?` poster="${esc(poster)}"`:''} muted playsinline loop preload="none" disablepictureinpicture disableremoteplayback aria-hidden="true" tabindex="-1"></video>`;
  const view=(side,label,file,poster)=>`<figure class="grade-view">${video(side,file,poster)}<button class="grade-audio" type="button" data-grade-audio="${side}" aria-label="${label} audio" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path class="grade-audio-muted" d="m16 10 4 4m0-4-4 4"/><path class="grade-audio-audible" d="M16 9a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/></svg><span>Sound off</span></button><figcaption>${label} grade</figcaption></figure>`;
  const stage=view('before','Before',v.before,v.beforePoster)+view('after','After',v.after,v.afterPoster);
  return `<div class="grade-panel grade-${mode}" id="grade-${mode}" data-grade-panel="${mode}"${i?' hidden':''}><div class="grade-stage grade-pair">${stage}</div></div>`;
 }).join('');
 return `<div class="grade-experience" data-grade-comparison>${switcher}<div class="grade-canvas">${panels}</div><div class="grade-toolbar"><p>Same wedding. Two grades. <span aria-hidden="true">·</span> Played together.</p><button class="grade-playback" type="button" aria-label="Play comparison">Play comparison</button></div><p class="grade-feedback" role="status" hidden></p></div>`;
}
