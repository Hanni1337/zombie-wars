// Startet den Service Worker (sw.ts), der das Spiel ohne Netz bereithält.
// Nur im fertigen Build: Beim Entwickeln würde der Vorrat alte Dateien zeigen.
export function keepOffline(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator))
    return;
  // Erst nach dem Laden, damit der Vorrat dem Spielstart keine Bandbreite wegnimmt.
  addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* dann eben nur mit Netz */ });
  });
}
