import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { relay } from './server/relay.ts';

const FONTS = ['alegreya', 'alegreya-sc', 'overpass'].map((f) => `node_modules/@fontsource/${f}/LICENSE`);
const LICENSES = ['NOTICE.md', 'docs/KAYKIT-LICENSE.txt', ...FONTS, 'node_modules/three/LICENSE'];
/** Ships every notice with the game, because the licenses require it. */
const licenses = { name: 'licenses', apply: 'build' as const, generateBundle(this: { emitFile: (f: { type: 'asset'; fileName: string; source: string }) => void }) { this.emitFile({ type: 'asset', fileName: 'licenses.txt', source: LICENSES.map((f) => readFileSync(f, 'utf8').trim()).join(`\n\n${'='.repeat(72)}\n\n`) }); } };

/** Friends play together through the same relay while developing as on the server. */
type Middlewares = { middlewares: { use(f: ReturnType<typeof relay>): unknown } };
const tables = { name: 'tables', configureServer: (s: Middlewares) => void s.middlewares.use(relay()), configurePreviewServer: (s: Middlewares) => void s.middlewares.use(relay()) };

export default defineConfig({
  plugins: [licenses, tables],
  define: { __BUILD__: JSON.stringify(Date.now().toString(36)) },
  server: { port: 5180, strictPort: true },
  preview: { port: 5181, strictPort: true, allowedHosts: ['.ts.net'] },
  // Keep the renderer cacheable across releases that change only the game.
  build: {
    chunkSizeWarningLimit: 1200,
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }] } } },
  },
  // Only stops a test that hangs. The box that builds the game needs six minutes for the slowest one.
  test: { include: ['tests/rules/**/*.test.ts'], testTimeout: 900_000 },
});
