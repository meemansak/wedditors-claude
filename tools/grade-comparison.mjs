const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function gradeComparison(content){
 const variants=Object.entries(content.media||{}).filter(([mode,v])=>['landscape','vertical'].includes(mode)&&v?.before&&v?.after);
 if(!variants.length)return `<div class="grade-placeholder" role="group" aria-label="Before and after film preview coming soon"><figure><div class="grade-empty" aria-hidden="true"></div><figcaption><strong>${esc(content.beforeLabel)}</strong><span>${esc(content.beforeDetail)}</span></figcaption></figure><figure><div class="grade-empty grade-after" aria-hidden="true"></div><figcaption><strong>${esc(content.afterLabel)}</strong><span>${esc(content.afterDetail)}</span></figcaption></figure></div><p class="grade-status">${esc(content.status)}</p>`;
 const switcher=variants.length>1?`<div class="grade-modes" role="group" aria-label="Comparison orientation">${variants.map(([mode],i)=>`<button type="button" data-grade-mode="${mode}" aria-pressed="${i===0}" aria-controls="grade-${mode}">${mode==='vertical'?'Vertical':'Landscape'}</button>`).join('')}</div>`:'';
 const wipe=content.view==='wipe';
 const panels=variants.map(([mode,v],i)=>{
  const video=(side,file,poster)=>`<video class="${side==='before'?'grade-raw':'grade-finished'}" data-grade-${side} src="${esc(file)}"${poster?` poster="${esc(poster)}"`:''} muted playsinline loop preload="none" disablepictureinpicture disableremoteplayback aria-hidden="true" tabindex="-1"></video>`;
  const before=video('before',v.before,v.beforePoster),after=video('after',v.after,v.afterPoster);
  const stage=wipe?`${before}${after}<div class="grade-image-labels" aria-hidden="true"><span>Before grade</span><span>After grade</span></div><div class="grade-divider" aria-hidden="true"><span>‹ ›</span></div><input class="grade-reveal" type="range" min="0" max="100" value="50" aria-label="Before and after grade split" aria-valuetext="50% before, 50% after">`:`<figure class="grade-view">${before}<figcaption>Before grade</figcaption></figure><figure class="grade-view">${after}<figcaption>After grade</figcaption></figure>`;
  return `<div class="grade-panel grade-${mode}" id="grade-${mode}" data-grade-panel="${mode}"${i?' hidden':''}><div class="grade-stage${wipe?'':' grade-pair'}" style="--split:50%">${stage}</div></div>`;
 }).join('');
 return `<div class="grade-experience" data-grade-comparison>${switcher}${panels}<div class="grade-toolbar"><p>${wipe?'Drag to compare':'Same wedding. Two grades.'} <span aria-hidden="true">·</span> Played together.</p><button class="grade-playback" type="button" aria-label="Play comparison">Play comparison</button></div><p class="grade-feedback" role="status" hidden></p></div>`;
}
