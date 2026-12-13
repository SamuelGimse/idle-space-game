import {
  readFileSync,
} from 'node:fs';

import {
  default as vue,
} from '@vitejs/plugin-vue';
import {
  defineConfig,
} from 'vite';
import {
  viteSingleFile,
} from 'vite-plugin-singlefile';

const licenses = ['vue', '@fontsource-variable/fira-code'].map((name) =>
  readFileSync(new URL('./node_modules/' + name + '/LICENSE', import.meta.url), 'utf8'));

export default defineConfig({
  plugins: [
    vue(),
    viteSingleFile(),
    {
      name: 'bundled-license-notices',
      apply: 'build',
      transformIndexHtml(html) {
        const notices = licenses.join('\n\n').replaceAll('--', '==');
        return html.replace('</body>', '<!--\n' + notices + '\n-->\n</body>');
      },
    },
  ],
});
