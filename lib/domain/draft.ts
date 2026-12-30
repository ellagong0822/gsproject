import { summarizeShare } from './expense'
import { splitExpense } from './split'
import type { CheckReason, DateString, Expense, Income, Ledger, Share, Won } from './types'
import { validateAmount, validateExpense } from './validate'

// 저장하기 전, 입력 칸에 있는 값 (화면 1-3, 1-5, 2-3).

export const MAX_CATEGORY_LENGTH = 10

export type DraftPerson = {
  /** 이미 저장한 몫이면 그 id */
  shareId: string | null
  name: string
  /** 칸이 비어 있으면 null */
  amount: Won | null
  /** 직접 고쳤거나 글에서 정해진 몫. 다시 나눌 때 그대로 둬요 */
  fixed: boolean
}

export type Draft = {
  type: 'expense' | 'income'
  /** 고치는 기록의 id. 새 기록이면 null */
  id: string | null
  amount: Won | null
  date: DateString
  category: string | null
  /** 특별지출인지 직접 고른 값. null이면 항목을 따라가요 */
  special: boolean | null
  memo: string
  split: boolean
  people: DraftPerson[]
  needsCheck: CheckReason[]
  sourceText: string | null
}

export function createDraft(date: DateString, values: Partial<Draft> = {}): Draft {
  return resplit({
    type: 'expense',
    id: null,
    amount: null,
    date,
    category: null,
    special: null,
    memo: '',
    split: false,
    people: [],
    needsCheck: [],
    sourceText: null,
    ...values,
  })
}

export function draftFromEntry(ledger: Ledger, entry: Expense | Income): Draft {
  const shares = entry.type === 'expense' ? ledger.shares.filter((s) => s.expenseId === entry.id) : []
  return {
    type: entry.type,
    id: entry.id,
    amount: entry.amount,
    date: entry.date,
    category: entry.category,
    special: entry.type === 'expense' ? (entry.special ?? null) : null,
    memo: entry.memo,
    split: shares.length > 0,
    people: shares.map((s) => ({ shareId: s.id, name: s.name, amount: s.amount, fixed: true })),
    needsCheck: entry.needsCheck,
    sourceText: entry.sourceText,
  }
}

/** 저장하기 전에만 다시 나눠요. 저장한 뒤에는 친구 몫을 그대로 두고 내 몫만 바뀌어요 (PRD 6장). */
function resplit(draft: Draft): Draft {
  if (draft.id !== null) return draft
  const result = splitExpense(
    draft.amount ?? 0,
    draft.people.map((p) => ({ name: p.name, fixedAmount: p.fixed ? (p.amount ?? 0) : null })),
  )
  return {
    ...draft,
    // 정해진 몫이 결제한 금액보다 크면 나눌 돈이 없어요. 이유는 draftIssues가 알려줘요.
    people: draft.people.map((p, i) => (p.fixed ? p : { ...p, amount: result?.shares[i].amount ?? 0 })),
  }
}

export const setAmount = (draft: Draft, amount: Won | null) => resplit({ ...draft, amount })

export function setType(draft: Draft, type: Draft['type']): Draft {
  return type === draft.type ? draft : { ...draft, type, category: null, special: null, split: false, needsCheck: [] }
}

export const confirmCheck = (draft: Draft, reason: CheckReason): Draft => ({
  ...draft,
  needsCheck: draft.needsCheck.filter((r) => r !== reason),
})

/** 해당 칸을 고치면 확인 필요도 없어져요 (IN-06) */
export const setCategory = (draft: Draft, category: string | null) =>
  confirmCheck({ ...draft, category }, 'category')

export const setSplit = (draft: Draft, split: boolean) => confirmCheck({ ...draft, split }, 'payer')

/** 친구 한 명의 몫을 고치면 다른 친구는 그대로이고 내 몫만 바뀌어요 */
export const setShare = (draft: Draft, name: string, amount: Won | null): Draft => ({
  ...draft,
  people: draft.people.map((p) => (p.name === name ? { ...p, amount, fixed: true } : p)),
})

export const removePerson = (draft: Draft, name: string) =>
  resplit({ ...draft, people: draft.people.filter((p) => p.name !== name) })

export type AddPersonResult = { ok: true; draft: Draft } | { ok: false; message: string }

