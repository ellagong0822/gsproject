import { describe, expect, test } from 'vitest'
import { isSpecial } from './category'
import { createDraft, draftFromEntry, setCategory } from './draft'
import { emptyLedger, makeExpense, makePayment, makeShare } from './fixtures'
import { summarizeMonth } from './month'
import { MAX_SLICES, buildReport, buildSlices, buildTrend, formatPercent, niceMax } from './report'
import { saveDraft } from '@/lib/store/actions'
import { isStoredData } from '@/lib/store/parse'
import { createEmptyData } from '@/lib/store/storage'

const context = { today: '2026-12-31', now: 1, newId: () => 'new' }
const december = () => ({
  ...emptyLedger(),
  expenses: [
    makeExpense('점심', '2026-12-01', 10000),
    makeExpense('저녁', '2026-12-02', 40000),
    makeExpense('축의금', '2026-12-05', 100000, { category: '경조사' }),
    makeExpense('이사', '2026-12-06', 50000, { category: '생활', special: true }),
    makeExpense('11월', '2026-11-30', 7000),
  ],
  shares: [makeShare('저녁', '지우', 20000)],
  payments: [makePayment('저녁-지우', '2027-01-02', 20000)],
})

describe('특별지출', () => {
  test('경조사는 저절로 특별지출이고, 직접 고르면 고른 것을 따른다', () => {
    expect(isSpecial({ category: '경조사' }, emptyLedger())).toBe(true)
    expect(isSpecial({ category: '식비' }, emptyLedger())).toBe(false)
    expect(isSpecial({ category: '식비', special: true }, emptyLedger())).toBe(true)
    expect(isSpecial({ category: '경조사', special: false }, emptyLedger())).toBe(false)
  })

  test('고르지 않으면 저장하지 않고, 고른 것은 저장하고 고칠 때도 남는다', () => {
    const draft = createDraft('2026-12-30', { amount: 1000, category: '식비' })
    expect(saveDraft(emptyLedger(), draft, context).expenses[0]).not.toHaveProperty('special')
    const ledger = saveDraft(emptyLedger(), { ...draft, special: true }, context)
    expect(ledger.expenses[0].special).toBe(true)
    expect(setCategory(draftFromEntry(ledger, ledger.expenses[0]), '쇼핑').special).toBe(true)
  })

  test('예전 기록도 그대로 읽고, 모양이 잘못된 값은 읽지 않는다', () => {
    const stored = (rest: object) => {
      const data = createEmptyData()
      data.ledger.expenses.push({ ...makeExpense('점심', '2026-12-30', 1000), ...rest })
      return isStoredData(data)
    }
    expect(stored({})).toBe(true)
    expect(stored({ special: true })).toBe(true)
    expect(stored({ special: 'yes' })).toBe(false)
  })
})

describe('buildReport', () => {
  test('돌려받은 돈을 빼고 큰 금액부터, 합계는 캘린더와 같다', () => {
    const ledger = december()
    const report = buildReport(ledger, '2026-12')
    expect(report).toMatchObject({ expense: 180000, living: 30000, special: 150000 })
    expect(report.expense).toBe(summarizeMonth(ledger, '2026-12').expense)
    expect(report.categories.map((c) => [c.category, c.amount])).toEqual([
      ['경조사', 100000],
      ['생활', 50000],
      ['식비', 30000],
    ])
    expect(report.categories[2].entries.map((e) => [e.expense.id, e.amount])).toEqual([
      ['저녁', 20000],
      ['점심', 10000],
    ])
  })

  test('모두 돌려받은 지출은 넣지 않는다', () => {
    const ledger = december()
    ledger.expenses = [ledger.expenses[1]]
    ledger.payments = [makePayment('저녁-지우', '2026-12-03', 40000)]
    expect(buildReport(ledger, '2026-12')).toEqual({ expense: 0, living: 0, special: 0, categories: [] })
  })
})

test('추이는 해를 넘겨도 오래된 달부터 이어진다', () => {
  const trend = buildTrend(december(), '2027-01', 3)
  expect(trend).toEqual([
    { month: '2026-11', living: 7000, special: 0 },
    { month: '2026-12', living: 30000, special: 150000 },
    { month: '2027-01', living: 0, special: 0 },
  ])
})

describe('buildSlices', () => {
  const ledgerOf = (...items: [string, number][]) => ({
    ...emptyLedger(),
    expenses: items.map(([category, amount], i) =>
      makeExpense(`${i}`, '2026-12-01', amount, { category, createdAt: i }),
    ),
  })
  const slicesOf = (ledger: ReturnType<typeof ledgerOf>) => buildSlices(buildReport(ledger, '2026-12'))

  test('항목이 많으면 작은 것부터 묶고, 색은 겹치지 않는다', () => {
    const slices = slicesOf(
      ledgerOf(['가', 90], ['나', 80], ['다', 70], ['식비', 60], ['기타', 50], ['라', 40], ['마', 10]),
    )
    expect(slices).toHaveLength(MAX_SLICES)
    expect(slices.at(-1)).toMatchObject({ name: '그 외 2개', amount: 50, categories: ['라', '마'] })
    expect(new Set(slices.map((s) => s.color)).size).toBe(MAX_SLICES)
    expect(slices.reduce((sum, s) => sum + s.ratio, 0)).toBeCloseTo(1)
  })
})

test('비율은 0%나 100%로 잘못 보이지 않는다', () => {
  expect([0.004, 0.386, 0.998, 1].map(formatPercent)).toEqual(['1% 미만', '39%', '99%', '100%'])
})

test('세로축은 딱 떨어지는 수로 올린다', () => {
  expect([0, 9000, 10000, 230000, 1_500_000].map(niceMax)).toEqual([10000, 10000, 10000, 400000, 2_000_000])
})
