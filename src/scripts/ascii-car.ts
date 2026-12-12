/**
 * The car, drawn in code characters (closing section on every page).
 * The car line drawing is sampled onto a grid of mono-font cells; each cell gets a character by how
 * much of the drawing it covers. When it scrolls into view the car resolves from nose to tail
 * (right to left: it faces left). Moving the pointer over it scrambles nearby characters, tints
 * them orange and nudges them away; empty cells near the pointer show a faint grid. A few
 * characters shimmer while it's idle. Runs only while on screen; reduced motion draws it still.
 */
const SRC = '/logos/car-symbol-paper.svg';
const RAMP = '.,:;=+*#%@';
const SCRAMBLE = '01<>/\\{}[]#*+=';
const INK = [245, 243, 239];
const SIGNAL = [255, 90, 31];

type Cell = { x: number; y: number; cov: number; e: number; ch: string; at: number };

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

async function mount(host: HTMLElement, img: HTMLImageElement): Promise<void> {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;

  let W = 0, H = 0, cw = 0, chH = 0, fs = 0, cols = 0, rows = 0;
  let cells: Cell[] = [];
  let revealStart = -1;
  let running = false, visible = false, raf = 0;
  const pointer = { x: -9999, y: -9999, active: false };

  function layout(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = host.clientWidth;
    H = Math.round(W * img.naturalHeight / img.naturalWidth);
    cw = W < 500 ? 3.6 : W < 900 ? 4.8 : 6; // character width in px
    fs = cw / 0.6; chH = fs;                    // JetBrains Mono advance is 0.6em
    cols = Math.floor(W / cw); rows = Math.max(1, Math.round(H / chH));
    H = rows * chH;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Sample the drawing: average coverage per cell.
    const off = document.createElement('canvas');
    off.width = cols * 4; off.height = rows * 4;
    const o = off.getContext('2d', { willReadFrequently: true })!;
    o.drawImage(img, 0, 0, off.width, off.height);
    const data = o.getImageData(0, 0, off.width, off.height).data;
    const raw: number[] = new Array(cols * rows).fill(0);
    for (let y = 0; y < off.height; y++) for (let x = 0; x < off.width; x++) {
      raw[(y >> 2) * cols + (x >> 2)] += data[(y * off.width + x) * 4 + 3] / 255 / 16;
    }
    const max = Math.max(...raw) || 1;
    const old = cells;
    cells = raw.map((c, i) => {
      const cov = Math.min(1, (c / max) * 1.6);
      const prev = old[i];
      return { x: (i % cols) * cw, y: Math.floor(i / cols) * chH, cov: cov > 0.08 ? cov : 0, e: prev?.e ?? 0, ch: '', at: 0 };
    });
    for (const c of cells) c.ch = c.cov ? RAMP[Math.min(RAMP.length - 1, Math.floor(c.cov * RAMP.length))] : '';
    // Reveal order: nose (left) first, so the car "arrives" facing its direction of travel.
    for (const c of cells) c.at = (c.x / W) * 900 + Math.random() * 180;
  }

  function draw(now: number): void {
    ctx.clearRect(0, 0, W, H);
    ctx.font = `500 ${fs}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textBaseline = 'top';
    const t = revealStart < 0 ? -1 : now - revealStart;      // before it is seen, nothing shows
    const R = W < 500 ? 60 : 110;
    let busy = false;
    for (const c of cells) {
      // Pointer energy
      if (pointer.active) {
        const dx = c.x + cw / 2 - pointer.x, dy = c.y + chH / 2 - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < R) c.e = Math.max(c.e, 1 - d / R);
      }
      if (!reduced && t < c.at) { busy = true; continue; }        // not revealed yet
      if (!reduced && t < c.at + 260 && c.cov) c.e = Math.max(c.e, 1 - (t - c.at) / 260);
      if (!c.cov && c.e < 0.12) { c.e = 0; continue; }
      const e = c.e;
      if (e > 0.01) busy = true;
      let ch = c.ch, ox = 0, oy = 0;
      let a = c.cov ? 0.35 + c.cov * 0.6 : 0;
      if (e > 0.12) {
        if (!c.cov) { ch = '·'; a = e * 0.45; }
        else if (Math.random() < e * 0.6) ch = SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0];
        if (pointer.active) {
          const dx = c.x - pointer.x, dy = c.y - pointer.y, d = Math.hypot(dx, dy) || 1;
          ox = (dx / d) * e * 5; oy = (dy / d) * e * 5;
        }
      }
      const k = Math.min(1, e * 1.4);
      const r = INK[0] + (SIGNAL[0] - INK[0]) * k, g = INK[1] + (SIGNAL[1] - INK[1]) * k, b = INK[2] + (SIGNAL[2] - INK[2]) * k;
      ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${Math.min(1, a + e * 0.3)})`;
      ctx.fillText(ch, c.x + ox, c.y + oy);
      c.e *= 0.9;
    }
    if (!reduced && Math.random() < 0.35) {                  // idle shimmer
      const filled = cells.filter((c) => c.cov);
      for (let i = 0; i < 2; i++) { const c = filled[(Math.random() * filled.length) | 0]; if (c) c.e = Math.max(c.e, 0.45); }
      busy = true;
    }
    if (running && visible && busy) raf = requestAnimationFrame(draw);
    else running = false;
  }

  function kick(): void {
    if (reduced || running || !visible) return;
    running = true; raf = requestAnimationFrame(draw);
  }

  await document.fonts.load('500 10px "JetBrains Mono"').catch(() => undefined);
  layout();
  if (reduced) { draw(performance.now()); return; }

  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && revealStart < 0) revealStart = performance.now();
    if (visible) kick(); else { running = false; cancelAnimationFrame(raf); }
  }, { threshold: 0.25 }).observe(host);

  const toLocal = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; };
  host.addEventListener('pointermove', (e) => { toLocal(e); pointer.active = true; kick(); });
  host.addEventListener('pointerdown', (e) => { toLocal(e); pointer.active = true; kick(); });
  host.addEventListener('pointerleave', () => { pointer.active = false; });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

  let rt = 0;
  new ResizeObserver(() => {
    clearTimeout(rt);
    rt = window.setTimeout(() => { if (Math.abs(host.clientWidth - W) > 1) { layout(); if (!running) draw(performance.now()); kick(); } }, 120);
  }).observe(host);
  draw(performance.now());
}

export async function initAsciiCars(): Promise<void> {
  const hosts = [...document.querySelectorAll<HTMLElement>('[data-ascii-car]')];
  if (!hosts.length) return;
  const img = await loadImage(SRC).catch(() => null);
  if (!img) return;
  hosts.forEach((h) => { void mount(h, img); });
}
