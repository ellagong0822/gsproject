import { expect, test } from 'vitest'
import { listCategories } from '@/lib/domain/category'
import { summarizeDay } from '@/lib/domain/day'
import { createDraft, draftFromEntry, removePerson, setAmount, setShare, setSplit } from '@/lib/domain/draft'
import { summarizeExpense } from '@/lib/domain/expense'
import { emptyLedger } from '@/lib/domain/fixtures'
import { summarizeMonth } from '@/lib/domain/month'
import { listReceivables, settle, startSettle } from '@/lib/domain/settle'
import type { Ledger } from '@/lib/domain/types'
import { addPayments, cancelPayment, cancelWaive, confirmChecks, deleteEntry, saveDraft, waiveShare } from './actions'

let count = 0
const context = (today = '2026-12-31') => ({ today, now: ++count, newId: () => `id-${++count}` })
const person = (name: string, amount: number | null = null) => ({ shareId: null, name, amount, fixed: amount !== null })

const income = createDraft('2026-12-29', { type: 'income', amount: 300000, category: '용돈', memo: '용돈' })
const dinner = createDraft('2026-12-30', {
  amount: 40000,
  category: '식비',
  memo: '저녁',
  split: true,
  people: [person('지우'), person('민서'), person('하준', 7000)],
})
const taxi = createDraft('2026-12-31', {
  amount: 10000,
  category: '교통',
  memo: '택시비',
  split: true,
  people: [person('지우'), person('서연')],
})
const pay = (ledger: Ledger, name: string, amount: number, date = '2026-12-31') => {
  const result = settle(ledger, [name], amount)
  if (result.kind !== 'split') throw new Error(result.kind)
  return addPayments(ledger, result.allocations, date, context(date))
}
const shareOf = (ledger: Ledger, name: string) => ledger.shares.find((s) => s.name === name)!
const total = (ledger: Ledger) => summarizeMonth(ledger, '2026-12').total

test('확인 R: 달 합계가 +300,000 → +260,000 → +271,000으로 바뀌고 돌려받은 돈은 수입이 아니다', () => {
  const a = saveDraft(emptyLedger(), income, context())
  const b = saveDraft(a, dinner, context())
  const c = pay(b, '민서', 11000)
  expect([total(a), total(b), total(c)]).toEqual([300000, 260000, 271000])
  expect(summarizeMonth(c, '2026-12').income).toBe(300000)
  expect(summarizeDay(c, '2026-12-31')).toMatchObject({ income: 0, expense: 0 })
  expect(summarizeDay(c, '2026-12-30')).toMatchObject({ expense: 29000, remaining: 18000 })
  // 취소하면 정산 전으로 돌아가요.
  expect(cancelPayment(c, c.payments[0].id)).toEqual(b)
})

test('1월에 받은 돈은 12월 지출에서 빠진다', () => {
  const ledger = pay(saveDraft(emptyLedger(), dinner, context()), '하준', 7000, '2027-01-02')
  expect(summarizeMonth(ledger, '2026-12').expense).toBe(33000)
  expect(summarizeMonth(ledger, '2027-01')).toMatchObject({ income: 0, expense: 0 })
})

test('확인 B: 12,000원은 택시비 3,333원과 저녁 8,667원에서 빠진다', () => {
  const ledger = saveDraft(saveDraft(emptyLedger(), dinner, context()), taxi, context())
  expect(listReceivables(ledger)[0]).toMatchObject({ name: '지우', total: 14333 })
  const after = pay(ledger, '지우', 12000)
  expect(after.payments.map((p) => p.amount)).toEqual([3333, 8667])
  expect(listReceivables(after).find((r) => r.name === '지우')?.total).toBe(2333)
})

