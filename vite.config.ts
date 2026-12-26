import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Rutas relativas: así funciona igual en la raíz de un dominio y en una carpeta (GitHub Pages).
  base: './',
  plugins: [react()],
  server: { port: 5173, open: false },
  worker: { format: 'es' },
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 120_000,
  },
});
