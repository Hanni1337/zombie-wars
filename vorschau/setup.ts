// Vorschau des ganzen Spiels in einer einzigen Datei, zum Ausprobieren vor dem Zusammenführen.
// Dieselben Regeln und Werte wie im Spiel, nur ohne Bestenliste und mit eigenem Spielstand. Muss vor main.ts geladen werden.
import { FEATURES } from '../src/config/features.ts';

Object.assign(FEATURES, { online: false, saveKey: 'nebelstadt.vorschau.v1' });
