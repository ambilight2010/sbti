import manifest from '../data/type-images/manifest.json'

const imageModules = import.meta.glob('../data/type-images/*.json')
const imageCache = new Map()

export function preloadTypeImage(code) {
  if (!code) return Promise.resolve(null)
  return loadTypeImage(code)
}

export async function loadTypeImage(code) {
  if (!code) return null
  if (imageCache.has(code)) return imageCache.get(code)

  const file = manifest[code]
  if (!file) {
    imageCache.set(code, null)
    return null
  }

  const loader = imageModules[`../data/type-images/${file}`]
  if (!loader) {
    imageCache.set(code, null)
    return null
  }

  const image = loader().then((module) => module.default)
  imageCache.set(code, image)
  return image
}
