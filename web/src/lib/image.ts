// Keep each request well under Lambda's 6 MB limit: max 1024 px (larger for handwriting), JPEG quality 0.8.
export async function toJpegBase64(blob: Blob, maxSide = 1024): Promise<string> {
  const img = await createImageBitmap(blob)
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
