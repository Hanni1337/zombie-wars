// Licht und Himmel von Welle zu Welle. Jeder Eintrag gilt ab seiner Welle bis zum nächsten.
type RGB = [number, number, number];

export interface Look {
  from: number; // ab dieser Welle
  name?: string; // erscheint in der Meldung zur Welle
  light: RGB; // damit wird das Bild abgedunkelt, 255 wäre volle Helligkeit
  torch: number; // Kraft der Taschenlampe, bei Tageslicht braucht man sie kaum
  shadow: number; // Länge der Schatten, die die tiefe Sonne wirft
  sky: string[]; // von oben nach unten
  ruins: [string, string, string]; // Häuser am Horizont, hinten bis vorn
  haze: RGB; // Farbe von Nebel oder Staub
  mist: number; // wie dicht er über der Straße zieht
  sun?: { x: number; y: number }; // Anteil an Breite und Höhe des Himmels
  moon?: boolean;
  fire?: number; // Anteil der Häuser, die brennen. Das Feuer ist nur Kulisse und tut niemandem weh.
  skyline?: number; // noch vor der Stadt: So groß steht sie in der Ferne
}

export const TITLE = 8; // Anblick hinter dem Titel: der aus dieser Welle
export const FADE = 3; // Sekunden für den Übergang
export const SPREAD = 0.09; // so schnell greift das Feuer um sich, Anteil der Häuser pro Sekunde

// Zwischenton: k = 0 gleicht a, k = 1 gleicht b
const hex = (c: string): RGB => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) as RGB;
const blend = (a: RGB, b: RGB, k: number): RGB => a.map((v, i) => Math.round(v + (b[i]! - v) * k)) as RGB;
const tone = (a: string, b: string, k: number): string => '#' + blend(hex(a), hex(b), k).map(v => v.toString(16).padStart(2, '0')).join('');
const between = (from: number, a: Look, b: Look, k = 0.5): Look => {
  const mid = (x: number, y: number) => x + (y - x) * k;
  return {
    from, light: blend(a.light, b.light, k), torch: mid(a.torch, b.torch), shadow: mid(a.shadow, b.shadow), mist: mid(a.mist, b.mist), haze: blend(a.haze, b.haze, k),
    sky: a.sky.map((c, i) => tone(c, b.sky[i]!, k)), ruins: a.ruins.map((c, i) => tone(c, b.ruins[i]!, k)) as Look['ruins'],
    ...(a.sun && b.sun ? { sun: { x: mid(a.sun.x, b.sun.x), y: mid(a.sun.y, b.sun.y) } } : {}),
    ...(a.skyline ? { skyline: mid(a.skyline, b.skyline ?? 1) } : {}),
  };
};

// Die Ödnis: sechs Wellen vom späten Nachmittag bis in die Dämmerung
const AFTERNOON: Look = {
  from: 1, name: 'Draußen vor der Stadt', light: [220, 160, 118], torch: 0.22, shadow: 13,
  sky: ['#3a3350', '#5a3f58', '#82505a', '#ad6654', '#d27f4c', '#eb9c4c', '#f7b955', '#fbd06a', '#ffe08a'],
  ruins: ['#8a4f4a', '#6b3f42', '#46303a'], haze: [206, 142, 92], mist: 0.35, sun: { x: 0.34, y: 0.6 }, skyline: 0.3,
};
const SUNSET: Look = {
  from: 3, light: [196, 131, 104], torch: 0.34, shadow: 19,
  sky: ['#2e2a46', '#46324f', '#673f53', '#8f4d4d', '#b35f44', '#cc7540', '#de8a44', '#e89c4c', '#eeab58'],
  ruins: ['#74434a', '#563742', '#382a36'], haze: [172, 104, 80], mist: 0.45, sun: { x: 0.34, y: 0.86 }, skyline: 0.5,
};
const DUSK: Look = {
  from: 5, light: [156, 109, 112], torch: 0.48, shadow: 9,
  sky: ['#1d1f33', '#282539', '#392b44', '#4e3347', '#663b44', '#81453f', '#984f3a', '#a6583a', '#ae603e'],
  ruins: ['#5a3942', '#42303c', '#2a2430'], haze: [118, 80, 80], mist: 0.6, skyline: 0.75,
};
const CITY: Look = {
  from: 7, name: 'Die Stadt', light: [102, 104, 134], torch: 0.62, shadow: 0,
  sky: ['#161b2e', '#1c243a', '#243048', '#2e3b55', '#394761', '#45546c', '#536176', '#626b7c', '#716f7c'],
  ruins: ['#47526a', '#364058', '#222b3f'], haze: [98, 108, 130], mist: 0.9,
};

export const LOOKS: Look[] = [
  AFTERNOON,
  between(2, AFTERNOON, SUNSET),
  SUNSET,
  between(4, SUNSET, DUSK),
  DUSK,
  between(6, DUSK, CITY, 0.55),
  // Die Stadt: Es wird Nacht.
  CITY,
  {
    from: 8, light: [86, 101, 110], torch: 0.72, shadow: 0,
    sky: ['#161c20', '#1b2327', '#222b2f', '#2b3639', '#364346', '#435254', '#526163', '#617071', '#6d7b7b'],
    ruins: ['#4b5a5c', '#3a474a', '#262f33'], haze: [104, 120, 121], mist: 1,
  },
  {
    from: 9, light: [64, 80, 98], torch: 0.8, shadow: 0,
    sky: ['#0f141b', '#131a21', '#172029', '#1c2832', '#23313b', '#2b3b46', '#344752', '#3e525d', '#485c66'],
    ruins: ['#33434d', '#26343d', '#18222a'], haze: [76, 92, 104], mist: 0.95,
  },
  {
    from: 10, name: 'Tiefe Nacht', light: [47, 61, 84], torch: 0.86, shadow: 0,
    sky: ['#06090f', '#080c14', '#0b111b', '#0f1723', '#141e2d', '#192637', '#1f2f42', '#26384d', '#2d4157'],
    ruins: ['#1f2d3e', '#162230', '#0d151f'], haze: [50, 65, 84], mist: 0.9, moon: true,
  },
  // Ab hier brennt die Stadt. Der Rauch verdeckt den Mond.
  {
    from: 13, name: 'Die Stadt brennt', light: [120, 60, 58], torch: 0.5, shadow: 0, fire: 0.35,
    sky: ['#1a0608', '#29090b', '#3d0d0e', '#541110', '#6d1912', '#872414', '#a33316', '#bd4819', '#d6632a'],
    ruins: ['#4a1a18', '#331213', '#1c0a0d'], haze: [84, 38, 34], mist: 0.8,
  },
  {
    from: 14, light: [132, 66, 58], torch: 0.46, shadow: 0, fire: 0.65,
    sky: ['#1f0708', '#300a0b', '#470e0e', '#61140f', '#7d1e12', '#9b2c14', '#b83f17', '#d2581d', '#e87a34'],
    ruins: ['#561e19', '#3b1514', '#200b0d'], haze: [96, 42, 34], mist: 0.8,
  },
  {
    from: 16, light: [144, 72, 60], torch: 0.42, shadow: 0, fire: 0.95,
    sky: ['#260808', '#3a0c0b', '#54110e', '#711910', '#8f2512', '#ae3615', '#cb4d19', '#e36c25', '#f59545'],
    ruins: ['#62231b', '#431815', '#250d0d'], haze: [108, 48, 36], mist: 0.8,
  },
];
