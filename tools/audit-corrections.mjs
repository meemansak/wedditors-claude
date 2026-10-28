import fs from 'node:fs/promises';
import path from 'node:path';
const root=process.argv[2];const html=await fs.readFile(path.join(root,'dist/index.html'),'utf8');const js=await fs.readFile(path.join(root,'dist/app.js'),'utf8');
const count=s=>html.split(s).length-1;
const checks={noReelAsset:!html.includes('film-reel-poster'),noShowreel:!html.includes('data-showreel')&&!html.includes('SHOWREEL'),noChapterControls:!html.includes('data-world-go'),noVisibleMotionControl:!html.includes('class="motion-toggle"'),noThreeImport:!js.includes("import('./cinema3d.js')"),workflowCards:count('class="workflow-card"'),formatCards:count('class="format-tile"'),realReviewCards:count('class="review-card"'),socialIcons:count('class="social-icon"'),videoTestimonialSection:count('video-stories'),socialVideoSection:count('social-stories'),correctFounderOrder:html.indexOf('<h3>Meemansak Bharti</h3>')<html.indexOf('<h3>Swapnil</h3>'),correctTitle:html.includes('Director of Operations and Post Production'),achievement:html.includes('data-count="2300"'),oldMetricsRemoved:!html.includes('Films in our portfolio')&&!html.includes('Editing services</p>')&&!html.includes('Steps to delivery')};
console.log(JSON.stringify(checks));
if(Object.values(checks).some(v=>v===false)||checks.workflowCards!==4||checks.formatCards!==4||checks.realReviewCards!==3||checks.socialIcons!==3)process.exitCode=1;
await fs.writeFile(path.join(root,'source/corrections-audit.json'),JSON.stringify(checks,null,2));
