import { answerSchema, type ParseRequest } from './answer'
import { instructions } from './prompt'

// 서버에서만 써요. 화면 코드에서 가져오지 않아요.

/** 모델 이름은 여기에만 적어요. 문장을 자주 틀리면 gemini-3.8-flash로 바꿔요 */
export const GEMINI_MODEL = 'gemini-3.5-flash-lite'

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions'

export function buildGeminiBody(request: ParseRequest) {
  return {
    model: GEMINI_MODEL,
    system_instruction: instructions,
    input: JSON.stringify(request),
    response_format: { type: 'text', mime_type: 'application/json', schema: answerSchema },
    // 적은 글을 Google의 대화 기록에 남기지 않아요.
    store: false,
  }
}

type Step = { type?: string; content?: { type?: string; text?: string }[] }

/** 답에서 JSON을 꺼내요. 읽을 수 없으면 null */
export function readGeminiBody(body: unknown): unknown {
  const steps = (body as { steps?: Step[] } | null)?.steps
  if (!Array.isArray(steps)) return null
  const text = steps
    .filter((s) => s?.type === 'model_output' && Array.isArray(s.content))
    .flatMap((s) => s.content!)
    .filter((c) => c?.type === 'text' && typeof c.text === 'string')
    .map((c) => c.text)
    .join('')
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export async function askGemini(request: ParseRequest, apiKey: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey, 'Api-Revision': '2026-05-20' },
    body: JSON.stringify(buildGeminiBody(request)),
    signal,
  })
  return response.ok ? readGeminiBody(await response.json()) : null
}