test('사람별 금액을 모두 적었으면 다시 묻지 않는다', () => {
  const ledger = saveDraft(emptyLedger(), dinner, context())
  const known = [
    { name: '지우', amount: 5000 },
    { name: '하준', amount: 3000 },
  ]
  expect(startSettle(ledger, known, 8000).kind).toBe('split')
  expect(startSettle(ledger, known.map((s) => ({ ...s, amount: null })), 8000).kind).toBe('needs-amounts')
})

test('받을 돈보다 많이 빼거나 앞날로 적을 수 없다', () => {
  const ledger = saveDraft(emptyLedger(), dinner, context())
  const share = shareOf(ledger, '하준')
  const allocation = { shareId: share.id, expenseId: share.expenseId, name: '하준', amount: 7001 }
  expect(() => addPayments(ledger, [allocation], '2026-12-31', context())).toThrow()
  expect(() => addPayments(ledger, [{ ...allocation, amount: 7000 }], '2027-01-01', context())).toThrow()
})

test('확인 K: 안 받기로 하면 지출은 그대로이고, 그 몫을 작게 고칠 수 없다', () => {
  const before = saveDraft(emptyLedger(), dinner, context())
  const id = shareOf(before, '지우').id
  const after = waiveShare(before, id)
  expect(summarizeExpense(after.expenses[0], after)).toMatchObject({ currentSpend: 40000, remaining: 18000 })
  expect(() => saveDraft(after, setShare(draftFromEntry(after, after.expenses[0]), '지우', 5000), context())).toThrow()
  expect(cancelWaive(after, id)).toEqual(before)
})

test('확인 M: 저장한 뒤 43,000원으로 고치면 내 몫만 14,000원이 되고, 적은 시각과 몫 id는 그대로다', () => {
  const before = saveDraft(emptyLedger(), dinner, context())
  const after = saveDraft(before, setAmount(draftFromEntry(before, before.expenses[0]), 43000), context())
  expect(summarizeExpense(after.expenses[0], after).myShare).toBe(14000)
  expect(after.shares).toEqual(before.shares)
  expect(after.expenses[0].createdAt).toBe(before.expenses[0].createdAt)
})

test('확인 N: 받은 돈이 있는 사람은 뺄 수 없고 더치페이도 끌 수 없다', () => {
  const ledger = pay(saveDraft(emptyLedger(), dinner, context()), '민서', 11000)
  const draft = draftFromEntry(ledger, ledger.expenses[0])
  expect(() => saveDraft(ledger, removePerson(draft, '민서'), context())).toThrow('받은 돈부터 취소')
  expect(() => saveDraft(ledger, setSplit(draft, false), context())).toThrow('받은 돈부터 취소')
  expect(saveDraft(ledger, removePerson(draft, '하준'), context()).shares).toHaveLength(2)
})

test('확인 G: 지출을 지우면 정산 기록과 새 항목도 사라진다', () => {
  const ledger = pay(saveDraft(emptyLedger(), { ...dinner, category: '회식' }, context()), '민서', 11000)
  expect(listCategories(ledger, 'expense')).toContain('회식')
  const after = deleteEntry(ledger, ledger.expenses[0].id)
  expect(after).toEqual(emptyLedger())
  expect(listCategories(after, 'expense')).not.toContain('회식')
})

test('확인 필요는 저장한 뒤에도 남고 [확인했어요]로 없앤다', () => {
  const draft = createDraft('2026-12-31', { amount: 20000, category: '식비', needsCheck: ['payer'] })
  const ledger = saveDraft(emptyLedger(), draft, context())
  expect(ledger.expenses[0].needsCheck).toEqual(['payer'])
  expect(confirmChecks(ledger, ledger.expenses[0].id).expenses[0].needsCheck).toEqual([])
})

test('다른 탭에서 지운 기록은 고칠 수 없다', () => {
  const ledger = saveDraft(emptyLedger(), dinner, context())
  expect(() => saveDraft(emptyLedger(), draftFromEntry(ledger, ledger.expenses[0]), context())).toThrow()
})
