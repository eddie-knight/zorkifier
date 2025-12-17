import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // Provide a Node-like global for legacy libraries such as JSZM
    global: 'window',
  },
  resolve: {
    alias: {
      buffer: 'buffer',
      events: 'events',
    },
  },
  optimizeDeps: {
    include: ['buffer', 'events'],
  },
})
