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
  skyline?: number; // noch vor der Stadt: So groß steht sie in der Ferne
}

export const FADE = 3; // Sekunden für den Übergang

export const LOOKS: Look[] = [
  {
    from: 1, name: 'Draußen vor der Stadt', light: [220, 160, 118], torch: 0.22, shadow: 13,
    sky: ['#3a3350', '#5a3f58', '#82505a', '#ad6654', '#d27f4c', '#eb9c4c', '#f7b955', '#fbd06a', '#ffe08a'],
    ruins: ['#8a4f4a', '#6b3f42', '#46303a'], haze: [206, 142, 92], mist: 0.35, sun: { x: 0.34, y: 0.6 }, skyline: 0.3,
  },
  {
    from: 2, light: [196, 131, 104], torch: 0.34, shadow: 19,
    sky: ['#2e2a46', '#46324f', '#673f53', '#8f4d4d', '#b35f44', '#cc7540', '#de8a44', '#e89c4c', '#eeab58'],
    ruins: ['#74434a', '#563742', '#382a36'], haze: [172, 104, 80], mist: 0.45, sun: { x: 0.34, y: 0.86 }, skyline: 0.5,
  },
  {
    from: 3, light: [156, 109, 112], torch: 0.48, shadow: 9,
    sky: ['#1d1f33', '#282539', '#392b44', '#4e3347', '#663b44', '#81453f', '#984f3a', '#a6583a', '#ae603e'],
    ruins: ['#5a3942', '#42303c', '#2a2430'], haze: [118, 80, 80], mist: 0.6, skyline: 0.75,
  },
  {
    from: 4, name: 'Die Stadt', light: [102, 104, 134], torch: 0.62, shadow: 0,
    sky: ['#161b2e', '#1c243a', '#243048', '#2e3b55', '#394761', '#45546c', '#536176', '#626b7c', '#716f7c'],
    ruins: ['#47526a', '#364058', '#222b3f'], haze: [98, 108, 130], mist: 0.9,
  },
  {
    from: 5, light: [86, 101, 110], torch: 0.72, shadow: 0,
    sky: ['#161c20', '#1b2327', '#222b2f', '#2b3639', '#364346', '#435254', '#526163', '#617071', '#6d7b7b'],
    ruins: ['#4b5a5c', '#3a474a', '#262f33'], haze: [104, 120, 121], mist: 1,
  },
  {
    from: 6, light: [64, 80, 98], torch: 0.8, shadow: 0,
    sky: ['#0f141b', '#131a21', '#172029', '#1c2832', '#23313b', '#2b3b46', '#344752', '#3e525d', '#485c66'],
    ruins: ['#33434d', '#26343d', '#18222a'], haze: [76, 92, 104], mist: 0.95,
  },
  {
    from: 7, name: 'Tiefe Nacht', light: [47, 61, 84], torch: 0.86, shadow: 0,
    sky: ['#06090f', '#080c14', '#0b111b', '#0f1723', '#141e2d', '#192637', '#1f2f42', '#26384d', '#2d4157'],
    ruins: ['#1f2d3e', '#162230', '#0d151f'], haze: [50, 65, 84], mist: 0.9, moon: true,
  },
];
