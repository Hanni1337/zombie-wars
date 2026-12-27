// Das Spiel als App auf den Startbildschirm legen.
import { count } from './stats.ts';

// Chrome meldet mit diesem Ereignis, dass sich die Seite installieren lässt. TypeScript kennt es nicht.
interface InstallEvent extends Event {
  prompt(): Promise<unknown>;
}

// Den Knopf gibt es nur, solange der Browser die Installation anbietet. Läuft das Spiel schon als App, bleibt er weg.
export function setupInstall(button: HTMLElement): void {
  let offer: InstallEvent | undefined;
  const set = (next?: InstallEvent) => {
    offer = next;
    button.hidden = !next;
  };
  set();
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    set(e as InstallEvent);
  });
  addEventListener('appinstalled', () => {
    set();
    count('app_install', {});
  });
  button.onclick = () => {
    void offer?.prompt();
    set(); // Jedes Angebot gilt nur einmal. Lehnt man ab, schickt der Browser später ein neues.
  };
}
