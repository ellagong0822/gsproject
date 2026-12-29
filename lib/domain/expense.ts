import type { Expense, Payment, Share, Won } from './types'

export type ShareSummary = {
  share: Share
  /** 지금까지 받은 돈 */
  received: Won
  /** 남은 받을 돈 = 몫 - 받은 돈 - 안 받기로 한 돈 */
  remaining: Won
}

export type ExpenseSummary = {
  /** 내 몫 = 결제한 금액 - 친구들 몫의 합 */
  myShare: Won
  /** 지금 지출 = 결제한 금액 - 지금까지 받은 돈 */
  currentSpend: Won
  received: Won
  waived: Won
  remaining: Won
  shares: ShareSummary[]
}

export function summarizeShare(share: Share, payments: Payment[]): ShareSummary {
  const received = payments.filter((p) => p.shareId === share.id).reduce((sum, p) => sum + p.amount, 0)
  return { share, received, remaining: share.amount - received - share.waivedAmount }
}

/** 지출 하나의 금액을 계산해요 (PRD 6장). 다른 지출의 몫과 받은 돈이 섞여 있어도 돼요. */
export function summarizeExpense(
  expense: Expense,
  { shares, payments }: { shares: Share[]; payments: Payment[] },
): ExpenseSummary {
  const summaries = shares.filter((s) => s.expenseId === expense.id).map((s) => summarizeShare(s, payments))
  const sum = (pick: (s: ShareSummary) => Won) => summaries.reduce((total, s) => total + pick(s), 0)
  const received = sum((s) => s.received)

  return {
    myShare: expense.amount - sum((s) => s.share.amount),
    currentSpend: expense.amount - received,
    received,
    waived: sum((s) => s.share.waivedAmount),
    remaining: sum((s) => s.remaining),
    shares: summaries,
  }
}
