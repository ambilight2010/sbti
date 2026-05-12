import { drawRadar } from './chart.js'
import { showShareModalWithToggle } from './share.js'

const LEVEL_LABEL = { L: '低', M: '中', H: '高' }
const LEVEL_CLASS = { L: 'level-low', M: 'level-mid', H: 'level-high' }

let floatingActions = null
let originalActions = null
let isFloating = false
let scrollTimeout = null
let originalActionsBottom = 0 // 原按钮底部距离文档顶部的固定位置（不受动画影响）
const FLOAT_THRESHOLD = 30
const FLOAT_HYSTERESIS = 30

function setupFloatingButtons() {
  originalActions = document.getElementById('result-actions')
  if (!originalActions) return

  const btnDownload = document.getElementById('btn-download')
  const btnRestart = document.getElementById('btn-restart')

  if (floatingActions) {
    floatingActions.remove()
  }

  floatingActions = document.createElement('div')
  floatingActions.className = 'floating-actions'
  floatingActions.innerHTML = `
    <button class="btn btn-primary" id="btn-download-floating">分享结果</button>
    <button class="btn btn-secondary" id="btn-restart-floating">重新测试</button>
  `
  document.body.appendChild(floatingActions)

  const btnDownloadFloating = document.getElementById('btn-download-floating')
  const btnRestartFloating = document.getElementById('btn-restart-floating')

  btnDownloadFloating.onclick = () => btnDownload.click()
  btnRestartFloating.onclick = () => btnRestart.click()

  // 记录原按钮底部的固定位置（距离文档顶部），避免受 CSS 动画影响
  const rect = originalActions.getBoundingClientRect()
  originalActionsBottom = rect.bottom + window.scrollY

  isFloating = false
  updateFloatingState()
}

function updateFloatingState() {
  if (!floatingActions || !originalActions) return

  const scrollY = window.scrollY
  const windowHeight = window.innerHeight
  const scrollHeight = document.documentElement.scrollHeight
  const viewportBottom = Math.ceil(scrollY + windowHeight)

  // 判定是否触底（增加容错范围）
  const isAtBottom = viewportBottom >= scrollHeight - 5
  const isShortPage = windowHeight >= scrollHeight - 5

  let shouldFloat
  if (isAtBottom || isShortPage) {
    shouldFloat = false
  } else {
    const distanceFromBottom = viewportBottom - originalActionsBottom
    if (isFloating) {
      shouldFloat = distanceFromBottom <= FLOAT_THRESHOLD + FLOAT_HYSTERESIS
    } else {
      shouldFloat = distanceFromBottom <= FLOAT_THRESHOLD
    }
  }

  if (shouldFloat !== isFloating) {
    isFloating = shouldFloat
    if (shouldFloat) {
      floatingActions.classList.remove('hidden')
      originalActions.classList.add('hidden-by-floating')
    } else {
      floatingActions.classList.add('hidden')
      originalActions.classList.remove('hidden-by-floating')
    }
  }
}

/**
 * 外部调用的显隐控制（用于清理）
 */
export function toggleFloatingButtons(show) {
  if (!floatingActions) return
  if (!show) {
    floatingActions.classList.add('hidden')
    if (originalActions) originalActions.classList.remove('hidden-by-floating')
    isFloating = false
  } else {
    updateFloatingState()
  }
}

// 滚动结束后强制检查，解决快速滚动跳过临界点的问题
function scheduleFinalCheck() {
  clearTimeout(scrollTimeout)
  scrollTimeout = setTimeout(() => {
    updateFloatingState()
  }, 250)
}

function initScrollListener() {
  let ticking = false

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        updateFloatingState()
        ticking = false
      })
      ticking = true
    }
    scheduleFinalCheck()
  }, { passive: true })

  window.addEventListener('resize', () => {
    if (originalActions) {
      const rect = originalActions.getBoundingClientRect()
      originalActionsBottom = rect.bottom + window.scrollY
    }
    updateFloatingState()
  })
}

