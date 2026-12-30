import { expect, test } from 'vitest'
import { ActionError } from './actions'
import { createLedgerStore } from './ledger-store'
import { STORAGE_KEY, type KeyValueStorage } from './storage'

const memory = (initial: Record<string, string> = {}) => {
  const values = new Map(Object.entries(initial))
  const storage: KeyValueStorage = {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => void values.set(k, v),
  }
  return { values, storage }
}
const seen = (on: string) => (data: import('@/lib/domain/types').StoredData) => ({
  ...data,
  app: { ...data.app, eveningNoticeShownOn: on },
})

test('바꾼 값이 새로 연 앱에도 있다', () => {
  const { storage } = memory()
  expect(createLedgerStore(() => storage).update(seen('2026-12-31'))).toEqual({ ok: true })
  const reopened = createLedgerStore(() => storage)
  reopened.reload()
  expect(reopened.getState()).toMatchObject({ status: 'ready', data: { app: { eveningNoticeShownOn: '2026-12-31' } } })
})

test('다른 탭에서 바꾼 값을 덮어쓰지 않는다', () => {
  const { storage } = memory()
  const [a, b] = [createLedgerStore(() => storage), createLedgerStore(() => storage)]
  a.reload()
  b.reload()
  a.update(seen('2026-12-31'))
  b.update((data) => ({ ...data, app: { ...data.app, onboardingConfirmedAt: 1 } }))
  expect(b.getState()).toMatchObject({ data: { app: { eveningNoticeShownOn: '2026-12-31', onboardingConfirmedAt: 1 } } })
})

test('바꿀 수 없으면 이유를 돌려주고 기록은 그대로다', () => {
  const { storage, values } = memory()
  const result = createLedgerStore(() => storage).update(() => {
    throw new ActionError('이유')
  })
  expect(result).toEqual({ ok: false, message: '이유' })
  expect(values.size).toBe(0)
})

test('읽을 수 없는 값은 다른 이름으로 옮겨 두고 새로 시작한다', () => {
  const { storage, values } = memory({ [STORAGE_KEY]: '{깨짐' })
  const store = createLedgerStore(() => storage)
  store.reload()
  expect(store.getState()).toEqual({ status: 'unreadable', reason: 'broken' })
  expect(store.update((d) => d).ok).toBe(false)
  expect(values.get(STORAGE_KEY)).toBe('{깨짐')

  expect(store.startFresh(7)).toEqual({ ok: true })
  expect(values.get(`${STORAGE_KEY}-backup-7`)).toBe('{깨짐')
  expect(store.getState().status).toBe('ready')
})

test('옮기지 못하면 원래 값을 그대로 둔다', () => {
  const { storage, values } = memory({ [STORAGE_KEY]: '{깨짐' })
  const full: KeyValueStorage = {
    ...storage,
    setItem: () => {
      throw new Error('가득 참')
    },
  }
  expect(createLedgerStore(() => full).startFresh(7).ok).toBe(false)
  expect(values.get(STORAGE_KEY)).toBe('{깨짐')
})

test('저장소를 막은 브라우저', () => {
  const store = createLedgerStore(() => {
    throw new Error('막힘')
  })
  store.reload()
  expect(store.getState()).toEqual({ status: 'unavailable' })
})
