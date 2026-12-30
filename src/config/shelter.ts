// Der Unterschlupf: was zwischen den Runden erhalten bleibt.
import { percent } from './text.ts';

export const SHELTER = {
  greenLoss: 0.5, // so viel der ungesicherten grünen geht beim Scheitern verloren, ein Boss sichert sie
  perkLife: 30, // Dickes Fell: zusätzliches Leben pro Stufe
  perkDamage: 0.4, // Schweres Kaliber: Zuschlag pro Stufe, dauerhaft, jede baut auf der vorigen auf
  perkRate: 0.1, // Abzugsfinger: Zuschlag pro Stufe, dauerhaft
  perkMagnet: 0.35, // Magnet: Zuschlag auf den Sammelradius pro Stufe
  perkLuck: 0.2, // Spürnase: Zuschlag auf grüne Kristalle pro Stufe
  perkHaggle: 0.08, // Feilscher: Nachlass im Laden pro Stufe
};

// Dauerhaft, bezahlt mit grünen Kristallen im Unterschlupf. costs: Preis je Stufe.
export const PERKS = [
  { id: 'heart', name: 'Dickes Fell', effect: `+${SHELTER.perkLife} Leben`, costs: [12, 40] },
  { id: 'rate', name: 'Abzugsfinger', effect: `+${percent(SHELTER.perkRate)} Schusstempo`, costs: [8, 14, 24, 38, 56, 80, 110] },
  { id: 'damage', name: 'Schweres Kaliber', effect: `+${percent(SHELTER.perkDamage)} Schaden`, costs: [8, 12, 18, 27, 40, 58, 82, 112, 150, 200] },
  { id: 'magnet', name: 'Magnet', effect: 'Größerer Sammelradius', costs: [6, 12, 22, 36] },
  { id: 'luck', name: 'Spürnase', effect: `+${percent(SHELTER.perkLuck)} grüne Kristalle`, costs: [10, 20, 35, 55] },
  { id: 'haggle', name: 'Feilscher', effect: `Laden ${percent(SHELTER.perkHaggle)} billiger`, costs: [10, 24, 45] },
];
