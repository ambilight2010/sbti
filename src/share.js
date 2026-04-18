/**
 * 分享图片模块 — 纯 Canvas 绘制，无外部依赖
 */

import QRCode from 'qrcode'

const LEVEL_NUM = { L: 1, M: 2, H: 3 }
const LEVEL_LABEL = { L: '低', M: '中', H: '高' }
const dpr = 2
const W = 540
const H = 720
const cardX = 24, cardY = 24, cardW = W - 48, cardH = H - 48
const contentX = cardX + 32, contentW = cardW - 64

const HanFonts = '"Source Han Sans SC", "Noto Sans SC", system-ui, -apple-system, "PingFang SC", "Source Han Serif SC", "Noto Serif SC", sans-serif, serif'
const KaiFonts = '"LXGW WenKai", "cwTeX Q Kai", "AR PL New Kai", "STKaiti", "Kaiti SC", system-ui, -apple-system, "PingFang SC", "Source Han Sans SC", "Noto Sans SC", "Source Han Serif SC", "Noto Serif SC", sans-serif, serif'

/**
 * 显示带二维码开关的分享图片浮层
 */
export function showShareModalWithToggle(primary, userLevels, dimOrder, dimDefs, mode, initialIncludeQrCode, resultPageUrl) {
  let includeResultQrCode = initialIncludeQrCode

  const overlay = document.createElement('div')
  overlay.id = 'share-modal-overlay'
  overlay.style.cssText = `
    position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.85);z-index:99999;
    display:flex;flex-direction:column;align-items:center;justify-content:center;
    font-family:${HanFonts};
  `

  // 图片容器
  const imgContainer = document.createElement('div')
  imgContainer.style.cssText = 'max-width:92%;max-height:68%;display:flex;align-items:center;justify-content:center;'

  const img = document.createElement('img')
  img.style.cssText = 'max-width:100%;max-height:100%;border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,0.4);'
  imgContainer.appendChild(img)

  // 提示文字
  const hint = document.createElement('p')
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
  hint.textContent = isMobile ? '长按图片保存或发送给朋友' : '右键图片 → 另存为… 或截图分享'
  hint.style.cssText = 'color:#fff;font-size:15px;margin-top:12px;opacity:0.85;'

  // 关闭按钮
  const close = document.createElement('span')
  close.textContent = '×'
  close.style.cssText = `
    position:absolute;top:18px;right:22px;color:#fff;font-size:36px;cursor:pointer;opacity:0.55;transition:opacity 0.2s;
  `
  close.onmouseenter = () => close.style.opacity = '0.9'
  close.onmouseleave = () => close.style.opacity = '0.55'
  close.onclick = () => overlay.remove()

  // 二维码开关容器
  const toggleContainer = document.createElement('div')
  toggleContainer.style.cssText = 'margin-top:14px;display:flex;align-items:center;gap:12px;'

  // 自定义 toggle 开关
  const toggleWrapper = document.createElement('label')
  toggleWrapper.style.cssText = 'position:relative;display:inline-block;width:52px;height:28px;cursor:pointer;'

  const toggleInput = document.createElement('input')
  toggleInput.type = 'checkbox'
  toggleInput.id = 'share-include-qr'
  toggleInput.checked = includeResultQrCode
  toggleInput.style.cssText = 'opacity:0;width:0;height:0;position:absolute;'

  const toggleSlider = document.createElement('span')
  toggleSlider.style.cssText = `
    position:absolute;top:0;left:0;right:0;bottom:0;
    background-color:rgba(255,255,255,0.2);
    transition:0.3s;
    border-radius:28px;
  `
  const thumb = document.createElement('span')
  thumb.style.cssText = `
    position:absolute;height:22px;width:22px;left:3px;bottom:2.5px;
    background-color:#fff;transition:0.3s;border-radius:50%;
    box-shadow:0 2px 4px rgba(0,0,0,0.2);
  `
  toggleSlider.appendChild(thumb)

  const label = document.createElement('span')
  label.htmlFor = 'share-include-qr'
  label.textContent = '分享包含明细二维码'
  label.style.cssText = 'color:#fff;font-size:14px;cursor:pointer;opacity:0.9;'

  toggleWrapper.appendChild(toggleInput)
  toggleWrapper.appendChild(toggleSlider)
  toggleContainer.appendChild(toggleWrapper)
  toggleContainer.appendChild(label)

  overlay.appendChild(imgContainer)
  overlay.appendChild(hint)
  overlay.appendChild(toggleContainer)
  overlay.appendChild(close)
  document.body.appendChild(overlay)

  // 生成并显示图片
  const renderImage = async () => {
    const canvas = await generateShareImageCanvas(primary, userLevels, dimOrder, dimDefs, mode, includeResultQrCode, resultPageUrl)
    img.src = canvas.toDataURL('image/png')
  }

  renderImage()

  // Toggle 开关状态更新
  const updateToggle = () => {
    if (toggleInput.checked) {
      toggleSlider.style.backgroundColor = '#4c6752'
      thumb.style.transform = 'translateX(24px)'
    } else {
      toggleSlider.style.backgroundColor = 'rgba(255,255,255,0.2)'
      thumb.style.transform = 'translateX(0)'
    }
  }

  toggleInput.onchange = () => {
    includeResultQrCode = toggleInput.checked
    updateToggle()
    renderImage()
  }

  updateToggle()
}

