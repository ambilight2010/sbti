import { defineConfig } from 'vite'
import { createHtmlPlugin } from 'vite-plugin-html'

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
  },
  plugins: [
    createHtmlPlugin({
      minify: true
    })
  ],
})
