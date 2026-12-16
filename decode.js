
function bytes64(data) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(data)
  const chars = atob(data),
    bytes = new Uint8Array(chars.length)
  for (let i = 0; i < bytes.length; i++) bytes[i] = chars.charCodeAt(i)
  return bytes
}
function bitmapFromURL(url) {
  const bytes = bytes64(url.slice(url.indexOf(',') + 1))
  return createImageBitmap(new Blob([bytes], { type: 'image/webp' }), {
    imageOrientation: 'flipY',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  })
}
async function decodeMap(id, url) {
  const bitmap = await bitmapFromURL(url)
  if (id === 'sky') return bitmap
  const { width, height } = bitmap
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.drawImage(bitmap, 0, 0)
  bitmap.close()
  const { data } = context.getImageData(0, 0, width, height)
  return { width, height, data: new Uint8Array(data.buffer) }
}

function decodeBatch({ data }) {
  Promise.all(
    Object.entries(data).map(async ([id, url]) => {
      const image = await decodeMap(id, url)
      self.postMessage({ id, image }, [id === 'sky' ? image : image.data.buffer])
    }),
  ).then(
    () => self.postMessage({ complete: true }),
    (error) => self.postMessage({ failed: error.message }),
  )
}

self.onmessage = decodeBatch
