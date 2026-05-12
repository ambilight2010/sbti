/**
 * 雷达图渲染 — Canvas API，无外部依赖
 */

const LEVEL_NUM = { L: 1, M: 2, H: 3 }

/**
 * 绘制 15 维度雷达图
 * @param {HTMLCanvasElement} canvas
 * @param {Object} userLevels  { S1: 'H', S2: 'L', ... }
 * @param {Array}  dimOrder    ['S1','S2',...]
 * @param {Object} dimDefs     维度定义 { S1: { name: '自尊自信', ... }, ... }
 */
export function drawRadar(canvas, userLevels, dimOrder, dimDefs, options = {}) {
  const ctx = canvas.getContext('2d')
  const rootStyles = getComputedStyle(document.documentElement)
  const accent = rootStyles.getPropertyValue('--accent').trim() || '#4c6752'
  const textSecondary = rootStyles.getPropertyValue('--text-secondary').trim() || '#6b7b6e'
  const accentRgb = hexToRgb(accent) || '76, 103, 82'
  const dpr = window.devicePixelRatio || 1
  const size = options.size || 500
  const fontSize = options.fontSize || getRadarFontSize(size)
  const lineHeight = Math.round(fontSize * 1.25)
  const labelMaxWidth = Math.max(52, Math.min(72, size * 0.15))
  const labelDistance = Math.max(26, Math.round(size * 0.065))
  const leftPadding = labelMaxWidth + 34
  const rightPadding = labelMaxWidth + 22
  const verticalPadding = lineHeight * 2 + 18

  canvas.width = size * dpr
  canvas.height = size * dpr
  canvas.style.width = size + 'px'
  canvas.style.height = size + 'px'
  ctx.scale(dpr, dpr)

  const cx = (size - rightPadding + leftPadding) / 2
  const cy = size / 2
  const maxR = Math.max(90, Math.min(cx - leftPadding, size - cx - rightPadding, size / 2 - verticalPadding))
  const n = dimOrder.length
  const angleStep = (Math.PI * 2) / n
  const startAngle = -Math.PI / 2

  ctx.clearRect(0, 0, size, size)

  // 背景圆环 (3层: L=1, M=2, H=3)
  for (let level = 3; level >= 1; level--) {
    const r = (level / 3) * maxR
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fillStyle = level === 3 ? `rgba(${accentRgb}, 0.08)` : level === 2 ? `rgba(${accentRgb}, 0.05)` : `rgba(${accentRgb}, 0.03)`
    ctx.fill()
    ctx.strokeStyle = `rgba(${accentRgb}, 0.15)`
    ctx.lineWidth = 0.5
    ctx.stroke()
  }

  // 轴线 + 标签
  ctx.font = `500 ${fontSize}px system-ui, "PingFang SC", "Hiragino Sans GB", sans-serif`
  ctx.textBaseline = 'middle'

  for (let i = 0; i < n; i++) {
    const angle = startAngle + i * angleStep
    const x = cx + Math.cos(angle) * maxR
    const y = cy + Math.sin(angle) * maxR

    // 轴线
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(x, y)
    ctx.strokeStyle = `rgba(${accentRgb}, 0.12)`
    ctx.lineWidth = 0.5
    ctx.stroke()

    // 标签
    const labelR = maxR + labelDistance
    const lx = cx + Math.cos(angle) * labelR
    const ly = cy + Math.sin(angle) * labelR
    const dim = dimOrder[i]
    const label = dimDefs[dim]?.name?.replace(/^[A-Za-z0-9]+\s*/, '') || dim
    ctx.fillStyle = textSecondary

    // 根据角度调整文字对齐
    ctx.textAlign = getRadarTextAlign(angle)

    // 绘制换行文本
    drawWrappedLabel(ctx, label, lx + getRadarLabelOffsetX(angle), ly, labelMaxWidth, lineHeight)
  }

  // 数据多边形
  const values = dimOrder.map((dim) => LEVEL_NUM[userLevels[dim]] || 2)

  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    const angle = startAngle + i * angleStep
    const r = (values[i] / 3) * maxR
    const x = cx + Math.cos(angle) * r
    const y = cy + Math.sin(angle) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = `rgba(${accentRgb}, 0.25)`
  ctx.fill()
  ctx.strokeStyle = `rgba(${accentRgb}, 0.7)`
  ctx.lineWidth = 2
  ctx.stroke()

  // 数据点
  for (let i = 0; i < n; i++) {
    const angle = startAngle + i * angleStep
    const r = (values[i] / 3) * maxR
    const x = cx + Math.cos(angle) * r
    const y = cy + Math.sin(angle) * r
    ctx.beginPath()
    ctx.arc(x, y, 3, 0, Math.PI * 2)
    ctx.fillStyle = accent
    ctx.fill()
  }
}

function hexToRgb(hex) {
  const normalized = hex.replace('#', '').trim()
  if (!/^[0-9a-f]{6}$/i.test(normalized)) return null
  const r = parseInt(normalized.slice(0, 2), 16)
  const g = parseInt(normalized.slice(2, 4), 16)
  const b = parseInt(normalized.slice(4, 6), 16)
  return `${r}, ${g}, ${b}`
}

function getRadarFontSize(size) {
  if (size >= 560) return 15
  if (size >= 460) return 13
  return 12
}

function getRadarTextAlign(angle) {
  const cos = Math.cos(angle)
  if (Math.abs(cos) < 0.2) return 'center'
  return cos > 0 ? 'left' : 'right'
}

function getRadarLabelOffsetX(angle) {
  const cos = Math.cos(angle)
  if (Math.abs(cos) < 0.2) return 0
  return cos > 0 ? 4 : -8
}

function drawWrappedLabel(ctx, text, x, y, maxWidth, lineHeight) {
  const lines = wrapRadarLabel(ctx, text, maxWidth).slice(0, 2)
  const startY = y - ((lines.length - 1) * lineHeight) / 2
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], x, startY + i * lineHeight)
  }
}

function wrapRadarLabel(ctx, text, maxWidth) {
  if (!text) return []

  const chineseRegex = /^[\u4e00-\u9fff]+$/
  if (chineseRegex.test(text)) {
    if (ctx.measureText(text).width <= maxWidth) return [text]
    // 简单的对半拆分，或者每 2-3 字拆分
    const mid = Math.ceil(text.length / 2)
    const lines = [text.slice(0, mid), text.slice(mid)]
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
