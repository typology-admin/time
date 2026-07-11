import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    // Vite 8 defaults to lightningcss, which drops unprefixed `backdrop-filter` when
    // `-webkit-backdrop-filter` is also set — frosted sidebar/modals look opaque on prod.
    cssMinify: 'esbuild',
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
