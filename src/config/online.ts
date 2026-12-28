// Die gemeinsame Bestenliste: Namen, Länge der Liste und wie streng der Server Ergebnisse prüft.
// Seite und Server lesen dieselben Werte.
export const ONLINE = {
  nameMin: 2, // Zeichen
  nameMax: 14,
  top: 100, // so viele Plätze zeigt die Liste

  // ---- Prüfung: Kann eine Runde so verlaufen sein? Lieber zu locker, ehrliche Spieler gehen vor. ----
  pace: 0.7, // Wellen kommen höchstens so viel schneller als berechnet, weil Schübe ausgewürfelt werden
  spare: 250, // so viele Abschüsse mehr als berechnet sind in Ordnung
  maxHours: 6, // länger dauert keine Runde
};

// Was in keinem Namen vorkommen darf. Verglichen wird ohne Akzente und Ziffern-Tricks wie "h1tler".
export const BLOCKED = {
  anywhere: ['hitler', 'fuck', 'fotze', 'nigg', 'wichs', 'schlampe', 'schwuchtel', 'missgeburt', 'hurensohn', 'bitch', 'scheiss'],
  // Diese stecken auch in harmlosen Namen (Ignazio, Marschall), deshalb zählen sie nur am Wortanfang.
  start: ['nazi', 'arsch', 'hure', 'fick', 'shit', 'cunt', 'penis', 'porn', 'spast', 'kanake', 'siegheil'],
};
