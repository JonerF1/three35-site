/**
 * Site motion. Loaded after first paint (see BaseLayout).
 * Smooth scroll (Lenis) + GSAP ScrollTrigger reveals + SplitText word reveals + home typing headline.
 * Nothing here runs with prefers-reduced-motion; the page is already complete without it.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import * as T from './tokens';
import { playTyping } from './typing';

gsap.registerPlugin(ScrollTrigger, SplitText);

const root = document.documentElement;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Reveals only run if the start-states were applied before first paint and the 3s fallback hasn't fired.
const reveal = !reduce && root.classList.contains('js-motion');
root.classList.add('motion-ready');

/* ---------------------------------------------------------------------------
 * Smooth scroll: desktop pointers only. Touch keeps native scrolling.
 * ------------------------------------------------------------------------- */
let lenis: Lenis | null = null;
const touch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
if (!reduce && !touch) {
  lenis = new Lenis({ lerp: T.SMOOTH_SCROLL_LERP, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis!.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // Keep Lenis still while the mobile menu is open.
  new MutationObserver(() => {
    document.body.classList.contains('menu-open') ? lenis!.stop() : lenis!.start();
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  // In-page anchor links glide to their target, update the URL (so Back works) and move focus there.
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href*="#"]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || url.hash.length < 2) return;
    const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!target) return;
    e.preventDefault();
    if (location.hash !== url.hash) {
      // Remember where we were, so Back returns here.
      history.replaceState({ ...(history.state ?? {}), t35ScrollY: window.scrollY }, '');
      history.pushState({ t35Hash: url.hash }, '', url.hash);
    }
    // Lenis applies the page's scroll-padding-top (the nav height) itself.
    lenis!.scrollTo(target, { onComplete: () => focusTarget(target) });
  });

  // Back / Forward between in-page anchors: glide to the remembered position or to the hash target.
  window.addEventListener('popstate', (e) => {
    const y = e.state?.t35ScrollY;
    if (typeof y === 'number') { lenis!.scrollTo(y); return; }
    const target = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    if (target) lenis!.scrollTo(target, { onComplete: () => focusTarget(target) });
  });
}

