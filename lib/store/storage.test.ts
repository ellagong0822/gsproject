import { describe, expect, test } from 'vitest'
import { summarizeExpense } from '@/lib/domain/expense'
import { makeExpense, makeIncome, makePayment, makeShare } from '@/lib/domain/fixtures'
import type { StoredData } from '@/lib/domain/types'
import { createEmptyData, loadData, saveData, STORAGE_KEY, type KeyValueStorage } from '@/lib/store/storage'

function fakeStorage(initial?: string) {
  const values = new Map<string, string>(initial === undefined ? [] : [[STORAGE_KEY, initial]])
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    raw: () => values.get(STORAGE_KEY),
  }
}

function sampleData(): StoredData {
  return {
    ...createEmptyData(),
    ledger: {
      expenses: [
        makeExpense('저녁', '2026-12-30', 40000, { needsCheck: ['payer'], sourceText: '지우랑 저녁 4만 원', createdAt: 5 }),
      ],
      incomes: [makeIncome('용돈', '2026-12-29', 300000)],
      shares: [makeShare('저녁', '지우', 11000, 1000), makeShare('저녁', '민서', 11000)],
      payments: [makePayment('저녁-민서', '2026-12-31', 11000)],
    },
    app: { onboardingConfirmedAt: 1, eveningNoticeShownOn: '2026-12-31' },
  }
}

describe('S2-8a 읽기와 쓰기', () => {
  test('처음에는 비어 있다', () => {
    expect(loadData(fakeStorage())).toEqual({ status: 'empty' })
  })

  test('저장한 뒤 다시 읽으면 같은 값이고, 계산 결과도 같다', () => {
    const storage = fakeStorage()
    const data = sampleData()
    expect(saveData(storage, data)).toEqual({ status: 'ok' })

    const loaded = loadData(storage)
    expect(loaded).toEqual({ status: 'ok', data })
    if (loaded.status !== 'ok') return
    const { ledger } = loaded.data
    expect(summarizeExpense(ledger.expenses[0], ledger)).toEqual(summarizeExpense(data.ledger.expenses[0], data.ledger))
  })

  test('빈 기록도 저장하고 읽는다. 다시 저장하면 새 값으로 바뀐다', () => {
    const storage = fakeStorage()
    saveData(storage, createEmptyData())
    expect(loadData(storage)).toEqual({ status: 'ok', data: createEmptyData() })
    saveData(storage, sampleData())
    expect(loadData(storage)).toEqual({ status: 'ok', data: sampleData() })
  })

  test('형식 버전을 함께 저장한다', () => {
    const storage = fakeStorage()
    saveData(storage, createEmptyData())
    expect(JSON.parse(storage.raw()!).version).toBe(1)
  })
})

describe('S2-8b 읽을 수 없는 값', () => {
  const change = (edit: (data: any) => void) => {
    const data = sampleData()
    edit(data)
    return JSON.stringify(data)
  }

  const broken: [string, string][] = [
    ['JSON이 아님', '{"version":1,'],
    ['빈 글자', ''],
    ['null', 'null'],
    ['버전 없음', change((d) => delete d.version)],
    ['금액이 글자', change((d) => (d.ledger.expenses[0].amount = '40000'))],
    ['금액이 소수', change((d) => (d.ledger.payments[0].amount = 0.5))],
    ['없는 날짜', change((d) => (d.ledger.expenses[0].date = '2026-02-30'))],
    ['모르는 확인 필요 이유', change((d) => (d.ledger.expenses[0].needsCheck = ['???']))],
    ['묶음이 없음', change((d) => delete d.ledger.shares)],
    ['몫의 지출이 없음', change((d) => (d.ledger.expenses = []))],
    ['받은 돈의 몫이 없음', change((d) => (d.ledger.payments[0].shareId = 'x'))],
    ['id가 겹침', change((d) => d.ledger.incomes.push(d.ledger.incomes[0]))],
  ]

  test.each(broken)('%s: 읽지 않고, 저장해도 덮어쓰지 않는다', (_, raw) => {
    const storage = fakeStorage(raw)
    expect(loadData(storage)).toEqual({ status: 'unreadable', reason: 'broken' })
    expect(saveData(storage, sampleData())).toEqual({ status: 'blocked' })
    expect(storage.raw()).toBe(raw)
  })

  test('더 새로운 형식은 따로 알리고, 덮어쓰지 않는다', () => {
    const raw = change((d) => (d.version = 2))
    const storage = fakeStorage(raw)
    expect(loadData(storage)).toEqual({ status: 'unreadable', reason: 'newer' })
    expect(saveData(storage, sampleData())).toEqual({ status: 'blocked' })
    expect(storage.raw()).toBe(raw)
  })

  test('잘못된 값은 저장하지 않아, 전에 저장한 기록이 남는다', () => {
    const storage = fakeStorage()
    saveData(storage, sampleData())
    const bad = sampleData()
    bad.ledger.expenses[0].amount = NaN
    expect(saveData(storage, bad)).toEqual({ status: 'invalid' })
    expect(loadData(storage)).toEqual({ status: 'ok', data: sampleData() })
  })

  test('저장소가 막혔거나 가득 차도 멈추지 않고 알린다', () => {
    const denied: KeyValueStorage = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {},
    }
    expect(loadData(denied)).toEqual({ status: 'unavailable' })
    expect(saveData(denied, sampleData())).toEqual({ status: 'failed' })

    const full: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(saveData(full, sampleData())).toEqual({ status: 'failed' })
  })
})
