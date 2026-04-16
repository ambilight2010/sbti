/**
 * 生成分享图片 — 纯 Canvas 绘制，无外部依赖
 */

import QRCode from 'qrcode'

const LEVEL_NUM = { L: 1, M: 2, H: 3 }
const LEVEL_LABEL = { L: '低', M: '中', H: '高' }
// 使用 2:3 比例（高:宽 ≈ 2:3）- 游戏王卡片纵向布局
const dpr = 2
const W = 540
const H = 720
const cardX = 24, cardY = 24, cardW = W - 48, cardH = H - 48
const contentX = cardX + 32, contentW = cardW - 64

// 字体
const HanFonts = '"Source Han Sans SC", "Noto Sans SC", system-ui, -apple-system, "PingFang SC", "Source Han Serif SC", "Noto Serif SC", sans-serif, serif'
const KaiFonts = '"LXGW WenKai", "cwTeX Q Kai", "AR PL New Kai", "STKaiti", "Kaiti SC", system-ui, -apple-system, "PingFang SC", "Source Han Sans SC", "Noto Sans SC", "Source Han Serif SC", "Noto Serif SC", sans-serif, serif'

/**
 * 生成分享卡片并下载
 * @param {Object} primary - 主要测试结果
 * @param {Object} userLevels - 用户的维度等级
 * @param {Array} dimOrder - 维度顺序
 * @param {Object} dimDefs - 维度定义
 * @param {string} mode - 测试模式
 * @param {boolean} includeResultQrCode - 是否包含结果页二维码（左侧首页二维码总是存在）
 * @param {string} resultPageUrl - 结果页URL
 */