export function addPerson(draft: Draft, input: string): AddPersonResult {
  const name = input.trim()
  if (name === '') return { ok: false, message: '이름을 적어 주세요.' }
  if (draft.people.some((p) => p.name === name)) {
    return { ok: false, message: `${name}은(는) 이미 있어요. 다른 이름으로 적어 주세요.` }
  }
  // 저장한 지출에 더한 사람의 몫은 직접 적어요.
  const person: DraftPerson = { shareId: null, name, amount: null, fixed: draft.id !== null }
  return { ok: true, draft: resplit({ ...draft, people: [...draft.people, person] }) }
}

export type CategoryNameResult = { ok: true; name: string } | { ok: false; message: string }

/** 새 항목 이름. 이미 있는 이름이면 그 항목을 써요 */
export function resolveCategoryName(input: string, existing: string[]): CategoryNameResult {
  const name = input.trim()
  if (name === '') return { ok: false, message: '항목 이름을 적어 주세요.' }
  if ([...name].length > MAX_CATEGORY_LENGTH) {
    return { ok: false, message: `항목 이름은 ${MAX_CATEGORY_LENGTH}자까지 적을 수 있어요.` }
  }
  return { ok: true, name: existing.find((c) => c.toLowerCase() === name.toLowerCase()) ?? name }
}

/** 화면에서 더치페이를 "안 함"으로 두면 사람 이름은 남아 있어도 몫은 없어요 */
export const activePeople = (draft: Draft) => (draft.type === 'expense' && draft.split ? draft.people : [])

export const friendTotal = (draft: Draft) => activePeople(draft).reduce((sum, p) => sum + (p.amount ?? 0), 0)

export const myShare = (draft: Draft): Won => (draft.amount ?? 0) - friendTotal(draft)

/** 받았거나 안 받기로 한 돈. 있으면 그것부터 취소해야 뺄 수 있어요 (CA-07) */
export function settledOf(ledger: Ledger, shareId: string | null): { received: Won; waived: Won } {
  const share = ledger.shares.find((s) => s.id === shareId)
  if (!share) return { received: 0, waived: 0 }
  return { received: summarizeShare(share, ledger.payments).received, waived: share.waivedAmount }
}

export type DraftIssue = {
  field: 'amount' | 'date' | 'category' | 'people'
  /** 한 사람의 몫이 문제면 그 이름 */
  name?: string
  /** 아직 적지 않았을 뿐이면 true. 오류처럼 보여주지 않아요 */
  missing: boolean
  message: string
}

/** 저장을 잠글 이유. 빈 배열이면 저장할 수 있어요 */
export function draftIssues(draft: Draft, ledger: Ledger, today: DateString): DraftIssue[] {
  const issues: DraftIssue[] = []
  const missing = (field: DraftIssue['field'], message: string, name?: string) =>
    issues.push({ field, name, missing: true, message })

  if (draft.date === '') missing('date', '날짜를 골라 주세요.')
  else if (draft.date > today) {
    issues.push({ field: 'date', missing: false, message: '오늘보다 뒤의 날짜는 고를 수 없어요.' })
  }
  if (draft.category === null) missing('category', '항목을 골라 주세요.')

  const people = activePeople(draft)
  if (draft.type === 'expense' && draft.split && people.length === 0) {
    missing('people', '함께한 사람을 추가해 주세요.')
  }
  for (const p of people) if (p.amount === null) missing('people', `${p.name}의 몫을 적어 주세요.`, p.name)

  if (draft.amount === null) {
    missing('amount', '금액을 적어 주세요.')
    return issues
  }

  const shares: Share[] = people
    .filter((p) => p.amount !== null)
    .map((p) => ({
      id: p.shareId ?? `new:${p.name}`,
      expenseId: draft.id ?? 'new',
      name: p.name,
      amount: p.amount ?? 0,
      waivedAmount: settledOf(ledger, p.shareId).waived,
    }))
  const found =
    draft.type === 'expense' ? validateExpense(draft.amount, shares, ledger.payments) : validateAmount(draft.amount)
  for (const { code, shareId, message } of found) {
    issues.push({
      field: code === 'amount' || code === 'amount-over-max' ? 'amount' : 'people',
      name: shares.find((s) => s.id === shareId)?.name,
      missing: false,
      message,
    })
  }
  return issues
}
