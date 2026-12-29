// 테스트에서만 쓰는 기록 만들기
import type { Expense, Income, Ledger, Payment, Share } from './types'

export const emptyLedger = (): Ledger => ({ expenses: [], incomes: [], shares: [], payments: [] })

export const makeExpense = (
  id: string,
  date: string,
  amount: number,
  rest: Partial<Omit<Expense, 'type'>> = {},
): Expense => ({
  id,
  type: 'expense',
  date,
  amount,
  category: '식비',
  memo: id,
  needsCheck: [],
  sourceText: null,
  createdAt: 0,
  ...rest,
})

export const makeIncome = (id: string, date: string, amount: number, category = '용돈'): Income => ({
  id,
  type: 'income',
  date,
  amount,
  category,
  memo: id,
  needsCheck: [],
  sourceText: null,
  createdAt: 0,
})

export const makeShare = (expenseId: string, name: string, amount: number, waivedAmount = 0): Share => ({
  id: `${expenseId}-${name}`,
  expenseId,
  name,
  amount,
  waivedAmount,
})

export const makePayment = (shareId: string, date: string, amount: number): Payment => ({
  id: `${shareId}-${date}-${amount}`,
  shareId,
  date,
  amount,
})
