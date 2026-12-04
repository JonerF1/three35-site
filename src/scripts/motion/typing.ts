/**
 * Typing effects.
 *
 * playTyping: the home hero headline. Ported from the Direction A canvas prototype, then made
 * continuous: types line 1, then keeps cycling (delete the ending like a backspace, type the next
 * one, hold) for as long as the page is open. It pauses while the hero is off screen or the tab is
 * hidden. The real <h1> text ("Your business, tuned for the web") is in a visually hidden span;
 * this only drives the aria-hidden copy.
 *
 * typeHeading: types any other heading in place, character by character, with a moving Signal
 * cursor. The heading's final text is laid out from the start (characters are only hidden), so
 * nothing around it moves while it types.
 */
import { SplitText } from 'gsap/SplitText';

export const SPEED = 60; // ms per character (+0–24ms variation)
const HOLD = 2800; // ms on a finished line
const START_DELAY = 600; // ms after fonts are ready
const DELETE = Math.max(18, SPEED * 0.45); // ms per character when deleting
const BEFORE_NEXT = SPEED * 6; // ms pause before typing the next ending

/** Pause after typing a character: longer after commas and spaces, with a little rhythm. */
const pauseAfter = (ch: string, k: number, speed = SPEED) =>
  ch === ',' ? speed * 5 : ch === ' ' ? speed * 1.6 : speed + (k % 3) * 12;

export function playTyping(h1: HTMLElement, onFirstLine: () => void) {
  const lead = h1.dataset.lead ?? '';
  const ends: string[] = JSON.parse(h1.dataset.endings ?? '[]');
  const typedBox = h1.querySelector<HTMLElement>('.home-title__typed');
  const typed = h1.querySelector<HTMLElement>('[data-typed]');
  const cursor = h1.querySelector<HTMLElement>('[data-cursor]');
  if (!typedBox || !typed || !cursor || !ends.length) { onFirstLine(); return; }

  // Once the first line is in, pause the loop while the headline can't be seen.
  let looping = false;
  let onScreen = true;
  let resume: (() => void) | null = null;
  const canRun = () => !looping || (onScreen && !document.hidden);
  const wake = () => { if (resume && canRun()) { const r = resume; resume = null; r(); } };
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; wake(); }).observe(h1);
  document.addEventListener('visibilitychange', wake);
  const ready = () => (canRun() ? Promise.resolve() : new Promise<void>((r) => { resume = r; }));
  const sleep = async (ms: number) => { await new Promise((r) => setTimeout(r, ms)); await ready(); };

  const show = (text: string, idle: boolean) => {
    typed.textContent = text;
    cursor.classList.toggle('cursor--blink', idle); // solid while typing/deleting, blinking when idle
  };
  const typeFrom = async (prefix: string, line: string) => {
    for (let k = prefix.length + 1; k <= line.length; k++) {
      show(line.slice(0, k), false);
      await sleep(pauseAfter(line.charAt(k - 1), k));
    }
  };

  show('', false);
  typedBox.style.visibility = 'visible';

  (async () => {
    await sleep(START_DELAY);
    await typeFrom('', lead + ends[0]);
    show(lead + ends[0], true);
    onFirstLine();
    looping = true;

    for (let i = 0; ; ) {
      await sleep(HOLD);
      const current = lead + ends[i];
      for (let k = current.length - 1; k >= lead.length; k--) {
        show(current.slice(0, k), false);
        await sleep(DELETE);
      }
      show(lead, true);
      await sleep(BEFORE_NEXT);
      i = (i + 1) % ends.length;
      await typeFrom(lead, lead + ends[i]);
      show(lead + ends[i], true);
    }
  })();
}

export interface TypedHeading {
  /** Types the heading; resolves when the last character is in. */
  play: () => Promise<void>;
  /** Total typing time in seconds, for sequencing what comes after. */
  duration: number;
}

/**
 * Prepares a heading for typing: splits it into characters (kept grouped by word so lines wrap
 * exactly as the final text does), hides them, and adds a cursor that takes up no space.
 * Call play() to type it. If `keepCursor` is given (inner-page heroes), that existing blinking
 * cursor is hidden while typing and shown again at the end; otherwise the typing cursor is removed.
 */
export function prepareTypedHeading(el: HTMLElement, keepCursor?: HTMLElement | null, speed = 45): TypedHeading {
  const label = el.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const heading = el.closest('h1, h2, h3') as HTMLElement | null;
  heading?.setAttribute('aria-label', label);

  // Screen readers get the whole heading from aria-label; the split pieces are hidden from them.
  const split = SplitText.create(el, { type: 'words,chars', wordsClass: 'type-word', charsClass: 'type-char', aria: 'none' });
  (split.words as HTMLElement[]).forEach((w) => w.setAttribute('aria-hidden', 'true'));
  const chars = split.chars as HTMLElement[];
  chars.forEach((c) => { c.style.visibility = 'hidden'; });

  const cursor = document.createElement('span');
  cursor.className = 'cursor cursor--typing';
  cursor.setAttribute('aria-hidden', 'true');
  if (keepCursor) keepCursor.style.visibility = 'hidden';
  el.style.visibility = 'visible';

  const waits = chars.map((c, k) => pauseAfter(c.textContent ?? '', k, speed));
  // Spaces aren't characters in the split, so add the word-gap pause to the last letter of each word.
  (split.words as HTMLElement[]).forEach((w) => {
    const last = w.querySelectorAll('.type-char');
    const idx = chars.indexOf(last[last.length - 1] as HTMLElement);
    if (idx >= 0 && idx < chars.length - 1) waits[idx] += speed * 0.6;
  });
  const duration = waits.reduce((a, b) => a + b, 0) / 1000;

  const play = async () => {
    for (let i = 0; i < chars.length; i++) {
      chars[i].style.visibility = 'visible';
      chars[i].after(cursor);
      await new Promise((r) => setTimeout(r, waits[i]));
    }
    cursor.remove();
    if (keepCursor) keepCursor.style.visibility = 'visible';
  };
  return { play, duration };
}
