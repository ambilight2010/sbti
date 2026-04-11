import { calcDimensionScores, scoresToLevels, determineResult } from './engine.js'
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

  function showPage(name) {
    Object.values(pages).forEach((p) => p.classList.remove('active'))
    pages[name].classList.add('active')
    window.scrollTo(0, 0)
  }

  async function onQuizComplete(answers, isDrunk) {
    const scores = calcDimensionScores(answers, questions.main)
    const levels = scoresToLevels(scores, config.scoring.levelThresholds)
    const result = determineResult(levels, dimensions.order, types.standard, types.special, { isDrunk })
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

  const quiz = createQuiz(questions, config, onQuizComplete)

  document.getElementById('btn-start').addEventListener('click', () => {
    void loadResultView()
    quiz.start()
    showPage('quiz')
  })

  document.getElementById('btn-restart').addEventListener('click', () => {
    void loadResultView()
    quiz.start()
    showPage('quiz')
  })
}

init()
