/**
 * 生成分享图片 — 纯 Canvas 绘制，无外部依赖
 */

const LEVEL_NUM = { L: 1, M: 2, H: 3 }
const LEVEL_LABEL = { L: '低', M: '中', H: '高' }

/**
 * 生成分享卡片并下载
 */
export async function generateShareImage(primary, userLevels, dimOrder, dimDefs, mode) {
  const dpr = 2
  const W = 720
  const H = 1280
  const canvas = document.createElement('canvas')
  canvas.width = W * dpr
  canvas.height = H * dpr
  const ctx = canvas.getContext('2d')
  ctx.scale(dpr, dpr)

  // 背景
  ctx.fillStyle = '#f0f4f1'
  ctx.fillRect(0, 0, W, H)

  // 卡片白底
  const cardX = 32, cardY = 32, cardW = W - 64, cardH = H - 64
  roundRect(ctx, cardX, cardY, cardW, cardH, 20)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.shadowColor = 'transparent'

  const contentX = cardX + 40
  const contentW = cardW - 80
  let y = cardY + 32

  // Kicker
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.font = '400 22px system-ui, "PingFang SC", "Hiragino Sans GB", sans-serif'
  ctx.fillStyle = '#6b7b6e'
  // const kickerText = mode === 'drunk' ? '隐藏人格已激活' : mode === 'fallback' ? '系统强制兜底' : '你的主类型'
  // ctx.fillText(kickerText, W / 2, y)
  // y += 40

  const image = await loadImage(primary.image)
  if (image) {
    const imageSize = 168
    const imageX = W / 2 - imageSize / 2
    const imageY = y

    ctx.save()
    roundRect(ctx, imageX - 7, imageY - 7, imageSize + 14, imageSize + 14, 24)
    ctx.fillStyle = 'rgba(232, 240, 234, 0.95)'
    ctx.fill()
    ctx.restore()

    drawRoundedImage(ctx, image, imageX, y, imageSize, imageSize, 22)

    ctx.save()
    ctx.strokeStyle = 'rgba(76, 103, 82, 0.15)'
    ctx.lineWidth = 2
    roundRect(ctx, imageX, y, imageSize, imageSize, 22)
    ctx.stroke()
    ctx.restore()

    y += imageSize + 14
  } else {
    y += 14
  }

  // 类型代码
  const codeY = y + 72
  ctx.font = '900 72px system-ui, "PingFang SC", "Hiragino Sans GB", sans-serif'
  ctx.fillStyle = '#4c6752'
  ctx.fillText(primary.code, W / 2, codeY)
  y = codeY + 8

  // 中文名
  const nameY = y + 32
  ctx.font = '600 32px system-ui, "PingFang SC", "Hiragino Sans GB", sans-serif'
  ctx.fillStyle = '#2c3e2d'
  ctx.fillText(primary.cn, W / 2, nameY)
  y = nameY + 32

  // 匹配度徽章
  const badgeText = `匹配度 ${primary.similarity}%` + (primary.exact != null ? ` · 精准命中 ${primary.exact}/15 维` : '')
  ctx.font = '500 20px system-ui, "PingFang SC", "Hiragino Sans GB", sans-serif'
  const badgeW = ctx.measureText(badgeText).width + 40
  roundRect(ctx, (W - badgeW) / 2, y - 16, badgeW, 36, 18)
  ctx.fillStyle = '#e8f0ea'
  ctx.fill()
  ctx.fillStyle = '#4c6752'
  ctx.fillText(badgeText, W / 2, y + 6)
  y += 44

  // Intro
  ctx.font = 'italic 600 22px system-ui, "PingFang SC", "Hiragino Sans GB", sans-serif'
  ctx.fillStyle = '#2c3e2d'
  const introLines = wrapText(ctx, primary.intro || '', contentW).slice(0, 2)
  for (const line of introLines) {
    ctx.fillText(line, W / 2, y)
    y += 30
  }
  y += 12

  // 雷达图
  ctx.textAlign = 'center'
  const radarCx = W / 2
  const radarCy = y + 150
  const radarR = 130
  drawShareRadar(ctx, radarCx, radarCy, radarR, userLevels, dimOrder, dimDefs)
  y = radarCy + radarR + 50

  // 维度条形图
  y += 10
  ctx.textAlign = 'left'
  const barX = cardX + 48
  const barMaxW = cardW - 96
  const dimNameW = 110

  for (const dim of dimOrder) {
    const level = userLevels[dim] || 'M'
    const val = LEVEL_NUM[level]
    const def = dimDefs[dim]
    if (!def) continue

    const name = (def.name || dim).replace(/^[A-Za-z0-9]+\s*/, '')

    // 维度名
    ctx.font = '600 16px system-ui, "PingFang SC", "Hiragino Sans GB", sans-serif'
    ctx.fillStyle = '#2c3e2d'
    ctx.fillText(name, barX, y)

    // 进度条背景
    const progX = barX + dimNameW
    const progW = barMaxW - dimNameW - 50
    const progH = 12
    roundRect(ctx, progX, y - 10, progW, progH, 6)
    ctx.fillStyle = '#e8f0ea'
    ctx.fill()

    // 进度条填充
    const fillW = (val / 3) * progW
    roundRect(ctx, progX, y - 10, fillW, progH, 6)
    ctx.fillStyle = val === 3 ? '#2d7a4a' : val === 2 ? '#4c6752' : '#b8860b'
    ctx.fill()

    // 等级标签
    ctx.textAlign = 'right'
    ctx.font = '600 14px system-ui, "PingFang SC", "Hiragino Sans GB", sans-serif'
    ctx.fillStyle = val === 3 ? '#2d7a4a' : val === 2 ? '#4c6752' : '#b8860b'
    ctx.fillText(LEVEL_LABEL[level], barX + barMaxW, y)
    ctx.textAlign = 'left'

    y += 26
  }

  // 底部水印
  ctx.textAlign = 'center'
  ctx.font = '400 14px system-ui, "PingFang SC", "Hiragino Sans GB", sans-serif'
  ctx.fillStyle = '#aab8ac'
  ctx.fillText('SBTI 人格测试 · 仅供娱乐', W / 2, H - cardY - 16)

  // 下载
  const link = document.createElement('a')
  link.download = `SBTI-${primary.code}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}

/**
 * 在分享图上绘制雷达图
 */
function drawShareRadar(ctx, cx, cy, maxR, userLevels, dimOrder, dimDefs) {
  const n = dimOrder.length
  const step = (Math.PI * 2) / n
  const start = -Math.PI / 2

  // 背景圆环
  for (let lv = 3; lv >= 1; lv--) {
    const r = (lv / 3) * maxR
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fillStyle = lv === 3 ? 'rgba(76,103,82,0.06)' : lv === 2 ? 'rgba(76,103,82,0.04)' : 'rgba(76,103,82,0.02)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(76,103,82,0.12)'
    ctx.lineWidth = 0.5
    ctx.stroke()
  }

  // 轴线 + 标签
  ctx.font = '500 10px system-ui, "PingFang SC", "Hiragino Sans GB", sans-serif'
  ctx.textBaseline = 'middle'

  for (let i = 0; i < n; i++) {
    const angle = start + i * step
    const x = cx + Math.cos(angle) * maxR
    const y = cy + Math.sin(angle) * maxR
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(x, y)
    ctx.strokeStyle = 'rgba(76,103,82,0.1)'
    ctx.lineWidth = 0.5
    ctx.stroke()

    const lr = maxR + 22
    const lx = cx + Math.cos(angle) * lr
    const ly = cy + Math.sin(angle) * lr
    const label = (dimDefs[dimOrder[i]]?.name || dimOrder[i]).replace(/^[A-Za-z0-9]+\s*/, '')
    ctx.fillStyle = '#6b7b6e'
    ctx.textAlign = getRadarTextAlign(angle)
    drawWrappedRadarLabel(ctx, label, lx + getRadarLabelOffsetX(angle), ly, 56, 12)
  }

  // 数据多边形
  const values = dimOrder.map((d) => LEVEL_NUM[userLevels[d]] || 2)
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    const angle = start + i * step
    const r = (values[i] / 3) * maxR
    const x = cx + Math.cos(angle) * r
    const y = cy + Math.sin(angle) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = 'rgba(76,103,82,0.2)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(76,103,82,0.6)'
  ctx.lineWidth = 2
  ctx.stroke()

  // 数据点
  for (let i = 0; i < n; i++) {
    const angle = start + i * step
    const r = (values[i] / 3) * maxR
    const x = cx + Math.cos(angle) * r
    const y = cy + Math.sin(angle) * r
    ctx.beginPath()
    ctx.arc(x, y, 3, 0, Math.PI * 2)
    ctx.fillStyle = '#4c6752'
    ctx.fill()
  }
}

function getRadarTextAlign(angle) {
  const cos = Math.cos(angle)
  if (Math.abs(cos) < 0.2) return 'center'
  return cos > 0 ? 'left' : 'right'
}

function getRadarLabelOffsetX(angle) {
  const cos = Math.cos(angle)
  if (Math.abs(cos) < 0.2) return 0
  return cos > 0 ? 4 : -4
}

function drawWrappedRadarLabel(ctx, text, x, y, maxWidth, lineHeight) {
  const lines = wrapText(ctx, text, maxWidth).slice(0, 2)
  const startY = y - ((lines.length - 1) * lineHeight) / 2
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], x, startY + i * lineHeight)
  }
}

/**
 * 圆角矩形
 */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

/**
 * 文字自动换行
 * 中文特殊处理：3个字一行 + 2个字一行
 */
function wrapText(ctx, text, maxWidth) {
  if (!text) return []

  // 检查是否为纯中文
  const chineseRegex = /^[\u4e00-\u9fff]+$/
  if (chineseRegex.test(text)) {
    // 纯中文：超过 4 换行
    if (text.length <= 4) {
      return [text]
    }
    // 第一行取3个字，剩余分行
    const lines = []
    lines.push(text.slice(0, 3))
    let remaining = text.slice(3)
    while (remaining) {
      lines.push(remaining.slice(0, 2))
      remaining = remaining.slice(2)
    }
    return lines.slice(0, 2) // 最多显示两行
  }

  // 其他情况：按宽度换行
  const lines = []
  let line = ''
  for (const char of text) {
    const test = line + char
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = char
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

function loadImage(src) {
  if (!src) return Promise.resolve(null)

  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = src
  })
}

function drawRoundedImage(ctx, image, x, y, w, h, radius) {
  const scale = Math.max(w / image.width, h / image.height)
  const sw = w / scale
  const sh = h / scale
  const sx = (image.width - sw) / 2
  const sy = (image.height - sh) / 2

  ctx.save()
  roundRect(ctx, x, y, w, h, radius)
  ctx.clip()
  ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h)
  ctx.restore()
}
