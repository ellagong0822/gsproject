import { FALLBACK_CATEGORY, categorySettings, isSpecial, listCategories, type EntryType } from '@/lib/domain/category'
import { activePeople, draftIssues, resolveCategoryName, settledOf, type Draft } from '@/lib/domain/draft'
import { summarizeShare } from '@/lib/domain/expense'
import type { Allocation } from '@/lib/domain/settle'
import type { CategorySetting, DateString, Expense, Income, Ledger, Share } from '@/lib/domain/types'

// 기록을 바꾸는 동작. 원래 기록은 그대로 두고 새 기록을 돌려줘요.

/** 바꿀 수 없는 이유. message를 화면에 그대로 보여줘요 */
export class ActionError extends Error {}

export type ActionContext = { today: DateString; now: number; newId: () => string }

const GONE = '기록이 바뀌었어요. 화면을 다시 확인해 주세요.'

/** 새 기록을 더하거나, 이미 있는 기록을 고쳐요. 검사를 통과한 값만 저장해요. */
export function saveDraft(ledger: Ledger, draft: Draft, { today, now, newId }: ActionContext): Ledger {
  const issue = draftIssues(draft, ledger, today)[0]
  if (issue) throw new ActionError(issue.message)

  const list: (Expense | Income)[] = draft.type === 'expense' ? ledger.expenses : ledger.incomes
  const before = draft.id === null ? null : list.find((e) => e.id === draft.id)
  if (before === undefined) throw new ActionError(GONE)

  const base = {
    id: before?.id ?? newId(),
    date: draft.date,
    amount: draft.amount!,
    category: draft.category!,
    memo: draft.memo.trim(),
    needsCheck: draft.needsCheck,
    sourceText: draft.sourceText,
    createdAt: before?.createdAt ?? now,
  }
  const put = <T extends { id: string }>(items: T[], item: T) =>
    before ? items.map((e) => (e.id === item.id ? item : e)) : [...items, item]

  if (draft.type === 'income') return { ...ledger, incomes: put(ledger.incomes, { ...base, type: 'income' }) }

  const people = activePeople(draft)
  const oldShares = ledger.shares.filter((s) => s.expenseId === base.id)
  for (const p of people) {
    if (p.shareId !== null && !oldShares.some((s) => s.id === p.shareId)) throw new ActionError(GONE)
  }
  for (const s of oldShares) {
    if (people.some((p) => p.shareId === s.id)) continue
    const { received, waived } = settledOf(ledger, s.id)
    if (received > 0) throw new ActionError(`${s.name}에게 받은 돈부터 취소해 주세요.`)
    if (waived > 0) throw new ActionError(`${s.name}의 안 받기로 한 돈부터 취소해 주세요.`)
  }
  const shares: Share[] = people.map((p) => ({
    id: p.shareId ?? newId(),
    expenseId: base.id,
    name: p.name,
    amount: p.amount!,
    waivedAmount: settledOf(ledger, p.shareId).waived,
  }))
  return {
    ...ledger,
    expenses: put(ledger.expenses, {
      ...base,
      type: 'expense',
      ...(draft.special === null ? {} : { special: draft.special }),
    }),
    shares: [...ledger.shares.filter((s) => s.expenseId !== base.id), ...shares],
  }
}

/** 지출을 지우면 친구 몫과 받은 돈도 함께 지워요 */
export function deleteEntry(ledger: Ledger, id: string): Ledger {
  const shareIds = new Set(ledger.shares.filter((s) => s.expenseId === id).map((s) => s.id))
  return {
    ...ledger,
    expenses: ledger.expenses.filter((e) => e.id !== id),
    incomes: ledger.incomes.filter((i) => i.id !== id),
    shares: ledger.shares.filter((s) => s.expenseId !== id),
    payments: ledger.payments.filter((p) => !shareIds.has(p.shareId)),
  }
}

/** 정산 확인(3-2)에서 [확인]을 눌렀을 때만 불러요. 받은 돈은 지출마다 하나씩 남겨요. */
export function addPayments(
  ledger: Ledger,
  allocations: Allocation[],
  date: DateString,
  { today, newId }: ActionContext,
): Ledger {
  if (date === '') throw new ActionError('받은 날을 골라 주세요.')
  if (date > today) throw new ActionError('오늘보다 뒤의 날짜는 고를 수 없어요.')
  const used = allocations.filter((a) => a.amount > 0)
  if (used.length === 0) throw new ActionError('뺄 금액이 없어요.')

  let payments = ledger.payments
  for (const { shareId, amount } of used) {
    const share = ledger.shares.find((s) => s.id === shareId)
    if (!share || amount > summarizeShare(share, payments).remaining) throw new ActionError(GONE)
    payments = [...payments, { id: newId(), shareId, date, amount }]
  }
  return { ...ledger, payments }
}