export function setResultMedia(primary, app) {
  const mediaWrap = document.getElementById('result-media-wrap')

  if (app.media.type === 'emoji') {
    const emojiEl = document.getElementById('result-emoji')
    if (primary.emoji) {
      mediaWrap.style.display = ''
      emojiEl.textContent = primary.emoji
      return
    }

    mediaWrap.style.display = 'none'
    emojiEl.textContent = ''
    return
  }

  const imageEl = document.getElementById('result-image')
  const image = primary.image

  if (image) {
    mediaWrap.style.display = ''
    imageEl.src = image
    imageEl.onload = () => {
      // 图片加载后重新校准按钮浮动阈值
      if (originalActions) {
        originalActionsBottom = originalActions.getBoundingClientRect().bottom + window.scrollY
      }
    }
    imageEl.alt = `${primary.code} ${primary.cn}`
    return
  }

  mediaWrap.style.display = 'none'
  imageEl.removeAttribute('src')
  imageEl.alt = ''
}

/**
 * 渲染测试结果
 */
export function renderResult(result, userLevels, dimOrder, dimDefs, config, app) {
  const { primary, secondary, rankings, mode } = result

  // Kicker
  const kicker = document.getElementById('result-kicker')
  kicker.textContent = ''
  if (mode === app.resultRules.hiddenMode) kicker.textContent = app.resultLabels.hiddenKicker
  else if (mode === app.resultRules.fallbackMode) kicker.textContent = app.resultLabels.fallbackKicker

  // 主类型
  setResultMedia(primary, app)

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
  document.getElementById('secondary-label').textContent = app.resultLabels.secondaryLabel
  if (secondary && (mode === app.resultRules.hiddenMode || mode === app.resultRules.fallbackMode)) {
    secEl.style.display = ''
    document.getElementById('secondary-info').textContent =
      `${secondary.code}（${secondary.cn}）· 匹配度 ${secondary.similarity}%`
  } else {
    secEl.style.display = 'none'
  }

  // 雷达图
  document.getElementById('dimensions-title').textContent = app.resultLabels.dimensionsTitle
  const canvas = document.getElementById('radar-chart')
  const renderRadar = () => {
    const parentWidth = canvas.parentElement?.clientWidth || 0
    if (parentWidth < 260) return

    const size = Math.max(340, Math.min(parentWidth - 12, 640))
    drawRadar(canvas, userLevels, dimOrder, dimDefs, { size })

    // 雷达图渲染后，页面高度可能变化，重新校准按钮位置
    requestAnimationFrame(() => {
      if (originalActions) {
        const rect = originalActions.getBoundingClientRect()
        originalActionsBottom = rect.bottom + window.scrollY
        updateFloatingState()
      }
    })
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
  } else {
    // 仅在不支持 ResizeObserver 的旧浏览器中使用 resize 事件
    window.__sbtiRadarResizeHandler = renderRadar
    window.addEventListener('resize', window.__sbtiRadarResizeHandler)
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
  document.getElementById('top-title').textContent = app.resultLabels.topTitle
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

  // 分享按钮点击
  const btnDownload = document.getElementById('btn-download')
  btnDownload.onclick = async () => {
    if (!primary.image && primary.imagePromise) {
      primary.image = await primary.imagePromise
      setResultMedia(primary, app)
    }

    // 生成分享用的结果URL
    const specialActive = mode === app.resultRules.hiddenMode
    const levelStr = Object.values(userLevels).join('')
    const encoded = btoa(JSON.stringify({ l: levelStr, s: specialActive ? 1 : 0 }))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')

    const baseUrl = window.location.href.split('#')[0]
    const resultPageUrl = `${baseUrl}#result=${encoded}`

    // 显示带二维码开关的分享浮层
    showShareModalWithToggle(primary, userLevels, dimOrder, dimDefs, mode, true, resultPageUrl, app)
  }

  setupFloatingButtons()
}

initScrollListener()
