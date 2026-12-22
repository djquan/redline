import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

const FONTS = ['alegreya', 'alegreya-sc', 'overpass'].map((f) => `node_modules/@fontsource/${f}/LICENSE`);
const LICENSES = ['NOTICE.md', 'docs/KAYKIT-LICENSE.txt', ...FONTS, 'node_modules/three/LICENSE'];
/** Ships every notice with the game, because the licenses require it. */
const licenses = { name: 'licenses', apply: 'build' as const, generateBundle(this: { emitFile: (f: { type: 'asset'; fileName: string; source: string }) => void }) { this.emitFile({ type: 'asset', fileName: 'licenses.txt', source: LICENSES.map((f) => readFileSync(f, 'utf8').trim()).join(`\n\n${'='.repeat(72)}\n\n`) }); } };

export default defineConfig({
  plugins: [licenses],
  server: { port: 5180, strictPort: true },
  preview: { port: 5181, strictPort: true, allowedHosts: ['.ts.net'] },
  build: { chunkSizeWarningLimit: 1200 },
  test: { include: ['tests/rules/**/*.test.ts'] },
});
