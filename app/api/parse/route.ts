import { readRequest } from '@/lib/ai/answer'
import { AI_TIMEOUT_MS } from '@/lib/ai/client'
import { askGemini } from '@/lib/ai/gemini'

export const maxDuration = 15

const fail = (status: number, error: string) => Response.json({ error }, { status })

/** 글을 전달만 해요. 저장하지 않고, 글이나 오류 내용을 로그에 남기지 않아요. */
export async function POST(request: Request) {
  const input = readRequest(await request.json().catch(() => null))
  if (input === null) return fail(400, 'bad_request')

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return fail(503, 'ai_unavailable')

  try {
    const answer = await askGemini(input, apiKey, AbortSignal.timeout(AI_TIMEOUT_MS))
    return answer === null ? fail(502, 'ai_failed') : Response.json({ answer })
  } catch {
    return fail(502, 'ai_failed')
  }
}
