import { drawRadar } from './chart.js'
import { generateShareImage } from './share.js'

const LEVEL_LABEL = { L: '低', M: '中', H: '高' }
const LEVEL_CLASS = { L: 'level-low', M: 'level-mid', H: 'level-high' }

export function setResultImage(primary, image = primary.image) {
  const imageWrap = document.getElementById('result-image-wrap')
  const imageEl = document.getElementById('result-image')

  if (image) {
    imageWrap.style.display = ''
    imageEl.src = image
    imageEl.alt = `${primary.code} ${primary.cn}`
    return
  }

  imageWrap.style.display = 'none'
  imageEl.removeAttribute('src')
  imageEl.alt = ''
}

/**
 * 渲染测试结果
 */
export function renderResult(result, userLevels, dimOrder, dimDefs, config) {
  const { primary, secondary, rankings, mode } = result

  // Kicker
  const kicker = document.getElementById('result-kicker')
  if (mode === 'drunk') kicker.textContent = '隐藏人格已激活'
  else if (mode === 'fallback') kicker.textContent = '系统强制兜底'
  // else kicker.textContent = '你的主类型'

  // 主类型
  setResultImage(primary)

  document.getElementById('result-code').textContent = primary.code
  document.getElementById('result-name').textContent = primary.cn

  // 匹配度
  document.getElementById('result-badge').textContent =
    `匹配度 ${primary.similarity}%` + (primary.exact != null ? ` · 精准命中 ${primary.exact}/15 维` : '')

  // Intro & 描述
  document.getElementById('result-intro').textContent = primary.intro || ''
  document.getElementById('result-desc').textContent = primary.desc || ''

  // 次要匹配
  const secEl = document.getElementById('result-secondary')
  if (secondary && (mode === 'drunk' || mode === 'fallback')) {
    secEl.style.display = ''
    document.getElementById('secondary-info').textContent =
      `${secondary.code}（${secondary.cn}）· 匹配度 ${secondary.similarity}%`
  } else {
    secEl.style.display = 'none'
  }

  // 雷达图
  const canvas = document.getElementById('radar-chart')
  const renderRadar = () => {
    const parentWidth = canvas.parentElement?.clientWidth || 0
    if (parentWidth < 260) return

    const size = Math.max(340, Math.min(parentWidth - 12, 640))
    drawRadar(canvas, userLevels, dimOrder, dimDefs, { size })
  }

  if (window.__sbtiRadarRenderFrame) {
    cancelAnimationFrame(window.__sbtiRadarRenderFrame)
  }
  window.__sbtiRadarRenderFrame = requestAnimationFrame(renderRadar)

  if (window.__sbtiRadarResizeHandler) {
    window.removeEventListener('resize', window.__sbtiRadarResizeHandler)
  }
  window.__sbtiRadarResizeHandler = renderRadar
  window.addEventListener('resize', window.__sbtiRadarResizeHandler)

  if (window.__sbtiRadarResizeObserver) {
    window.__sbtiRadarResizeObserver.disconnect()
  }
  if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
    window.__sbtiRadarResizeObserver = new ResizeObserver(renderRadar)
    window.__sbtiRadarResizeObserver.observe(canvas.parentElement)
  }

  // 维度详情
  const detailEl = document.getElementById('dimensions-detail')
  detailEl.innerHTML = ''
  for (const dim of dimOrder) {
    const level = userLevels[dim] || 'M'
    const def = dimDefs[dim]
    if (!def) continue

    const row = document.createElement('div')
    row.className = 'dim-row'
    row.innerHTML = `
      <div class="dim-header">
        <span class="dim-name">${def.name}</span>
        <span class="dim-level ${LEVEL_CLASS[level]}">${LEVEL_LABEL[level]}</span>
      </div>
      <div class="dim-desc">${def.levels[level]}</div>
    `
    detailEl.appendChild(row)
  }

  // TOP 5
  const topEl = document.getElementById('top-list')
  topEl.innerHTML = ''
  const top5 = rankings.slice(0, 5)
  top5.forEach((t, i) => {
    const item = document.createElement('div')
    item.className = 'top-item'
    item.innerHTML = `
      <span class="top-rank">#${i + 1}</span>
      <span class="top-code">${t.code}</span>
      <span class="top-name">${t.cn}</span>
      <span class="top-sim">${t.similarity}%</span>
    `
    topEl.appendChild(item)
  })

  // 免责声明
  document.getElementById('disclaimer').textContent =
    mode === 'normal' ? config.display.funNote : config.display.funNoteSpecial

  // 下载分享图
  const btnDownload = document.getElementById('btn-download')
  btnDownload.onclick = async () => {
    if (!primary.image && primary.imagePromise) {
      primary.image = await primary.imagePromise
      setResultImage(primary)
    }

    // 检查是否需要包含结果页二维码（注：左侧首页二维码总是存在）
    const checkboxEl = document.getElementById('include-qr-code')
    const includeResultQrCode = checkboxEl ? checkboxEl.checked : true

    // 生成分享用的结果URL - 使用 level 字符串编码（Base64URL格式）
    const isDrunk = mode === 'drunk'
    const levelStr = Object.values(userLevels).join('')
    const encoded = btoa(JSON.stringify({ l: levelStr, d: isDrunk ? 1 : 0 }))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')  // 去掉padding

    // 获取当前页面的基URL（移除hash）
    const baseUrl = window.location.href.split('#')[0]
    const resultPageUrl = `${baseUrl}#result=${encoded}`

    generateShareImage(primary, userLevels, dimOrder, dimDefs, mode, includeResultQrCode, resultPageUrl)
  }

  // // 复制 AI Agent 命令
  // const btnAgent = document.getElementById('btn-agent')
  // btnAgent.onclick = () => {
  //   const cmd = `git clone https://github.com/pingfanfan/SBTI.git && cd SBTI && npm install && npm run dev`
  //   navigator.clipboard.writeText(cmd).then(() => {
  //     btnAgent.textContent = '已复制!'
  //     setTimeout(() => { btnAgent.textContent = '复制一键部署命令' }, 2000)
  //   })
  // }
}
