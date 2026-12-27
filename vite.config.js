import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';

// Trägt nach dem Bauen in sw.js ein, welche Dateien das Spiel ohne Netz braucht.
// Die Version entsteht aus deren Inhalt: Ändert sich etwas, legt das Handy einen neuen Vorrat an.
const offline = () => ({
  name: 'offline',
  /** @param {{ dir?: string }} options */
  writeBundle({ dir = 'dist' }) {
    const files = readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter(f => f.isFile() && f.name !== 'sw.js')
      .map(f => join(f.parentPath, f.name).slice(join(dir).length + 1).replaceAll('\\', '/'))
      .sort();
    const hash = createHash('sha256');
    for (const f of files)
      hash.update(f).update(readFileSync(join(dir, f)));
    const target = join(dir, 'sw.js'), code = readFileSync(target, 'utf8');
    if (!code.includes('__FILES__') || !code.includes('__VERSION__'))
      throw new Error('sw.js hat keine Platzhalter mehr');
    // Die Startseite ist unter './' erreichbar, nicht unter ihrem Dateinamen.
    const urls = files.map(f => f === 'index.html' ? './' : './' + f);
    writeFileSync(target, code
      .replaceAll('__FILES__', () => JSON.stringify(urls))
      .replaceAll('__VERSION__', () => JSON.stringify(hash.digest('hex').slice(0, 10))));
  },
});

export default defineConfig({
  // Relative Pfade, damit der Build auch unter /zombie-wars/ auf GitHub Pages läuft.
  base: './',
  // Beim Entwickeln läuft die Bestenliste daneben: npm run server
  server: { proxy: { '/api': 'http://localhost:8787' } },
  build: {
    rolldownOptions: {
      input: { index: 'index.html', sw: 'src/sw.ts' },
      // sw.js braucht einen festen Namen, sonst findet der Browser keine Updates.
      output: { entryFileNames: chunk => chunk.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js' },
    },
  },
  plugins: [offline()],
});
