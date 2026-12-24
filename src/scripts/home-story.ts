/**
 * Home's two scroll stories: the night shift (hero) and the café build (How it works). Each one is a tall
 * track with a stage that stays on screen; how far you've scrolled through the track sets what you see,
 * so scrolling back rewinds it. The layout lives in home.css under .js-motion: without that class
 * (reduced motion, no JavaScript) both show as ordinary still sections and nothing here runs.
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
const OPEN_BY = 1.15; // the shutter is up by 1; the clock starts here

export function initNight() {
  const night = document.querySelector<HTMLElement>('[data-night]');
  if (!night || !moving()) return;
  const digits = [...night.querySelectorAll<HTMLElement>('.clock b')];
  const half = night.querySelector<HTMLElement>('.clock small')!;
  const list = [...night.querySelectorAll<HTMLElement>('.moments li')];
  follow(night, OPEN_BY + 3.15, (p) => {
    night.style.setProperty('--up', String(span(p, 0, 1)));
    night.toggleAttribute('data-open', p >= 1);
    // The clock runs to each moment, then waits there.
    const q = clamp(p - OPEN_BY, 0, 3), i = Math.min(2, Math.floor(q));
    const min = Math.round((MOMENTS[i] + (MOMENTS[i + 1] - MOMENTS[i]) * span(q - i, 0.08, 0.6)) / 5) * 5;
    const h = Math.floor(min / 60) % 24, m = min % 60, h12 = h % 12 || 12;
    [h12 > 9 ? '1' : '', String(h12 % 10), String(Math.floor(m / 10)), String(m % 10)].forEach((d, n) => { if (digits[n].textContent !== d) digits[n].textContent = d; });
    half.textContent = h < 12 ? 'am' : 'pm';
    night.dataset.time = min < NIGHTFALL ? 'dusk' : min < SUNRISE ? 'dark' : 'morning';
    const now = MOMENTS.filter((t) => min >= t).length - 1;
    list.forEach((li, n) => { li.toggleAttribute('data-now', n === now); li.toggleAttribute('data-later', n > now); });
  });
}

/* ---------- The café build ---------- */
const LENGTH = 4;
const STEP_FROM = [0, 0.95, 2, 3.05]; // where each step takes over
const STEP_REST = [0.5, 1.75, 2.8, 3.85]; // where clicking a step takes you

export function initBuild() {
  const track = document.querySelector<HTMLElement>('[data-build]');
  if (!track || !moving()) return;
  const stage = track.firstElementChild as HTMLElement;
  const frame = track.querySelector<HTMLElement>('.build__win > .cafe-frame')!;
  const steps = [...track.querySelectorAll<HTMLElement>('.build__steps li')];

  // The step names become buttons that jump to their part of the story.
  steps.forEach((li, i) => {
    const h = li.querySelector('h3')!, b = document.createElement('button');
    b.type = 'button'; b.textContent = h.textContent; h.replaceChildren(b);
    b.addEventListener('click', () => {
      // Measured from the wrapper: the section itself holds still while the spec sheet slides over it.
      const top = track.closest('.layers')!.getBoundingClientRect().top + window.scrollY + track.offsetTop;
      window.scrollTo({ top: top + (STEP_REST[i] / LENGTH) * (track.offsetHeight - stage.offsetHeight), behavior: 'smooth' });
    });
  });

  // The three orange marks are measured from the old page itself, so they fit at any size.
  const place = () => {
    const s = frame.getBoundingClientRect(), k = frame.offsetWidth / s.width;
    track.querySelectorAll<HTMLElement>('[data-mark]').forEach((mark) => {
      const r = frame.querySelector(`[data-mark-on="${mark.dataset.mark}"]`)!.getBoundingClientRect();
      Object.assign(mark.style, { left: `${(r.left - s.left) * k - 6}px`, top: `${(r.top - s.top) * k - 4}px`, width: `${r.width * k + 12}px`, height: `${r.height * k + 8}px` });
    });
  };
  new ResizeObserver(place).observe(frame);
  document.fonts.ready.then(place);

  follow(track, LENGTH, (p) => {
    const now = STEP_FROM.filter((t) => p >= t).length - 1;
    steps.forEach((li, i) => { li.toggleAttribute('data-now', i === now); li.querySelector('button')!.setAttribute('aria-current', i === now ? 'step' : 'false'); });
    const sketch = span(p, 0.95, 1.55), built = span(p, 2, 2.6), edge = built || sketch;
    track.toggleAttribute('data-marked', p > 0.08 && p < 0.9);
    track.style.setProperty('--sketch', String(sketch));
    track.style.setProperty('--built', String(built));
    track.style.setProperty('--sweep', String(edge));
    track.toggleAttribute('data-sweeping', edge > 0.002 && edge < 0.998);
    track.style.setProperty('--grow', String(span(p, 3.05, 3.55)));
  });
}
