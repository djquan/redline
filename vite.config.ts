import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { relay } from './server/relay.ts';

const FONTS = ['alegreya', 'alegreya-sc', 'overpass'].map((f) => `node_modules/@fontsource/${f}/LICENSE`);
const LICENSES = ['LICENSE', 'NOTICE.md', 'docs/KAYKIT-LICENSE.txt', ...FONTS, 'node_modules/three/LICENSE'];
// Static hosts can serve .txt without a charset. A UTF-8 BOM preserves the authors’ names.
const licenseText = () => '\uFEFF' + LICENSES.map((f) => readFileSync(f, 'utf8').trim()).join(`\n\n${'='.repeat(72)}\n\n`);
const licenses: Plugin = {
  name: 'licenses',
  configureServer(server) {
    server.middlewares.use('/licenses.txt', (_req, res) => {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(licenseText());
    });
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'licenses.txt', source: licenseText() });
  },
};

/** Friends play together through the same relay while developing as on the server. */
type Middlewares = { middlewares: { use(f: ReturnType<typeof relay>): unknown } };
const tables = { name: 'tables', configureServer: (s: Middlewares) => void s.middlewares.use(relay()), configurePreviewServer: (s: Middlewares) => void s.middlewares.use(relay()) };

export default defineConfig({
  plugins: [licenses, tables],
  define: { __BUILD__: JSON.stringify(Date.now().toString(36)) },
  server: {
    port: 5180, strictPort: true,
    // Raw asset packs, playtest captures and Wrangler history can exhaust inotify.
    watch: { ignored: ['**/.assets-src/**', '**/.release/**', '**/.wrangler/**', '**/dist-cloud/**'] },
  },
  preview: { port: 5181, strictPort: true },
  // Each release changes the entry point's build ID. Keep the much larger scene
  // and story files reusable when their content and dependencies are unchanged.
  build: {
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            { name: 'rules', test: /[\\/]src[\\/]rules[\\/]/ },
            { name: 'maps', test: /[\\/]src[\\/]world[\\/]/ },
            // Cache the rig, wardrobe and shared model builders independently
            // of changes to individual locations and performances.
            { name: 'actors', test: /[\\/]src[\\/]render[\\/]actor\.ts$/ },
            { name: 'scenes', test: /[\\/]src[\\/]render[\\/]/ },
            { name: 'story', test: /[\\/]src[\\/]story[\\/]/ },
          ],
        },
      },
    },
  },
  // Allow slow builders to finish the longest simulations.
  test: { include: ['tests/rules/**/*.test.ts'], testTimeout: 900_000 },
});
