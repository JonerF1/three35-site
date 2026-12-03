/**
 * Home hero typing headline. Ported from the Direction A canvas prototype:
 * types line 1, deletes the ending like a backspace, types two more endings, and settles on line 1.
 * Plays once per page load, on a timer. The real <h1> text is in a visually hidden span; this only
 * drives the aria-hidden copy.
 */
const SPEED = 60; // ms per character (+0–24ms variation)
const HOLD = 2800; // ms on a finished line
const START_DELAY = 600; // ms after fonts are ready

interface Step { text: string; wait: number; idle?: boolean; done?: boolean; firstLine?: boolean }

export function playTyping(h1: HTMLElement, onFirstLine: () => void) {
  const lead = h1.dataset.lead ?? '';
  const ends: string[] = JSON.parse(h1.dataset.endings ?? '[]');
  const typedBox = h1.querySelector<HTMLElement>('.home-title__typed');
  const typed = h1.querySelector<HTMLElement>('[data-typed]');
  const cursor = h1.querySelector<HTMLElement>('[data-cursor]');
  if (!typedBox || !typed || !cursor || !ends.length) { onFirstLine(); return; }

  const first = lead + ends[0];
  const steps: Step[] = [];
  for (let k = 1; k <= first.length; k++) {
    const ch = first.charAt(k - 1);
    steps.push({ text: first.slice(0, k), wait: ch === ',' ? SPEED * 5 : ch === ' ' ? SPEED * 1.6 : SPEED + (k % 3) * 12 });
  }
  let current = first;
  const order = ends.slice(1).concat([ends[0]]);
  order.forEach((end, i) => {
    steps.push({ text: current, wait: HOLD, idle: true, firstLine: i === 0 });
    for (let k = current.length - 1; k >= lead.length; k--) steps.push({ text: current.slice(0, k), wait: Math.max(18, SPEED * 0.45) });
    steps.push({ text: lead, wait: SPEED * 6, idle: true });
    const line = lead + end;
    for (let k = lead.length + 1; k <= line.length; k++) {
      const ch = line.charAt(k - 1);
      steps.push({ text: line.slice(0, k), wait: ch === ' ' ? SPEED * 1.6 : SPEED + (k % 3) * 12 });
    }
    current = line;
  });
  steps.push({ text: current, wait: 0, idle: true, done: true });

  const setIdle = (idle: boolean) => cursor.classList.toggle('cursor--blink', idle);
  typed.textContent = '';
  setIdle(false);
  typedBox.style.visibility = 'visible';

  let i = 0;
  const run = () => {
    const st = steps[i++];
    if (!st) return;
    typed.textContent = st.text;
    setIdle(!!st.idle);
    if (st.firstLine) onFirstLine();
    if (!st.done) window.setTimeout(run, st.wait);
  };
  window.setTimeout(run, START_DELAY);
}