export const cancelPayment = (ledger: Ledger, paymentId: string): Ledger => ({
  ...ledger,
  payments: ledger.payments.filter((p) => p.id !== paymentId),
})

/** 남은 받을 돈을 모두 안 받기로 해요. 지금 지출은 그대로예요 */
export function waiveShare(ledger: Ledger, shareId: string): Ledger {
  const share = ledger.shares.find((s) => s.id === shareId)
  const remaining = share ? summarizeShare(share, ledger.payments).remaining : 0
  if (remaining <= 0) throw new ActionError(GONE)
  return {
    ...ledger,
    shares: ledger.shares.map((s) => (s.id === shareId ? { ...s, waivedAmount: s.waivedAmount + remaining } : s)),
  }
}

export const cancelWaive = (ledger: Ledger, shareId: string): Ledger => ({
  ...ledger,
  shares: ledger.shares.map((s) => (s.id === shareId ? { ...s, waivedAmount: 0 } : s)),
})

/** 날짜 내역에서 [확인했어요]를 눌렀을 때 */
export function confirmChecks(ledger: Ledger, id: string): Ledger {
  const clear = <T extends Expense | Income>(list: T[]) => list.map((e) => (e.id === id ? { ...e, needsCheck: [] } : e))
  return { ...ledger, expenses: clear(ledger.expenses), incomes: clear(ledger.incomes) }
}

/** 항목 관리에서 처음 바꿀 때, 지금 보이는 항목을 그대로 저장한 뒤 바꿔요 */
const withCategories = (
  ledger: Ledger,
  type: EntryType,
  change: (list: CategorySetting[]) => CategorySetting[],
): Ledger => {
  const categories = { expense: categorySettings(ledger, 'expense'), income: categorySettings(ledger, 'income') }
  return { ...ledger, categories: { ...categories, [type]: change(categories[type]) } }
}

const moveEntries = (ledger: Ledger, type: EntryType, change: <T extends Expense | Income>(entry: T) => T): Ledger =>
  type === 'expense'
    ? { ...ledger, expenses: ledger.expenses.map(change) }
    : { ...ledger, incomes: ledger.incomes.map(change) }

function newCategoryName(input: string, existing: string[]): string {
  const result = resolveCategoryName(input, existing)
  if (!result.ok) throw new ActionError(result.message)
  if (existing.includes(result.name)) throw new ActionError(`'${result.name}' 항목이 이미 있어요.`)
  return result.name
}

export function addCategory(ledger: Ledger, type: EntryType, input: string): Ledger {
  const name = newCategoryName(input, listCategories(ledger, type))
  return withCategories(ledger, type, (list) => {
    // "기타"는 늘 마지막에 둬요.
    const last = list.findIndex((c) => c.name === FALLBACK_CATEGORY[type])
    const at = last === list.length - 1 ? last : list.length
    return [...list.slice(0, at), { name, special: false }, ...list.slice(at)]
  })
}

/** 이름을 바꾸면 그 항목으로 적은 기록도 함께 바뀌어요 */
export function updateCategory(ledger: Ledger, type: EntryType, before: string, next: CategorySetting): Ledger {
  const names = listCategories(ledger, type)
  if (!names.includes(before)) throw new ActionError(GONE)
  const renamed = next.name.trim() !== before
  if (renamed && before === FALLBACK_CATEGORY[type]) throw new ActionError(`'${before}' 이름은 바꿀 수 없어요.`)
  const name = renamed ? newCategoryName(next.name, names.filter((n) => n !== before)) : before

  const saved = withCategories(ledger, type, (list) =>
    list.map((c) => (c.name === before ? { name, special: type === 'expense' && next.special } : c)),
  )
  return renamed ? moveEntries(saved, type, (e) => (e.category === before ? { ...e, category: name } : e)) : saved
}

/** 그 항목으로 적은 기록은 지우지 않고 다른 항목으로 옮겨요. 생활비와 특별지출의 구분은 그대로 남아요 */
export function removeCategory(ledger: Ledger, type: EntryType, name: string, moveTo: string): Ledger {
  const names = listCategories(ledger, type)
  if (name === FALLBACK_CATEGORY[type]) throw new ActionError(`'${name}' 항목은 지울 수 없어요.`)
  if (!names.includes(name) || !names.includes(moveTo) || name === moveTo) throw new ActionError(GONE)

  const saved = withCategories(ledger, type, (list) => list.filter((c) => c.name !== name))
  return moveEntries(saved, type, (e) => {
    if (e.category !== name) return e
    const moved = { ...e, category: moveTo }
    if (e.type === 'income') return moved
    const special = isSpecial(e, ledger)
    return special === isSpecial(moved, saved) ? moved : { ...moved, special }
  })
}
