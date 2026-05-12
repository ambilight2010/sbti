# SBTI / PBTI 多变体架构说明

本文档说明当前项目如何把 SBTI 和 PBTI 收敛到同一套代码里，以及后续如何新增一个新的 `*bti` 变体。

## 项目目标

项目本质是一个可配置的娱乐人格测试引擎：

1. 用户回答一组题目。
2. 每道题把分值记到某个维度。
3. 每个维度汇总成 `L / M / H` 等级。
4. 用户的 15 维等级向量与类型库中的 `pattern` 做曼哈顿距离匹配。
5. 渲染结果页、雷达图、最佳匹配列表和分享图。

SBTI 和 PBTI 的核心流程一致，差异主要是：

- 首页标题、说明、favicon。
- 主题色和少量视觉风格。
- 题目、维度说明、类型文案。
- 隐藏人格触发规则和兜底类型。
- 结果主视觉使用图片还是 emoji。
- 分享图底部文案、二维码提示、评分符号。

因此当前架构把“流程逻辑”放在 `src/`，把“变体数据和配置”放在 `apps/<appId>/` 与 `src/apps/<appId>.js`。

## 目录结构

```text
.
├── apps/
│   ├── sbti/
│   │   ├── config.json
│   │   ├── dimensions.json
│   │   ├── questions.json
│   │   ├── types.json
│   │   ├── manifest.json
│   │   └── type-images/
│   └── pbti/
│       ├── config.json
│       ├── dimensions.json
│       ├── questions.json
│       └── types.json
├── src/
│   ├── apps/
│   │   ├── sbti.js
│   │   ├── pbti.js
│   │   └── dev-router.js
│   ├── main.js
│   ├── quiz.js
│   ├── engine.js
│   ├── result.js
│   ├── share.js
│   ├── chart.js
│   ├── type-image-loader.js
│   └── style.css
├── scripts/
│   └── build-all.js
├── vite.config.js
└── index.html
```

关键约定：

- `apps/<appId>/` 放纯数据，尽量保持 JSON。
- `src/apps/<appId>.js` 是该变体的装配层，负责把 JSON、主题、隐藏规则、分享图规则组合成一个 app 配置对象。
- `src/main.js` 只从 `@app` 读取当前变体，不直接 import 某个具体变体。
- `vite.config.js` 在构建时把 `@app` 指向对应的 `src/apps/<appId>.js`。
- `npm run dev` 下，`@app` 指向 `src/apps/dev-router.js`，可以按 URL 第一段切换变体。

## 运行和构建

开发：

```bash
npm run dev
```

访问：

- `http://localhost:5173/`：默认 SBTI。
- `http://localhost:5173/sbti/`：SBTI。
- `http://localhost:5173/pbti/`：PBTI。

也可以只开发某一个变体：

```bash
npm run dev:sbti
npm run dev:pbti
```

生产构建：

```bash
npm run build
```

输出：

```text
dist/
├── index.html
├── sbti/
│   ├── index.html
│   └── assets/
└── pbti/
    ├── index.html
    └── assets/
```

`dist/index.html` 只是一个轻量入口，默认跳转到 `./sbti/`。实际部署时可以直接部署整个 `dist/`，也可以单独部署其中某个子目录。

## 核心模块职责

### `src/main.js`

应用入口。它负责：

- 读取 `@app` 当前变体配置。
- 设置页面标题、描述、favicon。
- 把首页、答题页、结果页的 DOM shell 渲染出来。
- 初始化答题流程。
- 把结果编码到 URL hash，支持刷新和分享链接恢复。
- 根据当前变体决定结果媒体如何加载。

### `src/quiz.js`

答题控制器。它负责：

- 随机打乱主问题。
- 随机插入第一道特殊门控题。
- 在满足条件时插入第二道特殊门控题。
- 记录答案和隐藏人格是否激活。
- 完成答题后把答案交给 `main.js`。

