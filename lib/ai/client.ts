import { listCategories } from '@/lib/domain/category'
import type { Ledger } from '@/lib/domain/types'
import { readAnswer, type Answer, type ParseRequest } from './answer'

export const AI_TIMEOUT_MS = 10_000

/** 적은 글과 항목 이름만 보내요. 실패하면 이유와 상관없이 null이고, 화면은 직접 입력으로 바뀌어요. */
export async function parseText(text: string, ledger: Ledger): Promise<Answer | null> {
  const request: ParseRequest = {
    text: text.trim(),
    expenseCategories: listCategories(ledger, 'expense'),
    incomeCategories: listCategories(ledger, 'income'),
  }
  try {
    const response = await fetch('/api/parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    })
    if (!response.ok) return null
    const body: unknown = await response.json()
    return readAnswer((body as { answer?: unknown } | null)?.answer, request)
  } catch {
    return null
  }
}
