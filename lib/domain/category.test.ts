import { expect, test } from 'vitest'
import { listCategories } from '@/lib/domain/category'
import { emptyLedger, makeExpense, makeIncome } from '@/lib/domain/fixtures'

const expenseDefaults = ['식비', '카페·간식', '교통', '쇼핑', '문화·여가', '생활', '경조사', '기타']
const incomeDefaults = ['용돈', '알바비', '기타 수입']

test('기록이 없어도 기본 항목은 지출 8개, 수입 3개다', () => {
  expect(listCategories(emptyLedger(), 'expense')).toEqual(expenseDefaults)
  expect(listCategories(emptyLedger(), 'income')).toEqual(incomeDefaults)
})

test('기록에 쓴 새 항목을 처음 쓴 순서로 한 번만 붙인다', () => {
  const ledger = emptyLedger()
  ledger.expenses.push(
    makeExpense('사료', '2026-12-30', 20000, { category: '반려동물', createdAt: 3 }),
    makeExpense('약국', '2026-12-31', 5000, { category: '의료', createdAt: 2 }),
    makeExpense('병원', '2026-12-31', 15000, { category: '의료', createdAt: 1 }),
    makeExpense('점심', '2026-12-31', 8000, { category: '식비', createdAt: 4 }),
  )
  expect(listCategories(ledger, 'expense')).toEqual([...expenseDefaults, '의료', '반려동물'])
})

test('쓴 기록을 모두 지우면 새 항목도 사라진다', () => {
  const ledger = emptyLedger()
  ledger.expenses.push(
    makeExpense('병원', '2026-12-31', 15000, { category: '의료' }),
    makeExpense('약국', '2026-12-31', 5000, { category: '의료' }),
  )
  ledger.expenses.pop()
  expect(listCategories(ledger, 'expense')).toContain('의료')
  ledger.expenses.pop()
  expect(listCategories(ledger, 'expense')).toEqual(expenseDefaults)
})

test('지출 항목과 수입 항목은 섞이지 않는다', () => {
  const ledger = emptyLedger()
  ledger.incomes.push(makeIncome('장학금', '2026-12-31', 500000, '장학금'))
  expect(listCategories(ledger, 'income')).toEqual([...incomeDefaults, '장학금'])
  expect(listCategories(ledger, 'expense')).toEqual(expenseDefaults)
})
