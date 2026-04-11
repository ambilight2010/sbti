import { defineConfig } from 'vite'
import { createHtmlPlugin } from 'vite-plugin-html'
// import viteCompression from 'vite-plugin-compression'

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
  },
  plugins: [
    createHtmlPlugin({
      minify: true
    }),
    // viteCompression({ algorithm: 'gzip' }),
    // viteCompression({ algorithm: 'brotliCompress' }),
  ],
})
