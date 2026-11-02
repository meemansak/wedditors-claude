(() => {
 const clips=[...document.querySelectorAll('.reel-gallery video')];if(!clips.length)return;
 clips.forEach(clip=>clip.addEventListener('play',()=>clips.forEach(other=>{if(other!==clip)other.pause();})));
 if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{if(!isIntersecting)target.pause();}));clips.forEach(clip=>observer.observe(clip));}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clips.forEach(clip=>clip.pause());});
})();
