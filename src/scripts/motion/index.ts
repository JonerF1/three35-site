/**
 * Site motion. Loaded after first paint (see BaseLayout).
 * Smooth scroll (Lenis) + GSAP ScrollTrigger reveals + the looping home headline.
 * Page titles type in; section headings rise in line by line; the spec sheet reads out row by row.
 * Nothing here runs with prefers-reduced-motion; the page is already complete without it.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import * as T from './tokens';
import { playTyping, prepareTypedHeading } from './typing';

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
    // Once in place, hand positioning back to CSS (the card hover lift uses translate).
    { opacity: 1, y: 0, duration: T.REVEAL_DURATION, ease: T.EASE_REVEAL, clearProps: 'transform,translate,rotate,scale', ...vars });
}

const once = (trigger: Element, extra: ScrollTrigger.Vars = {}): ScrollTrigger.Vars => ({ trigger, start: T.REVEAL_START, once: true, ...extra });

function setupReveals() {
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

  /** Adds a typed heading to a timeline at `position`; returns how long the typing takes (s). */
  const typeIn = (tl: gsap.core.Timeline, el: HTMLElement, position?: gsap.Position, keepCursor?: HTMLElement | null) => {
    el.dataset.typing = 'ready';
    const heading = prepareTypedHeading(el, keepCursor);
    tl.call(() => { heading.play(); }, [], position);
    return heading.duration;
  };
  /** Position just before a typed heading finishes, for whatever follows it. */
  const afterTyping = (duration: number, lead = 0.3) => `<${Math.max(0, duration - lead)}`;

  /**
   * Section headings: each line rises into place from behind a mask. Returns the duration (s).
   * The split is undone afterwards, so the heading reflows normally if the window is resized.
   */
  const riseIn = (tl: gsap.core.Timeline, el: HTMLElement, position?: gsap.Position) => {
    el.dataset.typing = 'ready';
    const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'rise-line' });
    gsap.set(split.lines, { yPercent: 110 });
    gsap.set(el, { visibility: 'visible' });
    tl.to(split.lines, {
      yPercent: 0, duration: T.RISE_DURATION, ease: T.EASE_RISE, stagger: T.RISE_STAGGER,
      onComplete: () => split.revert(),
    }, position);
    return T.RISE_DURATION + T.RISE_STAGGER * (split.lines.length - 1);
  };

  /* Inner-page heroes: the headline types itself on load; the blinking cursor then settles at the end. */
  gsap.utils.toArray<HTMLElement>('.hero-title [data-split]').forEach((el) => {
    const keep = el.closest('h1')!.querySelector<HTMLElement>(':scope > .cursor');
    typeIn(gsap.timeline({ delay: 0.2 }), el, 0, keep);
  });

  /* Section headers: eyebrow → heading rises in → intro fades up. */
  gsap.utils.toArray<HTMLElement>('.t35-section-header').forEach((header) => {
    const eyebrow = header.querySelector<HTMLElement>('.t35-eyebrow');
    const title = header.querySelector<HTMLElement>('.t35-section-header__title');
    const intro = header.querySelector<HTMLElement>('.t35-section-header__intro');
    const tl = gsap.timeline({ scrollTrigger: once(header) });
    if (eyebrow) tl.add(eyebrowTimeline(eyebrow));
    if (title) {
      const d = riseIn(tl, title, eyebrow ? '-=0.15' : 0);
      if (intro) tl.add(fadeUp(intro), afterTyping(d, 0.6));
    } else if (intro) tl.add(fadeUp(intro));
  });

  /* Eyebrows outside a section header (e.g. the founder block), with the heading that follows. */
  gsap.utils.toArray<HTMLElement>('.t35-eyebrow').filter((e) => !e.closest('.t35-section-header')).forEach((eyebrow) => {
    const tl = gsap.timeline({ scrollTrigger: once(eyebrow) });
    tl.add(eyebrowTimeline(eyebrow));
    const next = eyebrow.nextElementSibling;
    if (next instanceof HTMLElement && next.matches('.h-section, [data-type]')) riseIn(tl, next, '-=0.15');
  });

  /* Closing call to action: heading rises in, then the message and button fade up beside it. */
  gsap.utils.toArray<HTMLElement>('.cta-title').forEach((title) => {
    const after = gsap.utils.toArray<HTMLElement>(title.parentElement!.querySelectorAll('[data-reveal]'));
    const tl = gsap.timeline({ scrollTrigger: once(title) });
    const d = riseIn(tl, title, 0);
    tl.add(fadeUp(after, { stagger: T.STAGGER_CARD }), afterTyping(d, 0.5));
  });

  /* Any other [data-reveal] element (e.g. a project's cover image) fades up as it arrives. */
  gsap.utils.toArray<HTMLElement>('[data-reveal]')
    .filter((e) => !e.matches('[data-hero-reveal], [data-service-text], [data-service-card]') && !e.closest('.cta'))
    .forEach((e) => { fadeUp(e, { scrollTrigger: once(e) }); });

  /* Any other major heading (founder name, "Send a message", work headings) rises in as it arrives. */
  gsap.utils.toArray<HTMLElement>('.h-section, [data-type]').filter((h) => !h.dataset.typing).forEach((h) => {
    riseIn(gsap.timeline({ scrollTrigger: once(h) }), h, 0);
  });

  const mm = gsap.matchMedia();

  /* Home service cards: one row, 0.1s stagger (desktop); one at a time as each enters (phones). */
  gsap.utils.toArray<HTMLElement>('[data-reveal-cards]').forEach((row) => {
    const cards = Array.from(row.children) as HTMLElement[];
    mm.add(T.DESKTOP, () => { fadeUp(cards, { stagger: T.STAGGER_CARD, scrollTrigger: once(row) }); });
    mm.add(T.PHONE, () => { cards.forEach((c) => fadeUp(c, { scrollTrigger: once(c) })); });
  });

  /*
   * Spec sheet: the signature moment. The top rule draws, then row by row: the row's rule draws
   * across, its indicator light switches on, the label types out like a readout and the detail
   * slides in. One sequence on desktop; each row as it arrives on phones.
   */
  gsap.utils.toArray<HTMLElement>('[data-spec]').forEach((spec) => {
    const rows = gsap.utils.toArray<HTMLElement>(spec.querySelectorAll('.spec__row'));
    const addRow = (tl: gsap.core.Timeline, row: HTMLElement, at: number) => {
      const name = row.querySelector<HTMLElement>('.spec__name');
      const detail = row.querySelectorAll('.spec__title, .spec__body');
      tl.to(row, { '--draw': 1, duration: 0.7, ease: 'power2.inOut' }, at)
        .call(() => row.classList.add('is-on'), [], at + 0.2);
      if (name) { const typed = prepareTypedHeading(name, null, 32); tl.call(() => { typed.play(); }, [], at + 0.2); }
      tl.fromTo(detail, { opacity: 0, x: -16 }, { opacity: 1, x: 0, duration: 0.7, ease: T.EASE_REVEAL, stagger: 0.08, clearProps: 'transform' }, at + 0.3);
    };
    mm.add(T.DESKTOP, () => {
      const tl = gsap.timeline({ scrollTrigger: once(spec, { start: 'top 75%' }) });
      tl.to(spec, { '--draw': 1, duration: 0.6, ease: 'power2.inOut' });
      rows.forEach((row, i) => addRow(tl, row, 0.35 + i * T.SPEC_ROW_GAP));
    });
    mm.add(T.PHONE, () => {
      gsap.to(spec, { '--draw': 1, duration: 0.6, ease: 'power2.inOut', scrollTrigger: once(spec) });
      rows.forEach((row) => addRow(gsap.timeline({ scrollTrigger: once(row) }), row, 0));
    });
  });

  /* How it works: numbers light up as each step crosses mid-screen (desktop); steps fade up (phones). */
  gsap.utils.toArray<HTMLElement>('[data-steps]').forEach((ol) => {
    const steps = gsap.utils.toArray<HTMLElement>(ol.querySelectorAll('.t35-step'));
    mm.add(T.DESKTOP, () => {
      steps.forEach((s) => ScrollTrigger.create({ trigger: s, start: `top ${ol.dataset.steps || '50%'}`, onEnter: () => s.classList.add('is-active'), onLeaveBack: () => s.classList.remove('is-active') }));
    });
    mm.add(T.PHONE, () => { steps.forEach((s) => fadeUp(s, { scrollTrigger: once(s) })); });
  });

  /* Services page: text column fades up with its title rising in, then the "What's included" card 0.15s later. */
  gsap.utils.toArray<HTMLElement>('[data-service-text]').forEach((text) => {
    const card = text.parentElement!.querySelector('[data-service-card]');
    const title = text.querySelector<HTMLElement>('.h-service');
    const tl = gsap.timeline({ scrollTrigger: once(text) })
      .add(fadeUp(text))
      .add(fadeUp(card), 0.15);
    if (title) riseIn(tl, title, 0.1);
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

  // Recalculate positions once everything above is in place.
  requestAnimationFrame(() => ScrollTrigger.refresh());
}
