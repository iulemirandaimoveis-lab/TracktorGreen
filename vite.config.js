import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      // duas entradas independentes: site institucional (/) e demo da plataforma (/plataforma/)
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        plataforma: resolve(import.meta.dirname, 'plataforma/index.html'),
      },
    },
  },
})
