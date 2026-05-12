import { defineConfig } from 'vite'
import { createHtmlPlugin } from 'vite-plugin-html'
import { fileURLToPath } from 'node:url'
// import viteCompression from 'vite-plugin-compression'

const apps = {
  sbti: {
    title: 'SBTI 人格测试',
    description: 'MBTI已经过时，SBTI来了。一个开源的娱乐性人格测试。',
    faviconEmoji: '🧩',
  },
  pbti: {
    title: 'PBTI 宠物人格测试',
    description: 'MBTI过时了，PBTI来了！测测你家猫狗到底是啥人格，一个不正经的宠物行为类型测试。',
    faviconEmoji: '🐾',
  },
}

export default defineConfig(({ command, mode }) => {
  const appId = process.env.SBTI_APP || (apps[mode] ? mode : 'sbti')
  const appMeta = apps[appId] || apps.sbti
  const appAlias = command === 'serve' && !process.env.SBTI_APP
    ? './src/apps/dev-router.js'
    : `./src/apps/${appId}.js`

  return {
  base: './',
  resolve: {
    alias: {
      '@app': fileURLToPath(new URL(appAlias, import.meta.url)),
    },
  },
  build: {
    outDir: `dist/${appId}`,
  },
  plugins: [
    createHtmlPlugin({
      minify: true,
      inject: {
        data: appMeta,
      },
    }),
    // viteCompression({ algorithm: 'gzip' }),
    // viteCompression({ algorithm: 'brotliCompress' }),
  ],
  }
})