特殊题规则不写死 `drinkGate` 或 `escapeGate`，而是读取 `app.specialGate`。

### `src/engine.js`

评分和匹配引擎，保持纯函数。它负责：

- `calcDimensionScores`：按维度累加题目分值。
- `scoresToLevels`：把原始分映射成 `L / M / H`。
- `matchType`：计算用户等级向量与某个类型 pattern 的距离。
- `determineResult`：排序、隐藏人格覆盖、兜底类型覆盖。

隐藏人格和兜底类型不写死，由 `app.resultRules` 提供。

### `src/result.js`

结果页渲染。它负责：

- 显示主结果、匹配度、描述、次要匹配。
- 渲染雷达图和维度详情。
- 渲染 TOP 5 匹配列表。
- 处理分享按钮。
- 根据 `app.media.type` 显示图片或 emoji。

### `src/share.js`

分享图生成模块，使用 Canvas。它负责：

- 创建分享弹层。
- 绘制背景、主视觉、类型代码、匹配度、简介、评分符号、描述、二维码和水印。
- 使用 `app.theme` 和 `app.share` 控制颜色和文案。

注意：Canvas 状态会继承，新增绘制分支时应使用 `ctx.save()` / `ctx.restore()` 包住局部状态，避免影响后续文字排版。

### `src/chart.js`

雷达图渲染。颜色从 CSS 变量读取，因此不同变体可以复用同一套绘图逻辑。

### `src/type-image-loader.js`

结果图片懒加载器。目前主要服务 SBTI。图片型变体需要在 `app.media` 中提供：

- `manifest`
- `imageModules`
- `imageModulePrefix`

emoji 型变体不需要这个模块参与。

## App 配置结构

每个 `src/apps/<appId>.js` 默认导出一个对象，形状大致如下：

```js
export default {
  id: 'pbti',
  meta: {
    title: 'PBTI 宠物人格测试',
    description: '...',
    faviconEmoji: '🐾',
  },
  intro: {
    icon: '🐱🐶',
    title: 'MBTI过时了，<br/>PBTI来了。',
    subtitle: '测测你家猫/狗的隐藏人格',
    credit: '开源项目 · 灵感来自 SBTI · 纯属娱乐',
    note: '本测试仅供娱乐...',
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
    fallbackThreshold: 60,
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
```

## 数据文件说明

### `questions.json`

包含主问题和特殊问题。

主问题示例：

```json
{
  "id": "q1",
  "dim": "S1",
  "text": "题目文本",
  "options": [
    { "label": "低倾向选项", "value": 1 },
    { "label": "中倾向选项", "value": 2 },
    { "label": "高倾向选项", "value": 3 }
  ]
}
```

要求：

- `dim` 必须出现在 `dimensions.order` 中。
- 每个维度建议保持 2 道主问题，这样当前阈值 `2-3=L, 4=M, 5-6=H` 才合理。
- 如果每个维度题目数变化，需要同步调整 `config.scoring.levelThresholds`。

特殊题示例：

```json
{
  "id": "escape_gate_q1",
  "kind": "escape_gate",
  "text": "特殊题 1",
  "options": [
    { "label": "不会", "value": 1 },
    { "label": "偶尔", "value": 2 },
    { "label": "会", "value": 3 }
  ]
}
```

第二道特殊题的 id 需要与 `app.specialGate.followupQuestionId` 一致。

### `dimensions.json`

定义维度顺序和每个维度的显示文案。

`order` 非常重要，类型 pattern、用户结果编码、雷达图、匹配算法都按这个顺序解释 15 个维度。

### `types.json`

包含标准类型和特殊类型。

标准类型示例：

```json
{
  "code": "TYPE-X",
  "pattern": "HHH-HMH-MHH-HHH-MHM",
  "cn": "类型名",
  "emoji": "✨",
  "intro": "一句话简介",
  "desc": "详细描述"
}
```

