'use client'

import { useEffect, useRef } from 'react'
import { AppFrame, type Tab } from '@/components/app/app-frame'
import { CalendarScreen, DeleteSheet, EditExpenseScreen } from '@/components/screens/calendar-screens'
import { AmountAskScreen, InputScreen, ManualEntryScreen, ResultScreen } from '@/components/screens/input-screens'
import { EveningSheet, OnboardingScreen } from '@/components/screens/onboarding'
import {
  PerPersonSheet,
  PickExpenseSheet,
  ReceivableScreen,
  RecheckSheet,
  SettleOneSheet,
  SettleSheet,
  WriteOffSheet,
} from '@/components/screens/receivable-screens'
import { checkResult, draftResult } from '@/lib/sample-data'
import type { ScreenId } from '@/lib/screens'

const tabStart: Record<Tab, ScreenId> = { input: '1-1', calendar: '2-1', receivable: '3-1' }

function tabOf(screen: ScreenId): Tab | undefined {
  if (screen === '0-1') return undefined
  if (screen === '0-2' || screen.startsWith('1-')) return 'input'
  if (screen.startsWith('2-')) return 'calendar'
  return 'receivable'
}

export function DutchApp({
  screen,
  person,
  go,
}: {
  screen: ScreenId
  person: string
  go: (screen: ScreenId, person?: string) => void
}) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [screen])

  const startOrganize = () => {
    go('1-2')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => go('1-3'), 1500)
  }

  const tab = tabOf(screen)
  const isCalendar = tab === 'calendar' && screen !== '2-3'
  const isReceivable = tab === 'receivable'

  return (
    <>
      <AppFrame tab={tab} onTab={(t) => go(tabStart[t])}>
        {screen === '0-1' && <OnboardingScreen onAgree={() => go('1-1')} />}
        {(screen === '0-2' || screen === '1-1' || screen === '1-2') && (
          <InputScreen
            key={screen}
            loading={screen === '1-2'}
            onSubmit={startOrganize}
            onManual={() => go('1-5')}
          />
        )}
        {screen === '1-3' && <ResultScreen result={draftResult} onRetry={() => go('1-1')} onSave={() => go('2-2')} />}
        {screen === '1-3-check' && (
          <ResultScreen result={checkResult} onRetry={() => go('1-1')} onSave={() => go('2-1')} />
        )}
        {screen === '1-4' && <AmountAskScreen onRetry={() => go('1-1')} onNext={() => go('1-3-check')} />}
        {(screen === '1-5' || screen === '1-6') && (
          <ManualEntryScreen
            key={screen}
            overflowed={screen === '1-6'}
            onCancel={() => go('1-1')}
            onSave={() => go('2-1')}
          />
        )}
        {isCalendar && (
          <CalendarScreen
            expanded={screen === '2-2' || screen === '2-4'}
            empty={screen === '2-empty'}
            onToggleDay={() => go(screen === '2-1' ? '2-2' : '2-1')}
            onEdit={() => go('2-3')}
            onDelete={() => go('2-4')}
            onWrite={() => go('1-1')}
          />
        )}
        {screen === '2-3' && <EditExpenseScreen onBack={() => go('2-2')} onSave={() => go('2-2')} />}
        {isReceivable && (
          <ReceivableScreen
            empty={screen === '3-empty'}
            onConfirmText={() => go('3-2')}
            onReceived={(name) => go('3-2-partial', name)}
            onWriteOff={(name) => go('3-6', name)}
          />
        )}
      </AppFrame>

      {screen === '0-2' && <EveningSheet onLater={() => go('1-1')} onWrite={() => go('1-1')} />}
      {screen === '2-4' && <DeleteSheet onCancel={() => go('2-2')} onConfirm={() => go('2-empty')} />}
      {screen === '3-2' && <SettleSheet onCancel={() => go('3-1')} onConfirm={() => go('3-empty')} />}
      {screen === '3-2-partial' && (
        <SettleOneSheet key={person} name={person} onCancel={() => go('3-1')} onConfirm={() => go('3-1')} />
      )}
      {screen === '3-3' && <PickExpenseSheet onCancel={() => go('3-1')} onNext={() => go('3-4')} />}
      {screen === '3-4' && <PerPersonSheet onBack={() => go('3-3')} onNext={() => go('3-5')} />}
      {screen === '3-5' && <RecheckSheet onRewrite={() => go('3-4')} onFix={() => go('3-2')} />}
      {screen === '3-6' && <WriteOffSheet name={person} onCancel={() => go('3-1')} onConfirm={() => go('3-1')} />}
    </>
  )
}
