// Baut die Vorschau als eine einzige Datei: npm run vorschau. Grundlage ist dieselbe index.html wie im Hauptspiel.
import { defineConfig } from 'vite';

/** @param {string} html @param {string | RegExp} from @param {string} to */
const swap = (html, from, to) => {
  const next = html.replace(from, to);
  if (next === html)
    throw new Error('Nicht gefunden: ' + from);
  return next;
};
const page = {
  name: 'vorschau-page',
  transformIndexHtml: { order: /** @type {const} */ ('pre'), handler: (/** @type {string} */ html) => {
    html = swap(html, '/src/main.ts', '/vorschau/main.ts');
    html = swap(html, '<title>Nebelstadt</title>', '<title>Nebelstadt: Vorschau</title>');
    html = swap(html, /<meta name="claude:search" content="[^"]*">/, '<meta name="claude:search" content="Vorschau von Nebelstadt, einem düsteren Pixel-Art-Zombie-Shooter fürs Handy. Durch Ödnis, Stadt und brennende Stadt, mit Kreuzungen, Kurven und Brücken. Bei der Flucht schlägt man sich mit dem Buschmesser durch eine Dornenhecke, während von hinten eine Horde kommt. Im Unterschlupf baut man sich mit sechs Währungen dauerhaft aus. Man kann gleich an einer späteren Welle beginnen. Lane-Shooter, Roguelite.">');
    html = swap(html, '<h1>Nebelstadt</h1>', '<h1>Nebelstadt</h1>\n  <p class="v-note">Vorschau mit 80 Münzen je Sorte. Gleich beginnen bei:</p>\n  <div class="v-jump">' + [[5, 'Kreuzung'], [7, 'Stadt'], [8, 'Flucht'], [13, 'Feuer']].map(([w, t]) => `<button data-welle="${w}">Welle ${w}<small>${t}</small></button>`).join('') + '</div>');
    html = swap(html, '</style>', '[data-board],#install{display:none!important}\n.v-note{font-size:22px;color:#ffb45c;margin-top:10px}\n.v-jump{display:flex;gap:6px;justify-content:center;margin:8px 10px 0}\n.v-jump button{flex:1;min-width:0;padding:8px 2px;font-size:20px;line-height:1.05}\n.v-jump small{display:block;font-size:17px;opacity:.8}\n</style>');
    return html.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n/g, '').replace(/<meta name="(mobile-web-app-capable|apple-mobile[^"]*)"[^>]*>\n/g, '');
  } },
};
const single = {
  name: 'single', enforce: /** @type {const} */ ('post'),
  /** @param {unknown} _ @param {Record<string, any>} bundle */
  generateBundle(_, bundle) {
    const html = bundle['index.html'];
    for (const [name, file] of Object.entries(bundle)) {
      if (name.endsWith('.js'))
        html.source = html.source.replace(/<script type="module"[^>]*src="[^"]*"><\/script>/, '').replace('</body>', () => `<script type="module">\n${file.code.replaceAll('</script', '<\\/script')}\n</script>\n</body>`);
      else if (name.endsWith('.css'))
        html.source = html.source.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${file.source}</style>`);
      else
        continue;
      delete bundle[name];
    }
  },
};
export default defineConfig({
  base: './',
  publicDir: false,
  build: { outDir: 'dist-vorschau', minify: false, assetsInlineLimit: 1e8, rolldownOptions: { output: { codeSplitting: false } } },
  plugins: [page, single],
});
