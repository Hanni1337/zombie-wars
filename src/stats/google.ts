// Verbindung zu Google Analytics. Vor turnOn() wird nichts von Google geladen und kein Cookie gesetzt.
import { ANALYTICS } from '../config/analytics.ts';

declare global {
  interface Window { dataLayer?: unknown[] }
}

// Google liest hier das echte "arguments". Eine Liste aus (...args) würde es stillschweigend übergehen.
function gtag(..._args: unknown[]): void {
  (window.dataLayer ??= []).push(arguments);
}

// Offizieller Ausschalter von Google: Steht er auf true, sendet das Skript nichts mehr.
const block = (off: boolean): void => { (window as any)['ga-disable-' + ANALYTICS.id] = off; };

// Alle Seiten unter hanni1337.github.io teilen sich die Cookies. Der Pfad hält sie bei diesem Spiel.
const PATH = location.pathname.replace(/[^/]*$/, '');

let loaded = false;
export function turnOn(): void {
  block(false);
  if (loaded)
    return;
  loaded = true;
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('js', new Date());
  gtag('config', ANALYTICS.id, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_domain: 'none', // nur diese Adresse, so lassen sie sich unten auch wieder löschen
    cookie_path: PATH,
    cookie_expires: ANALYTICS.cookieDays * 24 * 3600,
    cookie_update: false, // die Frist läuft ab der Zustimmung und verlängert sich nicht mit jedem Besuch
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ANALYTICS.id;
  document.head.append(script);
}

export function turnOff(): void {
  block(true);
  for (const name of ['_ga', '_ga_' + ANALYTICS.id.slice(2)])
    document.cookie = `${name}=; path=${PATH}; max-age=0`;
}

export function send(name: string, facts: object): void {
  gtag('event', name, facts);
}
