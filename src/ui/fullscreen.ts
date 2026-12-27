// Vollbild für die ganze Seite. Browser ohne Vollbild (etwa auf dem iPhone) zeigen den Knopf gar nicht erst,
// und die installierte App auch nicht, denn sie startet schon im Vollbild.
const root = document.documentElement;
const asApp = matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement;

export const canFullscreen = (): boolean => !asApp && document.fullscreenEnabled === true && typeof root.requestFullscreen === 'function';

export async function toggleFullscreen(): Promise<void> {
  if (!canFullscreen()) return;
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await root.requestFullscreen({ navigationUI: 'hide' });
  } catch { /* Browser hat abgelehnt, das Spiel läuft normal weiter */ }
}

// Beschriftet die Knöpfe und meldet jeden Wechsel, auch per Esc oder Zurück-Geste.
export function setupFullscreen(buttons: Iterable<HTMLElement>, onChange: (on: boolean) => void): void {
  const all = [...buttons];
  const label = () => {
    const on = document.fullscreenElement !== null;
    for (const b of all) b.textContent = on ? 'Vollbild beenden' : 'Vollbild';
    return on;
  };
  for (const b of all) {
    b.hidden = !canFullscreen();
    b.onclick = () => void toggleFullscreen();
  }
  label();
  document.addEventListener('fullscreenchange', () => onChange(label()));
}
