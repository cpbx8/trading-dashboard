import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/trading-dashboard/',
  server: {
    port: 5188,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
