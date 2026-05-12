import QRCode from 'qrcode'

const dpr = 2
const W = 540
const H = 780
const cardX = 24
const cardY = 24
const cardW = W - 48
const cardH = H - 48
const contentX = cardX + 32
const contentW = cardW - 64
const qrSize = 80
const qrY = H - cardY - qrSize - 8

const HanFonts = '"Source Han Sans SC", "Noto Sans SC", system-ui, -apple-system, "PingFang SC", "Source Han Serif SC", "Noto Serif SC", sans-serif, serif'
const KaiFonts = '"LXGW WenKai", "cwTeX Q Kai", "AR PL New Kai", "STKaiti", "Kaiti SC", system-ui, -apple-system, "PingFang SC", "Source Han Sans SC", "Noto Sans SC", "Source Han Serif SC", "Noto Serif SC", sans-serif, serif'

export function showShareModalWithToggle(primary, userLevels, dimOrder, dimDefs, mode, initialIncludeQrCode, resultPageUrl, app) {
  let includeResultQrCode = initialIncludeQrCode

  const overlay = document.createElement('div')
  overlay.id = 'share-modal-overlay'
  overlay.style.cssText = `
    position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.85);z-index:99999;
    display:flex;flex-direction:column;align-items:center;justify-content:center;
    font-family:${HanFonts};
  `

  const imgContainer = document.createElement('div')
  imgContainer.style.cssText = 'max-width:92%;max-height:68%;display:flex;align-items:center;justify-content:center;'

  const img = document.createElement('img')
  img.style.cssText = 'max-width:100%;max-height:100%;border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,0.4);'
  imgContainer.appendChild(img)

  const hint = document.createElement('p')
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
  hint.textContent = isMobile ? '长按图片保存或发送给朋友' : '右键图片 → 另存为… 或截图分享'
  hint.style.cssText = 'color:#fff;font-size:15px;margin-top:12px;opacity:0.85;'

  const close = document.createElement('span')
  close.textContent = '×'
  close.style.cssText = 'position:absolute;top:18px;right:22px;color:#fff;font-size:36px;cursor:pointer;opacity:0.55;transition:opacity 0.2s;'
  close.onmouseenter = () => close.style.opacity = '0.9'
  close.onmouseleave = () => close.style.opacity = '0.55'
  close.onclick = () => overlay.remove()

  const toggleContainer = document.createElement('div')
  toggleContainer.style.cssText = 'margin-top:14px;display:flex;align-items:center;gap:12px;'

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

  const renderImage = async () => {
    const canvas = await generateShareImageCanvas(primary, userLevels, dimOrder, dimDefs, mode, includeResultQrCode, resultPageUrl, app)
    img.src = canvas.toDataURL('image/png')
  }

  const updateToggle = () => {
    if (toggleInput.checked) {
      toggleSlider.style.backgroundColor = app.theme.accent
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
  renderImage()
}

export async function generateShareImageCanvas(primary, userLevels, dimOrder, dimDefs, mode, includeResultQrCode = true, resultPageUrl = '', app) {
  const canvas = document.createElement('canvas')
  canvas.width = W * dpr
  canvas.height = H * dpr
  const ctx = canvas.getContext('2d')
  ctx.scale(dpr, dpr)

  ctx.fillStyle = app.theme.bg
  ctx.fillRect(0, 0, W, H)

  roundRect(ctx, cardX, cardY, cardW, cardH, 20)
  ctx.fillStyle = app.theme.cardBg
  ctx.fill()
  ctx.shadowColor = 'transparent'

  const isEmojiMedia = app.media.type === 'emoji'
  const nameGap = isEmojiMedia ? 36 : 32
  const nameBottomGap = isEmojiMedia ? 28 : 24
  const badgeBottomGap = isEmojiMedia ? 18 : 12
  const introFontSize = isEmojiMedia ? 19 : 18
  const introLineHeight = isEmojiMedia ? 27 : 24
  const introBottomGap = isEmojiMedia ? 8 : 4
  const ratingGap = isEmojiMedia ? 24 : 18
  const descFontSize = isEmojiMedia ? 12 : 11
  const descLineHeight = isEmojiMedia ? 18 : 17
  const descMaxLines = isEmojiMedia ? 5 : 3

  let y = cardY + 30
  y = await drawPrimaryMedia(ctx, primary, app, y)

  const codeY = y + 52
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `900 ${isEmojiMedia ? 56 : 52}px ` + HanFonts
  ctx.fillStyle = app.theme.accent
  ctx.fillText(primary.code, W / 2, codeY)
  y = codeY

  const nameY = y + nameGap
  ctx.font = `600 ${isEmojiMedia ? 26 : 24}px ` + HanFonts
  ctx.fillStyle = app.theme.text
  ctx.fillText(primary.cn, W / 2, nameY)
  y = nameY + nameBottomGap

  const badgeText = `匹配度 ${primary.similarity}%` + (primary.exact != null ? ` · 精准命中 ${primary.exact}/15 维` : '')
  ctx.font = '600 12px ' + HanFonts
  ctx.textBaseline = 'middle'
  const badgeW = ctx.measureText(badgeText).width + 48
  const badgeH = 32
  const badgeY = y - 12
  roundRect(ctx, (W - badgeW) / 2, badgeY, badgeW, badgeH, 21)
  ctx.fillStyle = app.theme.accentLight
  ctx.fill()
  ctx.fillStyle = app.theme.accent
  ctx.fillText(badgeText, W / 2, badgeY + badgeH / 2)
  y += badgeH + badgeBottomGap

  ctx.font = `600 ${introFontSize}px ` + KaiFonts
  ctx.fillStyle = app.theme.text
  ctx.textBaseline = 'alphabetic'
  const introLines = wrapText(ctx, primary.intro || '', contentW).slice(0, 2)
  for (const line of introLines) {
    ctx.fillText(line, W / 2, y)
    y += introLineHeight
  }
  y += introBottomGap

  const stars = Math.round((primary.similarity || 0) / 12.5)
  ctx.font = '700 16px ' + KaiFonts
  ctx.fillStyle = app.theme.accent
  let rating = ''
  for (let i = 0; i < 8; i++) {
    rating += i < stars ? app.share.ratingFilled : app.share.ratingEmpty
  }
  ctx.fillText(`${rating} ${primary.similarity}%`, W / 2, y)

  const descY = y + ratingGap
  ctx.textAlign = 'left'
  ctx.font = `400 ${descFontSize}px ` + KaiFonts
  ctx.fillStyle = app.theme.muted
  ctx.textBaseline = 'top'
  const availableDescLines = Math.max(2, Math.floor((qrY - descY - 14) / descLineHeight))
  const descLines = clampLines(
    ctx,
    wrapText(ctx, primary.desc || '', contentW),
    Math.min(descMaxLines, availableDescLines),
    contentW,
  )
  descLines.forEach((line, i) => ctx.fillText(line, contentX, descY + i * descLineHeight))

  await drawQrCodeSection(ctx, qrSize, qrY, resultPageUrl, includeResultQrCode, app)

  ctx.textAlign = 'center'
  ctx.font = '400 14px ' + HanFonts
  ctx.fillStyle = app.theme.watermark
  ctx.fillText(app.share.footer, W / 2, H - cardY - 16)

  return canvas
}

async function drawPrimaryMedia(ctx, primary, app, y) {
  if (app.media.type === 'emoji') {
    if (!primary.emoji) return y + 12

    ctx.save()
    const frameH = 220
    roundRect(ctx, cardX + 20, y, cardW - 40, frameH, 24)
    ctx.fillStyle = app.theme.mediaFrameBg
    ctx.fill()

    ctx.font = '112px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(primary.emoji, W / 2, y + frameH / 2)

    ctx.strokeStyle = colorWithAlpha(app.theme.accent, 0.15)
    ctx.lineWidth = 2
    roundRect(ctx, cardX + 20, y, cardW - 40, frameH, 24)
    ctx.stroke()
    ctx.restore()
    return y + frameH + 18
  }

  const image = await loadImage(primary.image)
  if (!image) return y + 12

  ctx.save()
  const imageSize = 300
  const imageX = W / 2 - imageSize / 2
  roundRect(ctx, imageX - 7, y - 7, imageSize + 14, imageSize + 14, 24)
  ctx.fillStyle = app.theme.mediaFrameBg
  ctx.fill()

  drawRoundedImage(ctx, image, imageX, y, imageSize, imageSize, 22)

  ctx.strokeStyle = colorWithAlpha(app.theme.accent, 0.15)
  ctx.lineWidth = 2
  roundRect(ctx, imageX, y, imageSize, imageSize, 22)
  ctx.stroke()
  ctx.restore()
  return y + imageSize + 12
}

async function drawQrCodeSection(ctx, qrSize, startY, resultPageUrl, includeResultQrCode, app) {
  const cardRight = cardX + cardW
  const leftQrX = contentX
  const rightCardMargin = cardRight - contentX - contentW
  const rightQrX = cardRight - qrSize - rightCardMargin
  const homeUrl = window.location.href.split('#')[0]

  try {
    const leftQrImage = await createQrImage(homeUrl, qrSize, app)
    ctx.drawImage(leftQrImage, leftQrX, startY, qrSize, qrSize)

    if (includeResultQrCode) {
      const rightQrImage = await createQrImage(resultPageUrl, qrSize, app)
      ctx.drawImage(rightQrImage, rightQrX, startY, qrSize, qrSize)
    }

    const textAreaX = leftQrX + qrSize
    const textCenterY = startY + qrSize / 2
    const fontSize = 10
    const lineHeight = 12

    ctx.font = `400 ${fontSize}px ` + HanFonts
    ctx.fillStyle = app.theme.muted
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    drawQrLabel(ctx, app.share.leftQrText, textAreaX + fontSize, textCenterY, lineHeight)

    if (includeResultQrCode) {
      const rightLines = app.share.rightQrText.split('\n')
      const rightTextWidth = Math.max(...rightLines.map((line) => ctx.measureText(line).width))
      drawQrLabel(ctx, app.share.rightQrText, rightQrX - rightTextWidth - fontSize, textCenterY, lineHeight)
    }
  } catch (error) {
    console.error('QR code generation failed:', error)
  }
}

async function createQrImage(url, qrSize, app) {
  const qrCanvas = await QRCode.toCanvas(url, {
    width: qrSize * 2,
    margin: 0,
    color: { dark: app.theme.accent, light: '#ffffff' },
  })
  const image = new Image()
  image.src = qrCanvas.toDataURL()
  await new Promise((resolve) => (image.onload = resolve))
  return image
}

function drawQrLabel(ctx, text, x, centerY, lineHeight) {
  const lines = text.split('\n')
  const startY = centerY - (lines.length - 1) * lineHeight / 2
  lines.forEach((line, i) => ctx.fillText(line, x, startY + i * lineHeight))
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

function clampLines(ctx, lines, maxLines, maxWidth) {
  if (lines.length <= maxLines) return lines

  const result = lines.slice(0, maxLines)
  result[result.length - 1] = fitTextWithEllipsis(ctx, result[result.length - 1], maxWidth)
  return result
}

function fitTextWithEllipsis(ctx, text, maxWidth) {
  const suffix = '......'
  let fitted = text

  while (fitted && ctx.measureText(fitted + suffix).width > maxWidth) {
    fitted = fitted.slice(0, -1)
  }

  return fitted ? fitted + suffix : suffix
}

function wrapText(ctx, text, maxWidth) {
  if (!text) return []

  const chineseRegex = /^[\u4e00-\u9fff\n]+$/
  if (chineseRegex.test(text)) {
    return text.split('\n').flatMap((line) => {
      if (line.length <= 4) return [line]
      const result = [line.slice(0, 3)]
      let remaining = line.slice(3)
      while (remaining) {
        result.push(remaining.slice(0, 2))
        remaining = remaining.slice(2)
      }
      return result
    })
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

function colorWithAlpha(hex, alpha) {
  const normalized = hex.replace('#', '').trim()
  if (!/^[0-9a-f]{6}$/i.test(normalized)) return hex
  const r = parseInt(normalized.slice(0, 2), 16)
  const g = parseInt(normalized.slice(2, 4), 16)
  const b = parseInt(normalized.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
