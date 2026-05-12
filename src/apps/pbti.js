import questions from '../../apps/pbti/questions.json'
import dimensions from '../../apps/pbti/dimensions.json'
import types from '../../apps/pbti/types.json'
import config from '../../apps/pbti/config.json'

export default {
  id: 'pbti',
  meta: {
    title: 'PBTI 宠物人格测试',
    description: 'MBTI过时了，PBTI来了！测测你家猫狗到底是啥人格，一个不正经的宠物行为类型测试。',
    faviconEmoji: '🐾',
  },
  intro: {
    icon: '🐱🐶',
    title: 'MBTI过时了，<br/>PBTI来了。',
    subtitle: '测测你家猫/狗的隐藏人格',
    credit: '开源项目 · 灵感来自 SBTI · 纯属娱乐',
    note: '本测试仅供娱乐，别用它来给宠物相亲、择校、看八字或写进领养简历。',
  },
  theme: {
    bg: '#fff8f0',
    cardBg: '#ffffff',
    text: '#3d2c1e',
    textSecondary: '#8a7a6e',
    accent: '#e87d3e',
    accentLight: '#fff0e5',
    accentHover: '#d46a2c',
    border: '#e8ddd0',
    mediaFrameBg: 'rgba(255, 240, 229, 0.95)',
    muted: '#b0a090',
    watermark: '#c0b0a0',
  },
  media: {
    type: 'emoji',
  },
  specialGate: {
    questionId: 'escape_gate_q1',
    followupQuestionId: 'escape_gate_q2',
    triggerValue: 3,
    specialTriggerValue: 2,
  },
  resultRules: {
    hiddenTypeCode: 'ESCAP-ER',
    hiddenMode: 'escaper',
    fallbackTypeCode: 'RANDO-M',
    fallbackMode: 'fallback',
    fallbackThreshold: config.scoring.fallbackThreshold,
  },
  resultLabels: {
    hiddenKicker: '隐藏人格已激活',
    fallbackKicker: '系统强制兜底',
    secondaryLabel: '次要匹配',
    dimensionsTitle: '十五维度评分',
    topTitle: '最佳匹配 TOP 5',
  },
  share: {
    footer: '宠物人格测试 · PBTI · 仅供娱乐',
    leftQrText: '测测\n你家',
    rightQrText: '查看\n明细',
    ratingFilled: '🐾',
    ratingEmpty: '·',
  },
  data: { questions, dimensions, types, config },
}
