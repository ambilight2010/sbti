import { rmSync, mkdirSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const apps = ['sbti', 'pbti']

rmSync('dist', { recursive: true, force: true })

for (const app of apps) {
  const result = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', app], {
    stdio: 'inherit',
    env: { ...process.env, SBTI_APP: app },
  })

  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

mkdirSync('dist', { recursive: true })
writeFileSync('dist/index.html', `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SBTI / PBTI</title>
  <meta http-equiv="refresh" content="0; url=./sbti/" />
</head>
<body>
  <p><a href="./sbti/">SBTI</a> · <a href="./pbti/">PBTI</a></p>
</body>
</html>
`)
