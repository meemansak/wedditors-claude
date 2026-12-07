// Premium layer HTML pass (Claude upgrade, Dec 2026). Runs after SEO, on every generated page.
// - Branded loader markup + a head script that shows it once per session.
// - Intrinsic width/height on local images (prevents layout shift, CLS).
// - WOFF2 font preload, YouTube image preconnect, web manifest and touch icon.
import fs from 'node:fs/promises';
import path from 'node:path';

function imageSize(buf) {
  // PNG
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  // WebP
  if (buf.length > 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const kind = buf.toString('ascii', 12, 16);
    if (kind === 'VP8X') return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
    if (kind === 'VP8 ') return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 }; }
  }
  // JPEG: walk segments to the first SOF marker.
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length - 9) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  return null;
}

const loaderMarkup = logo => `<div class="pm-loader" aria-hidden="true"><div class="pm-half pm-half-top"></div><div class="pm-half pm-half-bottom"></div><div class="pm-loader-inner"><img class="pm-loader-logo" src="${logo}" alt="" width="57" height="62"><div class="pm-timecode"><span class="pm-rec"></span><span class="pm-timecode-value">00:00:00:00</span></div><div class="pm-loader-bar"><span></span></div><p class="pm-loader-label">Wedditors · Post-production</p></div></div>`;
// Runs before first paint. Shows the loader only on the first page view of a session.
const headScript = `<script>(function(){try{if(!sessionStorage.getItem('wd-intro')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('pm-loading')}catch(e){}})()</script>`;

export async function applyPremium(root, routes) {
  const dist = path.join(root, 'dist');
  const sizeCache = new Map();
  const sizeOf = async src => {
    if (sizeCache.has(src)) return sizeCache.get(src);
    let size = null;
    try { size = imageSize(await fs.readFile(path.join(dist, decodeURIComponent(src.split('?')[0])))); } catch {}
    sizeCache.set(src, size);
    return size;
  };
  const manifest = {
    name: 'Wedditors — Wedding Video Editing', short_name: 'Wedditors', start_url: '/', display: 'standalone',
    background_color: '#132319', theme_color: '#132319', icons: [{ src: '/assets/logo.png', sizes: 'any', type: 'image/png' }]
  };
  await fs.writeFile(path.join(dist, 'site.webmanifest'), JSON.stringify(manifest, null, 1));

  let sized = 0;
  for (const route of routes) {
    const file = path.join(dist, route);
    let html;
    try { html = await fs.readFile(file, 'utf8'); } catch { continue; }

    // Intrinsic sizes for local images that lack them.
    const tags = html.match(/<img\b[^>]*>/g) || [];
    for (const tag of new Set(tags)) {
      if (/\swidth=/.test(tag)) continue;
      const src = tag.match(/\ssrc="(\/assets\/[^"]+)"/)?.[1];
      if (!src) continue;
      const size = await sizeOf(src);
      if (!size?.w || !size?.h) continue;
      let next = tag.replace(/<img\b/, `<img width="${size.w}" height="${size.h}"`);
      if (!/\sdecoding=/.test(next)) next = next.replace(/<img\b/, '<img decoding="async"');
      html = html.split(tag).join(next);
      sized++;
    }

    html = html
      .replace(/<link rel="preload" href="\/assets\/italiana\.ttf" as="font" type="font\/ttf" crossorigin>/, '<link rel="preload" href="/assets/italiana.woff2" as="font" type="font/woff2" crossorigin>')
      .replace('</head>', `${route === '404.html' ? '' : headScript}<link rel="preconnect" href="https://i.ytimg.com"><link rel="manifest" href="/site.webmanifest"><link rel="apple-touch-icon" href="/assets/logo.png"><meta property="og:locale" content="en_US"></head>`);
    if (route !== '404.html') html = html.replace(/<body([^>]*)>/, (m) => m + loaderMarkup('/assets/logo.png'));
    await fs.writeFile(file, html);
  }
  console.log(`Applied premium layer: loader, ${sized} image size hints, WOFF2 preload, manifest.`);
}
