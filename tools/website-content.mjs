import fs from 'node:fs/promises';
import path from 'node:path';
import {gradeComparison} from './grade-comparison.mjs';
import {reelGallery} from './reel-gallery.mjs';

const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const heading = (lines,tag='h2') => `<${tag}>${esc(lines[0])}<br><em>${esc(lines[1])}</em></${tag}>`;
const firstFilmUrl='/contact/?package=The%20First%20Cut';
function replaceRequired(html,pattern,replacement,label){
 if(!pattern.test(html))throw Error(`Website content target missing: ${label}`);
 return html.replace(pattern,replacement);
}

export async function applyWebsiteContent(root){
 const dist=path.join(root,'dist');
 const c=JSON.parse(await fs.readFile(path.join(root,'website-content.json'),'utf8'));
 const site=JSON.parse(await fs.readFile(path.join(root,'site-content.json'),'utf8'));
 let home=await fs.readFile(path.join(dist,'index.html'),'utf8');
 // Keep the five photographic scenes and their scroll hooks; update only their copy.
 const scenes=[
  [c.hero.heading,c.hero.support],
  [['More time.','Behind the camera.'],'Keep filming, building client relationships and growing your studio. We take care of the edit.'],
  [['Every culture.','Its own rhythm.'],'Indian, NRI, destination and Western weddings, told with care for the day and its traditions.'],
  [['Every frame.','Considered.'],'Colour, dialogue, music and multi-camera sync. The craft behind a film that feels complete.'],
  [['Ready for','your clients.'],'Finished under your brand, so the final delivery feels like a natural extension of your studio.']
 ];
 home=home.replace(/<article class="world-panel[^>]*data-world-panel="(\d)"[^>]*>[\s\S]*?<\/article>/g,(article,index)=>{
  const i=Number(index),[lines,support]=scenes[i];
  article=article.replace(/<h[12]>[\s\S]*?<\/h[12]>/,heading(lines,i===0?'h1':'h2'))
   .replace(/<p class="world-support">[\s\S]*?<\/p>/,`<p class="world-support">${esc(support)}</p>`);
  if(i===0)article=article.replace(/<p class="eyebrow">[\s\S]*?<\/p>/,`<p class="eyebrow">${esc(c.hero.eyebrow)}</p>`)
   .replace('<p class="world-support">',`<p class="world-support"><strong class="world-brand-line">${esc(c.hero.brandLine)}</strong>`)
   .replace(/<a class="world-link"[^>]*>[\s\S]*?<\/a>/,`<div class="world-actions"><a class="world-link" href="${firstFilmUrl}" data-seo-cta="home_first_film">${esc(c.hero.cta)}</a><a class="world-link world-link-secondary" href="/portfolio/" data-seo-cta="home_portfolio">Watch films</a></div>`);
  return article;
 });
 // The origin story belongs with the founders; this section explains the studio's problem.
 home=replaceRequired(home,/<div class="partner-copy">[\s\S]*?<\/div><\/section>/,match=>{
  const title=match.match(/<h2[^>]*>[\s\S]*?<\/h2>/)[0];
  return `<div class="partner-copy"><p class="eyebrow">SOUND FAMILIAR?</p>${title}<p class="season-lead">${esc(c.season.lead)}</p><ul class="season-problems">${c.season.problems.map(p=>`<li>${esc(p)}</li>`).join('')}</ul><p>${esc(c.season.answer)}</p><a class="underlined" href="/outsource-wedding-video-editing/">How to outsource your wedding edits</a></div></section>`;
 },'backstage partnership');
 const b=c.beforeAfter;
 home=home.replace(/<span class="eyebrow">YOUR POST-PRODUCTION PARTNER<\/span>/g,'');
 home=home.replace('<p>Edits that win hearts.<br>Stories that sell.</p>','<p class="reel-note">Filmed by our partners.<br>Edited by Wedditors.</p>')
  .replace('<span>Your story. Every way it deserves.</span>','');
 const comparison=`<section class="section grade-comparison" id="before-after" data-theme="dark" aria-labelledby="grade-heading"><p class="eyebrow">BEFORE & AFTER</p>${heading(b.heading).replace('<h2>','<h2 id="grade-heading">')}<p class="grade-description">${esc(b.description)}</p>${gradeComparison(b)}</section>`;
 home=replaceRequired(home,/<section class="section workflow-experience"/,comparison+'<section class="section workflow-experience"','before/after placement');
 let step=0;
 home=home.replace(/<article class="workflow-card"[\s\S]*?<\/article>/g,article=>{
  const [title,copy]=c.workflow[step++];
  return article.replace(/<h3>[\s\S]*?<\/h3>/,`<h3>${esc(title)}</h3>`).replace(/(<h3>[\s\S]*?<\/h3>)<p>[\s\S]*?<\/p>/,`$1<p>${esc(copy)}</p>`);
 });
 if(step!==c.workflow.length)throw Error('Workflow content and existing cards do not match.');
 let service=0;
 home=home.replace(/<article class="service-scene[^>]*>[\s\S]*?<\/article>/g,article=>{
  const [title,copy]=c.services[service++];
  return article.replace(/<h3 data-title="[^"]*">[\s\S]*?<\/h3>/,`<h3 data-title="${esc(title)}">${esc(title)}</h3>`)
   .replace(/<p class="service-explanation">[\s\S]*?<\/p>/,`<p class="service-explanation">${esc(copy)}</p>`)
   .replace(/(<a class="service-work-link"[^>]*>)[\s\S]*?<\/a>/,'$1Explore our editing work</a>');
 });
 if(service!==c.services.length)throw Error('Service content and cinematic scenes do not match.');
 const regional=`<section class="section regional-story" data-theme="light"><div><p class="eyebrow">INDIAN · NRI · DESTINATION · WESTERN</p>${heading(c.regional.heading)}</div><div><p>${esc(c.regional.description)}</p><p>${esc(c.regional.detail)}</p><a class="underlined" href="https://www.youtube.com/playlist?list=${esc(site.filmCollections[4].playlist)}" data-playlist="${esc(site.filmCollections[4].playlist)}" data-collection-title="${esc(site.filmCollections[4].name)}">${esc(c.regional.cta)}</a></div></section>`;
 home=replaceRequired(home,/<section class="section trust"[^>]*>[\s\S]*?<\/section>/,regional+`<section class="section trust" data-theme="dark"><p class="eyebrow">WHY WEDDITORS</p><h2>What you can<br><em>count on.</em></h2><div class="trust-grid">${c.promises.map(([title,copy])=>`<article><h3>${esc(title)}</h3><p>${esc(copy)}</p></article>`).join('')}</div></section>`,'six promises');
 home=home.replace(/(<div class="founder-intro">[\s\S]*?<\/h2>)<p>[\s\S]*?<\/p>/,`$1<p>${esc(c.founderIntro)}</p>`);
 home=home.replace(/(<section class="section testimonial testimonial-stories"[^>]*>[\s\S]*?)<h2>[\s\S]*?<\/h2>/,'$1<h2>What<br><em>filmmakers say.</em></h2>');
 const username=/^[\w.]+$/.test(site.instagramFeed?.username||'')?site.instagramFeed.username:'wedditors';
 home=home.replace(/<section class="section social-stories"[^>]*>[\s\S]*?<\/section>/,`<section class="section social-stories social-profile" data-theme="dark"><div class="section-heading"><div><p class="eyebrow">FROM OUR STUDIO</p><h2>Stories that<br><em>move with you.</em></h2></div><p>Explore our wedding film edits and small-screen stories on Instagram.</p></div>${reelGallery(site.reels)}<a class="button light" href="https://www.instagram.com/${esc(username)}/" target="_blank" rel="noopener">See the latest on Instagram</a></section>`);
 home=home.replace(/<p class="collection-intro">[\s\S]*?<\/p>/,'<p class="collection-intro">Choose a format and explore its films. Colour grading, sound design and multi-cam sync are included throughout.</p>');
 home=home.replace(/(<div class="packages-overview-intro">[\s\S]*?<\/div>)<p>[\s\S]*?<\/p>/,'$1<p>From your first wedding film to a standing retainer or a custom studio partnership.</p>');
 if(c.proof.filmmakersServed&&c.proof.since&&c.proof.repeatProjectCopy){
  const proof=`<div class="studio-proof"><p><strong>${esc(c.proof.filmmakersServed)}+</strong> filmmakers and studios served since ${esc(c.proof.since)}.</p><p>${esc(c.proof.repeatProjectCopy)}</p></div>`;
  home=home.replace('<section class="section achievements"','<section class="section achievements achievements-with-proof"').replace('<div class="global-reach">',proof+'<div class="global-reach">');
 }
 const f=c.firstFilm;
 const whatsappIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 11.8a8.8 8.8 0 0 1-13 7.7l-4.6 1.2 1.2-4.5a8.8 8.8 0 1 1 16.4-4.4Z"/><path fill="currentColor" stroke="none" d="M9.1 7.6c.3 0 .5.1.6.4l.9 2c.1.3-.2.7-.7 1.2a6.9 6.9 0 0 0 2.9 2.8c.5-.6.9-1.1 1.2-1l2 .9c.3.1.4.3.4.6 0 1-1 1.8-2 1.8-2.6 0-6.6-3.2-7-6.2-.2-1.4.6-2.5 1.7-2.5Z"/></svg>';
 home=replaceRequired(home,/<section class="closing[^>]*>[\s\S]*?<\/section>/,`<section class="closing light-switch-close first-film-close" data-theme="light">${heading(f.heading)}<p class="first-film-description">${esc(f.description)}</p><div class="first-film-actions"><a class="button dark" href="${firstFilmUrl}">${esc(f.cta)}</a><a class="button whatsapp-button" href="https://wa.me/918700709969" target="_blank" rel="noopener">${whatsappIcon}Message on WhatsApp</a></div></section>`,'single first-film invitation');
 await fs.writeFile(path.join(dist,'index.html'),home);
 for(const file of ['index.html','portfolio/index.html','packages/index.html','contact/index.html','404.html']){
  const dest=path.join(dist,file);let html=await fs.readFile(dest,'utf8');
  html=html.replace(/<div class="announcement">[\s\S]*?<\/div>/,`<div class="announcement">${esc(c.announcement)}</div>`);
  if(file==='contact/index.html'){
   html=html.replace(/<section class="closing[^>]*>[\s\S]*?<\/section>/,'')
    .replace('<h1>Your next chapter.<br><em>Our next collaboration.</em></h1>','<h1>Your wedding films.<br><em>Our next collaboration.</em></h1>')
    .replace('Let’s turn your vision into a film worth remembering.','Tell us about your studio and the film you want to make.')
    .replace(/<p class="form-note">[\s\S]*?<\/p>/,'<p class="form-note">Tell us what you filmed, the edits you need and when you need them. We’ll confirm the scope, quote and delivery date before arranging footage transfer. You approve your first film before payment. <a class="underlined" href="/packages/">Compare editing packages</a> if you’re still choosing.</p>')
    .replace('Do you have projects available to edit now, or when will you have projects to submit?','When would you like to start? Do you have footage ready?')
    .replace('Where do you normally film weddings?','Where are you based, and where do you film? (Country / city)')
    .replace('Got something to say before we go?','Tell us about the wedding and the edit')
    .replace('<textarea name="message" rows="4" maxlength="6000">','<textarea name="message" rows="5" maxlength="6000" placeholder="Wedding type (Indian, NRI, destination or Western), formats needed, footage per wedding, music preferences and any notes.">');
  }
  if(file==='packages/index.html')html=html.replace('<h1>Three ways to work together.<br><em>One standard of care.</em></h1>','<h1>Wedding film<br><em>editing packages.</em></h1>')
   .replace('</section>\n <section class="section package-faq"','<p><a class="underlined" href="/outsource-wedding-video-editing/">See how the first edit works</a> · <a class="underlined" href="/portfolio/">Watch examples before choosing</a></p></section>\n <section class="section package-faq"');
  if(file==='portfolio/index.html')html=html.replace('<h1>Wedding movies<br><em>that whisper.</em></h1>','<h1>Wedding video<br><em>editing portfolio</em></h1>').replace('Edits that win hearts. Stories that sell.','Filmed by our partners and edited by Wedditors. Compare the pace of a teaser, the use of vows and music in a highlight, and the way a documentary keeps the day in sequence.')
   .replace('<section class="section portfolio-section"','<section class="section portfolio-section" id="film-examples"')
   .replace(/(<article class="film-card reveal" data-film-category="[^"]+")(><button class="film-thumb" data-film="([\w-]+)")/g,'$1 id="film-$3"$2')
   .replace('<p class="film-count"','<p class="portfolio-handoff">Pick two or three references when you brief an editor. Use films from your own studio to show what should stay consistent across projects. <a class="underlined" href="/outsource-wedding-video-editing/#footage-checklist">See the footage handoff checklist</a>.</p><p class="film-count"')
   .replace(/(<section class="closing[^>]*>[\s\S]*?<h2>)[\s\S]*?<\/h2>/,'$1Your next story.<br><em>Our next edit.</em></h2>')
   .replace(/<a class="button light" href="\/contact\/">Let’s make something beautiful[\s\S]*?<\/a>/,`<a class="button light" href="${firstFilmUrl}" data-seo-cta="portfolio_first_film">Start with one wedding film</a>`);
  await fs.writeFile(dest,html);
 }
 await fs.appendFile(path.join(dist,'style.css'),'\n'+await fs.readFile(path.join(root,'tools/website-content.css'),'utf8'));
 await fs.appendFile(path.join(dist,'style.css'),'\n'+await fs.readFile(path.join(root,'tools/grade-comparison.css'),'utf8'));
 await fs.appendFile(path.join(dist,'app.js'),'\n'+await fs.readFile(path.join(root,'tools/grade-comparison.js'),'utf8'));
 console.log('Applied blueprint content, consistent first-film offer and grade comparison.');
}
