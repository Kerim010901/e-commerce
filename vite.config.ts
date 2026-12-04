import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath, URL } from 'node:url';

// The production build is a single self-contained index.html (JS + CSS + fonts inlined),
// with product photography served from ./images. Combined with hash routing this lets the
// built site run from any static host *and* straight from disk (file://) without a server.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), viteSingleFile({ removeViteModuleLoader: true })],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 5173, open: false },
  build: { chunkSizeWarningLimit: 4000, reportCompressedSize: false },
});