要求：

- `pattern` 去掉 `-` 后长度应等于 `dimensions.order.length`。
- 每个字符只能是 `L`、`M`、`H`。
- 如果是图片型结果，`code` 要能在 `manifest.json` 找到对应图片 JSON。
- 如果是 emoji 型结果，建议每个类型提供 `emoji` 字段。

特殊类型不需要 `pattern`，但 `code` 必须与 `app.resultRules.hiddenTypeCode` 或 `app.resultRules.fallbackTypeCode` 对得上。

### `config.json`

目前主要放评分阈值和展示备注。

```json
{
  "scoring": {
    "levelThresholds": {
      "L": [2, 3],
      "M": [4, 4],
      "H": [5, 6]
    },
    "fallbackThreshold": 60
  },
  "display": {
    "funNote": "...",
    "funNoteSpecial": "..."
  }
}
```

`display.funNote` 和 `display.funNoteSpecial` 会显示在结果页底部。

## 新增一个 `*bti` 的步骤

以下假设要新增 `xbti`。

### 1. 新增数据目录

创建：

```text
apps/xbti/
├── config.json
├── dimensions.json
├── questions.json
└── types.json
```

可以先复制 `apps/pbti/` 或 `apps/sbti/`，再替换内容。

如果 `xbti` 使用图片作为结果主视觉，还需要：

```text
apps/xbti/
├── manifest.json
└── type-images/
```

### 2. 新增变体装配文件

创建 `src/apps/xbti.js`。

emoji 型可以参考 `src/apps/pbti.js`：

```js
import questions from '../../apps/xbti/questions.json'
import dimensions from '../../apps/xbti/dimensions.json'
import types from '../../apps/xbti/types.json'
import config from '../../apps/xbti/config.json'

export default {
  id: 'xbti',
  meta: {
    title: 'XBTI 测试',
    description: '...',
    faviconEmoji: '✨',
  },
  intro: {
    icon: '✨',
    title: 'XBTI来了。',
    subtitle: '...',
    credit: '...',
    note: '本测试仅供娱乐',
  },
  theme: {
    bg: '#f7f7f7',
    cardBg: '#ffffff',
    text: '#222222',
    textSecondary: '#666666',
    accent: '#3366cc',
    accentLight: '#eaf0ff',
    accentHover: '#234c99',
    border: '#dce3f3',
    mediaFrameBg: 'rgba(234, 240, 255, 0.95)',
    muted: '#888888',
    watermark: '#aaaaaa',
  },
  media: { type: 'emoji' },
  specialGate: {
    questionId: 'xbti_gate_q1',
    followupQuestionId: 'xbti_gate_q2',
    triggerValue: 3,
    specialTriggerValue: 2,
  },
  resultRules: {
    hiddenTypeCode: 'HIDDEN',
    hiddenMode: 'hidden',
    fallbackTypeCode: 'RANDOM',
    fallbackMode: 'fallback',
    fallbackThreshold: config.scoring.fallbackThreshold,
  },
  resultLabels: {
    hiddenKicker: '隐藏类型已激活',
    fallbackKicker: '系统强制兜底',
    secondaryLabel: '次要匹配',
    dimensionsTitle: '十五维度评分',
    topTitle: '最佳匹配 TOP 5',
  },
  share: {
    footer: 'XBTI · 仅供娱乐',
    leftQrText: '测测\n自己',
    rightQrText: '查看\n明细',
    ratingFilled: '★',
    ratingEmpty: '☆',
  },
  data: { questions, dimensions, types, config },
}
```

图片型可以参考 `src/apps/sbti.js`，额外增加：

```js
import imageManifest from '../../apps/xbti/manifest.json'

const imageModules = import.meta.glob('../../apps/xbti/type-images/*.json')

// app.media
media: {
  type: 'image',
  manifest: imageManifest,
  imageModules,
  imageModulePrefix: '../../apps/xbti/type-images/',
}
```

