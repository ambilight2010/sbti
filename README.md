# SBTI / PBTI 测试合集

> MBTI 已经过时，SBTI 来了。后来又有了宠物版 PBTI。

这是一个开源的娱乐性人格测试项目。SBTI 基于 B站UP主 [@蛆肉儿串儿](https://space.bilibili.com/417038183) 的原创测试；PBTI 是在同一套测试引擎上扩展出的宠物行为类型测试。

项目现在支持多个 `*bti` 变体：核心答题、评分、结果页、雷达图、分享图逻辑共用，题目、类型、主题、隐藏规则等差异通过配置和数据文件注入。

## 在线体验

- SBTI：`/sbti/`
- PBTI：`/pbti/`

如果部署整个 `dist/`，根路径会默认跳转到 `./sbti/`。

## 特性

- **多变体架构**：SBTI、PBTI 共用同一套 `src/` 逻辑。
- **数据驱动**：题目、维度、类型、评分阈值都放在 `apps/<appId>/`。
- **15 维匹配**：基于 `L / M / H` 维度向量和曼哈顿距离计算匹配度。
- **隐藏人格与兜底类型**：每个变体可配置自己的特殊门控题和兜底规则。
- **结果主视觉可切换**：支持图片型结果和 emoji 型结果。
- **分享图生成**：使用 Canvas 生成带二维码的结果分享图。
- **静态部署友好**：一次 `npm run build` 输出 `dist/sbti/` 和 `dist/pbti/`。

## 项目结构

```text
├── apps/                     # 各变体的数据
│   ├── sbti/
│   │   ├── questions.json    # 题目
│   │   ├── dimensions.json   # 维度定义
│   │   ├── types.json        # 类型库
│   │   ├── config.json       # 评分和展示配置
│   │   ├── manifest.json     # 结果图片索引
│   │   └── type-images/      # SBTI 结果图片数据
│   └── pbti/
│       ├── questions.json
│       ├── dimensions.json
│       ├── types.json
│       └── config.json
├── src/
│   ├── apps/                 # 变体装配配置
│   │   ├── sbti.js
│   │   ├── pbti.js
│   │   └── dev-router.js
│   ├── main.js               # 应用入口和页面 shell
│   ├── quiz.js               # 答题流程
│   ├── engine.js             # 评分和匹配算法
│   ├── result.js             # 结果页渲染
│   ├── share.js              # 分享图 Canvas
│   ├── chart.js              # 雷达图 Canvas
│   ├── type-image-loader.js  # 图片型结果懒加载
│   └── style.css             # 共用样式与主题变量
├── docs/
│   ├── analysis.md
│   └── multi-bti-architecture.md
├── scripts/
│   └── build-all.js
├── vite.config.js
└── index.html
```

## 快速开始

```bash
npm install
npm run dev
```

开发环境访问：

- `http://localhost:5173/`：默认 SBTI
- `http://localhost:5173/sbti/`：SBTI
- `http://localhost:5173/pbti/`：PBTI

也可以强制只开发某一个变体：

```bash
npm run dev:sbti
npm run dev:pbti
```

## 构建

```bash
npm run build
```

构建结果：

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

单独构建：

```bash
npm run build:sbti
npm run build:pbti
```

## 如何扩展一个新的 `*bti`

新增变体时主要做五件事：

1. 新增 `apps/<appId>/`，放 `questions.json`、`dimensions.json`、`types.json`、`config.json`。
2. 新增 `src/apps/<appId>.js`，配置 meta、首页文案、主题色、媒体类型、隐藏规则、分享图文案。
3. 在 `src/apps/dev-router.js` 注册新变体，让 `npm run dev` 可通过 `/<appId>/` 访问。
4. 在 `vite.config.js` 的 `apps` 对象里注册标题、描述和 favicon。
5. 在 `scripts/build-all.js` 的数组里加入新 appId，让 `npm run build` 输出 `dist/<appId>/`。

详细步骤和检查清单见 [多变体架构说明](docs/multi-bti-architecture.md)。

## 评分算法

1. 每道主问题把 `value` 计入对应维度。
2. 每个维度汇总原始分。
3. 根据 `config.scoring.levelThresholds` 映射为 `L / M / H`。
4. 按 `dimensions.order` 生成用户等级向量。
5. 与每个标准类型的 `pattern` 计算曼哈顿距离。
6. 按距离、精准命中数、相似度排序。
7. 应用当前变体的隐藏人格和兜底类型规则。

SBTI 的数据分析详见 [数据分析报告](docs/analysis.md)。

## 部署

推荐部署整个 `dist/` 到任意静态托管服务：

```bash
npm run build
```

部署后可通过子目录访问：

```text
https://example.com/sbti/
https://example.com/pbti/
```

这种方式路径清晰、分享链接稳定，也能避免不同变体互相携带无关资产。

## 技术栈

- [Vite](https://vitejs.dev/)：构建工具
- 原生 JavaScript：无前端框架
- Canvas API：雷达图和分享图
- CSS Custom Properties：主题化
- QRCode：分享图二维码生成

## 致谢

- SBTI 原创测试：B站UP主 [@蛆肉儿串儿](https://space.bilibili.com/417038183)（UID: 417038183）
- 原版地址：[B站 SBTI 测试页面](https://www.bilibili.com/blackboard/era/VxiCX2CRqcqzPK9F.html)

## 声明

本测试仅供娱乐，请勿用于任何严肃场景。本项目为开源二创，如有侵权请联系删除。

## License

[MIT](LICENSE)
