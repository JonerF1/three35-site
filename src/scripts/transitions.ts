/**
 * Page transitions.
 * - Ordinary page changes use the browser's cross-document view transitions (CSS in site.css):
 *   the nav stays put while the page glides. Browsers without support just load normally.
 * - The orange "Get in touch" buttons and the nav logo get the drive-by: the car (facing left) pushes
 *   an Ink panel in from the right, the next page loads behind it, then the car drives on across the
 *   screen, revealing the page in its wake. The reveal half is started before first paint by the
 *   inline script in BaseLayout.
 * Reduced motion gets neither.
 */
const KEY = 't35-drive';
const COVER_MS = 560; // panel fully across

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clean = (path: string) => path.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1');

/** The destination path if this link gets the drive-by, otherwise null. */
function driveTarget(a: HTMLAnchorElement): string | null {
  if (a.target && a.target !== '_self') return null;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.hash) return null;
  const to = clean(url.pathname);
  if (to === clean(location.pathname)) return null;
  const getInTouch = a.classList.contains('t35-btn') && to === '/contact';
  const navLogo = to === '/' && !!a.closest('.site-header') && !a.classList.contains('t35-nav__link');
  return getInTouch || navLogo ? to : null;
}

export function initTransitions(): void {
  const root = document.documentElement;
  const panel = document.querySelector<HTMLElement>('[data-drive]');
  const label = document.querySelector<HTMLElement>('[data-drive-path]');

  // Reveal half: the class was added before paint; tidy up once the panel has driven off.
  if (root.classList.contains('drive-in')) setTimeout(() => root.classList.remove('drive-in'), 1400);

  // A drive-by replaces the glide for that navigation (the arriving page skips it in BaseLayout).
  window.addEventListener('pageswap', (e: Event) => {
    if (root.classList.contains('drive-out')) (e as any).viewTransition?.skipTransition();
  });
  // Coming back with the Back button restores this page from cache: clear the cover.
  window.addEventListener('pageshow', (e) => { if (e.persisted) root.classList.remove('drive-out'); });

  if (!panel) return;
  const prefetched = new Set<string>();
  const prefetch = (href: string) => {
    if (prefetched.has(href)) return;
    prefetched.add(href);
    const l = document.createElement('link');
    l.rel = 'prefetch'; l.href = href;
    document.head.appendChild(l);
  };

  document.addEventListener('pointerover', (e) => {
    const a = (e.target as Element).closest?.('a') as HTMLAnchorElement | null;
    if (a && driveTarget(a)) prefetch(a.href);
  });

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest?.('a') as HTMLAnchorElement | null;
    const to = a && driveTarget(a);
    if (!a || !to || reduced()) return;
    try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode: it just glides */ }
    // Browsers with page view transitions: navigate straight away; the next page plays the whole sweep in one
    // continuous motion over a still of this one, so nothing waits on screen mid-way.
    if ('CSSViewTransitionRule' in window) return;
    // Others: cover this page, load the next behind the panel, then drive off there.
    e.preventDefault();
    prefetch(a.href);
    if (label) label.textContent = '~/three-35' + (to === '/' ? '' : to);
    root.classList.add('drive-out');
    setTimeout(() => { location.href = a.href; }, COVER_MS);
  });
}
