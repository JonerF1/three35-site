/**
 * Sticky nav behaviour (runs without the animation libraries).
 * - Hides on scroll down and returns on scroll up, once past 120px. Never hides with reduced motion,
 *   or while focus is inside the nav.
 * - Gains the `surface` background once the page has scrolled past the hero.
 */
export function initNav() {
  const header = document.querySelector<HTMLElement>('[data-site-header]');
  if (!header) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector<HTMLElement>('main > section');
  const THRESHOLD = 120;
  let lastY = window.scrollY;
  let queued = false;

  const update = () => {
    queued = false;
    const y = Math.max(0, window.scrollY);
    const heroBottom = hero ? hero.getBoundingClientRect().bottom : 0;
    header.classList.toggle('is-past-hero', heroBottom <= header.offsetHeight);

    const delta = y - lastY;
    const focusInside = header.contains(document.activeElement);
    if (y <= THRESHOLD || delta < -2 || reduce.matches || focusInside) header.classList.remove('is-hidden');
    else if (delta > 2) header.classList.add('is-hidden');
    lastY = y;
  };

  window.addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  }, { passive: true });
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
  update();
}
