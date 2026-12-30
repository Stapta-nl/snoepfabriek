import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import pkg from './package.json' with { type: 'json' };

const commit = process.env.GITHUB_SHA?.slice(0, 7) ?? 'dev';

// One self-contained dist/index.html: it can be opened by double-clicking, no server needed.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  define: { __APP_VERSION__: JSON.stringify(`${pkg.version} (${commit})`) },
});