/**
 * 生成分享图片的 Canvas（不显示，只返回 canvas 对象）
 */
export async function generateShareImageCanvas(primary, userLevels, dimOrder, dimDefs, mode, includeResultQrCode = true, resultPageUrl = '') {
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

  // 头像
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

  // Intro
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

  // 描述
  const descY = y + 18
  ctx.textAlign = 'left'
  ctx.font = '400 10px ' + KaiFonts
  ctx.fillStyle = '#8a9a8c'
  ctx.textBaseline = 'top'
  const rawDesc = primary.desc || ''
  const maxLines = 2
  const lineHeight = 16
  const safetyMargin = 8
  const testText = '测试文字'
  const charWidth = ctx.measureText(testText).width / testText.length
  const charsPerLine = Math.floor((contentW - safetyMargin) / charWidth)
  const maxChars = charsPerLine * maxLines - 3
  let descText = rawDesc
  if (rawDesc.length > maxChars) {
    descText = rawDesc.slice(0, maxChars) + '......'
  }
  const descLines = wrapText(ctx, descText, contentW).slice(0, maxLines)
  for (let i = 0; i < descLines.length; i++) {
    ctx.fillText(descLines[i], contentX, descY + i * lineHeight)
  }
  y = descY + maxLines * lineHeight + 20

  // 二维码区域（根据 includeResultQrCode 决定是否绘制右侧二维码）
  const qrSize = 80
  await drawQrCodeSection(ctx, qrSize, H - cardY - qrSize - 8, resultPageUrl, includeResultQrCode)

  // 底部水印
  ctx.textAlign = 'center'
  ctx.font = '400 14px ' + HanFonts
  ctx.fillStyle = '#aab8ac'
  ctx.fillText('人格测试 · SBTI · 仅供娱乐', W / 2, H - cardY - 16)

  return canvas
}

/**
 * 绘制QR码区域
 */
async function drawQrCodeSection(ctx, qrSize, startY, resultPageUrl, includeResultQrCode = true) {
  const cardRight = cardX + cardW

  const leftQrX = contentX
  const rightCardMargin = cardRight - contentX - contentW
  const rightQrX = cardRight - qrSize - rightCardMargin

  const baseUrl = window.location.href.split('#')[0]
  const homeUrl = baseUrl

  try {
    const leftQrCanvas = await QRCode.toCanvas(homeUrl, {
      width: qrSize * 2,
      margin: 0,
      color: { dark: '#4c6752', light: '#ffffff' },
    })
    const leftQrImage = new Image()
    leftQrImage.src = leftQrCanvas.toDataURL()
    await new Promise((resolve) => (leftQrImage.onload = resolve))
    ctx.drawImage(leftQrImage, leftQrX, startY, qrSize, qrSize)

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

    const textAreaX = leftQrX + qrSize
    const textCenterY = startY + qrSize / 2
    const fontSize = 10
    const lineHeight = 12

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

    if (includeResultQrCode) {
      const rightText = '查看\n明细'
      const rightLines = rightText.split('\n')
      const rightTextWidth = Math.max(...rightLines.map(line => ctx.measureText(line).width))
      const rightStartY = textCenterY - (rightLines.length - 1) * lineHeight / 2
      for (let i = 0; i < rightLines.length; i++) {
        ctx.fillText(rightLines[i], rightQrX - rightTextWidth - fontSize, rightStartY + i * lineHeight)
      }
    }
  } catch (error) {
    console.error('QR code generation failed:', error)
  }
}

/**
 * 绘制雷达图（预留功能）
 */
function drawShareRadar(ctx, cx, cy, maxR, userLevels, dimOrder, dimDefs) {
  const n = dimOrder.length
  const step = (Math.PI * 2) / n
  const start = -Math.PI / 2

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

  const values = dimOrder.map((d) => LEVEL_NUM[userLevels[d]] || 2)
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    const angle = start + i * step
    const r = (values[i] / 3) * maxR
    const x = cx + Math.cos(angle) * r
    const y = cy + Math.sin(angle) * maxR
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = 'rgba(76,103,82,0.2)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(76,103,82,0.6)'
  ctx.lineWidth = 2
  ctx.stroke()

  for (let i = 0; i < n; i++) {
    const angle = start + i * step
    const r = (values[i] / 3) * maxR
    const x = cx + Math.cos(angle) * r
    const y = cy + Math.sin(angle) * maxR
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

function wrapText(ctx, text, maxWidth) {
  if (!text) return []

  const chineseRegex = /^[\u4e00-\u9fff\n]+$/
  if (chineseRegex.test(text)) {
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
  if (!image) return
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
