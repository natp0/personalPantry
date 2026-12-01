import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:8001',
      '/media': 'http://127.0.0.1:8001',
      '/admin': {
        target: 'http://127.0.0.1:8001',
        changeOrigin: false,
      },
      '/static': {
        target: 'http://127.0.0.1:8001',
        changeOrigin: false,
      },
    },
  },
})
