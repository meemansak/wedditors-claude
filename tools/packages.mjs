import fs from 'node:fs/promises';
import path from 'node:path';
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const contact = name => '/contact/?package='+encodeURIComponent(name);
export async function buildPackages(root) {
 const dist=path.join(root,'dist');
 const content=JSON.parse(await fs.readFile(path.join(root,'packages-content.json'),'utf8'));
 const overview=`<section class="section packages-overview" id="packages" data-theme="light"><div class="packages-overview-intro"><div><p class="eyebrow">PACKAGES</p><h2>Room for your next project.<br><em>Or your whole season.</em></h2></div><p>No upfront cost. Dedicated editing. Quality checked, every delivery.</p></div><div class="package-preview-grid">${content.plans.map(p=>`<a class="package-preview" href="/packages/#${p.name==='The First Cut'?'first-cut':p.name==='Season Partner'?'season-partner':'studio-partnership'}"><h3>${esc(p.name)}</h3><p>${esc(p.highlights)}</p><span>Explore this partnership</span></a>`).join('')}</div><a class="button dark package-link" href="/packages/">See full packages & spec sheet</a></section>`;
 let home=await fs.readFile(path.join(dist,'index.html'),'utf8');
 home=home.replace('<section class="section testimonial testimonial-stories"',overview+'<section class="section testimonial testimonial-stories"');
 await fs.writeFile(path.join(dist,'index.html'),home);
 const ids=['first-cut','season-partner','studio-partnership'];
 const mobileComparison=`<div class="package-mobile-comparison">${content.plans.map((p,i)=>`<details class="package-mobile-plan"${i===0?' open':''}><summary><span>${esc(p.name)}</span><span aria-hidden="true">+</span></summary><dl>${content.comparison.map(row=>`<div><dt>${esc(row[0])}</dt><dd>${esc(row[i+1])}</dd></div>`).join('')}</dl></details>`).join('')}</div>`;
 const body=`<section class="packages-hero section" data-theme="light"><p class="eyebrow">OUR PACKAGES</p><h1>Three ways to work together.<br><em>One standard of care.</em></h1><p class="packages-lead">Built around how much film you actually move.</p><p class="packages-description">${esc(content.intro)}</p><a class="button dark" href="#partnerships">Find your partnership</a></section>
 <section class="section package-plans" id="partnerships" data-theme="dark"><div class="packages-section-intro"><p class="eyebrow">THE THREE TIERS</p><h2>Choose your<br><em>partnership.</em></h2><p>Start with one wedding, reserve editing capacity for the season, or arrange a custom partnership for your studio.</p></div><div class="package-plan-grid">${content.plans.map((p,i)=>`<article class="package-plan" id="${ids[i]}"><p class="package-audience">${esc(p.audience)}</p><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p><p class="package-structure">${esc(p.structure)}</p><ul>${p.features.map(f=>`<li>${esc(f)}</li>`).join('')}</ul><a class="button ${i===1?'light':'package-soft'}" href="${contact(p.name)}">${esc(p.cta)}</a></article>`).join('')}</div></section>
 <section class="section package-specs" id="spec-sheet" data-theme="light"><p class="eyebrow">FULL COMPARISON</p><h2>The spec sheet.</h2><p class="spec-scroll-hint">Compare every specification across all three partnerships.</p><div class="package-spec-scroll" role="region" aria-label="Partnership comparison"><table><caption class="visually-hidden">Features included in each Wedditors partnership</caption><thead><tr><th scope="col">Feature</th>${content.plans.map(p=>`<th scope="col">${esc(p.name)}</th>`).join('')}</tr></thead><tbody>${content.comparison.map(r=>`<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${mobileComparison}</section>
 <section class="section package-addons" data-theme="dark"><p class="eyebrow">ADD-ONS</p><h2>A little extra.<br><em>On any tier.</em></h2><div class="package-addon-grid">${content.addons.map(([title,copy])=>`<article><h3>${esc(title)}</h3><p>${esc(copy)}</p></article>`).join('')}</div></section>
 <section class="section package-pricing" data-theme="light"><div><p class="eyebrow">PRICED AROUND YOUR WORK</p><h2>How pricing<br><em>actually works.</em></h2></div><div>${content.pricing.map(p=>`<p>${esc(p)}</p>`).join('')}</div></section>
 <section class="section package-faq" data-theme="light"><h2>Before you choose.</h2><div>${content.faqs.map(([q,a])=>`<details><summary>${esc(q)}<span aria-hidden="true">+</span></summary><p>${esc(a)}</p></details>`).join('')}</div></section>
 <section class="section package-enquiry" data-theme="dark"><p class="eyebrow">LET’S FIND YOUR FIT</p><h2>Tell us about your season.<br><em>We’ll take it from here.</em></h2><div><a class="button light" href="/contact/">Book a conversation</a><a class="package-whatsapp" href="https://wa.me/918700709969" target="_blank" rel="noopener">Message on WhatsApp<span>+91 8700709969</span></a></div></section>`;
 let shell=await fs.readFile(path.join(dist,'contact/index.html'),'utf8');
 shell=shell.replace(/<title>[\s\S]*?<\/title>/,'<title>Packages | Wedditors</title>').replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="Compare The First Cut, Season Partner and Studio Partnership. Dedicated wedding film editing, full specifications and tailored quotes.">').replace(/<link rel="canonical" href="[^"]*">/,'<link rel="canonical" href="https://www.wedditors.com/packages/">').replace('<body id="top">','<body id="top" class="packages-page">').replace(/<main id="main">[\s\S]*?<\/main>/,`<main id="main">${body}</main>`).replace(/<section class="closing[^>]*>[\s\S]*?<\/section>/,'');
 await fs.mkdir(path.join(dist,'packages'),{recursive:true});
 await fs.writeFile(path.join(dist,'packages/index.html'),shell);
 for(const file of ['index.html','portfolio/index.html','contact/index.html','packages/index.html','404.html']){
  const dest=path.join(dist,file);let html=await fs.readFile(dest,'utf8');
  html=html.replace('<a href="/portfolio/">Portfolio</a>','<a href="/packages/"'+(file==='packages/index.html'?' aria-current="page"':'')+'>Packages</a><a href="/portfolio/">Portfolio</a>');
  await fs.writeFile(dest,html);
 }
 await fs.appendFile(path.join(dist,'style.css'),'\n'+await fs.readFile(path.join(root,'tools/packages.css'),'utf8'));
 console.log('Built packages page, homepage overview and shared navigation.');
}
