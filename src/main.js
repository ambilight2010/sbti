import { calcDimensionScores, scoresToLevels, determineResult } from './engine.js'
import { createQuiz } from './quiz.js'
import { loadTypeImage } from './type-image-loader.js'
import app from '@app'
import './style.css'

const { questions, dimensions, types, config } = app.data

let resultViewPromise

function loadResultView() {
  if (!resultViewPromise) {
    resultViewPromise = import('./result.js')
  }
  return resultViewPromise
}

function encodeLevels(levels, specialActive) {
  const levelStr = dimensions.order.map((dim) => levels[dim] || 'M').join('')
  const data = { l: levelStr, s: specialActive ? 1 : 0 }
  return btoa(JSON.stringify(data))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')
}

function decodeLevels(encoded) {
  try {
    let b64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const padding = 4 - (b64.length % 4)
    if (padding !== 4) b64 += '='.repeat(padding)

    const data = JSON.parse(atob(b64))
    if (!data.l) return null

    const levels = {}
    dimensions.order.forEach((dim, i) => {
      levels[dim] = data.l[i] || 'M'
    })
    return { levels, specialActive: data.s === 1 || data.d === 1 }
  } catch {
    return null
  }
}

function applyAppMeta() {
  document.title = app.meta.title

  const description = document.querySelector('meta[name="description"]')
  if (description) description.setAttribute('content', app.meta.description)

  const favicon = document.querySelector('link[rel="icon"]')
  if (favicon) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>${app.meta.faviconEmoji}</text></svg>`
    favicon.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(svg)}`)
  }
}

function applyTheme() {
  const root = document.documentElement
  const vars = {
    '--bg': app.theme.bg,
    '--card-bg': app.theme.cardBg,
    '--text': app.theme.text,
    '--text-secondary': app.theme.textSecondary,
    '--accent': app.theme.accent,
    '--accent-light': app.theme.accentLight,
    '--accent-hover': app.theme.accentHover,
    '--border': app.theme.border,
    '--media-frame-bg': app.theme.mediaFrameBg,
    '--muted': app.theme.muted,
    '--watermark': app.theme.watermark,
  }
  for (const [name, value] of Object.entries(vars)) {
    if (value) root.style.setProperty(name, value)
  }
}

function renderShell() {
  const introIcon = app.intro.icon ? `<div class="intro-icon">${app.intro.icon}</div>` : ''
  const introSubtitle = app.intro.subtitle ? `<p class="intro-sub">${app.intro.subtitle}</p>` : ''
  const mediaClass = app.media.type === 'emoji' ? 'result-emoji-wrap' : 'result-image-wrap'
  const mediaNode = app.media.type === 'emoji'
    ? '<div class="result-emoji" id="result-emoji"></div>'
    : '<img class="result-image" id="result-image" alt="" />'

  document.getElementById('app').innerHTML = `
    <section id="page-intro" class="page active">
      <div class="card intro-card">
        ${introIcon}
        <h1 class="intro-title">${app.intro.title}</h1>
        ${introSubtitle}
        <button id="btn-start" class="btn btn-primary">开始测试</button>
        <p class="intro-credit">${app.intro.credit}</p>
        <p class="intro-note">${app.intro.note}</p>
      </div>
    </section>

    <section id="page-quiz" class="page">
      <div class="card quiz-card">
        <div class="progress-bar">
          <div class="progress-fill" id="progress-fill"></div>
        </div>
        <div class="progress-text" id="progress-text">0 / ${questions.main.length}</div>
        <div class="question-area">
          <p class="question-text" id="question-text"></p>
        </div>
        <div class="options" id="options"></div>
        <div class="quiz-controls">
          <button id="btn-prev" class="btn btn-secondary" disabled>← 后退</button>
          <button id="btn-next" class="btn btn-secondary" disabled>前进 →</button>
        </div>
      </div>
    </section>

    <section id="page-result" class="page">
      <div class="card result-card" id="result-card">
        <div class="result-kicker" id="result-kicker"></div>
        <div class="${mediaClass}" id="result-media-wrap" style="display:none">
          ${mediaNode}
        </div>
        <div class="result-code" id="result-code"></div>
        <div class="result-name" id="result-name"></div>
        <div class="result-badge" id="result-badge"></div>
        <div class="result-intro" id="result-intro"></div>
        <div class="result-desc" id="result-desc"></div>

        <div class="result-secondary" id="result-secondary" style="display:none">
          <div class="secondary-label" id="secondary-label"></div>
          <div class="secondary-info" id="secondary-info"></div>
        </div>

        <h3 class="section-title" id="dimensions-title"></h3>
        <canvas id="radar-chart" width="320" height="320"></canvas>
        <div class="dimensions-detail" id="dimensions-detail"></div>

        <div class="result-top3">
          <h3 class="section-title" id="top-title"></h3>
          <div id="top-list"></div>
        </div>

        <div class="disclaimer" id="disclaimer"></div>

        <div class="result-actions" id="result-actions">
          <button id="btn-download" class="btn btn-primary">分享结果</button>
          <button id="btn-restart" class="btn btn-secondary">重新测试</button>
        </div>
      </div>
    </section>
  `
}

