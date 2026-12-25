import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: { target: 'esnext' },
  server: { port: 1430, strictPort: true },
})
