import { describe, expect, test } from 'vitest'
import { summarizeExpense } from '@/lib/domain/expense'
import type { Expense, Payment, Share } from '@/lib/domain/types'

const dinner: Expense = {
  id: 'dinner',
  type: 'expense',
  date: '2026-12-30',
  amount: 40000,
  category: '식비',
  memo: '저녁',
  needsCheck: [],
  sourceText: null,
  createdAt: 1,
}

const share = (name: string, amount: number, waivedAmount = 0, expenseId = 'dinner'): Share => ({
  id: `${expenseId}-${name}`,
  expenseId,
  name,
  amount,
  waivedAmount,
})

const pay = (shareId: string, amount: number, date = '2026-12-31'): Payment => ({
  id: `${shareId}-${date}-${amount}`,
  shareId,
  date,
  amount,
})

const shares = [share('지우', 11000), share('민서', 11000), share('하준', 7000)]

describe('summarizeExpense', () => {
  test('기획 5장 예시: 돈을 받을 때마다 지금 지출과 받을 돈이 줄고, 내 몫은 그대로다', () => {
    const payments: Payment[] = []
    expect(summarizeExpense(dinner, { shares, payments })).toMatchObject({
      myShare: 11000,
      currentSpend: 40000,
      remaining: 29000,
    })

    payments.push(pay('dinner-민서', 11000))
    expect(summarizeExpense(dinner, { shares, payments })).toMatchObject({
      myShare: 11000,
      currentSpend: 29000,
      remaining: 18000,
    })

    payments.push(pay('dinner-지우', 11000, '2027-01-02'), pay('dinner-하준', 7000, '2027-01-02'))
    expect(summarizeExpense(dinner, { shares, payments })).toMatchObject({
      myShare: 11000,
      currentSpend: 11000,
      remaining: 0,
    })
  })

  test('안 받기로 하면 받을 돈은 0원, 지금 지출은 그대로다', () => {
    const waived = shares.map((s) => ({ ...s, waivedAmount: s.amount }))
    expect(summarizeExpense(dinner, { shares: waived, payments: [] })).toMatchObject({
      currentSpend: 40000,
      waived: 29000,
      remaining: 0,
    })
  })

  test('일부를 받고 나머지를 안 받기로 하면, 받은 돈만 지출에서 빠진다', () => {
    const result = summarizeExpense(dinner, {
      shares: [share('지우', 11000, 6000)],
      payments: [pay('dinner-지우', 5000)],
    })
    expect(result).toMatchObject({ currentSpend: 35000, received: 5000, waived: 6000, remaining: 0 })
  })

  test('한 사람이 여러 번 나눠 보내면 모두 더한다', () => {
    const result = summarizeExpense(dinner, {
      shares,
      payments: [pay('dinner-지우', 3000), pay('dinner-지우', 4000, '2027-01-02')],
    })
    expect(result.shares.map((s) => [s.share.name, s.received, s.remaining])).toEqual([
      ['지우', 7000, 4000],
      ['민서', 0, 11000],
      ['하준', 0, 7000],
    ])
    expect(result.currentSpend).toBe(33000)
  })

  test('다른 지출의 몫과 받은 돈은 섞이지 않는다', () => {
    const result = summarizeExpense(dinner, {
      shares: [...shares, share('지우', 3333, 0, 'taxi')],
      payments: [pay('taxi-지우', 3333)],
    })
    expect(result).toMatchObject({ myShare: 11000, currentSpend: 40000, remaining: 29000 })
  })

  test('더치페이가 아니면 전액이 내 몫이고 받을 돈이 없다', () => {
    expect(summarizeExpense(dinner, { shares: [], payments: [] })).toEqual({
      myShare: 40000,
      currentSpend: 40000,
      received: 0,
      waived: 0,
      remaining: 0,
      shares: [],
    })
  })
})
