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
        manualChunks(id) {
          if (id.includes('/js/modules/calendar.js')) return 'vendor-calendar';
          if (id.includes('/js/modules/store.js')) return 'vendor-store';
          if (id.includes('/js/modules/ui.js')) return 'vendor-ui';
          if (id.includes('/js/modules/schedule.js')) return 'vendor-schedule';
          return undefined;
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
  dev: {
    sourcemap: { css: true },
  },
});
