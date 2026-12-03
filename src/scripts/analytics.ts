/**
 * Analytics events from the brief: form submitted, "Choose a time" clicked, email link clicked.
 * Works with whichever provider is switched on in site.config.ts (Plausible or GA4), and does
 * nothing while analytics is off.
 */
export type TrackEvent = 'Form submitted' | 'Choose a time clicked' | 'Email link clicked';

const GA4_NAMES: Record<TrackEvent, string> = {
  'Form submitted': 'form_submitted',
  'Choose a time clicked': 'choose_time_clicked',
  'Email link clicked': 'email_link_clicked',
};

export function track(event: TrackEvent) {
  const w = window as any;
  if (typeof w.plausible === 'function') w.plausible(event);
  if (typeof w.gtag === 'function') w.gtag('event', GA4_NAMES[event]);
}

/** Elements with data-track="choose-time" or data-track="email" report a click. */
export function initTracking() {
  const byAttr: Record<string, TrackEvent> = { 'choose-time': 'Choose a time clicked', email: 'Email link clicked' };
  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-track]');
    const event = el && byAttr[el.dataset.track ?? ''];
    if (event) track(event);
  });
}
