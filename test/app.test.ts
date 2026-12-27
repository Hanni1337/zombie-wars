// Handys lehnen die Installation still ab, wenn ein Icon fehlt oder eine falsche Größe hat.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const folder = new URL('../public/', import.meta.url);
const manifest: { icons: { src: string; sizes: string; purpose: string }[] } =
  JSON.parse(readFileSync(new URL('manifest.webmanifest', folder), 'utf8'));

test('Jedes App-Icon ist da und so groß wie angegeben', () => {
  for (const icon of manifest.icons) {
    const png = readFileSync(new URL(icon.src, folder));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes, icon.src);
  }
});

test('192 und 512 Pixel gibt es normal und zum Zuschneiden', () => {
  for (const purpose of ['any', 'maskable'])
    assert.deepEqual(manifest.icons.filter(i => i.purpose === purpose).map(i => i.sizes), ['192x192', '512x512'], purpose);
});
