// Keep each request well under Lambda's 6 MB limit: max 1024 px, JPEG quality 0.8.
export async function toJpegBase64(blob: Blob): Promise<string> {
  const img = await createImageBitmap(blob)
  const scale = Math.min(1, 1024 / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1]
}
