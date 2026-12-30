import { summarizeExpense } from './expense'
import type { DateString, Expense, Income, Ledger, Won } from './types'

export type DaySummary = {
  incomes: Income[]
  expenses: Expense[]
  income: Won
  /** 그날 지출의 지금 지출 합 */
  expense: Won
  /** 그날 지출에서 남은 받을 돈 */
  remaining: Won
}

/** 하루의 기록과 합계. 적은 순서대로 */
export function summarizeDay(ledger: Ledger, date: DateString): DaySummary {
  const onDay = <T extends { date: DateString; createdAt: number }>(list: T[]) =>
    list.filter((e) => e.date === date).sort((a, b) => a.createdAt - b.createdAt)
  const incomes = onDay(ledger.incomes)
  const expenses = onDay(ledger.expenses)
  const summaries = expenses.map((e) => summarizeExpense(e, ledger))
  return {
    incomes,
    expenses,
    income: incomes.reduce((sum, i) => sum + i.amount, 0),
    expense: summaries.reduce((sum, s) => sum + s.currentSpend, 0),
    remaining: summaries.reduce((sum, s) => sum + s.remaining, 0),
  }
}
