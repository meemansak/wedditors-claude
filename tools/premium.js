// Premium layer (Claude upgrade, Dec 2026). Runs after every earlier layer.
// Effects follow the brand idea of an edit suite: a timecode loader that cuts open,
// headlines that rise into frame, magnetic controls and inertial scrolling.
(() => {
  const d = document, html = d.documentElement, body = d.body;
  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = reducedQuery.matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const gsap = window.gsap;
  html.classList.add('pm-js');

  // ---------- 1. Loader (first visit per session only; markup injected at build) ----------
  const loader = d.querySelector('.pm-loader');
  const finishLoader = () => {
    if (!html.classList.contains('pm-loading')) { loader?.remove(); return; }
    try { sessionStorage.setItem('wd-intro', '1'); } catch {}
    loader.classList.add('pm-cut');
    setTimeout(() => { html.classList.remove('pm-loading'); loader.remove(); }, 1150);
    setTimeout(() => d.dispatchEvent(new CustomEvent('pm:revealed')), 350);
  };
  if (loader && html.classList.contains('pm-loading') && !reduced) {
    const tc = loader.querySelector('.pm-timecode-value');
    const bar = loader.querySelector('.pm-loader-bar > span');
    const start = performance.now(), minTime = 1250, endFrames = 2 * 25 + 14; // 00:00:02:14
    const fontsReady = Promise.race([d.fonts?.ready ?? Promise.resolve(), new Promise(r => setTimeout(r, 1500))]);
    let fontsDone = false; fontsReady.then(() => { fontsDone = true; });
    const pad = n => String(n).padStart(2, '0');
    const tick = now => {
      const t = Math.min(1, (now - start) / minTime);
      const eased = 1 - Math.pow(1 - t, 3);
      const f = Math.round(endFrames * eased);
      tc.textContent = `00:00:${pad(Math.floor(f / 25))}:${pad(f % 25)}`;
      bar.style.scale = `${eased} 1`;
      if (t < 1 || !fontsDone) requestAnimationFrame(tick); else finishLoader();
    };
    requestAnimationFrame(tick);
  } else {
    html.classList.remove('pm-loading');
    loader?.remove();
    requestAnimationFrame(() => d.dispatchEvent(new CustomEvent('pm:revealed')));
  }

  if (reduced) return; // Everything below is motion only.

  // ---------- 2. Inertial scrolling (desktop pointer only; touch stays native) ----------
  let lenis;
  if (fine && window.Lenis) {
    lenis = new window.Lenis({
      lerp: 0.1,
      wheelMultiplier: 1,
      anchors: { offset: -80 },
      prevent: node => !!node.closest?.('dialog, [role="dialog"], [data-lenis-prevent], nav.open, .comparison-wrap, textarea, select')
    });
    window.wedditorsLenis = lenis;
    const raf = time => { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    const sync = () => {
      const locked = body.classList.contains('media-viewer-open') || !!d.querySelector('dialog[open]') || html.classList.contains('pm-loading');
      locked ? lenis.stop() : lenis.start();
    };
    new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['class'] });
    d.querySelectorAll('dialog').forEach(dl => new MutationObserver(sync).observe(dl, { attributes: true, attributeFilter: ['open'] }));
    sync();
    // Layout heights change after fonts and lazy media load.
    d.fonts?.ready.then(() => lenis.resize());
    addEventListener('load', () => lenis.resize());
  }

  // ---------- 3. Header steps aside while reading ----------
  const header = d.querySelector('header');
  const nav = d.querySelector('nav');
  if (header) {
    let lastY = scrollY, acc = 0;
    addEventListener('scroll', () => {
      const y = scrollY, dy = y - lastY; lastY = y;
      if (nav?.classList.contains('open') || header.contains(d.activeElement) || y < 160) { header.classList.remove('pm-hide'); acc = 0; return; }
      acc = Math.sign(dy) === Math.sign(acc) ? acc + dy : dy;
      if (acc > 40) header.classList.add('pm-hide');
      else if (acc < -12) header.classList.remove('pm-hide');
    }, { passive: true });
    header.addEventListener('focusin', () => header.classList.remove('pm-hide'));
  }

  // ---------- 4. Word-mask headline reveals ----------
  const skipHeading = h => h.closest('.world-panel, .service-lightstage, dialog, aside, .collection-viewer, .media-viewer, .orbit-stage') ||
    h.hasAttribute('aria-label') || h.querySelector('[data-count], .note-word, img, svg') || h.id === 'film-title';
  const splitWords = el => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          if (!parts.some(p => p.trim())) return;
          const frag = d.createDocumentFragment();
          parts.forEach(part => {
            if (!part) return;
            if (!part.trim()) { frag.append(part); return; }
            const w = d.createElement('span'); w.className = 'pm-w';
            const inner = d.createElement('span'); inner.className = 'pm-wi'; inner.style.setProperty('--i', i++);
            inner.textContent = part; w.append(inner); frag.append(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') walk(child);
      });
    };
    walk(el);
  };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('pm-in'); io.unobserve(e.target); }
  }), { threshold: 0.01, rootMargin: '0px 0px -8% 0px' }) : null;
  if (io) {
    d.querySelectorAll('main h2, .page-intro h1, .contact-aside h1').forEach(h => {
      if (skipHeading(h) || getComputedStyle(h).backgroundClip === 'text') return;
      splitWords(h);
      io.observe(h);
    });
    // Editorial photographs "develop" into frame. Only standalone imagery without its own motion.
    d.querySelectorAll('.founder-photos img, .regional-story img, .studio-note figure img, .page-intro + * .hero-image img').forEach(img => {
      if (img.closest('.partner-story')) return;
      img.classList.add('pm-develop');
      io.observe(img);
    });
  }

  // ---------- 5. Rolling labels + magnetic pull ----------
  if (fine) {
    d.querySelectorAll('.button, .world-link, .nav-contact, .package-preview a, .first-film .button').forEach(el => {
      if (el.classList.contains('pm-rolling')) return;
      [...el.childNodes].forEach(n => {
        if (n.nodeType !== 3 || !n.textContent.trim()) return;
        const text = n.textContent.trim();
        const roll = d.createElement('span'); roll.className = 'pm-roll';
        const inner = d.createElement('span'); inner.className = 'pm-roll-in'; inner.dataset.text = text; inner.textContent = text;
        roll.append(inner);
        n.replaceWith(roll);
      });
      el.classList.add('pm-rolling');
      if (!gsap || el.closest('nav')) return;
      el.classList.add('pm-magnetic');
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { '--mx': `${(e.clientX - r.left - r.width / 2) * 0.28}px`, '--my': `${(e.clientY - r.top - r.height / 2) * 0.38}px`, duration: 0.45, ease: 'power3.out', overwrite: true });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { '--mx': '0px', '--my': '0px', duration: 1.1, ease: 'elastic.out(1, 0.4)', overwrite: true }));
    });
  }

  // ---------- 6. Cursor label over films (desktop) ----------
  if (fine && gsap) {
    const cursor = d.createElement('div');
    cursor.className = 'pm-cursor'; cursor.setAttribute('aria-hidden', 'true');
    const dot = d.createElement('span'); dot.className = 'pm-cursor-dot'; cursor.append(dot);
    body.append(cursor);
    const toX = gsap.quickTo(cursor, 'x', { duration: 0.45, ease: 'power3' });
    const toY = gsap.quickTo(cursor, 'y', { duration: 0.45, ease: 'power3' });
    const targets = '[data-cursor], [data-film], .collection-card, .orbit-card, .film-thumb';
    const labelFor = el => el.dataset.cursor || (el.matches('.collection-card') ? 'Explore' : 'Play');
    d.querySelectorAll(targets).forEach(el => el.classList.add('pm-cursor-target'));
    addEventListener('pointermove', e => {
      toX(e.clientX); toY(e.clientY);
      const t = e.target.closest?.(targets);
      if (t && !body.classList.contains('media-viewer-open')) { dot.textContent = labelFor(t); cursor.classList.add('pm-on'); }
      else cursor.classList.remove('pm-on');
    }, { passive: true });
    d.addEventListener('pointerleave', () => cursor.classList.remove('pm-on'));
  }

  // ---------- 7. Film grain ----------
  const grain = d.createElement('div');
  grain.className = 'pm-grain'; grain.setAttribute('aria-hidden', 'true');
  body.append(grain);
})();
