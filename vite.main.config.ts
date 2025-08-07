import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      external: ['electron', 'screenshot-desktop'],
      input: {
        main: resolve(__dirname, 'src/main/index.ts'),
      },
    },
    outDir: '.vite/build',
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
});
