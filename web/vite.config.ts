import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  server: {
    host: true, // Permite que Vite escuche en toda tu red local
    allowedHosts: true, // Autoriza cualquier dominio local (incluyendo bio-sansebastian.local)
  },
});