export async function generateShareImage(primary, userLevels, dimOrder, dimDefs, mode, includeResultQrCode = true, resultPageUrl = '') {

  const canvas = document.createElement('canvas')
  canvas.width = W * dpr
  canvas.height = H * dpr
  const ctx = canvas.getContext('2d')
  ctx.scale(dpr, dpr)

  // 背景
  ctx.fillStyle = '#f0f4f1'
  ctx.fillRect(0, 0, W, H)

  // 卡片白底
  roundRect(ctx, cardX, cardY, cardW, cardH, 20)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.shadowColor = 'transparent'

  let y = cardY + 30

  // // Kicker
  // ctx.textAlign = 'center'
  // ctx.textBaseline = 'alphabetic'
  // ctx.font = '400 22px ' + HanFonts
  // ctx.fillStyle = '#6b7b6e'
  // const kickerText = mode === 'drunk' ? '隐藏人格已激活' : mode === 'fallback' ? '系统强制兜底' : '你的主类型'
  // ctx.fillText(kickerText, W / 2, y)
  // y += 40

  // 头像（游戏王风格：大头像）
  const image = await loadImage(primary.image)
  if (image) {
    const imageSize = 300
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

    y += imageSize + 12
  } else {
    y += 12
  }

  // 类型代码
  const codeY = y + 52
  ctx.textAlign = 'center'
  ctx.font = '900 52px ' + HanFonts
  ctx.fillStyle = '#4c6752'
  ctx.fillText(primary.code, W / 2, codeY)
  y = codeY

  // 中文名
  const nameY = y + 32
  ctx.textAlign = 'center'
  ctx.font = '600 24px ' + HanFonts
  ctx.fillStyle = '#2c3e2d'
  ctx.fillText(primary.cn, W / 2, nameY)
  y = nameY + 24

  // 匹配度徽章
  const badgeText = `匹配度 ${primary.similarity}%` + (primary.exact != null ? ` · 精准命中 ${primary.exact}/15 维` : '')
  ctx.textAlign = 'center'
  ctx.font = '600 12px ' + HanFonts
  ctx.textBaseline = 'middle'
  const badgeW = ctx.measureText(badgeText).width + 48
  const badgeH = 32
  const badgeY = y - 12
  roundRect(ctx, (W - badgeW) / 2, badgeY, badgeW, badgeH, 21)
  ctx.fillStyle = '#e8f0ea'
  ctx.fill()
  ctx.fillStyle = '#4c6752'
  ctx.fillText(badgeText, W / 2, badgeY + badgeH / 2)
  y += badgeH + 12

  // Intro - 游戏王风格：加大加粗
  ctx.textAlign = 'center'
  ctx.font = '600 18px ' + KaiFonts
  ctx.fillStyle = '#2c3e2d'
  ctx.textBaseline = 'alphabetic'
  const introLines = wrapText(ctx, primary.intro || '', contentW).slice(0, 2)
  for (const line of introLines) {
    ctx.fillText(line, W / 2, y)
    y += 24
  }
  y += 4

  // 八星评价
  const stars = Math.round((primary.similarity || 0) / 12.5)
  ctx.font = '700 16px ' + KaiFonts
  ctx.fillStyle = '#4c6752'
  ctx.textAlign = 'center'
  let starStr = ''
  for (let i = 0; i < 8; i++) {
    starStr += i < stars ? '★' : '☆'
  }
  ctx.fillText(starStr + ' ' + primary.similarity + '%', W / 2, y)

  // 游戏王卡片风格：详细描述（动态计算正好2行，小字灰字）
  const descY = y + 18
  ctx.textAlign = 'left'
  ctx.font = '400 10px ' + KaiFonts
  ctx.fillStyle = '#8a9a8c'
  ctx.textBaseline = 'top'
  const rawDesc = primary.desc || ''
  const maxLines = 2
  const lineHeight = 16
  const safetyMargin = 8
  // 先测量每行能容纳多少字符
  const testText = '测试文字'
  const charWidth = ctx.measureText(testText).width / testText.length
  const charsPerLine = Math.floor((contentW - safetyMargin) / charWidth)
  // 计算2行能容纳的总字符数（留3个字符给"......"）
  const maxChars = charsPerLine * maxLines - 3
  // 根据实际渲染截断文本
  let descText = rawDesc
  if (rawDesc.length > maxChars) {
    descText = rawDesc.slice(0, maxChars) + '......'
  }
  const descLines = wrapText(ctx, descText, contentW).slice(0, maxLines)
  for (let i = 0; i < descLines.length; i++) {
    ctx.fillText(descLines[i], contentX, descY + i * lineHeight)
  }
  y = descY + maxLines * lineHeight + 20

  // ===== 雷达图已注释，仍可能恢复 =====
  // // 雷达图标题
  // ctx.textAlign = 'center'
  // ctx.font = '700 14px ' + HanFonts
  // ctx.fillStyle = '#2c3e2d'
  // ctx.fillText('十五维度评分', W / 2, y)
  // y += 18

  // // 雷达图
  // ctx.textAlign = 'center'
  // const radarCx = W / 2
  // const radarCy = y + 150
  // const radarR = 120
  // drawShareRadar(ctx, radarCx, radarCy, radarR, userLevels, dimOrder, dimDefs)
  // y = radarCy + radarR + 30

  // 总是绘制QR码区域（左侧首页QR码总是存在，右侧明细QR码由includeResultQrCode控制）
  const qrSize = 80
  await drawQrCodeSection(ctx, qrSize, H - cardY - qrSize - 8, resultPageUrl, includeResultQrCode)

// 底部水印
  ctx.textAlign = 'center'
  ctx.font = '400 14px ' + HanFonts
  ctx.fillStyle = '#aab8ac'
  ctx.fillText('人格测试 · SBTI · 仅供娱乐', W / 2, H - cardY - 16)

  // 检测是否为移动设备（手机/平板），移动端统一用浮层让用户长按保存
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
  const dataUrl = canvas.toDataURL('image/png')

  if (isMobile) {
    // 移动端：显示图片浮层，让用户长按保存/分享
    showWechatShareModal(dataUrl, primary.code)
  } else {
    // 桌面端：直接下载
    downloadImage(dataUrl, primary.code)
  }
}

/**
 * 下载图片文件
 */
function downloadImage(dataUrl, code) {
  const link = document.createElement('a')
  link.download = `SBTI-${code}.png`
  // link.target = '_blank'  // 方便调试
  link.href = dataUrl
  link.click()
}

/**
 * 移动端显示分享图片浮层，让用户长按保存
 */
function showWechatShareModal(dataUrl, code) {
  const overlay = document.createElement('div')
  overlay.id = 'wechat-share-overlay'
  overlay.style.cssText = `
    position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.8);z-index:99999;
    display:flex;flex-direction:column;align-items:center;justify-content:center;
    font-family:' + HanFonts + ';
  `
  const img = document.createElement('img')
  img.src = dataUrl
  img.style.cssText = 'max-width:90%;max-height:70%;border-radius:8px;box-shadow:0 4px 20px rgba(0,0,0,0.3);'
  const hint = document.createElement('p')
  hint.textContent = '长按图片保存或发送给朋友'
  hint.style.cssText = 'color:#fff;font-size:16px;margin-top:20px;opacity:0.8;'
  const close = document.createElement('span')
  close.textContent = '×'
  close.style.cssText = `
    position:absolute;top:20px;right:20px;color:#fff;font-size:32px;cursor:pointer;opacity:0.6;
  `
  close.onclick = () => overlay.remove()
  overlay.appendChild(img)
  overlay.appendChild(hint)
  overlay.appendChild(close)
  document.body.appendChild(overlay)
}

