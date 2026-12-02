import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: 'esbuild',
    cssCodeSplit: true,
    sourcemap: true,
    rollupOptions: {
      input: {
        main: 'index.html',
      },
      output: {
        entryFileNames: 'js/[name]-[hash].js',
        chunkFileNames: 'js/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name.split('.');
          const ext = info[info.length - 1];
          if (/\.(png|jpe?g|svg|gif|webp|woff2?|ttf|eot)$/.test(assetInfo.name)) {
            return `assets/[name]-[hash].${ext}`;
          }
          if (/\.css$/.test(assetInfo.name)) {
            return `css/[name]-[hash].${ext}`;
          }
          return `assets/[name]-[hash].${ext}`;
        },
        manualChunks: {
          'vendor-calendar': ['js/modules/calendar.js'],
          'vendor-store': ['js/modules/store.js'],
          'vendor-ui': ['js/modules/ui.js'],
        },
      },
    },
    target: 'es2022',
  },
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
  optimizeDeps: {
    include: [],
  },
  css: {
    devSourcemap: true,
  },
});
