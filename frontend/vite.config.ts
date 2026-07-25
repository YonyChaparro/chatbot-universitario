import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

// Frontend_Estatico: build multi-entrada.
// - index.html            -> App Pública  (Chat_Publico, sin autenticación)
// - admin/index.html      -> App Administrativa (Panel_Administrativo, /admin/*)
//
// Requirement 1.4 / design.md "Architecture": el bundle de la App Pública
// NO debe importar ni referenciar ningún módulo de src/admin/**.
export default defineConfig({
  root: __dirname,
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin/index.html'),
      },
    },
  },
  resolve: {
    alias: {
      '@shared': resolve(__dirname, 'src/shared'),
      '@public': resolve(__dirname, 'src/public'),
      '@admin': resolve(__dirname, 'src/admin'),
    },
  },
  test: {
    environment: 'jsdom',
    // jsdom deshabilita localStorage/sessionStorage cuando el origen es
    // opaco (por defecto "about:blank"). Se fija un origen http concreto
    // para que las pruebas de la Tarea 6.11 (Property 10: ningún secreto
    // persiste en localStorage/sessionStorage/cookies) puedan usar esas
    // APIs reales de jsdom en lugar de mocks.
    environmentOptions: {
      jsdom: {
        url: 'http://localhost/',
        storageQuota: 10_000_000,
      },
    },
    include: ['src/**/*.test.ts'],
    globals: false,
  },
});
