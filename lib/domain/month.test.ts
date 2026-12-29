import { describe, expect, test } from 'vitest'
import { emptyLedger, makeExpense, makeIncome, makePayment, makeShare } from '@/lib/domain/fixtures'
import { summarizeMonth } from '@/lib/domain/month'

const addDinner = (ledger: ReturnType<typeof emptyLedger>) => {
  ledger.expenses.push(makeExpense('저녁', '2026-12-30', 40000))
  ledger.shares.push(makeShare('저녁', '지우', 11000), makeShare('저녁', '민서', 11000), makeShare('저녁', '하준', 7000))
}

describe('summarizeMonth', () => {
  test('PRD 6장 예시 3줄: 용돈, 저녁 결제, 민서에게 돌려받음', () => {
    const ledger = emptyLedger()
    ledger.incomes.push(makeIncome('용돈', '2026-12-29', 300000))
    expect(summarizeMonth(ledger, '2026-12')).toMatchObject({ income: 300000, expense: 0, total: 300000 })

    addDinner(ledger)
    expect(summarizeMonth(ledger, '2026-12')).toMatchObject({ income: 300000, expense: 40000, total: 260000 })

    ledger.payments.push(makePayment('저녁-민서', '2026-12-31', 11000))
    expect(summarizeMonth(ledger, '2026-12')).toMatchObject({ income: 300000, expense: 29000, total: 271000 })
  })

  test('기획 5장 표: 1월에 받은 돈은 12월 식비에서 빠지고 1월은 바뀌지 않는다', () => {
    const ledger = emptyLedger()
    addDinner(ledger)
    const food = () => summarizeMonth(ledger, '2026-12').expenseByCategory
    expect(food()).toEqual([{ category: '식비', amount: 40000 }])

    ledger.payments.push(makePayment('저녁-민서', '2026-12-31', 11000))
    expect(food()).toEqual([{ category: '식비', amount: 29000 }])

    ledger.payments.push(makePayment('저녁-지우', '2027-01-02', 11000), makePayment('저녁-하준', '2027-01-02', 7000))
    expect(food()).toEqual([{ category: '식비', amount: 11000 }])
    expect(summarizeMonth(ledger, '2027-01')).toEqual({ income: 0, expense: 0, total: 0, expenseByCategory: [] })
  })

  test('수입 없이 지출만 있으면 합계가 음수다', () => {
    const ledger = emptyLedger()
    ledger.expenses.push(makeExpense('저녁', '2026-12-30', 29000))
    expect(summarizeMonth(ledger, '2026-12').total).toBe(-29000)
  })

  test('항목별로 더하고 큰 금액부터 보여준다. 다른 달과 다른 해는 넣지 않는다', () => {
    const ledger = emptyLedger()
    ledger.expenses.push(
      makeExpense('택시', '2026-12-01', 10000, { category: '교통' }),
      makeExpense('점심', '2026-12-31', 8000),
      makeExpense('간식', '2026-12-15', 4000),
      makeExpense('11월', '2026-11-30', 5000),
      makeExpense('작년', '2025-12-15', 7000),
    )
    expect(summarizeMonth(ledger, '2026-12')).toMatchObject({
      expense: 22000,
      expenseByCategory: [
        { category: '식비', amount: 12000 },
        { category: '교통', amount: 10000 },
      ],
    })
  })
})
