/**
 * Home's two set pieces. The night shift (hero) is a tall track with a stage that stays on screen: how far
 * you've scrolled sets the time, so scrolling back rewinds it. Its layout lives in home.css under .js-motion;
 * without that class (reduced motion, no JavaScript) it's an ordinary still section.
 * The before-and-after line (How it works) is dragged, or moved with the arrow keys.
 */
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p: number, a: number, b: number) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const moving = () => document.documentElement.classList.contains('js-motion');

/** Calls draw(p) as the track scrolls past, p running 0 to `length` with a little easing. */
function follow(track: HTMLElement, length: number, draw: (p: number) => void) {
  const goal = () => {
    const room = track.offsetHeight - (track.firstElementChild as HTMLElement).offsetHeight;
    return room > 0 ? clamp(-track.getBoundingClientRect().top / room) * length : 0;
  };
  let p = goal(), raf = 0;
  const step = () => {
    const to = goal();
    p += (to - p) * 0.25;
    if (Math.abs(to - p) < 0.001) p = to;
    draw(p);
    raf = p === to ? 0 : requestAnimationFrame(step);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);
  draw(p);
}

/* ---------- The night shift ---------- */
const MOMENTS = [1020, 1300, 1395, 1920]; // minutes: 5:00 pm, 9:40 pm, 11:15 pm, 8:00 am
const NIGHTFALL = 1290, SUNRISE = 1830;
const OPEN_BY = 1.3; // the door is up by 1; the clock starts here

export function initNight() {
  const night = document.querySelector<HTMLElement>('[data-night]');
  if (!night || !moving()) return;
  const digits = [...night.querySelectorAll<HTMLElement>('.clock b')];
  const half = night.querySelector<HTMLElement>('.clock small')!;
  const list = [...night.querySelectorAll<HTMLElement>('.moments li')];
  const marks = [...night.querySelectorAll<HTMLElement>('.night__track span')];
  follow(night, OPEN_BY + 3.15, (p) => {
    night.style.setProperty('--up', String(span(p, 0, 1)));
    night.toggleAttribute('data-open', p >= 1);
    // The door rattles while it moves, strongest as it gets going, and drops with a small clunk as each of its five
    // sections rolls over the top. The handle jiggles along. Gentler on phones. The opening parts as the door clears.
    const up = span(p, 0, 1), size = Math.min(1, 0.6 + window.innerWidth / 3600);
    const rattle = p > 0 && p < 1 ? Math.sin(Math.PI * Math.sqrt(p)) * size : 0;
    const clunk = Math.exp(-((up * 5) % 1) * 7) * (up > 0.1 ? rattle : 0);
    night.style.setProperty('--shake-x', `${((Math.sin(p * 95) * 1.5 + Math.sin(p * 211) * 0.7) * rattle).toFixed(2)}px`);
    night.style.setProperty('--shake-y', `${(Math.sin(p * 160) * 0.8 * rattle + clunk * 5).toFixed(2)}px`);
    night.style.setProperty('--tilt', `${(Math.sin(p * 47) * 0.11 * rattle).toFixed(3)}deg`);
    night.style.setProperty('--jiggle', `${(Math.sin(p * 180) * 1.3 * rattle + clunk * 1.5).toFixed(2)}deg`);
    night.style.setProperty('--in', String(span(p, 0.72, 1.12)));
    night.toggleAttribute('data-inside', p >= 1.12);
    // The clock runs to each moment, then waits there.
    const q = clamp(p - OPEN_BY, 0, 3), i = Math.min(2, Math.floor(q));
    const min = Math.round((MOMENTS[i] + (MOMENTS[i + 1] - MOMENTS[i]) * span(q - i, 0.06, 0.45)) / 5) * 5;
    const h = Math.floor(min / 60) % 24, m = min % 60, h12 = h % 12 || 12;
    [h12 > 9 ? '1' : '', String(h12 % 10), String(Math.floor(m / 10)), String(m % 10)].forEach((d, n) => { if (digits[n].textContent !== d) digits[n].textContent = d; });
    half.textContent = h < 12 ? 'am' : 'pm';
    night.dataset.time = min < NIGHTFALL ? 'dusk' : min < SUNRISE ? 'dark' : 'morning';
    const now = MOMENTS.filter((t) => min >= t).length - 1;
    list.forEach((li, n) => li.toggleAttribute('data-now', n === now));
    marks.forEach((m, n) => { m.toggleAttribute('data-now', n === now); m.toggleAttribute('data-past', n <= now); });
  });
}

/* ---------- The before-and-after line ---------- */
export function initCompare() {
  const box = document.querySelector<HTMLElement>('[data-compare]');
  if (!box) return;
  const input = box.querySelector('input')!;
  const rest = +input.value;
  let x = rest, to = rest, raf = 0, touched = false;
  const set = (v: number) => { x = v; box.style.setProperty('--x', `${v}%`); input.value = String(v); };
  const step = () => {
    const n = x + (to - x) * (moving() ? 0.3 : 1);
    set(Math.abs(to - n) < 0.05 ? to : n);
    raf = x === to ? 0 : requestAnimationFrame(step);
  };
  const aim = (e: PointerEvent) => {
    const r = box.getBoundingClientRect();
    touched = true;
    to = clamp((e.clientX - r.left) / r.width, 0.02, 0.98) * 100;
    if (!raf) raf = requestAnimationFrame(step);
  };
  box.addEventListener('pointerdown', (e) => { if (e.button === 0) { box.setPointerCapture(e.pointerId); aim(e); } });
  box.addEventListener('pointermove', (e) => { if (box.hasPointerCapture(e.pointerId)) aim(e); });
  box.addEventListener('dragstart', (e) => e.preventDefault());
  input.addEventListener('focus', () => { if (!touched && x !== rest) { touched = true; set(to = rest); } });
  input.addEventListener('input', () => { touched = true; to = +input.value; set(to); });

  // The first time it comes into view, the line sweeps across to show the new site, then settles part-way.
  if (!moving()) return;
  set(0);
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    const t0 = performance.now() + 300;
    const sweep = (t: number) => {
      if (touched) return;
      const k = clamp((t - t0) / 1900), out = (v: number) => 1 - (1 - v) ** 3;
      set(k < 0.62 ? 90 * out(k / 0.62) : 90 + (rest - 90) * out((k - 0.62) / 0.38));
      if (k < 1) requestAnimationFrame(sweep); else to = x;
    };
    requestAnimationFrame(sweep);
  }, { threshold: 0.45 });
  seen.observe(box);
}
