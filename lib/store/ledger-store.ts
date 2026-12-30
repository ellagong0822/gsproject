import type { StoredData } from '@/lib/domain/types'
import { ActionError } from './actions'
import {
  STORAGE_KEY,
  createEmptyData,
  loadData,
  saveData,
  startFresh,
  type KeyValueStorage,
} from './storage'

export type StoreState =
  | { status: 'loading' }
  | { status: 'ready'; data: StoredData }
  | { status: 'unreadable'; reason: 'broken' | 'newer' }
  | { status: 'unavailable' }

export type UpdateResult = { ok: true } | { ok: false; message: string }

const FAILED = '저장하지 못했어요. 브라우저의 저장 공간을 확인해 주세요.'

/** 화면과 저장소를 잇는 곳. 화면은 state를 읽고 update로만 바꿔요. */
export function createLedgerStore(getStorage: () => KeyValueStorage) {
  let state: StoreState = { status: 'loading' }
  const listeners = new Set<() => void>()

  const read = (): StoreState => {
    try {
      const result = loadData(getStorage())
      if (result.status === 'ok') return { status: 'ready', data: result.data }
      if (result.status === 'empty') return { status: 'ready', data: createEmptyData() }
      return result
    } catch {
      // 저장소에 접근하는 것만으로 오류가 나는 브라우저가 있어요.
      return { status: 'unavailable' }
    }
  }
  const publish = (next: StoreState) => {
    state = next
    listeners.forEach((listener) => listener())
  }

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    reload: () => publish(read()),
    /** 다른 탭에서 바꾼 기록을 덮어쓰지 않도록, 항상 저장된 값을 다시 읽은 뒤 바꿔요. */
    update(change: (data: StoredData) => StoredData): UpdateResult {
      const current = read()
      if (current.status !== 'ready') {
        publish(current)
        return { ok: false, message: FAILED }
      }
      let next: StoredData
      try {
        next = change(current.data)
      } catch (error) {
        publish(current)
        if (error instanceof ActionError) return { ok: false, message: error.message }
        throw error
      }
      if (saveData(getStorage(), next).status !== 'ok') return { ok: false, message: FAILED }
      publish({ status: 'ready', data: next })
      return { ok: true }
    },
    startFresh(now: number): UpdateResult {
      if (startFresh(getStorage(), now).status !== 'ok') return { ok: false, message: FAILED }
      publish(read())
      return { ok: true }
    },
  }
}

export const ledgerStore = createLedgerStore(() => window.localStorage)

/** 다른 탭에서 바꾸면 이 탭에도 보여줘요 */
export const isLedgerChange = (event: StorageEvent) => event.key === STORAGE_KEY || event.key === null
