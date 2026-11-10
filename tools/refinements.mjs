const safe=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
export function refineExperience(html,{poster,img,services,home,assets,content,faqs}){
 const theme=(name,mode='light')=>`class="${name}" data-theme="${mode}"`;
 // Replace the analogue object with actual photography and a moving cinematic aperture.
 const indianPhoto = name => `/assets/indian-weddings/${name}.jpg`;
 const scenePhotos=[
  content.heroImage||poster,
  indianPhoto('garden-couple'),
  img('bride-2566244.jpg'),
  img('Post Production'),
  indianPhoto('sparkler-celebration')
 ];
 html=html.replace(/data-images="[^"]*"/,'data-images="'+scenePhotos.join('|')+'"');
 html=html.replace('<div id="cinema-canvas" aria-hidden="true"></div>','<div class="photographic-stage" aria-hidden="true">'+scenePhotos.map((src,i)=>'<img class="stage-photo scene-photo" data-photo="'+i+'" src="'+src+'" alt="" decoding="async" style="opacity:'+(i===0?1:0)+'">').join('')+'<div class="stage-shade"></div><div class="aperture-light"></div></div>');
 let mobilePhoto=0;html=html.replace(/(<figure class="world-mobile-art"><img src=")[^"]+/g,(_,prefix)=>prefix+scenePhotos[mobilePhoto++]);
 html=html.replace(/<div class="world-poster"[\s\S]*?<\/div>/,'');
 html=html.replace(/<div class="world-coordinates"[\s\S]*?<\/div>/,'');
 html=html.replace(/<div class="world-chapters"[\s\S]*?<\/div>/,'');
 html=html.replace(/<button class="world-showreel"[\s\S]*?<\/button>/,'');
 html=html.replace(/<figure class="world-mobile-art">[\s\S]*?<\/figure>/g,(figure)=>figure.includes('film-reel-poster')?`<figure class="world-mobile-art"><img src="${poster}" alt="A frame from a Wedditors wedding film" fetchpriority="high"></figure>`:figure);
 html=html.replace(/<figcaption><a href="\/assets\/hero.mp4">[\s\S]*?<\/figcaption>/g,'');
 const note=`<section ${theme('section studio-note partner-story')}><div class="partner-portrait"><img src="${indianPhoto('garlands-and-henna')}" alt="Henna and flower garlands at an Indian wedding" loading="lazy"></div><div class="partner-copy"><p class="eyebrow">THE PEOPLE BEHIND THE POST</p><h2 aria-label="We’re your backstage partner."><span aria-hidden="true">${['We’re','your','backstage','partner.'].map((w,i)=>`<span class="note-word" style="--word:${i}">${w}</span>`).join(' ')}</span></h2><p>Wedditors began with two filmmakers and one shared frustration: the endless editing cycle that takes time away from creativity, clients, and growth.</p><p>A reliable post-production partner who understands the pressure, because we’ve lived it ourselves.</p></div></section>`;
 html=html.replace(/<section class="section studio-note">[\s\S]*?<\/section>/,note);
 const steps=[['Onboarding','We understand your style, tone, and goals. Share past films or a moodboard; we’ll study it in detail.',img('Image by Ben Atkins')],['Intake & Planning','You send footage, briefs, and timelines. We plan the edit with a clear roadmap.',img('bride-2566244.jpg')],['Editing & Review','You get your first cut, aligned with your tone. A one-click feedback system keeps it efficient.',indianPhoto('haldi-celebration'),'A couple celebrating their haldi ceremony'],['Final Delivery','White-labelled, ready-to-send, client-ready films. Delivered on time, every time.',img('Wedding ceremony under canopy')]];
 const workflow=`<section ${theme('section workflow-experience')} id="workflow"><div class="workflow-heading"><p class="eyebrow">A CLEAR PROCESS</p><h2>No chaos.<br><em>Just smooth delivery.</em></h2><p>You keep creating.<br>We keep everything moving.</p></div><div class="workflow-deck">${steps.map((s,i)=>`<article class="workflow-card" style="--order:${i}"><div><span class="eyebrow">YOUR POST-PRODUCTION PARTNER</span><h3>${s[0]}</h3><p>${s[1]}</p></div><img src="${s[2]}" alt="${s[3]||s[0]+' wedding imagery'}" loading="lazy"></article>`).join('')}</div></section>`;
 html=html.replace(/<section class="section production-protocol"[\s\S]*?<\/section>/,workflow);
 const achievements=`<section ${theme('section achievements')}><div><p class="eyebrow">STORIES WE’VE HELPED TELL</p><h2><span data-count="${content.filmsEdited}">${Number(content.filmsEdited).toLocaleString('en-US')}</span><em>+</em></h2><p>Wedding films edited.<br>And so many stories still to tell.</p></div><div class="global-reach"><p class="eyebrow">CREATIVE PARTNERSHIPS, ACROSS BORDERS</p><h3>From wherever<br><em>you create.</em></h3><ul>${content.markets.map(m=>`<li>${safe(m)}</li>`).join('')}</ul></div></section>`;
 html=html.replace(/<section class="section spec-strip"[\s\S]*?<\/section>/,achievements);
 const names=['Teaser','Highlights','Short films','Feature films','Reels','Vows & speeches','Ceremony'];
 const servicePhotos=['teasers','highlights','short-films','documentary','social-reels','vows','ceremony'];
 const serviceStage=`<section class="service-lightstage" data-theme="auto" id="services"><div class="service-light-sticky"><p class="eyebrow">THE EDITING ROOM</p><h2 class="service-stage-title">Your story. Every way it deserves.</h2><div class="service-scenes">${services.map((s,i)=>`<article class="service-scene${i===0?' active':''}" data-service-scene="${i}"><div class="service-title-light"><h3 data-title="${names[i]}">${names[i]}</h3></div><div class="service-cinema-image"><img src="/assets/editing-room/${servicePhotos[i]}.webp" decoding="async" alt="${names[i]==='Ceremony'?'A couple exchanging rings in traditional Indian wedding attire':safe(s[0])+' wedding imagery'}" loading="lazy"></div><p class="service-explanation">${s[1]}</p><a class="service-work-link" href="/portfolio/">Explore ${s[0].toLowerCase()} ↗</a></article>`).join('')}</div><div class="service-caption"><span>Your story. Every way it deserves.</span><a href="#deliverables">Find your format ↓</a></div></div></section>`;
 html=html.replace(/<section class="section service-editorial"[\s\S]*?<\/section>/,serviceStage);
 const formats=[['Trailer / Teaser Cuts','01 min','Custom music · Social-ready exports','bride-2566244.jpg'],['Highlights','03–06 min','Music synced · Two rounds of revisions','Image by Ben Atkins'],['Short Films','12–15 min','Ceremony & speech syncing · Multi-cam edits','bride-4239982.jpg'],['Documentary Films','45–90 min','Full-day storytelling · Branded with your logo','Wedding ceremony under canopy']];
 const formatShowcase=`<section ${theme('section format-showcase')} id="deliverables"><p class="eyebrow">FIND YOUR FORMAT</p><h2>One day.<br><em>Your way of telling it.</em></h2><div class="format-atlas">${formats.map(f=>`<a class="format-tile" href="/contact/?format=${encodeURIComponent(f[0])}" aria-label="Explore ${f[0]}"><img src="${img(f[3])}" alt="${f[0]} wedding imagery" loading="lazy"><div class="format-tile-shade"></div><div class="format-tile-copy"><p class="eyebrow">${f[1]}</p><h3>${f[0]}</h3><p>${f[2]}</p></div><span class="format-halo" aria-hidden="true"></span></a>`).join('')}</div></section>`;
 html=html.replace(/<section class="section format-section"[\s\S]*?<\/section>/,formatShowcase);
 const reviews=`<section ${theme('section testimonial testimonial-stories')}><h2>In their<br><em>own words.</em></h2><div class="review-cards">${content.testimonials.map(t=>`<figure class="review-card"><span class="quote-mark" aria-hidden="true">“</span><blockquote>${safe(t.quote)}</blockquote><figcaption>${safe(t.name)}</figcaption></figure>`).join('')}</div></section>`;
 html=html.replace(/<section class="section testimonial">[\s\S]*?<\/section>/,reviews);
 function mediaCard(v,type){const caption=safe(v.caption||v.name||'Client story');if(v.file)return `<figure class="vertical-story testimonial-video" style="--video-ratio:${v.aspect==='16 / 9'?'16 / 9':'9 / 16'}"><video controls playsinline preload="none" ${v.poster?'poster="'+safe(v.poster)+'"':''} aria-label="${caption}"><source src="${safe(v.file)}" type="video/mp4"></video><figcaption>${caption}</figcaption></figure>`;if(v.youtubeId&&/^[\w-]{11}$/.test(v.youtubeId))return `<figure class="vertical-story"><iframe loading="lazy" src="https://www.youtube.com/embed/${v.youtubeId}" title="${caption}" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe><figcaption>${caption}</figcaption></figure>`;if(v.instagramUrl){const match=/instagram\.com\/(?:reel|p)\/([\w-]+)/.exec(v.instagramUrl);if(match)return `<figure class="vertical-story instagram-story"><iframe loading="lazy" src="https://www.instagram.com/reel/${match[1]}/embed/" title="${caption}" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe><figcaption>${caption}</figcaption></figure>`}return '';}
 const videos=`<section ${theme('section video-stories','dark')} id="video-testimonials"><div class="section-heading"><div><p class="eyebrow">CLIENT STORIES</p><h2>The feeling<br><em>behind the feedback.</em></h2></div><p>Filmmakers. Real conversations.<br>In their own words.</p></div><div class="vertical-stories">${content.videoTestimonials.length?content.videoTestimonials.map(v=>mediaCard(v,'testimonial')).join(''):[1,2].map(()=>'<div class="vertical-story upcoming-story"><span class="quote-mark" aria-hidden="true">“</span><p>Client conversations.<br><em>Coming soon.</em></p></div>').join('')}</div></section><section ${theme('section social-stories','dark')}><div class="section-heading"><div><p class="eyebrow">SMALL SCREEN. BIG FEELING.</p><h2>Stories that<br><em>move with you.</em></h2></div><a class="underlined" href="https://www.instagram.com/wedditors/" target="_blank" rel="noopener">Follow on Instagram ↗</a></div><div class="vertical-stories">${content.reels.length?content.reels.map(v=>mediaCard(v,'reel')).join(''):'<div class="reels-upcoming"><p>Fresh perspectives.<br><em>New stories are on their way.</em></p><a href="https://www.instagram.com/wedditors/" target="_blank" rel="noopener">See the latest on Instagram ↗</a></div>'}</div></section>`;
 html=html.replace('</section><section class="section clients">','</section>'+videos+'<section class="section clients">');
 // The source template has a newline between these sections.
 if(!html.includes('class="section video-stories"'))html=html.replace(/(<section class="section clients">)/,videos+'$1');
 const originalClients=home.images.slice(20,32).map((a,i)=>({src:'/'+assets.find(x=>x.url===a.src.split('/v1/')[0]).local,name:`Wedditors client ${i+1}`}));
 const clientAssets=[...new Map([...originalClients,...content.clients.map(c=>({src:c.image,name:c.name}))].map(c=>[c.src,c])).values()];
 const logoSet=(duplicate=false)=>`<div class="logo-set" ${duplicate?'aria-hidden="true"':''}>${clientAssets.map(c=>`<img src="${safe(c.src)}" alt="${duplicate?'':safe(c.name)}" loading="lazy">`).join('')}</div>`;
 const clients=`<section ${theme('section clients client-marquee')}><p class="eyebrow">OUR CLIENTS</p><h2>Every client.<br><em>A long-term partner.</em></h2><div class="logo-marquee" aria-label="Clients we have worked with" tabindex="0"><div class="logo-track">${logoSet()}${logoSet(true)}</div></div></section>`;
 html=html.replace(/<section class="section clients">[\s\S]*?<\/section>/,clients);
 const founders=`<section ${theme('section founders founders-equal')}><div class="founder-intro"><p class="eyebrow">FILMMAKERS FIRST</p><h2>Your partners.<br><em>Always.</em></h2><p>What began as a chance meeting over a glass of juice has grown into Wedditors: a post-production partnership built by filmmakers, for filmmakers.</p></div><div class="founder-pair">${content.founders.map(f=>`<figure><img src="${safe(f.image||img(f.imageAlt))}" alt="${safe(f.name)}, co-founder" loading="lazy"><figcaption><p class="eyebrow">CO-FOUNDER</p><h3>${safe(f.name)}</h3><p class="founder-role">${safe(f.role)}</p><p>${safe(f.bio)}</p></figcaption></figure>`).join('')}</div></section>`;
 html=html.replace(/<section class="section founders">[\s\S]*?<\/section>/,founders);
 const faq=`<section ${theme('section faq faq-cards')}><div><p class="eyebrow">QUESTIONS & ANSWERS</p><h2>A few things<br><em>you might be wondering.</em></h2></div><div class="faq-deck">${faqs.map(f=>`<details><summary>${safe(f.question)}<span>+</span></summary><p>${safe(f.answer)}</p></details>`).join('')}</div></section>`;
 html=html.replace(/<section class="section faq">[\s\S]*?<\/section>/,faq);
 html=html.replace(/<span class="small-number">[\s\S]*?<\/span>/g,'').replace(/<span class="film-number">[\s\S]*?<\/span>/g,'');
 html=html.replace(/\b\d{2}\s*\/\s*(?=[A-Z])/g,'');
 // Explicit theme markers make the fixed header follow the surface underneath it.
 html=html.replace(/<section(?![^>]*data-theme)([^>]*class="([^"]+)"[^>]*)>/g,(m,attrs,classes)=>`<section${attrs} data-theme="${/cinema-journey|reel-scene|\btrust\b/.test(classes)?'dark':'light'}">`);
 return html;
}
const icons={Instagram:'<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.8" r=".8" fill="currentColor" stroke="none"/>',Facebook:'<path d="M14 21v-8h3l.5-4H14V7c0-1 .5-2 2-2h2V2h-3c-3 0-5 2-5 5v2H7v4h3v8"/>',LinkedIn:'<rect x="3" y="8" width="4" height="13" rx=".5"/><circle cx="5" cy="4" r="2"/><path d="M11 21V8h4v2c1-3 6-3 6 2v9h-4v-8c0-2-2-2-2 0v8"/>'};
export function refineShell(html){
 html=html.replace(/<button class="motion-toggle"[\s\S]*?<\/button>/g,'');
 for(const [name,path] of Object.entries(icons)){const re=new RegExp(`<a href="([^"]+)" target="_blank" rel="noopener">${name} ↗<\\/a>`,'g');html=html.replace(re,(_,url)=>`<a href="${url}" class="social-icon" target="_blank" rel="noopener" aria-label="${name}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${path}</svg></a>`)}
 html=html.replace('<section class="closing">','<section class="closing light-switch-close" data-theme="light">');
 html=html.replace(/<noscript><p class="section"><a class="underlined" href="\/assets\/hero.mp4">[\s\S]*?<\/noscript>/g,'');
 html=html.replace(/<section(?![^>]*data-theme)([^>]*class="([^"]+)"[^>]*)>/g,(m,attrs,classes)=>`<section${attrs} data-theme="${/cinema-journey|reel-scene|\btrust\b/.test(classes)?'dark':'light'}">`);
 html=html.replace(/(<header[^>]*>[\s\S]*?<a class="wordmark"[^>]*>)[\s\S]*?(<\/a>)/, '$1<img class="brand-logo" src="/assets/logo.png" alt="Wedditors" width="57" height="62">$2');
 html=html.replace('<div class="world-masthead" aria-hidden="true">','<div class="world-masthead" aria-hidden="true" data-glow="WEDDITORS">');
 html=html.replace(/[↗↘↙↖↑↓→←➜➝➞➟➡]/g,'').replace(/&#(?:x(?:219[0-9a-f]|27a1)|85(?:9[2-9]|[0-9]{2}));/gi,'');
 html=html.replace(/Explore all 35 films/g,'Explore wedding films').replace(/<p class="eyebrow">SELECTED FILMS<\/p>/g,'');
 html=html.replace('<a class="wordmark" href="/">WEDDITORS</a>','<a class="wordmark footer-brand" href="/" aria-label="Wedditors home"><img src="/assets/logo.png" alt="Wedditors" width="72" height="72"></a>');
 html=html.replace('<a href="tel:+917247215501">+91 7247215501</a><a href="tel:+918700709969">+91 8700709969</a>','<a href="tel:+918700709969">+91 8700709969</a><a href="tel:+917247215501">+91 7247215501</a>');
 return html;
}