### 3. 注册 dev 路由

修改 `src/apps/dev-router.js`：

```js
import xbti from './xbti.js'

const apps = { sbti, pbti, xbti }
```

然后开发环境可访问：

```text
http://localhost:5173/xbti/
```

### 4. 注册构建元信息

修改 `vite.config.js` 的 `apps`：

```js
const apps = {
  sbti: { ... },
  pbti: { ... },
  xbti: {
    title: 'XBTI 测试',
    description: '...',
    faviconEmoji: '✨',
  },
}
```

这会影响构建出来的 `index.html` 标题、描述和 favicon。

### 5. 加入批量构建

修改 `scripts/build-all.js`：

```js
const apps = ['sbti', 'pbti', 'xbti']
```

如果希望 `dist/index.html` 也展示 `xbti` 链接，同步修改该文件底部写入的 HTML。

### 6. 可选：添加 npm script

修改 `package.json`：

```json
{
  "scripts": {
    "dev:xbti": "SBTI_APP=xbti vite",
    "build:xbti": "SBTI_APP=xbti vite build"
  }
}
```

这不是必须的。`npm run dev` + `/xbti/` 已经能开发，`npm run build` 也能批量构建。

## 新增变体检查清单

新增一个 `*bti` 后，至少检查这些点：

- `dimensions.order` 的长度与所有标准类型 `pattern` 长度一致。
- 每道主问题的 `dim` 都存在于 `dimensions.definitions`。
- 每个维度的主问题数量与 `config.scoring.levelThresholds` 匹配。
- `specialGate.questionId` 和 `specialGate.followupQuestionId` 在 `questions.special` 中存在。
- `resultRules.hiddenTypeCode` 和 `resultRules.fallbackTypeCode` 在 `types.special` 中存在。
- emoji 型结果每个类型都有 `emoji`，图片型结果每个类型都能通过 `manifest.json` 找到图片。
- `npm run dev` 下访问 `/<appId>/` 正确。
- `npm run build` 成功，并生成 `dist/<appId>/`。
- 分享图中的主视觉、标题、匹配度、二维码、水印没有重叠。

## 部署建议

当前推荐使用“多个静态子目录”的方式：

```text
https://example.com/sbti/
https://example.com/pbti/
https://example.com/xbti/
```

优点：

- URL 清晰，分享链接稳定。
- 每个变体可独立缓存。
- 不需要服务器做复杂路由。
- 不会让 PBTI 携带 SBTI 图片等无关资产。

如果以后有大量变体，也可以考虑运行时按 path 动态加载配置，但那会让入口包和路由逻辑更复杂。当前规模下，按子目录构建更直观。

## 常见坑

### dev 下 `/pbti/` 显示 SBTI

如果发生这个问题，先确认 `vite.config.js` 在 `command === 'serve' && !process.env.SBTI_APP` 时把 `@app` 指向 `src/apps/dev-router.js`。如果使用 `npm run dev:sbti`，则会强制使用 SBTI，这是预期行为。

### 分享图间距不一致

Canvas 状态会持续影响后续绘制。新增主视觉绘制逻辑时，应使用：

```js
ctx.save()
// local drawing state
ctx.restore()
```

尤其注意 `textBaseline`、`textAlign`、`font`、`fillStyle`、`strokeStyle`。

### PBTI 构建里出现 SBTI 图片资产

图片 glob 不要写成宽泛的 `../apps/*/type-images/*.json`。应在对应变体的 `src/apps/<appId>.js` 里声明本变体自己的 `import.meta.glob`，这样 Vite 才能只打包当前变体用到的图片。

### 结果 URL 兼容

结果页 hash 中会编码 15 维等级和特殊人格激活状态。当前解码逻辑兼容旧字段 `d`，新字段使用 `s`。新增变体时只要维度顺序不变，分享链接恢复逻辑无需改动。
