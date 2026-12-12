/**
 * Page transitions.
 * - Ordinary page changes use the browser's cross-document view transitions (CSS in site.css):
 *   the nav stays put while the page glides. Browsers without support just load normally.
 * - "Get in touch" gets the drive-by: an Ink panel carrying the car sweeps in from the right,
 *   the Contact page loads behind it, and the panel drives off to the left to reveal it.
 *   The reveal half is started before first paint by the inline script in BaseLayout.
 * Reduced motion gets neither.
 */
const KEY = 't35-drive';
const COVER_MS = 420;

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function isDriveLink(a: HTMLAnchorElement): boolean {
  if (!a.classList.contains('t35-btn')) return false; // the orange "Get in touch" buttons only
  if (a.target && a.target !== '_self') return false;
  const url = new URL(a.href, location.href);
  return url.origin === location.origin && url.pathname.replace(/\.html$/, '') === '/contact'
    && location.pathname.replace(/\.html$/, '') !== '/contact';
}

export function initTransitions(): void {
  const root = document.documentElement;
  const panel = document.querySelector<HTMLElement>('[data-drive]');

  // Reveal half: the class was added before paint; tidy up when the panel has driven off.
  if (root.classList.contains('drive-in') && panel) {
    panel.addEventListener('animationend', () => root.classList.remove('drive-in'), { once: true });
    setTimeout(() => root.classList.remove('drive-in'), 1600);
  }

  // A drive-by replaces the glide for that navigation, on both pages.
  window.addEventListener('pageswap', (e: Event) => {
    if (root.classList.contains('drive-out')) (e as any).viewTransition?.skipTransition();
  });
  // Coming back with the Back button restores this page from cache: clear the cover.
  window.addEventListener('pageshow', (e) => { if (e.persisted) root.classList.remove('drive-out'); });

  if (!panel) return;
  let prefetched = false;
  const prefetch = () => {
    if (prefetched) return;
    prefetched = true;
    const l = document.createElement('link');
    l.rel = 'prefetch'; l.href = '/contact';
    document.head.appendChild(l);
  };

  document.addEventListener('pointerover', (e) => {
    const a = (e.target as Element).closest?.('a');
    if (a && isDriveLink(a as HTMLAnchorElement)) prefetch();
  });

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest?.('a') as HTMLAnchorElement | null;
    if (!a || !isDriveLink(a) || reduced()) return;
    e.preventDefault();
    prefetch();
    try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode: the reveal just won't play */ }
    root.classList.add('drive-out');
    setTimeout(() => { location.href = a.href; }, COVER_MS);
  });
}