function init() {
  applyAppMeta()
  applyTheme()
  renderShell()

  const pages = {
    intro: document.getElementById('page-intro'),
    quiz: document.getElementById('page-quiz'),
    result: document.getElementById('page-result'),
  }

  async function showPage(name) {
    Object.values(pages).forEach((p) => p.classList.remove('active'))
    pages[name].classList.add('active')
    window.scrollTo(0, 0)

    if (name !== 'result') {
      const res = await loadResultView()
      if (res.toggleFloatingButtons) res.toggleFloatingButtons(false)
    }
  }

  async function displayResult(result, levels) {
    const { renderResult, setResultMedia } = await loadResultView()
    showPage('result')
    renderResult(result, levels, dimensions.order, dimensions.definitions, config, app)

    if (app.media.type === 'image') {
      result.primary.imagePromise = loadTypeImage(app.id, app.media, result.primary.code)
        .then((image) => {
          result.primary.image = image
          setResultMedia(result.primary, app)
          return image
        })
        .catch(() => null)
    }
  }

  async function onQuizComplete(answers, specialActive) {
    const scores = calcDimensionScores(answers, questions.main)
    const levels = scoresToLevels(scores, config.scoring.levelThresholds)
    const result = determineResult(
      levels,
      dimensions.order,
      types.standard,
      types.special,
      app.resultRules,
      { specialActive },
    )

    window.location.hash = `result=${encodeLevels(levels, specialActive)}`
    await displayResult(result, levels)
  }

  function checkForSavedResult() {
    const match = window.location.hash.match(/result=(.+)/)
    if (!match) return false

    const decoded = decodeLevels(match[1])
    if (!decoded) return false

    const result = determineResult(
      decoded.levels,
      dimensions.order,
      types.standard,
      types.special,
      app.resultRules,
      { specialActive: decoded.specialActive },
    )

    ;(async () => {
      await displayResult(result, decoded.levels)
    })()
    return true
  }

  const handleRoute = () => {
    if (!checkForSavedResult()) {
      const hash = window.location.hash
      if (!hash || hash === '#' || hash === '') {
        showPage('intro')
      }
    }
  }

  handleRoute()
  window.addEventListener('hashchange', handleRoute)

  const quiz = createQuiz(questions, { ...config, specialGate: app.specialGate }, onQuizComplete)

  document.getElementById('btn-start').addEventListener('click', () => {
    void loadResultView()
    quiz.start()
    showPage('quiz')
  })

  document.getElementById('btn-restart').addEventListener('click', () => {
    window.location.hash = ''
    void loadResultView()
    quiz.start()
    showPage('quiz')
  })
}

init()
