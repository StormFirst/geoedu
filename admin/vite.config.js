import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Shares the .env file and the course content with the main site.
  envDir: '..',
  resolve: {
    alias: { '@data': fileURLToPath(new URL('../src/data', import.meta.url)) },
  },
  server: { port: 5174, fs: { allow: ['..'] } },
})
