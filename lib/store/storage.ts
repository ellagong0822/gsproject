import { SCHEMA_VERSION, type StoredData } from '@/lib/domain/types'
import { isStoredData } from './parse'

// 기록을 브라우저에 읽고 써요. 나중에 DB로 바꿀 때 고칠 곳은 이 폴더예요.

export const STORAGE_KEY = 'dutchpay-ledger'

/** localStorage에서 쓰는 부분만. 테스트에서는 가짜를 넣어요 */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>

export type LoadResult =
  | { status: 'ok'; data: StoredData }
  /** 처음 쓰는 브라우저 */
  | { status: 'empty' }
  /** 값은 있지만 읽을 수 없어요. broken: 깨짐, newer: 더 새로운 앱이 저장함 */
  | { status: 'unreadable'; reason: 'broken' | 'newer' }
  /** 브라우저가 저장소를 막았어요 */
  | { status: 'unavailable' }

export type SaveResult =
  | { status: 'ok' }
  /** 읽을 수 없는 값이 이미 있어서 덮어쓰지 않았어요 */
  | { status: 'blocked' }
  /** 저장하려는 값의 모양이 잘못됐어요. 저장하면 다시 읽을 수 없어요 */
  | { status: 'invalid' }
  /** 용량이 찼거나 브라우저가 저장소를 막았어요 */
  | { status: 'failed' }

export function createEmptyData(): StoredData {
  return {
    version: SCHEMA_VERSION,
    ledger: { expenses: [], incomes: [], shares: [], payments: [] },
    app: { onboardingConfirmedAt: null, eveningNoticeShownOn: null },
  }
}

export function loadData(storage: KeyValueStorage): LoadResult {
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return { status: 'unavailable' }
  }
  if (raw === null) return { status: 'empty' }

  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return { status: 'unreadable', reason: 'broken' }
  }
  if (isStoredData(value)) return { status: 'ok', data: value }

  const version = (value as { version?: unknown } | null)?.version
  const newer = typeof version === 'number' && version > SCHEMA_VERSION
  return { status: 'unreadable', reason: newer ? 'newer' : 'broken' }
}

/** 이미 있는 값을 읽을 수 없으면 덮어쓰지 않아요. 사용자의 기록이 남아 있을 수 있어요. */
export function saveData(storage: KeyValueStorage, data: StoredData): SaveResult {
  if (!isStoredData(data)) return { status: 'invalid' }

  const current = loadData(storage)
  if (current.status === 'unreadable') return { status: 'blocked' }
  if (current.status === 'unavailable') return { status: 'failed' }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data))
    return { status: 'ok' }
  } catch {
    return { status: 'failed' }
  }
}

/**
 * 읽을 수 없는 값을 다른 이름으로 옮겨 두고 빈 기록으로 시작해요 (Q8).
 * 옮기지 못하면 원래 값을 그대로 둬요.
 */
export function startFresh(storage: KeyValueStorage, now: number): SaveResult {
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (raw !== null) {
      const backupKey = `${STORAGE_KEY}-backup-${now}`
      storage.setItem(backupKey, raw)
      if (storage.getItem(backupKey) !== raw) return { status: 'failed' }
    }
    storage.setItem(STORAGE_KEY, JSON.stringify(createEmptyData()))
    return { status: 'ok' }
  } catch {
    return { status: 'failed' }
  }
}
