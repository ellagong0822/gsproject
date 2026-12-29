import { summarizeExpense } from './expense'
import type { Ledger, Won } from './types'

/** 'YYYY-MM' */
export type MonthString = string

export type MonthSummary = {
  income: Won
  /** 그달 날짜로 적은 지출의 지금 지출 합 */
  expense: Won
  /** 수입 - 지출. 통장 잔액이 아니에요 */
  total: Won
  /** 지출의 항목별 합계. 금액이 큰 것부터 */
  expenseByCategory: { category: string; amount: Won }[]
}

/**
 * 한 달의 수입, 지출, 합계를 계산해요 (PRD 6장 수입과 달 합계).
 * 돌려받은 돈은 받은 날짜와 상관없이 결제한 달의 지출에서 빼고, 수입에는 더하지 않아요.
 */
export function summarizeMonth(ledger: Ledger, month: MonthString): MonthSummary {
  const inMonth = (entry: { date: string }) => entry.date.startsWith(`${month}-`)
  const income = ledger.incomes.filter(inMonth).reduce((sum, i) => sum + i.amount, 0)

  const byCategory = new Map<string, Won>()
  let expense = 0
  for (const e of ledger.expenses.filter(inMonth)) {
    const { currentSpend } = summarizeExpense(e, ledger)
    expense += currentSpend
    byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + currentSpend)
  }

  return {
    income,
    expense,
    total: income - expense,
    expenseByCategory: [...byCategory]
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount),
  }
}
