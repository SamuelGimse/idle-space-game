import {
  readFileSync,
} from 'node:fs';

import {
  mergeConfig,
} from 'vite';

import {
  default as base,
} from './vite.config.ts';
export default mergeConfig(base, {
  plugins: [
    {
      name: 'three-license',
      transformIndexHtml(html: string) {
        const license = readFileSync(
          new URL('./node_modules/three/LICENSE', import.meta.url),
          'utf8',
        );
        return html.replace(
          '</body>',
          '<!--\n' + license.replaceAll('--', '==') + '\n-->\n</body>',
        );
      },
    },
  ],
  build: { outDir: 'dist/v2', rollupOptions: { input: 'v2.html' } },
});
