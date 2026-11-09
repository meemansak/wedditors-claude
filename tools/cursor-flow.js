(() => {
  const gsap = window.gsap;
  const Observer = window.Observer;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  if (!gsap || !Observer || !fine.matches || reduced.matches) return;

  gsap.registerPlugin(Observer);
  const maxLength = 48;
  const maxAge = 130;
  const size = 112;
  const centre = size / 2;
  const canvas = document.createElement('canvas');
  canvas.className = 'cursor-trail';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.trailState = 'idle';
  canvas.hidden = true;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = canvas.height = Math.round(size * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  document.body.append(canvas);

  const positionX = gsap.quickSetter(canvas, 'x', 'px');
  const positionY = gsap.quickSetter(canvas, 'y', 'px');
  const setOpacity = gsap.quickSetter(canvas, 'opacity');
  let points = [];
  let fade;

  function clear() {
    fade?.kill();
    points = [];
    canvas.hidden = true;
    canvas.dataset.trailState = 'idle';
  }

  function allowed() {
    return fine.matches && !reduced.matches && !document.hidden &&
      !document.body.matches('.media-viewer-open, .motion-disabled');
  }

  function soften() {
    if (canvas.hidden) return;
    fade?.kill();
    fade = gsap.to(canvas, { opacity: 0, duration: .16, ease: 'power2.out', onComplete: clear });
  }

  function move({ event }) {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    if (!allowed() || event.target.closest?.('input, textarea, select, [contenteditable]')) {
      clear();
      return;
    }

    const head = { x: event.clientX, y: event.clientY, time: performance.now() };
    const previous = points[0];
    const step = previous ? Math.hypot(head.x - previous.x, head.y - previous.y) : 0;
    if (previous && step < 1.5) return;
    // Start a fresh trace on re-entry or a pointer jump across the window.
    if (step > 140 || (previous && head.time - previous.time > maxAge)) clear();
    points.unshift(head);

    let length = 0;
    let count = 1;
    for (let i = 1; i < points.length && i < 24; i++) {
      const point = points[i];
      if (head.time - point.time > maxAge) break;
      const before = points[i - 1];
      const distance = Math.hypot(point.x - before.x, point.y - before.y);
      count++;
      if (length + distance >= maxLength) {
        const fraction = (maxLength - length) / distance;
        points[i] = { x: before.x + (point.x - before.x) * fraction,
          y: before.y + (point.y - before.y) * fraction, time: point.time };
        length = maxLength;
        break;
      }
      length += distance;
    }
    points.length = count;
    if (length < 6) return;

    const header = event.target.closest?.('header');
    const section = event.target.closest?.('[data-theme]');
    const dark = header ? !header.classList.contains('header-light') :
      section?.dataset.theme === 'dark' || !!event.target.closest?.('footer');
    const tail = points.at(-1);
    const x = point => centre + point.x - head.x;
    const y = point => centre + point.y - head.y;
    ctx.clearRect(0, 0, size, size);
    const tint = ctx.createLinearGradient(x(tail), y(tail), centre, centre);
    tint.addColorStop(0, 'transparent');
    tint.addColorStop(.5, dark ? '#9fbebc35' : '#5078762e');
    tint.addColorStop(.88, dark ? '#e7d5aeaa' : '#345c5980');
    tint.addColorStop(1, dark ? '#f8e8c8ca' : '#355c5999');

    ctx.beginPath();
    ctx.moveTo(x(tail), y(tail));
    for (let i = points.length - 2; i > 0; i--) {
      const point = points[i], next = points[i - 1];
      ctx.quadraticCurveTo(x(point), y(point), (x(point) + x(next)) / 2, (y(point) + y(next)) / 2);
    }
    const near = points[1];
    const headGap = Math.min(.45, 5 / Math.hypot(near.x - head.x, near.y - head.y));
    ctx.lineTo(centre + (near.x - head.x) * headGap, centre + (near.y - head.y) * headGap);
    ctx.strokeStyle = tint;
    ctx.lineWidth = 4.5;
    ctx.globalAlpha = .23;
    ctx.stroke();
    ctx.lineWidth = 1.25;
    ctx.globalAlpha = 1;
    ctx.stroke();

    fade?.kill();
    setOpacity(1);
    positionX(head.x - centre);
    positionY(head.y - centre);
    canvas.hidden = false;
    canvas.dataset.trailState = 'active';
  }

  Observer.create({
    target: document.documentElement,
    type: 'pointer',
    onMove: move,
    onDrag: move,
    onStop: soften,
    onStopDelay: .055
  });
  document.documentElement.addEventListener('pointerleave', clear, { passive: true });
  document.addEventListener('visibilitychange', clear);
  addEventListener('blur', clear);
  addEventListener('scroll', clear, { passive: true });
  fine.addEventListener('change', clear);
  reduced.addEventListener('change', clear);
  new MutationObserver(() => { if (!allowed()) clear(); })
    .observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
