// M8: iPhone HEIC photos. Safari decodes them itself; other browsers load a HEIC decoder only when they need it.
const HEIC = /\.(heic|heif)$/i
export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif'
export const isImageFile = (f: File) => f.type.startsWith('image/') || HEIC.test(f.name) // Windows gives .heic no type

async function decode(blob: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(blob)
  } catch (e) {
    if (!/hei[cf]/i.test(blob.type) && !(blob instanceof File && HEIC.test(blob.name))) throw e
    const { heicTo } = await import('heic-to') // ~2.5 MB, so loaded only for a HEIC photo this browser cannot read
    return heicTo({ blob, type: 'bitmap' })
  }
}

// Keep each request well under Lambda's 6 MB limit: max 1024 px (larger for handwriting), JPEG quality 0.8.
export async function toJpegBase64(blob: Blob, maxSide = 1024): Promise<string> {
  const img = await decode(blob)
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1]
}

export const readBase64 = (f: Blob) => new Promise<string>((ok, fail) => {
  const r = new FileReader()
  r.onload = () => ok(String(r.result).split(',')[1])
  r.onerror = fail
  r.readAsDataURL(f)
})