/**
 * 绘制QR码区域
 * @param {CanvasRenderingContext2D} ctx - canvas上下文
 * @param {number} W - 总宽度
 * @param {number} H - 总高度
 * @param {number} startY - 二维码区域的Y坐标
 * @param {number} contentW - 内容区域宽度
 * @param {string} resultPageUrl - 结果页URL
 * @param {boolean} includeResultQrCode - 是否包含右侧结果页二维码
 */
async function drawQrCodeSection(ctx, qrSize, startY, resultPageUrl, includeResultQrCode = true) {
  const cardRight = cardX + cardW

  // 左侧二维码（首页）
  const leftQrX = contentX

  // 右侧二维码（结果页）- 距离右边框的距离与左边相同
  const rightCardMargin = cardRight - contentX - contentW
  const rightQrX = cardRight - qrSize - rightCardMargin

  // 获取首页URL
  const baseUrl = window.location.href.split('#')[0]
  const homeUrl = baseUrl

  try {
    // 生成左侧二维码（首页）
    const leftQrCanvas = await QRCode.toCanvas(homeUrl, {
      width: qrSize * 2,
      margin: 0,
      color: { dark: '#4c6752', light: '#ffffff' },
    })
    const leftQrImage = new Image()
    leftQrImage.src = leftQrCanvas.toDataURL()
    await new Promise((resolve) => (leftQrImage.onload = resolve))
    ctx.drawImage(leftQrImage, leftQrX, startY, qrSize, qrSize)

    // 只有在includeResultQrCode为true时才生成右侧二维码（结果页）
    if (includeResultQrCode) {
      const rightQrCanvas = await QRCode.toCanvas(resultPageUrl, {
        width: qrSize * 2,
        margin: 0,
        color: { dark: '#4c6752', light: '#ffffff' },
      })
      const rightQrImage = new Image()
      rightQrImage.src = rightQrCanvas.toDataURL()
      await new Promise((resolve) => (rightQrImage.onload = resolve))
      ctx.drawImage(rightQrImage, rightQrX, startY, qrSize, qrSize)
    }

    // 文字区域在中间
    const textAreaX = leftQrX + qrSize
    const textCenterY = startY + qrSize / 2
    const fontSize = 10
    const lineHeight = 12

    // 左侧提示文字（游戏王风格：简洁对称，不起眼灰色）
    ctx.font = `400 ${fontSize}px ` + HanFonts
    ctx.fillStyle = '#8a9a8c'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    const leftText = '测测\n自己'
    const leftLines = leftText.split('\n')
    const leftStartY = textCenterY - (leftLines.length - 1) * lineHeight / 2
    for (let i = 0; i < leftLines.length; i++) {
      ctx.fillText(leftLines[i], textAreaX + fontSize, leftStartY + i * lineHeight)
    }

    // 只有在includeResultQrCode为true时才显示右侧文字和箭头
    if (includeResultQrCode) {
      // 右侧提示文字（与左侧对称）
      const rightText = '查看\n明细'
      const rightLines = rightText.split('\n')
      const rightTextWidth = Math.max(...rightLines.map(line => ctx.measureText(line).width))
      const rightStartY = textCenterY - (rightLines.length - 1) * lineHeight / 2
      for (let i = 0; i < rightLines.length; i++) {
        ctx.fillText(rightLines[i], rightQrX - rightTextWidth -fontSize, rightStartY + i * lineHeight)
      }
    }
  } catch (error) {
    console.error('QR code generation failed:', error)
  }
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
  ctx.font = '700 13px ' + HanFonts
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

    const lr = maxR + 24
    const lx = cx + Math.cos(angle) * lr
    const ly = cy + Math.sin(angle) * lr
    const label = (dimDefs[dimOrder[i]]?.name || dimOrder[i]).replace(/^[A-Za-z0-9]+\s*/, '')
    ctx.fillStyle = '#4c6752'
    ctx.textAlign = getRadarTextAlign(angle)
    drawWrappedRadarLabel(ctx, label, lx + getRadarLabelOffsetX(angle), ly, 60, 14)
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
 */
function wrapText(ctx, text, maxWidth) {
  if (!text) return []

  // 检查是否为纯中文
  const chineseRegex = /^[\u4e00-\u9fff\n]+$/
  if (chineseRegex.test(text)) {
    // 处理换行符
    const lines = text.split('\n').flatMap((line) => {
      if (line.length <= 4) {
        return [line]
      }
      const result = []
      result.push(line.slice(0, 3))
      let remaining = line.slice(3)
      while (remaining) {
        result.push(remaining.slice(0, 2))
        remaining = remaining.slice(2)
      }
      return result
    })
    return lines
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
  const scale = Math.min(w / image.width, h / image.height)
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
