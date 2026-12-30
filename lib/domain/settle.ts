import { summarizeShare } from './expense'
import type { Expense, Ledger, Won } from './types'

/** 한 지출의 친구 몫에서 뺄 금액 */
export type Allocation = { shareId: string; expenseId: string; name: string; amount: Won }

export type SettleResult =
  /** 지출별로 나눴어요. 최신 지출부터. 아직 빼지 않았고, 사용자가 확인해야 빠져요 */
  | { kind: 'split'; allocations: Allocation[] }
  /** 여러 명의 합친 금액이라 사람별 금액을 물어야 해요 (3-4) */
  | { kind: 'needs-amounts'; names: string[] }
  /** 빼지 않고 확인받아요 (3-5) */
  | { kind: 'check'; reason: 'no-name' }
  | { kind: 'check'; reason: 'not-found'; names: string[] }
  | { kind: 'check'; reason: 'too-much'; names: string[]; receivable: Won }

export type OpenShare = { shareId: string; name: string; remaining: Won; expense: Expense }

/** 받을 돈이 남은 몫. 최신 지출부터 (같은 날짜면 나중에 적은 것이 최신) */
export function openShares(ledger: Ledger): OpenShare[] {
  const expenses = new Map(ledger.expenses.map((e) => [e.id, e]))
  return ledger.shares
    .flatMap((share) => {
      const expense = expenses.get(share.expenseId)
      const { remaining } = summarizeShare(share, ledger.payments)
      return expense && remaining > 0 ? [{ shareId: share.id, name: share.name, remaining, expense }] : []
    })
    .sort((a, b) => b.expense.date.localeCompare(a.expense.date) || b.expense.createdAt - a.expense.createdAt)
}

const total = (shares: OpenShare[]) => shares.reduce((sum, s) => sum + s.remaining, 0)

const allocate = (s: OpenShare, amount: Won = s.remaining): Allocation => ({
  shareId: s.shareId,
  expenseId: s.expense.id,
  name: s.name,
  amount,
})

function assertAmount(amount: Won) {
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new RangeError('받은 돈은 1 이상의 정수여야 해요')
}

/** 받은 돈을 지출별로 나눠요 (PRD 6장 정산 규칙). 위에서부터 처음 맞는 규칙을 써요. */
export function settle(ledger: Ledger, senders: string[], amount: Won): SettleResult {
  assertAmount(amount)
  const names = [...new Set(senders)]
  const open = openShares(ledger).filter((s) => names.includes(s.name))

  // 1. 이름이 없거나, 받을 돈 목록에 없다
  if (names.length === 0) return { kind: 'check', reason: 'no-name' }
  const missing = names.filter((name) => !open.some((s) => s.name === name))
  if (missing.length > 0) return { kind: 'check', reason: 'not-found', names: missing }

  // 2. 받을 돈의 총합보다 많다
  const receivable = total(open)
  if (amount > receivable) return { kind: 'check', reason: 'too-much', names, receivable }

  // 3. 총합과 같다
  if (amount === receivable) return { kind: 'split', allocations: open.map((s) => allocate(s)) }

  // 4. 한 지출의 받을 돈과 정확히 같다. 여러 개면 최신 지출.
  //    여러 명이면 보낸 사람 모두에게 받을 돈이 있는 지출만 비교해요.
  for (const expenseId of new Set(open.map((s) => s.expense.id))) {
    const shares = open.filter((s) => s.expense.id === expenseId)
    const everyone = names.every((name) => shares.some((s) => s.name === name))
    if (everyone && total(shares) === amount) {
      return { kind: 'split', allocations: shares.map((s) => allocate(s)) }
    }
  }

  // 6. 여러 명이 보냈고, 위에 맞지 않는다
  if (names.length > 1) return { kind: 'needs-amounts', names }

  // 5. 한 명이 보냈고, 총합보다 적다: 최신 지출부터 차례로 뺀다
  const allocations: Allocation[] = []
  let left = amount
  for (const s of open) {
    if (left === 0) break
    const part = Math.min(left, s.remaining)
    allocations.push(allocate(s, part))
    left -= part
  }
  return { kind: 'split', allocations }
}

/** 사람별 금액을 물은 뒤, 사람마다 규칙을 적용해요. 한 명이라도 맞지 않으면 아무것도 나누지 않아요. */
export function settleEach(ledger: Ledger, senders: { name: string; amount: Won }[]): SettleResult {
  if (new Set(senders.map((s) => s.name)).size !== senders.length) throw new Error('같은 이름이 두 번 있어요')
  if (senders.length === 0) return { kind: 'check', reason: 'no-name' }

  const allocations: Allocation[] = []
  for (const { name, amount } of senders) {
    const result = settle(ledger, [name], amount)
    if (result.kind !== 'split') return result
    allocations.push(...result.allocations)
  }
  return { kind: 'split', allocations }
}

export type Receivable = { name: string; total: Won; items: OpenShare[] }

/** 받을 돈을 사람별로 모아요. 최신 지출이 있는 사람부터 */
export function listReceivables(ledger: Ledger): Receivable[] {
  const byName = new Map<string, OpenShare[]>()
  for (const s of openShares(ledger)) byName.set(s.name, [...(byName.get(s.name) ?? []), s])
  return [...byName].map(([name, items]) => ({ name, total: total(items), items }))
}

/** 보낸 사람. amount가 null이면 사람별 금액을 몰라요 */
export type Sender = { name: string; amount: Won | null }

/** 글에서 찾은 값으로 정산을 시작해요. 사람별 금액을 모두 알고 합이 맞으면 그대로 써요. */
export function startSettle(ledger: Ledger, senders: Sender[], amount: Won): SettleResult {
  const known = senders.flatMap((s) => (s.amount ? [{ name: s.name, amount: s.amount }] : []))
  if (senders.length > 1 && known.length === senders.length && known.reduce((sum, s) => sum + s.amount, 0) === amount) {
    return settleEach(ledger, known)
  }
  return settle(
    ledger,
    senders.map((s) => s.name),
    amount,
  )
}
