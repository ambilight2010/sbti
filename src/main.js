import { calcDimensionScores, scoresToLevels, determineResult } from './engine.js'
import { createQuiz } from './quiz.js'
import { renderResult } from './result.js'
import questions from '../data/questions.json'
import dimensions from '../data/dimensions.json'
import typesSource from '../data/types.json'
import config from '../data/config.json'
import './style.css'

let typeImagesPromise

function loadTypeImages() {
  if (!typeImagesPromise) {
    typeImagesPromise = import('../data/type-images.json').then((module) => module.default)
  }
  return typeImagesPromise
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
    const typeImages = await loadTypeImages()
    const standardTypes = attachImages(types.standard, typeImages)
    const specialTypes = attachImages(types.special, typeImages)
    const result = determineResult(levels, dimensions.order, standardTypes, specialTypes, { isDrunk })
    showPage('result')
    renderResult(result, levels, dimensions.order, dimensions.definitions, config)
  }

  const quiz = createQuiz(questions, config, onQuizComplete)

  document.getElementById('btn-start').addEventListener('click', () => {
    void loadTypeImages()
    quiz.start()
    showPage('quiz')
  })

  document.getElementById('btn-restart').addEventListener('click', () => {
    void loadTypeImages()
    quiz.start()
    showPage('quiz')
  })
}

function attachImages(typeList, imageMap) {
  return typeList.map((type) => ({
    ...type,
    image: imageMap[type.code],
  }))
}

init()
