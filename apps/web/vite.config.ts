import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Un solo .env en la raíz del monorepo, compartido por todas las apps.
  envDir: '../..',
  server: {
    port: 5175,
  },
});
