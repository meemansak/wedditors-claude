import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {enhanceExperience} from './experience.mjs';
import {upgradeCinematic} from './cinematic.mjs';
import {refineExperience,refineShell} from './refinements.mjs';
import {buildOutsourcingPage,outsourcingRoute} from './outsourcing-page.mjs';
import {buildEnquiryAssets,contactFields} from './enquiry-form.mjs';
import {buildIndiaPage,indiaRoute} from './india-page.mjs';
const root=process.argv[2]||process.cwd();
const dist=path.join(root,'dist');
const toolDir=path.dirname(fileURLToPath(import.meta.url));
const home=JSON.parse(await fs.readFile(path.join(root,'source/home-inventory.json'),'utf8'));
const faqs=JSON.parse(await fs.readFile(path.join(root,'source/faqs.json'),'utf8'));
const partnerships=JSON.parse(await fs.readFile(path.join(root,'packages-content.json'),'utf8')).plans;
const assets=JSON.parse(await fs.readFile(path.join(dist,'asset-map.json'),'utf8'));
const films=JSON.parse(await fs.readFile(path.join(dist,'films.json'),'utf8'));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const img=(alt)=>'/'+assets.find(a=>a.alt===alt)?.local;
const poster='/'+assets.find(a=>a.url.includes('f002.jpg')).local;
const logo='/assets/logo.png';
const header=`<a class="skip" href="#main">Skip to content</a><div class="announcement">UNLIMITED REVISIONS ON FIRST PROJECT.</div><header><a class="wordmark" href="/" aria-label="Wedditors home">WEDDITORS</a><button class="menu-toggle" aria-expanded="false" aria-controls="nav">Menu <span>☰</span></button><nav id="nav" aria-label="Main navigation"><a href="/#about">About</a><a href="/#services">Services</a><a href="/#workflow">Process</a><a href="/#deliverables">Deliverables</a><a href="/portfolio/">Portfolio</a><a href="/contact/" class="nav-contact">Let’s connect <span>↗</span></a></nav></header><div class="scroll-progress" aria-hidden="true"></div>`;
const footer=`<section class="closing"><p class="eyebrow">YOUR VISION. OUR CRAFT.</p><h2>More time behind the camera.<br><em>We’ll take it from here.</em></h2><a class="button light" href="/contact/">Let’s make something beautiful <span>↗</span></a></section><footer><div class="footer-top"><a class="wordmark" href="/">WEDDITORS</a><p>A post-production partner.<br>Built by filmmakers, for filmmakers.</p><div><a href="mailto:contact@wedditors.com">contact@wedditors.com</a><a href="tel:+917247215501">+91 7247215501</a><a href="tel:+918700709969">+91 8700709969</a></div></div><div class="footer-bottom"><span>© ${new Date().getFullYear()} Wedditors</span><div><a href="https://www.instagram.com/wedditors" target="_blank" rel="noopener">Instagram ↗</a><a href="https://www.linkedin.com/company/wedditors" target="_blank" rel="noopener">LinkedIn ↗</a><a href="https://www.facebook.com/wedditors" target="_blank" rel="noopener">Facebook ↗</a></div><a href="#top">Back to top ↑</a></div></footer>`;
function page(title,description,body,canonical){const accessibleFooter=footer.replace('<a href="#top">Back to top ↑</a>','<button class="motion-toggle" type="button" aria-pressed="false">Reduce motion</button><a href="#top">Back to top ↑</a>');return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${title}</title><meta name="description" content="${description}"><link rel="canonical" href="https://www.wedditors.com${canonical}"><meta name="theme-color" content="#132319"><link rel="preload" href="/assets/libre-bodoni.ttf" as="font" type="font/ttf" crossorigin><link rel="stylesheet" href="/style.css"><script src="/app.js" defer></script></head><body id="top">${header}<main id="main">${body}</main>${accessibleFooter}<dialog id="film-dialog" aria-labelledby="film-title"><div class="dialog-bar"><h2 id="film-title">Wedding film</h2><button class="close-film" aria-label="Close film">Close ×</button></div><div id="film-player"></div><p><a id="youtube-link" target="_blank" rel="noopener">Watch on YouTube ↗</a></p></dialog></body></html>`;}
const services=[['Teaser','Short, powerful previews that spark emotion and excitement.','bride-2566244.jpg'],['Creative Highlight Cuts','Artistic storytelling that captures the soul of the wedding day.','Image by Ben Atkins'],['Short Film','Cinematic edits that bring the full celebration to life in minutes.','bride-4239982.jpg'],['Feature Film','Long-form, timeless edits that preserve the entire day’s magic.','love-6600903.jpg'],['Reels','Fast-paced, share-worthy cuts optimised for Instagram & beyond.','bride-6825609.jpg'],['Vows & Speeches','From syncing and sorting to audio balancing and final exports.','Image by Sebastian Romero'],['Ceremony','Every “I do”, crafted frame by frame.','Wedding ceremony under canopy']];
function filmCard(f,index,thumbnail=`https://i.ytimg.com/vi/${f.id}/hqdefault.jpg`){return `<article class="film-card reveal"><button class="film-thumb" data-film="${f.id}" data-title="${esc(f.title)}" aria-label="Play ${esc(f.title)}"><img src="${thumbnail}" alt="" loading="lazy" decoding="async"><span class="play">▶</span><span class="film-number">${String(index+1).padStart(2,'0')}</span></button><noscript><a href="https://www.youtube.com/watch?v=${f.id}" target="_blank" rel="noopener"><img src="${thumbnail}" alt="" loading="lazy">Watch ${esc(f.title)} ↗</a></noscript><div class="film-meta"><h3>${esc(f.title)}</h3><span>${esc(f.category)}</span></div></article>`;}
const homeBody=`<section class="hero"><video id="hero-video" muted loop playsinline preload="metadata" poster="${poster}" aria-label="Wedditors wedding film showreel"><source src="/assets/hero.mp4" type="video/mp4"></video><div class="hero-shade"></div><div class="hero-content"><p class="eyebrow">FOR FILMMAKERS. FOR THE FEELING.</p><img class="hero-logo" src="${logo}" alt="Wedditors logo"><h1>Wedding films,<br><em>edited like you shot them.</em></h1><p class="hero-sub">Fast. Consistent. In your style.</p><div class="hero-actions"><a class="button light" href="/portfolio/">Explore our films <span>↗</span></a><a class="text-link" href="/contact/">Let’s connect ↗</a></div></div><div class="hero-bottom"><a href="#about">SCROLL TO DISCOVER ↓</a><span>POST-PRODUCTION, WITH FEELING.</span><button id="video-toggle" aria-pressed="false">Play background film</button></div></section>
<section class="intro section" id="about"><div class="section-label reveal"><span>01 / THE PARTNERSHIP</span><span>BUILT BY FILMMAKERS</span></div><div class="intro-grid"><h2 class="reveal">A partner,<br><em>not just an editor.</em></h2><div class="intro-copy reveal"><p>Wedditors began with two filmmakers and one shared frustration: the endless editing cycle that takes time away from creativity, clients, and growth.</p><p>Co-founded by Swapnil and Meemansak, we’re your backstage partner. For over 5 years, we’ve helped wedding filmmakers deliver films that feel personal, polished, and true to their vision.</p><a class="underlined" href="/contact/">Meet your post-production partner ↗</a></div></div><div class="principles"><div><span>01</span><h3>Your style, perfected.</h3><p>We study your work and follow your creative direction.</p></div><div><span>02</span><h3>Space to create.</h3><p>Spend more time filming. Leave the editing to us.</p></div><div><span>03</span><h3>Every frame, considered.</h3><p>Personal, polished films, ready for your clients.</p></div></div></section>
<section class="work section"><div class="section-label"><span>02 / SELECTED FILMS</span><a href="/portfolio/">VIEW ALL FILMS ↗</a></div><div class="section-heading reveal"><h2>Moments become<br><em>something timeless.</em></h2><p>Edits that win hearts.<br>Stories that sell.</p></div><div class="film-grid">${[films.find(f=>f.id==='7y0stmMmj7w'),films.find(f=>f.id==='6zdsm1qSssQ')].map((film,index)=>filmCard(film,index)).join('')}</div></section>
<section id="services" class="section services"><div class="section-label"><span>03 / OUR SERVICES</span><span>FROM FIRST LOOK TO FINAL FRAME</span></div><h2 class="reveal">Your story.<br><em>Every way it deserves to be told.</em></h2><div class="service-grid">${services.map((s,i)=>`<a class="service reveal" href="/portfolio/"><div class="service-photo"><img src="${img(s[2])}" alt="${esc(s[0])}" loading="lazy"><span>Explore ↗</span></div><div class="service-title"><span>${String(i+1).padStart(2,'0')}</span><h3>${s[0]}</h3></div><p>${s[1]}</p></a>`).join('')}</div></section>
<section id="process" class="section process"><div class="process-intro"><p class="eyebrow">04 / OUR PROCESS</p><h2>Structured<br><em>for scale.</em></h2><p>No chaos. No follow-ups.<br>Just smooth delivery.</p></div><div class="process-steps">${[['Onboarding','We understand your style, tone, and goals. Share past films or a moodboard; we’ll study it in detail.'],['Intake & Planning','You send footage, briefs, and timelines. We plan the edit with a clear roadmap.'],['Editing & Review','You get your first cut, aligned with your tone. A one-click feedback system keeps it efficient.'],['Final Delivery','White-labelled, ready-to-send, client-ready films. Delivered on time, every time.']].map((s,i)=>`<article class="process-step reveal"><span>0${i+1}</span><div><h3>${s[0]}</h3><p>${s[1]}</p></div></article>`).join('')}</div></section>
<section class="section trust"><div class="section-label"><span>05 / WHY TRUST US</span><span>YOUR FOOTAGE. YOUR BRAND. ALWAYS.</span></div><h2 class="reveal">Creative care.<br><em>Without the complications.</em></h2><div class="trust-grid">${[['No Upfront Risk','You pay only when you’re happy. We earn your trust before we earn your invoice.'],['Pocket-Friendly Plans','Premium edits starting at $49, so outsourcing doesn’t break your margins.'],['Lightning-Fast Delivery','Films in 8–10 days.'],['Your Style, Perfected','We listen, analyse your past films, and edit to your creative taste.'],['Unlimited Revisions','Until your first project feels spot-on, we keep refining.'],['Total Privacy, Always','Your footage stays safe, and your brand stays yours. No sharing, no credit grabs.']].map((s,i)=>`<article class="reveal"><span class="small-number">0${i+1}</span><h3>${s[0]}</h3><p>${s[1]}</p></article>`).join('')}</div></section>
<section class="section deliverables" id="deliverables"><div class="section-label"><span>06 / DELIVERABLES</span><span>AN INVESTMENT IN STORY</span></div><h2 class="reveal">Not just a video.<br><em>A feeling, preserved.</em></h2><div class="deliverable-list">${[['Trailer / Teaser Cuts','01 MIN','Insta-ready cut · Custom music · Social-ready exports'],['Highlights','03–06 MIN','Cinematic cut · Music synced · 2 rounds of revisions · Client-ready final export'],['Short Films','12–15 MIN','Ceremony & speech syncing · Multi-cam edits · Storyline focused · Your logo'],['Documentary Films','45–90 MIN','Full day storytelling · Ceremony & speech syncing · Multi-cam edits · Your logo']].map(s=>`<a class="deliverable reveal" href="/contact/"><h3>${s[0]}</h3><span>${s[1]}</span><p>${s[2]}</p><span>↗</span></a>`).join('')}</div></section>
<section class="section testimonial"><blockquote class="reveal">“Wedditors editing firm has consistently met and exceeded our expectations.”</blockquote><p>— Tony</p><p class="quote-context">From a testimonial on our original website.</p></section>
<section class="section founders"><div class="founder-photos"><figure><img src="${img('Swapnil Co-Founder Wedditors')}" alt="Swapnil, co-founder" loading="lazy"><figcaption>Swapnil <span>Business Development & Creative Strategy</span></figcaption></figure><figure><img src="${img('Meemansak 2.jpg')}" alt="Meemansak, co-founder" loading="lazy"><figcaption>Meemansak <span>Operations & Post Production</span></figcaption></figure></div><div class="founder-copy reveal"><p class="eyebrow">THE PEOPLE BEHIND THE FRAMES</p><h2>Filmmakers first.<br><em>Your partners, always.</em></h2><p>What began as a chance meeting over a glass of juice has grown into Wedditors: a trusted post-production partner built by filmmakers, for filmmakers, to bring artistry, consistency, and freedom back to wedding storytelling.</p></div></section>
<section class="section faq"><div><p class="eyebrow">08 / QUESTIONS & ANSWERS</p><h2>A few things<br><em>you might be wondering.</em></h2></div><div>${faqs.map(f=>`<details><summary>${esc(f.question)}<span>+</span></summary><p>${esc(f.answer)}</p></details>`).join('')}</div></section>`;
const portfolioBody=`<section class="page-intro section"><p class="eyebrow">THE WEDDITORS PORTFOLIO</p><h1>Wedding movies<br><em>that whisper.</em></h1><p>Edits that win hearts. Stories that sell.</p></section><section class="section portfolio-section"><div class="filters" role="group" aria-label="Filter films">${['All films','Teasers','Highlights','Short Films','Documentary Films'].map((c,i)=>`<button data-category="${c}" aria-pressed="${i===0}">${c}<span>${i===0?films.length:films.filter(f=>f.category===c).length}</span></button>`).join('')}</div><p class="film-count" aria-live="polite">35 films</p><div class="film-grid portfolio-grid">${films.map((f,i)=>filmCard(f,i).replace('class="film-card reveal"',`class="film-card reveal" data-film-category="${f.category}"`)).join('')}</div></section>`;
const input=(label,name,type='text',required=false)=>{const limits={firstName:100,lastName:100,company:180,website:500,email:254,phone:60,portfolio:500,availability:1200,location:500};return `<label>${label}${required?' *':''}<input type="${type}" name="${name}" ${required?'required':''} ${limits[name]?'maxlength="'+limits[name]+'"':''} ${type==='number'?'min="0" max="999999" step="1"':''} autocomplete="${{firstName:'given-name',lastName:'family-name',email:'email',phone:'tel',company:'organization',website:'url'}[name]||'off'}"></label>`;};
const choices=(label,name,options,type='checkbox')=>`<fieldset><legend>${label}</legend><div class="choices">${options.map(o=>`<label><input type="${type}" name="${name}" value="${esc(o)}"><span>${o}</span></label>`).join('')}</div></fieldset>`;
const contactBody=`<section class="contact-layout"><div class="contact-aside"><img src="${img('Wedding at the countryside')}" alt="Wedding at the countryside"><div><p class="eyebrow">LET’S CREATE TOGETHER</p><h1>Your next chapter.<br><em>Our next collaboration.</em></h1><p>Let’s turn your vision into a film worth remembering.</p><a href="mailto:contact@wedditors.com">contact@wedditors.com ↗</a></div></div><div class="contact-form-wrap"><p class="eyebrow">TELL US ABOUT YOUR WORK</p><h2>Meet your<br><em>backstage partner.</em></h2><p class="form-note">Tell us about your films. Send your enquiry here and we’ll be in touch.</p><form id="enquiry-form"><div class="form-honeypot" aria-hidden="true"><label>Leave this empty<input name="companyFax" tabindex="-1" autocomplete="off"></label></div><label for="enquiry-partnership">Your partnership<select id="enquiry-partnership" name="package"><option value="">Help me choose</option>${partnerships.map(p=>`<option value="${esc(p.name)}">${esc(p.name)}</option>`).join('')}</select></label><div class="form-grid">${input('First name','firstName','text',true)}${input('Last name','lastName')}${input('Company / Brand name','company')}${input('Website','website','text').replace('name="website"','name="website" inputmode="url" autocapitalize="none" spellcheck="false" placeholder="wedditors.com"')}${input('Email','email','email',true)}${input('Phone (with country code)','phone','tel')}${input('Portfolio link','portfolio','url')}</div>${choices('What services do you sell?','services',['Filmmaking only','Film & Photo','Primarily photography, but I offer filmmaking as well'])}${choices('How many weddings do you film per year?','weddings',['1–15','15–25','25–40','40–60','60–100','100+'],'radio')}${input('Do you have projects available to edit now, or when will you have projects to submit?','availability')}${choices('What is your editing platform?','platform',['Premiere','FCPX','Resolve','Doesn’t matter','Other'])}${input('If you have edits available for us now, how many?','edits','number')}${input('Where do you normally film weddings?','location')}${choices('Are you interested in photo editing?','photo',['Yes','No'],'radio')}<label>Got something to say before we go?<textarea name="message" rows="4" maxlength="6000"></textarea></label><button class="button dark" type="submit">Send enquiry</button><p id="form-status" role="status"></p></form></div></section>`;
await fs.mkdir(path.join(dist,'portfolio'),{recursive:true});await fs.mkdir(path.join(dist,'contact'),{recursive:true});
const clients=`<section class="section clients"><p class="eyebrow">OUR CLIENTS</p><h2>Every client.<br><em>A long-term partner.</em></h2><div class="client-logos">${home.images.slice(20,32).map((a,i)=>{const file=assets.find(x=>x.url===a.src.split('/v1/')[0]);return `<img src="/${file.local}" alt="Client logo ${i+1} from the Wedditors client gallery" loading="lazy">`}).join('')}</div></section>`;
await fs.writeFile(path.join(dist,'index.html'),page('Wedditors | Premium Wedding Film Editing for Filmmakers','Wedding films edited like you shot them. A trusted post-production partner for wedding filmmakers.',upgradeCinematic(enhanceExperience(homeBody,{films,filmCard,poster,img}),{poster,img,services}).replace('<section class="section founders">',clients+'<section class="section founders">').replace('<p class="quote-context">From a testimonial on our original website.</p>',''),'/'));
await fs.writeFile(path.join(dist,'portfolio/index.html'),page('Wedditors Portfolio | Artistic Wedding Film Editing','Explore 35 wedding teasers, highlights, short films and documentary films edited by Wedditors.',portfolioBody,'/portfolio'));
await fs.writeFile(path.join(dist,'contact/index.html'),page('Contact Wedditors | Wedding Film Editing Partner','Tell us about your films and meet your post-production partner.',contactFields(contactBody),'/contact'));
await fs.writeFile(path.join(dist,'style.css'),await fs.readFile(path.join(toolDir,'style.css'),'utf8')+'\n'+await fs.readFile(path.join(toolDir,'experience.css'),'utf8')+'\n'+await fs.readFile(path.join(toolDir,'cinematic.css'),'utf8')+'\n'+await fs.readFile(path.join(toolDir,'refinements.css'),'utf8')+'\n'+await fs.readFile(path.join(toolDir,'typography.css'),'utf8'));
await fs.writeFile(path.join(dist,'app.js'),await fs.readFile(path.join(toolDir,'app.js'),'utf8')+'\n'+await fs.readFile(path.join(toolDir,'refined-motion.js'),'utf8'));
await fs.copyFile(path.join(toolDir,'cinema3d.js'),path.join(dist,'cinema3d.js'));
await fs.mkdir(path.join(dist,'assets/vendor'),{recursive:true});
for(const name of ['three.module.min.js','three.core.min.js','THREE-LICENSE.txt'])await fs.copyFile(path.join(toolDir,'vendor',name),path.join(dist,'assets/vendor',name));
await fs.copyFile(path.join(toolDir,'film-reel-poster.jpg'),path.join(dist,'assets/film-reel-poster.jpg'));
await fs.writeFile(path.join(dist,'robots.txt'),'User-agent: *\nDisallow: /\n');
await fs.writeFile(path.join(dist,'404.html'),page('Page not found | Wedditors','Find your way back to Wedditors.','<section class="section page-intro"><p class="eyebrow">404</p><h1>This frame<br><em>is missing.</em></h1><a class="button dark" href="/">Back to home ↗</a></section>','/404'));
console.log('Built homepage, portfolio (35 films), contact and 404 pages.');
const content=JSON.parse(await fs.readFile(path.join(root,'site-content.json'),'utf8'));
const heroImage=content.heroImage||poster;
const heroSrcset=content.heroImageVariants?.source===heroImage
 ?Object.entries(content.heroImageVariants.widths).map(([width,url])=>`${url} ${width}w`).join(', ')
 :'';
content.collectionVideos=JSON.parse(await fs.readFile(path.join(root,'source/playlist-catalog.json'),'utf8'));
const originalHome=await fs.readFile(path.join(dist,'index.html'),'utf8');
await fs.writeFile(path.join(dist,'index.html'),refineExperience(originalHome,{poster,img,services,home,assets,content,faqs}));
const noScript=`<noscript><style>.film-thumb,.menu-toggle,.motion-toggle,#video-toggle,.filters{display:none!important}header{height:auto;position:relative;flex-wrap:wrap;padding-top:22px;padding-bottom:22px;gap:20px}nav{display:flex!important;position:static!important;flex-wrap:wrap;flex-direction:row;width:100%;padding:0;gap:20px}nav a{font-size:10px}.film-card noscript a{font-size:12px}.hero video{display:none}.hero{background-image:linear-gradient(#13231966,#132319aa),url('${poster}');background-size:cover;background-position:center}</style></noscript>`;
for(const file of ['index.html','portfolio/index.html','contact/index.html','404.html']){const dest=path.join(dist,file);let html=await fs.readFile(dest,'utf8');html=html.replace('</head>',noScript+'</head>');if(file==='index.html')html=html.replace('</main>','<noscript><p class="section"><a class="underlined" href="/assets/hero.mp4">Watch the Wedditors showreel ↗</a></p></noscript></main>');await fs.writeFile(dest,html)}
for(const file of ['index.html','portfolio/index.html','contact/index.html','404.html']){const dest=path.join(dist,file);await fs.writeFile(dest,refineShell(await fs.readFile(dest,'utf8')))}

// Keep the self-hosted editorial font and its license in every rebuild.
for(const name of ['libre-bodoni.ttf','Libre-Bodoni-OFL.txt'])await fs.copyFile(path.join(toolDir,'fonts',name),path.join(dist,'assets',name));

// Final masthead, navigation, logo and local spotlight layer.
await fs.appendFile(path.join(dist,'style.css'),'\n'+await fs.readFile(path.join(toolDir,'brand-polish.css'),'utf8'));
await fs.appendFile(path.join(dist,'app.js'),'\n'+await fs.readFile(path.join(toolDir,'brand-polish.js'),'utf8'));
for(const name of ['manrope.ttf','Manrope-OFL.txt'])await fs.copyFile(path.join(toolDir,'fonts',name),path.join(dist,'assets',name));

for(const name of ['italiana.ttf','Italiana-OFL.txt'])await fs.copyFile(path.join(toolDir,'fonts',name),path.join(dist,'assets',name));

await fs.writeFile(path.join(dist,'film-media.json'),JSON.stringify(content.filmMedia||{}));
await fs.appendFile(path.join(dist,'style.css'),'\n'+await fs.readFile(path.join(toolDir,'flow-refinement.css'),'utf8'));
// Scroll-driven testimonials and category playlist viewers.
const {modernMedia,enhancePortfolio}=await import('./modern-media.mjs');
await fs.writeFile(path.join(dist,'index.html'),modernMedia(await fs.readFile(path.join(dist,'index.html'),'utf8'),content));
await fs.writeFile(path.join(dist,'portfolio/index.html'),enhancePortfolio(await fs.readFile(path.join(dist,'portfolio/index.html'),'utf8'),content));
await fs.appendFile(path.join(dist,'style.css'),'\n'+await fs.readFile(path.join(toolDir,'modern-media.css'),'utf8'));
await fs.appendFile(path.join(dist,'app.js'),'\n'+await fs.readFile(path.join(toolDir,'modern-media.js'),'utf8'));

await fs.appendFile(path.join(dist,'app.js'),'\n'+await fs.readFile(path.join(toolDir,'reel-gallery.js'),'utf8'));

// Packages, homepage overview and contact context.
const {buildPackages}=await import('./packages.mjs');
await buildPackages(root);
await fs.appendFile(path.join(dist,'app.js'),'\n'+await fs.readFile(path.join(toolDir,'package-selection.js'),'utf8'));

// Secure contact form submission.
await fs.appendFile(path.join(dist,'app.js'),'\n'+await fs.readFile(path.join(toolDir,'contact-submit.js'),'utf8'));
await fs.appendFile(path.join(dist,'style.css'),'\n.form-honeypot{position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden}#form-status{font-size:16px;line-height:1.7;margin-top:20px}#form-status[data-state=error]{color:#8c332b}#enquiry-form button:disabled{opacity:.65;cursor:wait}');

// Touch-sized cinematic scenes and scroll equivalents for hover effects.
await fs.appendFile(path.join(dist,'style.css'),'\n'+await fs.readFile(path.join(toolDir,'mobile-motion.css'),'utf8'));
await fs.appendFile(path.join(dist,'app.js'),'\n'+await fs.readFile(path.join(toolDir,'mobile-motion.js'),'utf8'));

// Approved content is applied after the existing interactive layouts, before asset hashing.
const {applyWebsiteContent}=await import('./website-content.mjs');
await applyWebsiteContent(root);
await buildOutsourcingPage(dist);
await buildIndiaPage(dist);
await buildEnquiryAssets(root,dist);

// Shared Phase 1 accessibility, reading and responsive corrections.
await fs.appendFile(path.join(dist,'style.css'),'\n'+await fs.readFile(path.join(toolDir,'phase-one.css'),'utf8'));

// Active typography selection (restored original font families).
await fs.appendFile(path.join(dist,'style.css'),'\n'+await fs.readFile(path.join(toolDir,'typography.css'),'utf8'));

// Glass masthead finish follows typography and mobile overrides.
await fs.appendFile(path.join(dist,'style.css'),'\n'+await fs.readFile(path.join(toolDir,'glass-masthead.css'),'utf8'));

// Desktop masthead glow and site-wide cursor trail.
await fs.appendFile(path.join(dist,'style.css'),'\n'+await fs.readFile(path.join(toolDir,'cursor-flow.css'),'utf8'));
const cursorScripts = ['masthead-glow.js', 'vendor/gsap.min.js', 'vendor/Observer.min.js', 'cursor-flow.js'];
const cursorBundle = await Promise.all(cursorScripts.map(file => fs.readFile(path.join(toolDir, file), 'utf8')));
await fs.appendFile(path.join(dist,'app.js'), '\n;\n' + cursorBundle.join('\n;\n'));
await fs.appendFile(path.join(dist,'style.css'),'\n'+await fs.readFile(path.join(toolDir,'seo-growth.css'),'utf8'));
await fs.appendFile(path.join(dist,'style.css'),'\n'+await fs.readFile(path.join(toolDir,'india-upgrade.css'),'utf8'));
await fs.appendFile(path.join(dist,'app.js'),'\n;\n'+await fs.readFile(path.join(toolDir,'seo-events.js'),'utf8'));
// Premium layer (Claude upgrade, Dec 2026): WOFF2 fonts, Lenis smooth scroll, loader, reveals. Appended last.
for(const name of ['italiana.woff2','manrope.woff2'])await fs.copyFile(path.join(toolDir,'fonts',name),path.join(dist,'assets',name));
await fs.appendFile(path.join(dist,'style.css'),'\n'+await fs.readFile(path.join(toolDir,'premium.css'),'utf8'));
await fs.appendFile(path.join(dist,'app.js'),'\n;\n'+await fs.readFile(path.join(toolDir,'vendor','lenis.min.js'),'utf8')+'\n;\n'+await fs.readFile(path.join(toolDir,'premium.js'),'utf8'));

// Content-based versions prevent older cached form code surviving a deployment.
const {createHash}=await import('node:crypto');
const assetVersions={};
const {ga4MeasurementId}=JSON.parse(await fs.readFile(path.join(root,'seo-config.json'),'utf8'));
const measurement=process.env.GA4_MEASUREMENT_ID||ga4MeasurementId;
for(const asset of ['app.js','style.css','enquiry-enhancements.js','attribution.js'])assetVersions[asset]=createHash('sha256').update(await fs.readFile(path.join(dist,asset))).digest('hex').slice(0,12);
for(const route of ['index.html','contact/index.html','portfolio/index.html','packages/index.html',outsourcingRoute.slice(1)+'index.html',indiaRoute.slice(1)+'index.html','404.html']){
 const file=path.join(dist,route);let html=await fs.readFile(file,'utf8');
 if(route!=='404.html'){
  const formScript=route==='contact/index.html'?'<script src="/enquiry-enhancements.js" defer></script>':'';
  html=html.replace('<script src="/app.js" defer>', '<script src="/attribution.js" defer></script>'+formScript+'<script src="/app.js" defer>');
 }
 if(route!=='404.html'&&/^G-[A-Z0-9]{5,20}$/.test(measurement??'')){
  html=html.replace('</head>',`<meta name="wedditors-ga4" content="${measurement}"></head>`);
 }
 if(route!=='404.html'){
  html=html.replace('</body>','<aside id="analytics-choice" class="site-analytics-choice" data-analytics-choice hidden aria-labelledby="analytics-title"><div><h2 id="analytics-title">Analytics preferences</h2><p>Allow optional analytics to help us understand how visitors use our site.</p></div><div class="analytics-actions"><button type="button" data-analytics="decline">Decline</button><button type="button" data-analytics="allow">Accept</button></div></aside></body>');
  html=html.replace(/<a href="#top">Back to top[^<]*<\/a>/,'<div class="footer-utilities"><button type="button" class="analytics-preferences" data-analytics-preferences aria-controls="analytics-choice" aria-expanded="false">Analytics preferences</button><a href="#top" class="back-to-top" aria-label="Scroll to top"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></a></div>');
 }
 for(const [asset,version]of Object.entries(assetVersions))html=html.replaceAll(`/${asset}"`,`/${asset}?v=${version}"`);
 html=html.replace('</head>',`<link rel="icon" type="image/png" href="${logo}"></head>`);
 if(route==='index.html'&&heroSrcset){
  html=html.replaceAll(`src="${esc(heroImage)}"`, `src="${esc(heroImage)}" srcset="${esc(heroSrcset)}" sizes="100vw"`);
 }
 await fs.writeFile(file,html);
}

// SEO is applied last, after every page/content refinement.
const {applySeo}=await import('./seo.mjs');
await applySeo(root,{heroImage,heroSrcset});
const {applyPremium}=await import('./premium.mjs');
await applyPremium(root,['index.html','contact/index.html','portfolio/index.html','packages/index.html',outsourcingRoute.slice(1)+'index.html',indiaRoute.slice(1)+'index.html','404.html']);
