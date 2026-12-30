import { afterEach, describe, expect, test, vi } from 'vitest'
import { POST } from '@/app/api/parse/route'
import { DEFAULT_CATEGORIES } from '@/lib/domain/category'
import { friendTotal, myShare } from '@/lib/domain/draft'
import { emptyLedger, makeExpense, makeShare } from '@/lib/domain/fixtures'
import { readAnswer, readRequest } from './answer'
import { readGeminiBody } from './gemini'
import { nextStep } from './next-step'

const request = (text: string) => ({
  text,
  expenseCategories: [...DEFAULT_CATEGORIES.expense],
  incomeCategories: [...DEFAULT_CATEGORIES.income],
})
const base = {
  type: 'expense',
  reason: null,
  amount: 20000,
  category: '식비',
  newCategory: null,
  memo: '점심',
  split: false,
  people: [],
  needsCheck: [],
}
const who = (...names: string[]) => names.map((name) => ({ name, fixedAmount: null }))
const dinnerLedger = {
  ...emptyLedger(),
  expenses: [makeExpense('저녁', '2026-12-30', 40000)],
  shares: [makeShare('저녁', '지우', 11000), makeShare('저녁', '민서', 11000), makeShare('저녁', '하준', 7000)],
}
const step = (text: string, answer: object, extra = {}) => {
  const read = readAnswer({ ...base, ...answer }, request(text))
  if (!read) throw new Error('AI 실패')
  return nextStep(read, { text, date: '2026-12-31', ledger: dinnerLedger, ...extra })
}

describe('답의 검사', () => {
  const read = (text: string, answer: object) => readAnswer({ ...base, ...answer }, request(text))

  test('약속과 다른 답은 실패로 본다', () => {
    const text = '지우랑 점심 2만 원'
    for (const bad of [
      { type: 'loan' },
      { amount: 0 },
      { amount: 1.5 },
      { amount: '20000' },
      { amount: 100_000_000 },
      { category: '용돈' },
      { category: null },
      { category: null, newCategory: '열 글자가 넘는 항목 이름' },
      { people: who('민서') },
      { needsCheck: ['date'] },
      { type: 'unsupported', reason: '기타' },
    ]) {
      expect(read(text, bad), JSON.stringify(bad)).toBeNull()
    }
    expect(readAnswer('글', request(text))).toBeNull()
  })

  test('이미 있는 이름을 새 항목으로 제안하면 그 항목을 넣는다', () => {
    expect(read('점심', { category: null, newCategory: '식비' })).toMatchObject({ category: '식비', newCategory: null })
  })

  test('글에 없는 말은 메모에 넣지 않는다', () => {
    expect(read('저녁 2만 원', { memo: '저녁밥' })).toMatchObject({ memo: '' })
    expect(read('병원 진료비 만 원', { memo: '병원진료비' })).toMatchObject({ memo: '병원진료비' })
  })

  test('누가 냈는지 모르면 나누지 않는다', () => {
    expect(read('지우랑 점심', { split: true, people: who('지우'), needsCheck: ['payer'] })).toMatchObject({
      split: false,
      people: who('지우'),
    })
  })
})

describe('다음 화면', () => {
  test('1번: 내 몫 11,000원, 받을 돈 29,000원', () => {
    const next = step('지우, 민서, 하준이랑 저녁 4만 원 내가 냄. 하준이는 술 안 마셔서 7천 원만', {
      amount: 40000,
      memo: '저녁',
      split: true,
      people: [...who('지우', '민서'), { name: '하준', fixedAmount: 7000 }],
    })
    if (next.kind !== 'result') throw new Error(next.kind)
    expect([myShare(next.draft), friendTotal(next.draft)]).toEqual([11000, 29000])
  })

  test('5번: 금액이 없으면 묻는다. 항목까지 없어도 금액이 먼저다', () => {
    expect(step('지우랑 카페 갔다 옴', { amount: null, memo: '' }).kind).toBe('ask-amount')
    expect(step('병원', { amount: null, category: null, newCategory: '의료', memo: '' }).kind).toBe('ask-amount')
  })

  test('J: 글에 "어제"가 있어도 앱이 정한 날짜를 쓴다', () => {
    expect(step('어제 점심 8천 원', { amount: 8000 }, { date: '2026-12-29' })).toMatchObject({
      draft: { date: '2026-12-29' },
    })
  })

  test('E: 맞는 항목이 없으면 새 항목을 묻는다', () => {
    expect(step('병원 진료비 1만 5천 원', { category: null, newCategory: '의료', memo: '병원 진료비' })).toMatchObject({
      kind: 'ask-category',
      newCategory: '의료',
    })
  })

  test('받은 돈은 정산으로 간다', () => {
    expect(step('민서가 11,000원 보냄', { type: 'settlement', amount: 11000, people: who('민서') })).toEqual({
      kind: 'settle',
      senders: [{ name: '민서', amount: null }],
      amount: 11000,
    })
  })

  test('수입 글에 받을 돈이 있는 친구가 있으면 정산인지 묻는다', () => {
    const answer = { type: 'income', category: '용돈', memo: '용돈' }
    expect(step('지우가 용돈 2만 원 줌', answer)).toMatchObject({ kind: 'ask-settle', names: ['지우'] })
    expect(step('지우가 용돈 2만 원 줌', answer, { incomeConfirmed: true }).kind).toBe('result')
    expect(step('용돈 2만 원', answer).kind).toBe('result')
  })
})

describe('서버 함수', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })
  const post = (body: unknown) =>
    POST(new Request('http://localhost/api/parse', { method: 'POST', body: JSON.stringify(body) }))

  test('200자를 넘거나 비어 있으면 받지 않는다', async () => {
    expect(readRequest(request('가'.repeat(200)))).not.toBeNull()
    expect(readRequest(request('가'.repeat(201)))).toBeNull()
    expect((await post(request(' '))).status).toBe(400)
  })

  test('키가 없으면 Gemini를 부르지 않는다', async () => {
    vi.stubEnv('GEMINI_API_KEY', '')
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    expect((await post(request('점심 2만 원'))).status).toBe(503)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('답을 전달하고, 글은 저장하지 않게 보내며, 키는 답에 없다', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key')
    const steps = [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text: JSON.stringify(base) }] }]
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ steps }))
    vi.stubGlobal('fetch', fetchMock)
    const response = await post(request('점심 2만 원'))
    const text = await response.text()
    expect(JSON.parse(text)).toEqual({ answer: base })
    expect(text).not.toContain('test-key')
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toMatchObject({ store: false })
  })

  test('한도 초과, 연결 실패, 읽을 수 없는 답은 모두 실패다', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key')
    vi.stubGlobal('fetch', async () => new Response('', { status: 429 }))
    expect((await post(request('점심'))).status).toBe(502)
    vi.stubGlobal('fetch', async () => Promise.reject(new Error('끊김')))
    expect((await post(request('점심'))).status).toBe(502)
    expect(readGeminiBody({ steps: [{ type: 'model_output', content: [{ type: 'text', text: '아님' }] }] })).toBeNull()
  })
})
