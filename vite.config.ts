import { defineConfig } from 'vite';

// MCT is intentionally a static, multi-script PWA. Vite is used for local
// development/preview only; production builds preserve the classic-script
// runtime and service-worker asset paths through scripts/build-static.mjs.
export default defineConfig({
  root: '.',
  publicDir: false,
  server: {
    port: 4173,
    host: true,
    open: false,
  },
  preview: {
    port: 4173,
    host: true,
  },
  esbuild: {
    target: 'es2022',
  },
});
