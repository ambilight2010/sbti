import questions from '../../apps/sbti/questions.json'
import dimensions from '../../apps/sbti/dimensions.json'
import types from '../../apps/sbti/types.json'
import config from '../../apps/sbti/config.json'
import imageManifest from '../../apps/sbti/manifest.json'

const imageModules = import.meta.glob('../../apps/sbti/type-images/*.json')

export default {
  id: 'sbti',
  meta: {
    title: 'SBTI 人格测试',
    description: 'MBTI已经过时，SBTI来了。一个开源的娱乐性人格测试。',
    faviconEmoji: '🧩',
  },
  intro: {
    title: 'MBTI已经过时，<br/>SBTI来了。',
    credit: '开源项目 · 基于 B站UP主@蛆肉儿串儿 原创测试',
    note: '本测试仅供娱乐',
  },
  theme: {
    bg: '#f0f4f1',
    cardBg: '#ffffff',
    text: '#2c3e2d',
    textSecondary: '#6b7b6e',
    accent: '#4c6752',
    accentLight: '#e8f0ea',
    accentHover: '#3d5443',
    border: '#d8e0da',
    mediaFrameBg: 'rgba(232, 240, 234, 0.95)',
    muted: '#8a9a8c',
    watermark: '#aab8ac',
  },
  media: {
    type: 'image',
    manifest: imageManifest,
    imageModules,
    imageModulePrefix: '../../apps/sbti/type-images/',
  },
  specialGate: {
    questionId: 'drink_gate_q1',
    followupQuestionId: 'drink_gate_q2',
    triggerValue: 3,
    specialTriggerValue: 2,
  },
  resultRules: {
    hiddenTypeCode: 'DRUNK',
    hiddenMode: 'drunk',
    fallbackTypeCode: 'HHHH',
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
    footer: '人格测试 · SBTI · 仅供娱乐',
    leftQrText: '测测\n自己',
    rightQrText: '查看\n明细',
    ratingFilled: '★',
    ratingEmpty: '☆',
  },
  data: { questions, dimensions, types, config },
}
