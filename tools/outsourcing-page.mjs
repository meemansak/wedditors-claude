import fs from 'node:fs/promises';
import path from 'node:path';

export const outsourcingRoute = '/outsource-wedding-video-editing/';
const firstFilm = '/contact/?package=The%20First%20Cut';

export async function buildOutsourcingPage(dist) {
  const template = await fs.readFile(path.join(dist, 'packages/index.html'), 'utf8');
  const body = `<nav class="seo-breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li aria-current="page">Outsource wedding video editing</li></ol></nav>
  <section class="section page-intro outsourcing-intro" data-theme="light">
    <p class="eyebrow">WHITE-LABEL POST-PRODUCTION FOR STUDIOS</p>
    <h1>Outsource wedding<br><em>video editing</em></h1>
    <p>When editing starts to crowd out filming or pushes back delivery dates, send Wedditors one wedding. A dedicated editor studies your work and follows your brief. You review the first cut and the finished film goes to your client under your studio’s brand.</p>
    <div class="seo-actions"><a class="button dark" href="${firstFilm}" data-seo-cta="outsourcing_first_film">Start with one wedding film</a><a class="underlined" href="/portfolio/" data-seo-cta="outsourcing_portfolio">Watch our edits</a></div>
  </section>
  <section class="section seo-section" data-theme="light">
    <h2>Choose the first wedding to hand off</h2>
    <p>Pick a wedding that reflects the work you want to outsource regularly. If your season is full of multi-day events, a single ceremony won’t tell you how the editor handles a full timeline. For a highlight, pick footage with the dialogue, music and pacing your clients expect. Compare the <a href="/portfolio/#film-7y0stmMmj7w" class="underlined">Emily and Daniel teaser</a> and the <a href="/portfolio/#film-6zdsm1qSssQ" class="underlined">Chris &amp; Jade highlight</a> to see how the format changes what the edit needs to do.</p>
  </section>
  <section class="section seo-section" id="footage-checklist" data-theme="light">
    <h2>Wedding footage handoff checklist</h2>
    <ul>
      <li><strong>Reference films.</strong> Share two or three of your own edits. Use timestamps to show how you open, when you let dialogue carry the story and how you handle music transitions.</li>
      <li><strong>Footage and audio.</strong> Group files by day, event and camera. Include external audio and note which recorder covers the ceremony or speeches. Flag missing cards or usable backup sources before the edit starts.</li>
      <li><strong>Deliverables.</strong> List each cut, target length and orientation. Specify which events need continuous coverage, and identify any vows, speeches or family moments that must be included.</li>
      <li><strong>Creative and technical notes.</strong> Include colour references, music preferences, titles, names and spelling. Flag multilingual sections and agree on the editing platform and handoff needs up front.</li>
      <li><strong>Review and delivery.</strong> Name the person who will collect feedback. Share the client deadline and any dates that affect review. Tell us your time zone so we can plan the handoff with you.</li>
    </ul>
  </section>
  <section class="section seo-section" data-theme="light">
    <h2>What happens after you send your brief?</h2>
    <ol>
      <li><strong>Agree on scope.</strong> We confirm deliverables, quote and timing, then arrange footage transfer. The first-film enquiry does not require an upload.</li>
      <li><strong>Review your first cut.</strong> Compare it against the references and gather feedback in one place. Timecoded notes help your editor distinguish a pacing change from a change in scope.</li>
      <li><strong>Approve delivery.</strong> We refine the first film within the agreed brief, check the finished edit, and deliver it under your brand. You approve that first film before payment.</li>
    </ol>
    <h3>Plan capacity for a full season</h3>
    <p>For repeat work, share your expected wedding volume, the formats you normally deliver, and which dates tend to overlap. Compare the <a class="underlined" href="/packages/">one-film, seasonal and studio partnerships</a> to see where a recurring arrangement fits.</p>
  </section>
  <section class="section seo-section outsourcing-close" data-theme="light">
    <h2>Tell us about your first film</h2>
    <p>Share the wedding type, footage volume, the cuts you need and your deadline. We’ll use that brief to confirm scope and prepare a quote.</p>
    <a class="button dark" href="${firstFilm}" data-seo-cta="outsourcing_close">Request a first-film quote</a>
  </section>`;

  const html = template.replace('class="packages-page"', 'class="outsourcing-page"')
    .replace('href="/packages/" aria-current="page"', 'href="/packages/"')
    .replace(/<main id="main">[\s\S]*?<\/main>/, () => `<main id="main">${body}</main>`);
  const dir = path.join(dist, outsourcingRoute.slice(1));
  await fs.mkdir(dir, {recursive:true});
  await fs.writeFile(path.join(dir, 'index.html'), html);
}
