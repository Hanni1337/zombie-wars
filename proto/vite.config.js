// Baut den Prototyp als eine einzige Datei: npm run proto. Grundlage ist dieselbe index.html wie im Hauptspiel.
import { defineConfig } from 'vite';

/** @param {string} html @param {string | RegExp} from @param {string} to */
const swap = (html, from, to) => {
  const next = html.replace(from, to);
  if (next === html)
    throw new Error('Nicht gefunden: ' + from);
  return next;
};
const page = {
  name: 'proto-page',
  transformIndexHtml: { order: /** @type {const} */ ('pre'), handler: (/** @type {string} */ html) => {
    html = swap(html, '/src/main.ts', '/proto/main.ts');
    html = swap(html, '<title>Nebelstadt</title>', '<title>Nebelstadt: Straßen-Prototyp</title>');
    html = swap(html, /<meta name="claude:search" content="[^"]*">/, '<meta name="claude:search" content="Spielbarer Prototyp zu Nebelstadt, einem düsteren Pixel-Art-Zombie-Shooter fürs Handy. Bei der Flucht gräbt man sich mit einem Finger durch eine Mauer aus weichen hellen und harten dunklen Steinen, während von hinten eine Horde kommt. Dazwischen eine zufällig zusammengesetzte Straße mit Autowracks, Kisten und Fässern zum Wegschießen. Lane-Shooter, Roguelite, zerstörbare Umgebung.">');
    html = swap(html, '<h1>Nebelstadt</h1>', '<h1>Nebelstadt</h1>\n  <p style="font-size:26px;color:#ffb45c;margin-top:8px">Prototyp: Straße und Flucht</p>');
    // Was es im Prototyp nicht gibt
    html = swap(html, '</style>', '[data-board],[data-base],#install{display:none!important}\n</style>');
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
  build: { outDir: 'dist-proto', minify: false, assetsInlineLimit: 1e8, rolldownOptions: { output: { codeSplitting: false } } },
  plugins: [page, single],
});
