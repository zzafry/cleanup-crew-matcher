import { api, ApiError, sleep } from './api'
import { readBase64, toJpegBase64 } from './image'
import type { Sop } from './types'

// M6: copy an SOP file into numbered sections (a background job: long SOPs take a minute or two).
const DOCS: Record<string, string> = { pdf: 'pdf', docx: 'docx', doc: 'doc', txt: 'txt', md: 'md', html: 'html', htm: 'html' }

export async function readSop(f: File, onWait?: (seconds: number) => void): Promise<Sop> {
  const ext = f.name.split('.').pop()!.toLowerCase()
  const isImage = f.type.startsWith('image/')
  if (!isImage && !DOCS[ext]) throw new ApiError('Use a PDF, Word or text file, or a photo of the SOP.')
  const file = isImage ? { format: 'jpeg', data: await toJpegBase64(f, 2000) } : { format: DOCS[ext], data: await readBase64(f) }
  const { job_id } = await api<{ job_id: string }>('sop_start', { file }, 'English')
  for (let s = 0; s < 300; s += 3) {
    await sleep(3000)
    onWait?.(s + 3)
    const st = await api<{ status: string; result?: Sop; error?: string }>('job_status', { job_id }, 'English')
    if (st.status === 'done' && st.result) return st.result
    if (st.status === 'failed') throw new ApiError(st.error || 'The SOP could not be read.')
  }
  throw new ApiError('Reading the SOP took too long. Please try again.')
}
