const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Render only supplied media. An empty configuration creates no empty gallery or cards.
export function reelGallery(items=[]){
 const cards=items.map(item=>{
  const caption=esc(item.caption||item.name||'Wedding reel');let media='',fallback='';
  if(item.file?.startsWith('/assets/')){media=`<video controls playsinline preload="none"${item.poster?` poster="${esc(item.poster)}"`:''} aria-label="${caption}"><source src="${esc(item.file)}" type="video/mp4"></video>`;fallback=`<a href="${esc(item.file)}">Open video</a>`;}
  else if(/^[\w-]{11}$/.test(item.youtubeId||'')){media=`<iframe loading="lazy" src="https://www.youtube.com/embed/${item.youtubeId}" title="${caption}" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>`;fallback=`<a href="https://www.youtube.com/watch?v=${item.youtubeId}" target="_blank" rel="noopener">Open video</a>`;}
  else if(item.instagramUrl){const match=/^https:\/\/(?:www\.)?instagram\.com\/(reel|p)\/([\w-]+)\/?/.exec(item.instagramUrl);if(match){media=`<iframe loading="lazy" src="https://www.instagram.com/${match[1]}/${match[2]}/embed/" title="${caption}" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>`;fallback=`<a href="https://www.instagram.com/${match[1]}/${match[2]}/" target="_blank" rel="noopener">Open on Instagram</a>`;}}
  return media?`<figure>${media}<figcaption>${caption}<br>${fallback}</figcaption></figure>`:'';
 }).filter(Boolean);
 return cards.length?`<div class="reel-gallery" aria-label="Wedding reels">${cards.join('')}</div>`:'';
}
