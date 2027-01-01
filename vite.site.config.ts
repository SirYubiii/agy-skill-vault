import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.resolve(__dirname, 'website'),
  base: './',
  publicDir: path.resolve(__dirname, 'website/public'),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@site': path.resolve(__dirname, 'website/src'),
    },
  },
  server: {
    port: 5174,
    strictPort: true,
  },
  build: {
    outDir: path.resolve(__dirname, 'dist-site'),
    emptyOutDir: true,
    sourcemap: false,
  },
});
