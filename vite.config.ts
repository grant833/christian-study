import { defineConfig } from 'vite';

// No UI framework yet (per project brief). Views are hand-split into lazy chunks
// via dynamic import() in src/main.ts so each view loads only when first used.
export default defineConfig({
  root: '.',
  publicDir: 'public',
  build: {
    target: 'es2022',
    sourcemap: true,
    chunkSizeWarningLimit: 700,
  },
});
