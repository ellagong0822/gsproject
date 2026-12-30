import { describe, expect, test } from 'vitest'
import {
  addPerson,
  confirmCheck,
  createDraft,
  draftFromEntry,
  draftIssues,
  friendTotal,
  myShare,
  removePerson,
  resolveCategoryName,
  setAmount,
  setCategory,
  setShare,
  setSplit,
  setType,
  type Draft,
} from './draft'
import { emptyLedger, makeExpense, makePayment, makeShare } from './fixtures'

const today = '2026-12-31'
const add = (draft: Draft, name: string) => {
  const result = addPerson(draft, name)
  if (!result.ok) throw new Error(result.message)
  return result.draft
}
const amounts = (draft: Draft) => Object.fromEntries(draft.people.map((p) => [p.name, p.amount]))
const dinner = () => {
  const base = createDraft('2026-12-30', { amount: 40000, category: '식비', split: true })
  return setAmount(setShare(['지우', '민서', '하준'].reduce(add, base), '하준', 7000), 40000)
}
const saved = () => ({
  ...emptyLedger(),
  expenses: [makeExpense('저녁', '2026-12-30', 40000)],
  shares: [makeShare('저녁', '지우', 11000), makeShare('저녁', '민서', 11000), makeShare('저녁', '하준', 7000)],
})

describe('저장하기 전 (1-3, 1-5)', () => {
  test('40,000원 예시: 내 몫 11,000원, 받을 돈 29,000원', () => {
    expect(amounts(dinner())).toEqual({ 지우: 11000, 민서: 11000, 하준: 7000 })
    expect([myShare(dinner()), friendTotal(dinner())]).toEqual([11000, 29000])
    expect(draftIssues(dinner(), emptyLedger(), today)).toEqual([])
  })

  test('친구 몫을 고치면 내 몫만 바뀐다', () => {
    const draft = setShare(dinner(), '지우', 10000)
    expect(amounts(draft)).toEqual({ 지우: 10000, 민서: 11000, 하준: 7000 })
    expect(myShare(draft)).toBe(12000)
  })

  test('금액이나 사람을 바꾸면 다시 나누고, 직접 고친 몫은 그대로 둔다', () => {
    const draft = setAmount(setShare(dinner(), '지우', 10000), 43000)
    expect(amounts(draft)).toEqual({ 지우: 10000, 민서: 13000, 하준: 7000 })
    expect(amounts(removePerson(dinner(), '민서'))).toEqual({ 지우: 16500, 하준: 7000 })
  })

  test('같은 이름과 빈 이름은 더할 수 없다', () => {
    expect(addPerson(dinner(), ' 지우 ').ok).toBe(false)
    expect(addPerson(dinner(), '  ').ok).toBe(false)
  })

  test('친구 몫이 결제한 금액보다 크거나 비어 있으면 저장을 잠근다', () => {
    expect(draftIssues(setShare(dinner(), '하준', 30000), emptyLedger(), today)).toMatchObject([
      { field: 'people', missing: false },
    ])
    expect(draftIssues(setShare(dinner(), '하준', null), emptyLedger(), today)).toMatchObject([
      { field: 'people', name: '하준', missing: true },
    ])
  })

  test('금액과 항목이 없거나, 오늘보다 뒤의 날짜이거나, 사람 없이 더치페이면 잠근다', () => {
    const fields = (d: Draft) => draftIssues(d, emptyLedger(), today).map((i) => i.field)
    expect(fields(createDraft(today))).toEqual(['category', 'amount'])
    expect(fields({ ...dinner(), date: '2027-01-01' })).toEqual(['date'])
    expect(fields(createDraft(today, { amount: 1000, category: '식비', split: true }))).toEqual(['people'])
  })

  test('수입으로 바꾸면 항목과 더치페이를 비운다', () => {
    expect(setType(dinner(), 'income')).toMatchObject({ type: 'income', category: null, split: false })
  })

  test('해당 칸을 고치거나 확인하면 확인 필요가 없어진다', () => {
    const draft = createDraft(today, { needsCheck: ['payer', 'category'] })
    expect(setCategory(draft, '생활').needsCheck).toEqual(['payer'])
    expect(setSplit(draft, true).needsCheck).toEqual(['category'])
    expect(confirmCheck(draft, 'payer').needsCheck).toEqual(['category'])
  })
})

describe('저장한 뒤 (2-3)', () => {
  const edit = () => draftFromEntry(saved(), saved().expenses[0])

  test('금액을 고치거나 사람을 빼도 친구 몫은 다시 나누지 않는다', () => {
    const draft = setAmount(edit(), 43000)
    expect(amounts(draft)).toEqual({ 지우: 11000, 민서: 11000, 하준: 7000 })
    expect(myShare(draft)).toBe(14000)
    expect(myShare(removePerson(edit(), '하준'))).toBe(18000)
  })

  test('더한 사람의 몫은 직접 적어야 한다', () => {
    const draft = add(edit(), '서연')
    expect(amounts(draft).서연).toBeNull()
    expect(draftIssues(draft, saved(), today)).toMatchObject([{ name: '서연', missing: true }])
  })

  test('받은 돈보다 작게 고칠 수 없다', () => {
    const ledger = { ...saved(), payments: [makePayment('저녁-민서', today, 11000)] }
    expect(draftIssues(setShare(edit(), '민서', 5000), ledger, today)).toMatchObject([
      { field: 'people', name: '민서', missing: false },
    ])
  })
})

test('새 항목 이름은 10자까지이고, 이미 있으면 그 항목을 쓴다', () => {
  expect(resolveCategoryName(' 식비 ', ['식비'])).toEqual({ ok: true, name: '식비' })
  expect(resolveCategoryName('반려동물', ['식비'])).toEqual({ ok: true, name: '반려동물' })
  expect(resolveCategoryName('가나다라마바사아자차', []).ok).toBe(true)
  expect(resolveCategoryName('가나다라마바사아자차카', []).ok).toBe(false)
})
