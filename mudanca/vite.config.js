import { defineConfig } from 'vite';

// O build vai para public/mudanca do site Next, servido em /mudanca.
export default defineConfig({
  base: '/mudanca/',
  build: {
    target: 'es2022',
    outDir: '../public/mudanca',
    emptyOutDir: true,
    chunkSizeWarningLimit: 4000,
  },
});
