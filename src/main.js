import { calcDimensionScores, scoresToLevels, determineResult, matchType } from './engine.js'
import { createQuiz } from './quiz.js'
import { preloadTypeImage, loadTypeImage } from './type-image-loader.js'
import questions from '../data/questions.json'
import dimensions from '../data/dimensions.json'
import typesSource from '../data/types.json'
import config from '../data/config.json'
import './style.css'

let resultViewPromise

function loadResultView() {
  if (!resultViewPromise) {
    resultViewPromise = import('./result.js')
  }
  return resultViewPromise
}

// 编码 levels 到 URL 参数（用于刷新和分享）- Base64URL格式，紧凑无padding
function encodeLevels(levels, isDrunk) {
  const levelStr = Object.values(levels).join('')
  const data = { l: levelStr, d: isDrunk ? 1 : 0 }
  return btoa(JSON.stringify(data))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')  // 去掉padding
}

// 从 URL 参数解码 levels - 从Base64URL恢复
function decodeLevels(encoded) {
  try {
    // 恢复Base64格式
    let b64 = encoded
      .replace(/-/g, '+')
      .replace(/_/g, '/')
    // 恢复padding
    const padding = 4 - (b64.length % 4)
    if (padding !== 4) {
      b64 += '='.repeat(padding)
    }

    const data = JSON.parse(atob(b64))
    if (data.l) {
      const levels = {}
      dimensions.order.forEach((dim, i) => {
        levels[dim] = data.l[i] || 'M'
      })
      return { levels, isDrunk: data.d === 1 }
    }
    return null
  } catch {
    return null
  }
}

function init() {
  const types = {
    ...typesSource,
    standard: typesSource.standard,
    special: typesSource.special,
  }

  const pages = {
    intro: document.getElementById('page-intro'),
    quiz: document.getElementById('page-quiz'),
    result: document.getElementById('page-result'),
  }

  async function showPage(name) {
    Object.values(pages).forEach((p) => p.classList.remove('active'))
    pages[name].classList.add('active')
    window.scrollTo(0, 0)

    // 修复 BUG：切换到非结果页时，确保浮动按钮被强制关闭
    if (name !== 'result') {
      const res = await loadResultView()
      if (res.toggleFloatingButtons) res.toggleFloatingButtons(false)
    }
  }

  async function displayResult(result, levels, isDrunk) {
    const { renderResult, setResultImage } = await loadResultView()
    showPage('result')
    renderResult(result, levels, dimensions.order, dimensions.definitions, config)

    result.primary.imagePromise = loadTypeImage(result.primary.code)
      .then((image) => {
        result.primary.image = image
        setResultImage(result.primary)
        return image
      })
      .catch(() => null)
  }

  async function onQuizComplete(answers, isDrunk) {
    const scores = calcDimensionScores(answers, questions.main)
    const levels = scoresToLevels(scores, config.scoring.levelThresholds)
    const result = determineResult(levels, dimensions.order, types.standard, types.special, { isDrunk })

    // 编码 levels 到 URL hash，用于刷新时恢复
    const encoded = encodeLevels(levels, isDrunk)
    window.location.hash = `result=${encoded}`

    await displayResult(result, levels, isDrunk)
  }

  // 检查URL中是否有保存的结果
  function checkForSavedResult() {
    const hash = window.location.hash
    const match = hash.match(/result=(.+)/)
    if (match) {
      const decoded = decodeLevels(match[1])
      if (decoded) {
        const { levels, isDrunk } = decoded
        const result = determineResult(levels, dimensions.order, types.standard, types.special, { isDrunk })

        // 显示结果页
        ;(async () => {
          await displayResult(result, levels, isDrunk)
        })()
        return true
      }
    }
    return false
  }

  // 统一的路由处理函数
  const handleRoute = () => {
    if (!checkForSavedResult()) {
      const hash = window.location.hash
      // 如果没有结果 hash，且当前不在答题中，则显示首页
      if (!hash || hash === '#' || hash === '') {
        showPage('intro')
      }
    }
  }

  // 初始化时检查是否有保存的结果
  handleRoute()

  // 监听 Hash 变化（处理浏览器后退/前进）
  window.addEventListener('hashchange', handleRoute)

  const quiz = createQuiz(questions, config, onQuizComplete)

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
