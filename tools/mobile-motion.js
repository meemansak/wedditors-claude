// Scroll reveals provide touch equivalents for pointer-only film cards.
(() => {
 const cards=[...document.querySelectorAll('.collection-card')];
 if(!cards.length||!('IntersectionObserver' in window))return;
 const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>target.classList.toggle('in-view',isIntersecting)),{threshold:.35});
 cards.forEach(card=>observer.observe(card));
})();
