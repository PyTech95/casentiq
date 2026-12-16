import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Two pages: the shop (index.html) and the admin panel (admin.html, served at /admin)
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  assetsInclude: ['**/*.glb'],
  server: { proxy: { '/api': 'http://127.0.0.1:4310', '/uploads': 'http://127.0.0.1:4310' } },
  build: {
    target: 'es2022',
    assetsInlineLimit: 2048,
    chunkSizeWarningLimit: 1300,
    rollupOptions: {
      input: process.env.VITE_BASE ? 'index.html' : { main: 'index.html', admin: 'admin.html' },
      output: { manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : undefined) },
    },
  },
});
