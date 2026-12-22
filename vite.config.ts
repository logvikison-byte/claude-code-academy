import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig({
  base: './', // relative paths, so the built app can be hosted from any folder
  plugins: [react(), tailwind()],
  build: { chunkSizeWarningLimit: 1200 },
  test: { environment: 'jsdom', include: ['tests/**/*.test.ts'] },
})