function focusTarget(el: HTMLElement) {
  if (!el.matches('a[href], button, input, textarea, select, [tabindex]')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

/* ---------------------------------------------------------------------------
 * Reveals
 * ------------------------------------------------------------------------- */
if (reveal) {
  document.fonts.ready.then(setupReveals);
}

function splitWords(el: HTMLElement) {
  const split = SplitText.create(el, { type: 'words', mask: 'words', wordsClass: 'split-word', aria: 'auto' });
  split.masks.forEach((m) => m.classList.add('split-mask'));
  gsap.set(split.words, { yPercent: 100 });
  gsap.set(el, { visibility: 'visible' });
  return split.words;
}

/** Eyebrow: Signal bar grows to full height, then the label fades in. Returns a timeline. */
function eyebrowTimeline(eyebrow: HTMLElement) {
  const label = document.createElement('span');
  while (eyebrow.firstChild) label.appendChild(eyebrow.firstChild);
  eyebrow.appendChild(label);
  gsap.set(eyebrow, { '--bar': 0, visibility: 'visible' });
  gsap.set(label, { opacity: 0 });
  return gsap.timeline()
    .to(eyebrow, { '--bar': 1, duration: 0.3, ease: T.EASE_REVEAL })
    .to(label, { opacity: 1, duration: 0.3, ease: 'none' }, '-=0.1');
}

function fadeUp(targets: gsap.TweenTarget, vars: gsap.TweenVars = {}) {
  return gsap.fromTo(targets,
    { opacity: 0, y: T.REVEAL_DISTANCE },
    { opacity: 1, y: 0, duration: T.REVEAL_DURATION, ease: T.EASE_REVEAL, ...vars });
}

const once = (trigger: Element, extra: ScrollTrigger.Vars = {}): ScrollTrigger.Vars => ({ trigger, start: T.REVEAL_START, once: true, ...extra });

function setupReveals() {
  const phone = window.matchMedia(T.PHONE).matches;
  const headingDur = phone ? T.REVEAL_DURATION_PHONE : T.REVEAL_DURATION;
  const words = (_ws: Element[]) => ({ yPercent: 0, duration: headingDur, ease: T.EASE_REVEAL, stagger: T.STAGGER_WORD });

  /* Home hero typing headline; the rest of the hero fades up once line 1 is typed. */
  const typing = document.querySelector<HTMLElement>('[data-typing]');
  if (typing) {
    const heroBits = gsap.utils.toArray<HTMLElement>('[data-hero-reveal]');
    let shown = false;
    playTyping(typing, () => {
      if (shown) return;
      shown = true;
      fadeUp(heroBits, { stagger: T.STAGGER_CARD });
    });
  }

  /* Inner-page heroes: headline words reveal on load; the cursor is already blinking at the end. */
  gsap.utils.toArray<HTMLElement>('.hero-title [data-split]').forEach((el) => {
    const h1 = el.closest('h1')!;
    h1.setAttribute('aria-label', el.textContent ?? '');
    const ws = SplitText.create(el, { type: 'words', mask: 'words', wordsClass: 'split-word', aria: 'none' });
    ws.masks.forEach((m) => m.classList.add('split-mask'));
    ws.words.forEach((w) => w.setAttribute('aria-hidden', 'true'));
    gsap.set(ws.words, { yPercent: 100 });
    gsap.set(el, { visibility: 'visible' });
    gsap.to(ws.words, { ...words(ws.words), delay: 0.1 });
  });

  /* Section headers: eyebrow → heading words → intro. */
  gsap.utils.toArray<HTMLElement>('.t35-section-header').forEach((header) => {
    const eyebrow = header.querySelector<HTMLElement>('.t35-eyebrow');
    const title = header.querySelector<HTMLElement>('.t35-section-header__title');
    const intro = header.querySelector<HTMLElement>('.t35-section-header__intro');
    const tl = gsap.timeline({ scrollTrigger: once(header) });
    if (eyebrow) tl.add(eyebrowTimeline(eyebrow));
    if (title) { const ws = splitWords(title); tl.to(ws, words(ws), eyebrow ? '-=0.15' : 0); }
    if (intro) tl.add(fadeUp(intro), '-=0.5');
  });

  /* Eyebrows outside a section header (founder block, booking card), with the heading that follows. */
  gsap.utils.toArray<HTMLElement>('.t35-eyebrow').filter((e) => !e.closest('.t35-section-header')).forEach((eyebrow) => {
    const tl = gsap.timeline({ scrollTrigger: once(eyebrow) });
    tl.add(eyebrowTimeline(eyebrow));
    const next = eyebrow.nextElementSibling;
    if (next instanceof HTMLElement && next.matches('.h-section')) { const ws = splitWords(next); tl.to(ws, words(ws), '-=0.15'); }
  });
  // Any .h-section not preceded by an eyebrow.
  gsap.utils.toArray<HTMLElement>('.h-section').filter((h) => getComputedStyle(h).visibility === 'hidden').forEach((h) => {
    const ws = splitWords(h);
    gsap.to(ws, { ...words(ws), scrollTrigger: once(h) });
  });

  /* Closing call to action: heading words, then paragraph and button fade up. */
  gsap.utils.toArray<HTMLElement>('.cta-title').forEach((title) => {
    const ws = splitWords(title);
    const after = gsap.utils.toArray<HTMLElement>(title.parentElement!.querySelectorAll('[data-reveal]'));
    gsap.timeline({ scrollTrigger: once(title) })
      .to(ws, words(ws))
      .add(fadeUp(after, { stagger: T.STAGGER_CARD }), '-=0.45');
  });

  const mm = gsap.matchMedia();

  /* Home service cards: one row, 0.1s stagger (desktop); one at a time as each enters (phones). */
  gsap.utils.toArray<HTMLElement>('[data-reveal-cards]').forEach((row) => {
    const cards = Array.from(row.children) as HTMLElement[];
    mm.add(T.DESKTOP, () => { fadeUp(cards, { stagger: T.STAGGER_CARD, scrollTrigger: once(row) }); });
    mm.add(T.PHONE, () => { cards.forEach((c) => fadeUp(c, { scrollTrigger: once(c) })); });
  });

  /* Standards list: hairline draws left to right, then items fade up in order. */
  gsap.utils.toArray<HTMLElement>('.standards').forEach((list) => {
    gsap.set(list, { '--draw': 0 });
    gsap.timeline({ scrollTrigger: once(list) })
      .to(list, { '--draw': 1, duration: T.REVEAL_DURATION, ease: T.EASE_REVEAL })
      .add(fadeUp(list.children, { stagger: T.STAGGER_CARD }), '-=0.4');
  });

  /* How it works: numbers light up as each step crosses mid-screen (desktop); steps fade up (phones). */
  gsap.utils.toArray<HTMLElement>('[data-steps]').forEach((ol) => {
    const steps = gsap.utils.toArray<HTMLElement>(ol.querySelectorAll('.t35-step'));
    mm.add(T.DESKTOP, () => {
      steps.forEach((s) => ScrollTrigger.create({ trigger: s, start: 'top 50%', onEnter: () => s.classList.add('is-active'), onLeaveBack: () => s.classList.remove('is-active') }));
    });
    mm.add(T.PHONE, () => { steps.forEach((s) => fadeUp(s, { scrollTrigger: once(s) })); });
  });

  /* Services page: text column fades up, then the "What's included" card 0.15s later. */
  gsap.utils.toArray<HTMLElement>('[data-service-text]').forEach((text) => {
    const card = text.parentElement!.querySelector('[data-service-card]');
    gsap.timeline({ scrollTrigger: once(text) })
      .add(fadeUp(text))
      .add(fadeUp(card), 0.15);
  });

  /* Car line-art: gentle parallax, about 8% slower than the page (desktop only). */
  mm.add(T.DESKTOP, () => {
    gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((img) => {
      const range = () => 0.04 * (window.innerHeight + img.offsetHeight);
      gsap.fromTo(img, { y: () => -range() }, {
        y: () => range(), ease: 'none',
        scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
      });
    });
  });

  // Recalculate positions once everything above is in place (split text can change heights slightly).
  requestAnimationFrame(() => ScrollTrigger.refresh());
}
