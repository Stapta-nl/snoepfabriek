import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One self-contained dist/index.html: it can be opened by double-clicking, no server needed.
export default defineConfig({ base: './', plugins: [viteSingleFile()] });
