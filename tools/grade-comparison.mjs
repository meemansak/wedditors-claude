const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function gradeComparison(content){
 const variants=Object.entries(content.media||{}).filter(([mode,v])=>['landscape','vertical'].includes(mode)&&v?.before&&v?.after);
 if(!variants.length)return '';
 const switcher=variants.length>1?`<div class="grade-modes" role="group" aria-label="Comparison orientation">${variants.map(([mode],i)=>`<button type="button" data-grade-mode="${mode}" aria-pressed="${i===0}" aria-controls="grade-${mode}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${mode==='vertical'?'<rect x="6" y="2" width="12" height="20" rx="2"/>':'<rect x="2" y="5" width="20" height="14" rx="2"/>'}</svg><span>${mode==='vertical'?'Vertical':'Landscape'}</span></button>`).join('')}</div>`:'';
 const panels=variants.map(([mode,v],i)=>{
  const video=(side,file,poster)=>`<video class="${side==='before'?'grade-raw':'grade-finished'}" data-grade-${side} src="${esc(file)}"${poster?` poster="${esc(poster)}"`:''} muted playsinline loop preload="none" disablepictureinpicture disableremoteplayback aria-hidden="true" tabindex="-1"></video>`;
  const before=video('before',v.before,v.beforePoster),after=video('after',v.after,v.afterPoster);
  const stage=`<figure class="grade-view">${before}<figcaption>Before grade</figcaption></figure><figure class="grade-view">${after}<figcaption>After grade</figcaption></figure>`;
  return `<div class="grade-panel grade-${mode}" id="grade-${mode}" data-grade-panel="${mode}"${i?' hidden':''}><div class="grade-stage grade-pair">${stage}</div></div>`;
 }).join('');
 return `<div class="grade-experience" data-grade-comparison>${switcher}<div class="grade-canvas">${panels}</div><div class="grade-toolbar"><p>Same wedding. Two grades. <span aria-hidden="true">·</span> Played together.</p><button class="grade-playback" type="button" aria-label="Play comparison">Play comparison</button></div><p class="grade-feedback" role="status" hidden></p></div>`;
}
