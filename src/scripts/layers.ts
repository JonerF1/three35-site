/**
 * Layered reveals (.layers in the pages, CSS in site.css): the first section stays still while the
 * next one slides up over it. A section taller than the screen scrolls until its bottom reaches the
 * bottom of the screen, then holds; --stick is that offset (0 for sections that fit).
 */
export function initLayers(): void {
  const unders = [...document.querySelectorAll<HTMLElement>('.layers > :first-child')];
  if (!unders.length) return;
  const set = () => unders.forEach((el) => el.style.setProperty('--stick', `${Math.min(0, window.innerHeight - el.offsetHeight)}px`));
  set();
  const ro = new ResizeObserver(set);
  unders.forEach((el) => ro.observe(el));
  window.addEventListener('resize', set);
}
