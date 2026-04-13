import { shuffle, insertAtRandom, insertAfter } from './utils.js'

/**
 * 答题控制器
 */
export function createQuiz(questions, config, onComplete) {
  const mainQuestions = shuffle(questions.main)
  const drinkGateQ1 = questions.special.find((q) => q.id === config.drinkGate.questionId)
  const drinkGateQ2 = questions.special.find((q) => q.id === 'drink_gate_q2')

  let queue = insertAtRandom(mainQuestions, drinkGateQ1)
  let current = 0
  let answers = {}
  let isDrunk = false

  const els = {
    fill: document.getElementById('progress-fill'),
    text: document.getElementById('progress-text'),
    qText: document.getElementById('question-text'),
    options: document.getElementById('options'),
    btnPrev: document.getElementById('btn-prev'),
    btnNext: document.getElementById('btn-next'),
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

  function renderQuestion() {
    const q = queue[current]
    els.qText.textContent = q.text

    els.options.innerHTML = ''
    q.options.forEach((opt) => {
      const btn = document.createElement('button')
      btn.className = 'btn btn-option'
      btn.textContent = opt.label

      // 如果已经选择过此选项，高亮显示
      if (answers[q.id] === opt.value) {
        btn.classList.add('selected')
      }

      btn.addEventListener('click', () => selectOption(q, opt))
      els.options.appendChild(btn)
    })

    updateProgress()
    updateControls()
  }

  function selectOption(question, option) {
    answers[question.id] = option.value

    // 酒鬼门：如果选了"饮酒"，插入追问
    if (question.id === config.drinkGate.questionId && option.value === config.drinkGate.triggerValue) {
      queue = insertAfter(queue, question.id, drinkGateQ2)
    }

    // 酒鬼检测
    if (question.id === 'drink_gate_q2' && option.value === config.drinkGate.drunkTriggerValue) {
      isDrunk = true
    }

    // 自动进到下一题
    current++
    if (current >= totalCount()) {
      onComplete(answers, isDrunk)
    } else {
      // 切题前临时禁用选项容器的事件，防止新渲染的按钮被误触发:active状态
      els.options.style.pointerEvents = 'none'
      renderQuestion()
      // 用requestAnimationFrame恢复事件处理，确保浏览器已完成重排
      requestAnimationFrame(() => {
        els.options.style.pointerEvents = 'auto'
      })
    }
  }

  function goToPrevious() {
    if (current > 0) {
      current--
      renderQuestion()
    }
  }

  function goToNext() {
    if (current < totalCount() - 1) {
      current++
      renderQuestion()
    } else if (current === totalCount() - 1) {
      onComplete(answers, isDrunk)
    }
  }

  function start() {
    current = 0
    answers = {}
    isDrunk = false
    queue = insertAtRandom(shuffle(questions.main), drinkGateQ1)
    renderQuestion()
  }

  // 绑定按钮事件
  els.btnPrev.addEventListener('click', goToPrevious)
  els.btnNext.addEventListener('click', goToNext)

  return { start, renderQuestion }
}
