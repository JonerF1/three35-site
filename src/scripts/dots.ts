/**
 * Dot-grid glow for the dark sections. The grid itself is CSS (.dots), so it shows without
 * JavaScript. This draws the same dots in Signal orange, lit by two soft glows drifting slowly
 * across, plus one that follows the cursor on computers. It runs at most 30 frames a second, only
 * while the section is on screen and the tab is visible, and not at all with reduced motion.
 * Layers marked data-dots-hover (Ink cards) only run while their card is hovered or focused.
 */
const GAP = 24; // must match the background-size of .dots in site.css
const OFFSET = GAP / 2;
const FRAME = 1000 / 30;

export function initDots() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  document.querySelectorAll<HTMLElement>('[data-dots]').forEach((layer) => startLayer(layer, finePointer));
}

function startLayer(layer: HTMLElement, finePointer: boolean) {
  const canvas = document.createElement('canvas');
  layer.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const section = layer.parentElement!;
  const hoverOnly = layer.hasAttribute('data-dots-hover');
  let w = 0, h = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = layer.clientWidth; h = layer.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  new ResizeObserver(resize).observe(layer);
  resize();

  // The cursor glow eases toward the pointer and fades out when it leaves the section.
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, a: 0, ta: 0 };
  if (finePointer) {
    section.addEventListener('pointermove', (e) => {
      const r = layer.getBoundingClientRect();
      mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top;
      if (mouse.ta === 0) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
      mouse.ta = 1;
    });
    section.addEventListener('pointerleave', () => { mouse.ta = 0; });
  }

  let visible = false, raf = 0, last = 0;
  const seed = Math.random() * 1000;
  const draw = (now: number) => {
    raf = requestAnimationFrame(draw);
    if (now - last < FRAME) return;
    last = now;
    const t = (now / 1000 + seed);
    mouse.x += (mouse.tx - mouse.x) * 0.12; mouse.y += (mouse.ty - mouse.y) * 0.12; mouse.a += (mouse.ta - mouse.a) * 0.08;

    // Two glows on slow, looping paths (about 50 and 70 seconds round).
    const glows = [
      { x: w * (0.5 + 0.42 * Math.sin(t * 0.125)), y: h * (0.5 + 0.38 * Math.sin(t * 0.09 + 1)), r: hoverOnly ? w * 0.55 : Math.max(280, w * 0.3), s: 0.7 },
      { x: w * (0.5 + 0.40 * Math.cos(t * 0.09 + 2)), y: h * (0.5 + 0.40 * Math.cos(t * 0.13)), r: hoverOnly ? w * 0.4 : Math.max(220, w * 0.22), s: 0.5 },
    ];
    if (mouse.a > 0.01) glows.push({ x: mouse.x, y: mouse.y, r: hoverOnly ? 130 : 170, s: 0.75 * mouse.a });

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ff5a1f';
    for (let y = OFFSET; y < h; y += GAP) {
      for (let x = OFFSET; x < w; x += GAP) {
        let a = 0;
        for (const g of glows) {
          const dx = x - g.x, dy = y - g.y, d2 = dx * dx + dy * dy, r2 = g.r * g.r;
          if (d2 < r2) { const f = 1 - d2 / r2; a += f * f * g.s; }
        }
        if (a < 0.02) continue;
        ctx.globalAlpha = Math.min(a, hoverOnly ? 0.6 : 0.85);
        ctx.beginPath();
        ctx.arc(x, y, 1 + Math.min(a, 1) * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  const update = () => {
    const run = visible && !document.hidden;
    if (run && !raf) raf = requestAnimationFrame(draw);
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  if (hoverOnly) {
    // Keep drawing briefly after the pointer leaves, while the layer fades out.
    let stopTimer = 0;
    const on = () => { clearTimeout(stopTimer); visible = true; update(); };
    const off = () => { stopTimer = window.setTimeout(() => { visible = false; update(); }, 400); };
    section.addEventListener('pointerenter', on);
    section.addEventListener('pointerleave', off);
    section.addEventListener('focusin', on);
    section.addEventListener('focusout', off);
  } else {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(section);
  }
  document.addEventListener('visibilitychange', update);
}
