import fs from 'node:fs/promises';
import path from 'node:path';

export const indiaRoute='/wedding-video-editing-india/';
const enquiry='/contact/?package=The%20First%20Cut&market=india';
export async function buildIndiaPage(dist){
 const template=await fs.readFile(path.join(dist,'packages/index.html'),'utf8');
 const body=`<nav class="seo-breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li aria-current="page">Wedding video editing in India</li></ol></nav>
 <section class="section india-intro" data-theme="light"><div>
 <p class="eyebrow">WHITE-LABEL POST-PRODUCTION FOR INDIAN STUDIOS</p>
 <h1>Premium wedding video editing <em>for Indian studios.</em></h1>
 <p>Give your team room to shoot during wedding season. Send Wedditors your footage, a style reference and the moments your clients care about. We shape the edit around your studio’s voice and deliver under your brand.</p>
 <div class="seo-actions"><a class="button dark" href="${enquiry}" data-seo-cta="india_first_film">Start with one wedding film</a><a class="underlined" href="/portfolio/#market-films" data-seo-cta="india_portfolio">Explore Indian and NRI edits</a></div>
 </div><img src="/assets/indian-weddings/garlands-and-henna.jpg" alt="Wedding garlands and henna at an Indian celebration" decoding="async" fetchpriority="high"></section>
 <section class="section seo-section" data-theme="light"><h2>Give every event its place in the story</h2>
 <p>Build a short teaser around the energy of the celebration, or tell the full story across the haldi, mehndi, sangeet, ceremony and reception. A cinematic highlight can carry the emotional arc while traditional full films preserve the rituals, speeches and performances families want to revisit.</p>
 <ul><li><strong>Teasers, highlights and reels.</strong> Choose the moments that work as short, shareable edits.</li><li><strong>Creative short films and features.</strong> Give speeches, music and quieter moments space to develop.</li><li><strong>Traditional and documentary films.</strong> Preserve full ceremonies and receptions or organize a multi-day wedding into distinct films.</li></ul></section>
 <section class="section seo-section" data-theme="light"><h2>White-label editing for a full wedding season</h2>
 <p>Start with one wedding and share a film your studio already loves. Specify the ceremonies that need full coverage, the languages in the footage, any music requirements and the feedback process. We’ll agree on scope and timing before editing begins.</p>
 <p>For recurring work, we can agree on a repeatable handoff for footage, naming, colour, revisions and review. Compare our <a class="underlined" href="/packages/">editing partnerships</a> or see the <a class="underlined" href="/outsource-wedding-video-editing/">full outsourcing workflow</a>.</p></section>
 <section class="section seo-section" data-theme="light"><h2>Indian and NRI wedding post-production</h2>
 <p>When a wedding moves between venues or combines traditions from different families, tell us which moments need context and which should play in full. Your brief guides the order, pacing and treatment of the footage.</p>
 <p>Indian studios can request a tailored quote in INR for a single wedding or recurring work. The quote reflects your footage, deliverables and review needs.</p>
 <p><a class="underlined" href="/#video-testimonials">Watch testimonials from filmmakers who work with Wedditors</a>.</p></section>
 <section class="section seo-section" data-theme="light"><h2>Questions from wedding studios</h2>
 <details><summary>How do I send footage for a multi-day wedding?</summary><p>Tell us how many events and cameras you filmed, which ceremonies need full coverage and what you want delivered. We’ll agree on a transfer plan after confirming the scope.</p></details>
 <details><summary>Can I share a house style and music references?</summary><p>Yes. Share a recent edit and your music preferences in the brief. Flag any songs, dialogue, rituals or speeches that should stay intact.</p></details>
 <details><summary>Can I start with one film and plan ongoing edits later?</summary><p>Yes. The First Cut starts with one wedding. For ongoing work, we can agree on a shared handoff, review process and delivery schedule for your season.</p></details></section>
 <section class="section seo-section" data-theme="light"><h2>Tell us about your next wedding</h2>
 <div class="seo-actions"><a class="button dark" href="${enquiry}" data-seo-cta="india_quote">Request an editing quote</a><a class="underlined" href="/portfolio/#market-films">Browse wedding films</a></div></section>`;
 const html=template.replace('class="packages-page"','class="outsourcing-page india-page"')
  .replace('href="/packages/" aria-current="page"','href="/packages/"')
  .replace(/<main id="main">[\s\S]*?<\/main>/,()=>`<main id="main">${body}</main>`);
 const directory=path.join(dist,indiaRoute.slice(1));
 await fs.mkdir(directory,{recursive:true});
 await fs.writeFile(path.join(directory,'index.html'),html);
 const addLink=async(file,markup)=>{
  const filename=path.join(dist,file);
  const document=await fs.readFile(filename,'utf8');
  await fs.writeFile(filename,document.replace('</main>',markup+'</main>'));
 };
 const link='<a class="underlined" href="'+indiaRoute+'">Explore wedding video editing for Indian studios</a>';
 for(const file of ['index.html','packages/index.html','outsource-wedding-video-editing/index.html']){
  await addLink(file,'<div class="section india-crosslink" data-theme="light">'+link+'</div>');
 }
 await addLink('portfolio/index.html',`<section id="market-films" class="section seo-section" data-theme="light">
 <h2>Indian, NRI and international wedding edits</h2>
 <p>For Indian and NRI ceremony, reception and multi-event films, choose <strong>Traditional Films NRI</strong> in the portfolio above. For international edits, browse the teasers, highlights, short films and feature films by format. Tell us which examples reflect how your studio wants to tell a wedding story.</p>
 <div class="seo-actions">${link}<a class="underlined" href="/contact/?market=international" data-seo-cta="international_quote">Discuss an international project</a></div></section>`);
}
