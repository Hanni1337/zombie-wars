// Google Analytics: zählt Besuche und Runden, aber nur bei Spielern, die es erlaubt haben.
// Solange id oder contact fehlen, ist alles abgeschaltet und das Spiel fragt auch niemanden.
export interface Analytics {
  id: string;
  contact: string[];
  cookieDays: number;
  keepMonths: number;
}

export const ANALYTICS: Analytics = {
  // Mess-ID aus Google Analytics, sieht aus wie G-AB12CD34EF. Sie ist nicht geheim, jeder Besucher kann sie sehen.
  id: '',
  // Wer verantwortlich ist, eine Zeile pro Eintrag: Name, Anschrift, E-Mail. Steht so im Datenschutzhinweis.
  contact: [],
  cookieDays: 180, // danach vergisst der Browser die Kennung
  keepMonths: 2, // muss zur Einstellung „Datenaufbewahrung“ in Google Analytics passen, dort gehen 2 oder 14
};
