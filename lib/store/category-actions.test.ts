import { describe, expect, test } from 'vitest'
import { categorySettings, isSpecial, listCategories } from '@/lib/domain/category'
import { emptyLedger, makeExpense, makeIncome, makeShare } from '@/lib/domain/fixtures'
import { buildReport } from '@/lib/domain/report'
import { addCategory, deleteEntry, removeCategory, updateCategory } from './actions'
import { isStoredData } from './parse'
import { createEmptyData } from './storage'

const ledger = () => ({
  ...emptyLedger(),
  expenses: [
    makeExpense('점심', '2026-12-01', 10000),
    makeExpense('축의금', '2026-12-05', 100000, { category: '경조사' }),
    makeExpense('사료', '2026-12-06', 20000, { category: '반려동물' }),
  ],
  incomes: [makeIncome('용돈', '2026-12-01', 300000)],
  shares: [makeShare('점심', '지우', 5000)],
})

describe('항목 추가', () => {
  test('기록이 없어도 남고, 기타 앞에 들어간다', () => {
    const next = addCategory(emptyLedger(), 'expense', ' 의료 ')
    expect(listCategories(next, 'expense').slice(-2)).toEqual(['의료', '기타'])
    expect(listCategories(next, 'income')).toEqual(['용돈', '알바비', '기타 수입'])
  })
  test('빈 이름, 긴 이름, 있는 이름은 넣지 않는다', () => {
    for (const name of [' ', '가'.repeat(11), '식비', '반려동물']) {
      expect(() => addCategory(ledger(), 'expense', name)).toThrow()
    }
  })
})

describe('항목 고치기', () => {
  test('이름을 바꾸면 순서와 금액은 그대로이고 기록도 함께 바뀐다', () => {
    const next = updateCategory(ledger(), 'expense', '식비', { name: '밥값', special: false })
    expect(listCategories(next, 'expense')[0]).toBe('밥값')
    expect(listCategories(next, 'expense')).not.toContain('식비')
    expect(next.expenses[0].category).toBe('밥값')
    expect(buildReport(next, '2026-12').expense).toBe(130000)
  })
  test('특별지출로 바꾸면 직접 고르지 않은 기록만 따라간다', () => {
    const before = ledger()
    before.expenses.push(makeExpense('간식', '2026-12-07', 3000, { category: '반려동물', special: false }))
    const next = updateCategory(before, 'expense', '반려동물', { name: '반려동물', special: true })
    expect(next.expenses.map((e) => isSpecial(e, next))).toEqual([false, true, true, false])
    expect(categorySettings(next, 'expense').find((c) => c.name === '반려동물')?.special).toBe(true)
  })
  test('경조사는 이름을 바꿔도 특별지출이다', () => {
    const next = updateCategory(ledger(), 'expense', '경조사', { name: '축하와 위로', special: true })
    expect(buildReport(next, '2026-12').special).toBe(100000)
  })
  test('이미 있는 이름이나 기타의 이름은 바꿀 수 없다', () => {
    expect(() => updateCategory(ledger(), 'expense', '식비', { name: '교통', special: false })).toThrow('이미')
    expect(() => updateCategory(ledger(), 'expense', '기타', { name: '잡비', special: false })).toThrow('바꿀 수 없')
    expect(() => updateCategory(ledger(), 'income', '기타 수입', { name: '잡수입', special: false })).toThrow()
  })
})

describe('항목 지우기', () => {
  test('기록은 옮기고, 달 지출과 특별지출은 바뀌지 않는다', () => {
    const next = removeCategory(ledger(), 'expense', '경조사', '기타')
    expect(listCategories(next, 'expense')).not.toContain('경조사')
    expect(next.expenses).toHaveLength(3)
    expect(next.expenses[1]).toMatchObject({ category: '기타', special: true })
    expect(buildReport(next, '2026-12')).toMatchObject({ expense: 130000, special: 100000 })
    expect(next.expenses[0]).not.toHaveProperty('special')
  })
  test('기타는 지울 수 없고, 없는 항목으로는 옮길 수 없다', () => {
    expect(() => removeCategory(ledger(), 'expense', '기타', '식비')).toThrow('지울 수 없')
    expect(() => removeCategory(ledger(), 'expense', '식비', '없는 항목')).toThrow()
    expect(() => removeCategory(ledger(), 'expense', '식비', '식비')).toThrow()
  })
})

test('기록을 지워도 정한 항목은 남고, 저장한 모양을 다시 읽을 수 있다', () => {
  const next = deleteEntry(addCategory(ledger(), 'expense', '의료'), '사료')
  expect(listCategories(next, 'expense')).toContain('의료')
  expect(isStoredData({ ...createEmptyData(), ledger: next })).toBe(true)
  expect(isStoredData({ ...createEmptyData(), ledger: { ...next, categories: { expense: [{ name: 1 }] } } })).toBe(false)
})
