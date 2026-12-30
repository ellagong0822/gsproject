import { createDraft, type Draft } from '@/lib/domain/draft'
import { listReceivables, type Sender } from '@/lib/domain/settle'
import type { DateString, Ledger, Won } from '@/lib/domain/types'
import type { Answer, EntryAnswer, UnsupportedReason } from './answer'

/** AI의 답을 받은 뒤 보여줄 화면 */
export type NextStep =
  /** 1-1에 이유와 예시 */
  | { kind: 'unsupported'; reason: UnsupportedReason }
  /** 정산 (3-2 ~ 3-5) */
  | { kind: 'settle'; senders: Sender[]; amount: Won | null }
  /** 1-4 */
  | { kind: 'ask-amount'; answer: EntryAnswer }
  /** 수입 글에 받을 돈이 있는 친구가 있어요 (IN-14) */
  | { kind: 'ask-settle'; answer: EntryAnswer; names: string[] }
  /** 1-7 */
  | { kind: 'ask-category'; draft: Draft; newCategory: string }
  /** 1-3 */
  | { kind: 'result'; draft: Draft }

type Context = {
  text: string
  /** 글에 날짜가 있어도 앱이 정한 날짜를 써요 (IN-02) */
  date: DateString
  ledger: Ledger
  /** 정산이 아니라 수입이라고 사용자가 답했어요 */
  incomeConfirmed?: boolean
}

export function nextStep(answer: Answer, context: Context): NextStep {
  if (answer.type === 'unsupported') return { kind: 'unsupported', reason: answer.reason }

  if (answer.type === 'settlement') {
    const senders = answer.people.map((p) => ({ name: p.name, amount: p.fixedAmount }))
    const known = senders.length > 0 && senders.every((s) => s.amount !== null)
    const sum = senders.reduce((total, s) => total + (s.amount ?? 0), 0)
    return { kind: 'settle', senders, amount: answer.amount ?? (known ? sum : null) }
  }

  if (answer.amount === null) return { kind: 'ask-amount', answer }

  if (answer.type === 'income' && !context.incomeConfirmed) {
    const names = listReceivables(context.ledger)
      .map((r) => r.name)
      .filter((name) => context.text.includes(name))
    if (names.length > 0) return { kind: 'ask-settle', answer, names }
  }

  const draft = createDraft(context.date, {
    type: answer.type,
    amount: answer.amount,
    category: answer.category,
    memo: answer.memo,
    split: answer.split,
    people:
      answer.type === 'expense'
        ? answer.people.map((p) => ({
            shareId: null,
            name: p.name,
            amount: p.fixedAmount,
            fixed: p.fixedAmount !== null,
          }))
        : [],
    needsCheck: answer.needsCheck,
    sourceText: context.text,
  })
  return answer.newCategory === null
    ? { kind: 'result', draft }
    : { kind: 'ask-category', draft, newCategory: answer.newCategory }
}
