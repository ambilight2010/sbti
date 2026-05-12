const imageCache = new Map()

export function preloadTypeImage(appId, media, code) {
  if (!code) return Promise.resolve(null)
  return loadTypeImage(appId, media, code)
}

export async function loadTypeImage(appId, media, code) {
  if (!code) return null
  const cacheKey = `${appId}:${code}`
  if (imageCache.has(cacheKey)) return imageCache.get(cacheKey)

  const file = media?.manifest?.[code]
  if (!file) {
    imageCache.set(cacheKey, null)
    return null
  }

  const loader = media.imageModules?.[`${media.imageModulePrefix}${file}`]
  if (!loader) {
    imageCache.set(cacheKey, null)
    return null
  }

  const image = loader().then((module) => module.default)
  imageCache.set(cacheKey, image)
  return image
}
