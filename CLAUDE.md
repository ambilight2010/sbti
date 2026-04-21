# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Development
npm run dev        # Start Vite dev server (port 5173)

# Build
npm run build      # Production build to dist/
npm run preview    # Preview production build locally
```

## Architecture Overview

SBTI is a personality test app (parody of MBTI) built with vanilla JavaScript and Vite. No frontend framework - all DOM manipulation is done with native APIs.

### Project Structure

```
data/              # Test content (JSON data)
  questions.json   # 31 questions mapped to dimensions
  dimensions.json  # 15 dimensions across 5 models (S/E/A/Ac/So)
  types.json       # 27 personality types (25 standard + 2 special)
  config.json      # Scoring rules and display text
  type-images/     # JSON-encoded SVG images for each type

src/
  main.js          # Entry: routing, result hash decoding, quiz init
  engine.js        # Core scoring: calcDimensionScores, scoresToLevels, determineResult
  quiz.js          # Quiz flow: question shuffle, navigation, drink-gate logic
  result.js        # Result rendering, floating buttons, scroll handling
  share.js         # Canvas-based share image generation with QR codes
  chart.js         # Radar chart (Canvas API)
  type-image-loader.js  # Lazy load type images
  utils.js         # Helpers: shuffle, array insert utils
  style.css        # CSS variables for theming
```

### Key Concepts

**Scoring Algorithm** (src/engine.js):
1. Sum 2 questions per dimension → score 2-6
2. Convert to level: ≤3=L, 4=M, ≥5=H
3. Map to numeric: L=1, M=2, H=3
4. Calculate Manhattan distance to each type's 15-dimension pattern
5. Sort: distance asc → exact matches desc → similarity desc
6. Special overrides: "DRUNK" (if triggered) > "HHHH" (if similarity <60%)

**URL Result Sharing** (src/main.js):
- Results encoded to URL hash as Base64URL: `#result=<encoded>`
- Contains dimension levels and drunk flag
- Enables refresh persistence and direct linking to results

**Drink Gate** (config in data/config.json, logic in src/quiz.js):
- First drink question randomly inserted then triggers second drink question
- If both answered "Yes", sets isDrunk=true
- Causes result to be overridden with DRUNK type

**Floating Buttons** (src/result.js):
- Original buttons at bottom, floating copy appears when scrolling past threshold
- Scroll listener in result.js manages visibility
- Main.js must call `toggleFloatingButtons(false)` when navigating away from result

**Type Images**:
- Stored as JSON-encoded SVGs in data/type-images/
- Manifest file lists available images for preloading
- Loaded lazily when result displays

**Share Image** (src/share.js):
- Pure Canvas API generation (no DOM screenshot)
- Uses qrcode library for QR generation
- Toggle to include/exclude result detail QR code

### Important Implementation Notes

- Always use `type="module"` scripts; imports are bare module specifiers
- Result page hashchange listener handles browser back/forward
- CSS custom properties in :root define the color scheme
- Canvas operations account for DPR scaling for retina displays
- Scroll handler uses hysteresis to prevent flickering near threshold

## Deployment

GitHub Actions workflow at `.github/workflows/deploy.yml`:
- Triggers on push to `main`
- Outputs to `dist/` directory
- GitHub Pages configured for deployment (manual enable in Settings → Pages)
