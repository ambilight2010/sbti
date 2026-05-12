import { shuffle, insertAtRandom, insertAfter } from './utils.js'

/**
 * 答题控制器
 */
export function createQuiz(questions, config, onComplete) {
  const specialGate = config.specialGate
  const mainQuestions = shuffle(questions.main)
  const specialGateQ1 = specialGate
    ? questions.special.find((q) => q.id === specialGate.questionId)
    : null
  const specialGateQ2 = specialGate
    ? questions.special.find((q) => q.id === specialGate.followupQuestionId)
    : null

  let queue = specialGateQ1 ? insertAtRandom(mainQuestions, specialGateQ1) : mainQuestions
  let current = 0
  let answers = {}
  let specialActive = false

  const els = {
    fill: document.getElementById('progress-fill'),
    text: document.getElementById('progress-text'),
    qText: document.getElementById('question-text'),
    options: document.getElementById('options'),
    btnPrev: document.getElementById('btn-prev'),
    btnNext: document.getElementById('btn-next'),
    quizCard: document.querySelector('.quiz-card'),
  }

  function totalCount() {
    return queue.length
  }

  function updateProgress() {
    const pct = (current / totalCount()) * 100
    els.fill.style.width = pct + '%'
    els.text.textContent = `${current} / ${totalCount()}`
  }

  function updateControls() {
    // 后退按钮：只在非第一题时启用
    els.btnPrev.disabled = current === 0

    // 前进按钮：只有当前题有答案且不是最后一题时启用
    const currentQuestion = queue[current]
    const hasAnswer = currentQuestion && answers[currentQuestion.id] !== undefined
    els.btnNext.disabled = !hasAnswer || current === totalCount() - 1
  }

function renderQuestion(useFade = false) {
  const q = queue[current]
  els.qText.textContent = q.text
  updateProgress()
  updateControls()

  if (useFade) {
    els.options.style.pointerEvents = 'none'
    setTimeout(() => {
      els.options.style.pointerEvents = ''
    }, 150)
  }

  els.options.innerHTML = ''
  q.options.forEach((opt) => {
    const btn = document.createElement('button')
    btn.className = 'btn btn-option'
    btn.textContent = opt.label
    btn.type = 'button' // 明确按钮类型防止意外 submit
    if (answers[q.id] === opt.value) {
      btn.classList.add('selected')
    }
    btn.addEventListener('click', () => selectOption(q, opt))
    els.options.appendChild(btn)
  })
  setTimeout(() => {
    els.options.style.pointerEvents = ''
  }, 150)
}

function selectOption(question, option) {
  answers[question.id] = option.value

  if (
    specialGate &&
    specialGateQ2 &&
    question.id === specialGate.questionId &&
    option.value === specialGate.triggerValue
  ) {
    queue = insertAfter(queue, question.id, specialGateQ2)
  }

  if (
    specialGate &&
    question.id === specialGate.followupQuestionId &&
    option.value === specialGate.specialTriggerValue
  ) {
    specialActive = true
  }

  current++
  if (current >= totalCount()) {
    onComplete(answers, specialActive)
  } else {
    renderQuestion(true)
  }
}

function goToPrevious() {
  if (current > 0) {
    current--
    renderQuestion(false)
  }
}

function goToNext() {
  if (current < totalCount() - 1) {
    current++
    renderQuestion()
  } else if (current === totalCount() - 1) {
    onComplete(answers, specialActive)
  }
}

function start() {
  current = 0
  answers = {}
  specialActive = false
  queue = specialGateQ1 ? insertAtRandom(shuffle(questions.main), specialGateQ1) : shuffle(questions.main)
  renderQuestion()
}

els.btnPrev.addEventListener('click', goToPrevious)
els.btnNext.addEventListener('click', goToNext)

return { start, renderQuestion }
}
