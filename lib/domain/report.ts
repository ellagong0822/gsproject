import { isSpecial } from './category'
import { shiftMonth } from './date'
import { summarizeExpense } from './expense'
import type { MonthString } from './month'
import type { Expense, Ledger, Won } from './types'

// 월말 리포트의 계산. 지출은 캘린더와 같이 돌려받은 돈을 뺀 "지금 지출"이에요.

export type ReportEntry = { expense: Expense; amount: Won }
export type ReportCategory = {
  category: string
  amount: Won
  /** 그달 지출에서 차지하는 비율. 0~1 */
  ratio: number
  /** 금액이 큰 것부터 */
  entries: ReportEntry[]
}
export type Report = { expense: Won; living: Won; special: Won; categories: ReportCategory[] }

/** 한 달의 지출을 항목별로 모아 금액이 큰 것부터 보여줘요. 모두 돌려받아 0원이면 넣지 않아요. */
export function buildReport(ledger: Ledger, month: MonthString): Report {
  const entries = ledger.expenses
    .filter((e) => e.date.startsWith(`${month}-`))
    .map((expense) => ({ expense, amount: summarizeExpense(expense, ledger).currentSpend }))
    .filter((e) => e.amount > 0)
    .sort((a, b) => b.amount - a.amount)
  const sum = (list: ReportEntry[]) => list.reduce((total, e) => total + e.amount, 0)

  const expense = sum(entries)
  const special = sum(entries.filter((e) => isSpecial(e.expense, ledger)))
  const byCategory = new Map<string, ReportEntry[]>()
  for (const e of entries) byCategory.set(e.expense.category, [...(byCategory.get(e.expense.category) ?? []), e])

  return {
    expense,
    living: expense - special,
    special,
    categories: [...byCategory]
      .map(([category, list]) => ({ category, amount: sum(list), ratio: sum(list) / expense, entries: list }))
      .sort((a, b) => b.amount - a.amount),
  }
}

export type TrendMonth = { month: MonthString; living: Won; special: Won }

/** month까지 이어지는 count달. 오래된 달부터 */
export const buildTrend = (ledger: Ledger, month: MonthString, count = 12): TrendMonth[] =>
  Array.from({ length: count }, (_, i) => {
    const m = shiftMonth(month, i - count + 1)
    const { living, special } = buildReport(ledger, m)
    return { month: m, living, special }
  })

/** 39%. 1%가 안 되는 지출이 0%로 보이지 않게 해요 */
export function formatPercent(ratio: number): string {
  if (ratio > 0 && ratio < 0.01) return '1% 미만'
  // 다른 지출이 있는데 100%로 보이지 않게 해요.
  return `${ratio < 1 ? Math.min(99, Math.round(ratio * 100)) : 100}%`
}

/** 원그래프에 한 번에 그리는 조각 수. 넘으면 작은 것부터 "그 외"로 묶어요 */
export const MAX_SLICES = 6

/** 색의 순서. 큰 조각부터 0, 1, 2…이고, 묶은 조각은 rest */
export type SliceColor = number | 'rest'
export type Slice = { name: string; amount: Won; ratio: number; color: SliceColor; categories: string[] }

/** 색이 모두 초록 계열이라, 맞닿은 조각의 밝기가 늘 다르도록 큰 조각부터 정해진 순서로 칠해요. */
export function buildSlices({ categories }: Report): Slice[] {
  const fits = categories.length <= MAX_SLICES
  const shown = fits ? categories : categories.slice(0, MAX_SLICES - 1)
  const rest = fits ? [] : categories.slice(MAX_SLICES - 1)
  const slices: Slice[] = shown.map(({ category, amount, ratio }, i) => ({
    name: category,
    amount,
    ratio,
    color: i,
    categories: [category],
  }))
  if (rest.length === 0) return slices
  return [
    ...slices,
    {
      name: `그 외 ${rest.length}개`,
      amount: rest.reduce((sum, c) => sum + c.amount, 0),
      ratio: rest.reduce((sum, c) => sum + c.ratio, 0),
      color: 'rest',
      categories: rest.map((c) => c.category),
    },
  ]
}

/** 세로축의 맨 위 값. 절반도 딱 떨어지는 수로 올려요 */
export function niceMax(value: Won): Won {
  if (value <= 0) return 10_000
  const unit = 10 ** Math.floor(Math.log10(value))
  return [1, 2, 4, 6, 8, 10].map((n) => n * unit).find((n) => n >= value)!
}
