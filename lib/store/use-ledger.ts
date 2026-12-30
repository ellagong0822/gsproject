'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { toDateString } from '@/lib/domain/date'
import type { DateString } from '@/lib/domain/types'
import type { ActionContext } from './actions'
import { isLedgerChange, ledgerStore, type StoreState } from './ledger-store'

const loading: StoreState = { status: 'loading' }

export function useLedgerStore(): StoreState {
  const state = useSyncExternalStore(ledgerStore.subscribe, ledgerStore.getState, () => loading)
  useEffect(() => {
    ledgerStore.reload()
    const onStorage = (e: StorageEvent) => isLedgerChange(e) && ledgerStore.reload()
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
  return state
}

const readToday = () => toDateString(new Date())

function subscribeToday(listener: () => void) {
  const timer = setInterval(listener, 30_000)
  document.addEventListener('visibilitychange', listener)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', listener)
  }
}

/** 기기의 오늘. 앱을 켜 둔 채 자정이 지나면 바뀌어요. 서버에서는 빈 문자열 */
export const useToday = (): DateString => useSyncExternalStore(subscribeToday, readToday, () => '')

/** crypto.randomUUID는 https에서만 있어서, 없으면 직접 만들어요 */
function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export const actionContext = (): ActionContext => ({ today: readToday(), now: Date.now(), newId })
