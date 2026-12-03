/**
 * Contact form: validates on submit, then live as the visitor fixes each field; sends to Netlify Forms
 * in the background and swaps in the confirmation. Without JavaScript the form posts normally and
 * Netlify shows /contact-sent.
 */
import { track } from './analytics';

type Rule = (value: string) => string; // returns an error message, or '' when valid

const RULES: Record<string, Rule> = {
  name: (v) => (v.trim() ? '' : 'Enter your name.'),
  email: (v) => {
    const t = v.trim();
    if (!t) return 'Enter your email address, like jane@business.com';
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t) ? '' : 'Enter a full email address, like jane@business.com';
  },
  message: (v) => (v.trim() ? '' : 'Tell us a little about what you need help with.'),
};

export function initContactForm() {
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  const success = document.querySelector<HTMLElement>('[data-form-success]');
  const status = form?.querySelector<HTMLElement>('[data-form-status]');
  const submit = form?.querySelector<HTMLButtonElement>('[data-submit]');
  if (!form || !success || !status || !submit) return;

  form.noValidate = true; // our messages replace the browser's bubbles
  let attempted = false;

  const control = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement;

  /** Shows or clears a field's error in the TextField error state. Returns true when valid. */
  const check = (name: string) => {
    const input = control(name);
    const field = input.closest<HTMLElement>('[data-field]')!;
    const message = RULES[name](input.value);
    let help = field.querySelector<HTMLElement>('.t35-field__help');

    field.classList.toggle('t35-field--error', !!message);
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      if (!help) {
        help = document.createElement('span');
        help.className = 't35-field__help';
        help.id = `${input.id}-help`;
        help.dataset.help = '';
        field.appendChild(help);
        input.setAttribute('aria-describedby', help.id);
      }
      help.textContent = message;
    } else {
      input.removeAttribute('aria-invalid');
      if (help) {
        const original = help.dataset.help ?? '';
        if (original) help.textContent = original;
        else { help.remove(); input.removeAttribute('aria-describedby'); }
      }
    }
    return !message;
  };

  form.addEventListener('input', (e) => {
    const name = (e.target as HTMLInputElement).name;
    if (attempted && name in RULES) check(name);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    attempted = true;
    status.hidden = true;

    const invalid = Object.keys(RULES).filter((name) => !check(name));
    if (invalid.length) { control(invalid[0]).focus(); return; }

    const label = submit.textContent;
    submit.disabled = true;
    submit.textContent = 'Sending…';
    try {
      const body = new URLSearchParams(new FormData(form) as unknown as Record<string, string>).toString();
      const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.hidden = true;
      success.hidden = false;
      success.focus();
      track('Form submitted');
    } catch {
      const email = document.querySelector<HTMLAnchorElement>('a[data-track="email"]')?.textContent?.trim();
      status.textContent = `Your message didn't send. Please try again${email ? `, or email us at ${email}` : ''}.`;
      status.hidden = false;
      submit.disabled = false;
      submit.textContent = label;
    }
  });
}
