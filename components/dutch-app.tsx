'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AppFrame, type Tab } from '@/components/app/app-frame'
import { CalendarScreen, DeleteSheet, type Entry } from '@/components/screens/calendar-screens'
import { CategoryScreen, CategorySheet } from '@/components/screens/category-screen'
import { EntryForm, type FormMode } from '@/components/screens/entry-form'
import {
  AmountAskScreen,
  AskSettleSheet,
  InputScreen,
  NewCategorySheet,
  UnsupportedNote,
} from '@/components/screens/input-screens'
import { EveningSheet, OnboardingScreen, UnavailableScreen, UnreadableScreen } from '@/components/screens/notices'
import { ReceivableScreen, WaiveSheet } from '@/components/screens/receivable-screens'
import { ReportScreen } from '@/components/screens/report-screen'
import { SettleFlow, type SettleStart } from '@/components/screens/settle-flow'
import type { EntryAnswer, UnsupportedReason } from '@/lib/ai/answer'
import { parseText } from '@/lib/ai/client'
import { nextStep, type NextStep } from '@/lib/ai/next-step'
import { FALLBACK_CATEGORY, type EntryType } from '@/lib/domain/category'
import { monthOf } from '@/lib/domain/date'
import { createDraft, draftFromEntry, type Draft } from '@/lib/domain/draft'
import { summarizeMonth, type MonthString } from '@/lib/domain/month'
import { moodOf } from '@/lib/domain/mood'
import { listReceivables, type OpenShare } from '@/lib/domain/settle'
import type { CategorySetting, DateString, Ledger, StoredData, Won } from '@/lib/domain/types'
import {
  addCategory,
  addPayments,
  cancelPayment,
  cancelWaive,
  confirmChecks,
  deleteEntry,
  removeCategory,
  saveDraft,
  updateCategory,
  waiveShare,
} from '@/lib/store/actions'
import { ledgerStore } from '@/lib/store/ledger-store'
import { actionContext, useLedgerStore, useToday } from '@/lib/store/use-ledger'

/** 저녁 안내를 시작하는 시각 */
const EVENING_HOUR = 20

/** 입력 탭의 단계 */
type InputStep =
  | { step: 'write'; unsupported?: UnsupportedReason }
  | { step: 'loading' }
  | { step: 'amount'; answer: EntryAnswer }
  | { step: 'form'; mode: Exclude<FormMode, 'edit'>; draft: Draft }

/** 아래에서 올라오는 창 */
type Sheet =
  | { kind: 'evening' }
  | { kind: 'delete'; entry: Entry }
  | { kind: 'waive'; item: OpenShare }
  | { kind: 'settle'; start: SettleStart }
  | { kind: 'ask-settle'; answer: EntryAnswer; names: string[] }
  | { kind: 'category'; type: EntryType; setting: CategorySetting }
  | { kind: 'new-category'; draft: Draft; name: string }

export function DutchApp() {
  const store = useLedgerStore()
  const today = useToday()

  if (store.status === 'loading' || today === '') return <AppFrame onTab={() => {}}>{null}</AppFrame>
  if (store.status === 'unavailable') {
    return (
      <AppFrame onTab={() => {}}>
        <UnavailableScreen />
      </AppFrame>
    )
  }
  if (store.status === 'unreadable') {
    return (
      <AppFrame onTab={() => {}}>
        <UnreadableScreen
          reason={store.reason}
          onStartFresh={() => {
            const result = ledgerStore.startFresh(Date.now())
            return result.ok ? null : result.message
          }}
        />
      </AppFrame>
    )
  }
  return <ReadyApp data={store.data} today={today} />
}

function ReadyApp({ data, today }: { data: StoredData; today: DateString }) {
  const { ledger, app } = data
  const onboarded = app.onboardingConfirmedAt !== null

  const [tab, setTab] = useState<Tab>('input')
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [input, setInput] = useState<InputStep>({ step: 'write' })
  const [text, setText] = useState('')
  /** 캘린더의 [+ 적기]로 들어오면 누른 날짜, 아니면 null(오늘) */
  const [pickedDate, setPickedDate] = useState<DateString | null>(null)
  const inputDate = pickedDate ?? today

  const [month, setMonth] = useState<MonthString>(() => monthOf(today))
  const [selected, setSelected] = useState<DateString | null>(null)
  const [justSaved, setJustSaved] = useState(false)
  const [editing, setEditing] = useState<Draft | null>(null)

  const [receivedText, setReceivedText] = useState('')
  const [receivedLoading, setReceivedLoading] = useState(false)
  const [receivedNotice, setReceivedNotice] = useState<ReactNode>(null)

  /** 기다리는 동안 다른 곳으로 가면, 늦게 온 답을 버려요 */
  const requestId = useRef(0)

  const receivables = listReceivables(ledger)
  const totalReceivable = receivables.reduce((sum, r) => sum + r.total, 0)

  // 숲의 분위기: 캘린더와 리포트에서는 보고 있는 달, 다른 탭에서는 이번 달의 합계를 따라가요
  const mood = moodOf(summarizeMonth(ledger, tab === 'calendar' || tab === 'report' ? month : monthOf(today)).total)
  useEffect(() => {
    document.documentElement.dataset.mood = mood
    return () => {
      delete document.documentElement.dataset.mood
    }
  }, [mood])

  /** 기록을 바꿔요. 바꾸지 못하면 이유를 보여주고 false */
  const change = (action: (ledger: Ledger) => Ledger): boolean => {
    const result = ledgerStore.update((d) => ({ ...d, ledger: action(d.ledger) }))
    setError(result.ok ? null : result.message)
    return result.ok
  }

  /** 항목을 바꿔요. 이유는 그 자리에서 보여주도록 돌려줘요. 바꿨으면 null */
  const changeCategory = (action: (ledger: Ledger) => Ledger): string | null => {
    const result = ledgerStore.update((d) => ({ ...d, ledger: action(d.ledger) }))
    return result.ok ? null : result.message
  }

  /** 적던 칸에 없어진 항목이 남아 다시 생기지 않게 해요 */
  const replaceInDrafts = (type: EntryType, before: string, after: string) => {
    const replace = (draft: Draft): Draft =>
      draft.type === type && draft.category === before ? { ...draft, category: after } : draft
    setInput((prev) => (prev.step === 'form' ? { ...prev, draft: replace(prev.draft) } : prev))
    setEditing((prev) => prev && replace(prev))
  }

  const setApp = (values: Partial<StoredData['app']>) => {
    const result = ledgerStore.update((d) => ({ ...d, app: { ...d.app, ...values } }))
    if (!result.ok) setError(result.message)
  }

  // 0-2 저녁 안내: 앱을 열거나 다시 볼 때, 하루 한 번
  const sheetOpen = useRef(false)
  useEffect(() => {
    sheetOpen.current = sheet !== null
  }, [sheet])
  useEffect(() => {
    if (!onboarded) return
    const show = () => {
      const state = ledgerStore.getState()
      if (document.visibilityState !== 'visible' || state.status !== 'ready' || sheetOpen.current) return
      if (new Date().getHours() < EVENING_HOUR) return
      const day = actionContext().today
      if (state.data.app.eveningNoticeShownOn === day || listReceivables(state.data.ledger).length === 0) return
      const saved = ledgerStore.update((d) => ({ ...d, app: { ...d.app, eveningNoticeShownOn: day } }))
      if (saved.ok) setSheet({ kind: 'evening' })
    }
    show()
    document.addEventListener('visibilitychange', show)
    return () => document.removeEventListener('visibilitychange', show)
  }, [onboarded])

  const view = `${onboarded}-${tab}-${tab === 'input' ? input.step : editing !== null}`
  useEffect(() => {
    if (!justSaved) window.scrollTo({ top: 0 })
  }, [view, justSaved])

  if (!onboarded) {
    return (
      <AppFrame onTab={() => {}}>
        <OnboardingScreen onAgree={() => setApp({ onboardingConfirmedAt: Date.now() })} />
        {error && <ErrorBar message={error} onClose={() => setError(null)} />}
      </AppFrame>
    )
  }

  const stopWaiting = () => {
    requestId.current += 1
    setReceivedLoading(false)
    setInput((prev) => (prev.step === 'loading' ? { step: 'write' } : prev))
  }

  const goTab = (next: Tab) => {
    stopWaiting()
    setError(null)
    setJustSaved(false)
    if (next === 'input' && (tab === 'input' || input.step === 'write' || input.step === 'loading')) {
      // 입력 탭에서 바로 적으면 오늘이에요. 적던 칸이 있으면 다른 탭에 다녀와도 남겨 둬요.
      setInput({ step: 'write' })
      setPickedDate(null)
    }
    if (next === 'calendar' && tab === 'calendar') setEditing(null)
    setTab(next)
  }

  const openForm = (mode: Exclude<FormMode, 'edit'>, draft: Draft) => {
    setSheet(null)
    setTab('input')
    setInput({ step: 'form', mode, draft })
  }

  const showNext = (next: NextStep) => {
    if (next.kind === 'ask-amount') return setInput({ step: 'amount', answer: next.answer })
    if (next.kind === 'result') return openForm('result', next.draft)
    setInput({ step: 'write', unsupported: next.kind === 'unsupported' ? next.reason : undefined })
    if (next.kind === 'settle') {
      setSheet({ kind: 'settle', start: { senders: next.senders, amount: next.amount, date: inputDate } })
    } else if (next.kind === 'ask-settle') {
      setSheet({ kind: 'ask-settle', answer: next.answer, names: next.names })
    } else if (next.kind === 'ask-category') {
      setSheet({ kind: 'new-category', draft: next.draft, name: next.newCategory })
    }
  }
  const context = { text: text.trim(), date: inputDate, ledger }

  const organize = async () => {
    const id = ++requestId.current
    setInput({ step: 'loading' })
    const answer = await parseText(text, ledger)
    if (id !== requestId.current) return
    if (answer) showNext(nextStep(answer, context))
    else openForm('failed', createDraft(inputDate, { sourceText: context.text }))
  }

  const organizeReceived = async () => {
    const id = ++requestId.current
    setReceivedLoading(true)
    setReceivedNotice(null)
    const answer = await parseText(receivedText, ledger)
    if (id !== requestId.current) return
    setReceivedLoading(false)
    if (!answer) {
      setReceivedNotice(
        <Notice>지금은 AI 정리를 쓸 수 없어요. 아래 [받음] 버튼으로 정산해 주세요.</Notice>,
      )
      return
    }
    const next = nextStep(answer, { text: receivedText.trim(), date: today, ledger })
    if (next.kind === 'settle') {
      setSheet({ kind: 'settle', start: { senders: next.senders, amount: next.amount, date: today } })
    } else if (next.kind === 'ask-settle') {
      const senders = next.names.map((name) => ({ name, amount: null }))
      setSheet({ kind: 'settle', start: { senders, amount: next.answer.amount, date: today } })
    } else if (next.kind === 'unsupported') {
      setReceivedNotice(<UnsupportedNote reason={next.reason} />)
    } else {
      setReceivedNotice(<Notice>여기에는 받은 돈만 적을 수 있어요. 쓴 돈과 수입은 입력 탭에 적어 주세요.</Notice>)
    }
  }

  /** 저장하면 캘린더에서 그 날짜의 내역을 펼쳐요 (IN-09) */
  const showDay = (date: DateString) => {
    setTab('calendar')
    setMonth(monthOf(date))
    setSelected(date)
    setJustSaved(true)
  }

  const saveNew = (draft: Draft) => {
    if (!change((l) => saveDraft(l, draft, actionContext()))) return
    setInput({ step: 'write' })
    setText('')
    setPickedDate(null)
    showDay(draft.date)
  }

  const saveEdit = (draft: Draft) => {
    if (!change((l) => saveDraft(l, draft, actionContext()))) return
    setEditing(null)
    showDay(draft.date)
  }

  const fromInput = tab === 'input'

  return (
    <>
      <AppFrame tab={tab} onTab={goTab} inert={sheet !== null}>
        {tab === 'input' && (input.step === 'write' || input.step === 'loading') && (
          <InputScreen
            text={text}
            date={inputDate}
            isToday={inputDate === today}
            loading={input.step === 'loading'}
            unsupported={input.step === 'write' ? input.unsupported : undefined}
            onText={(value) => {
              setText(value)
              if (input.step === 'write' && input.unsupported) setInput({ step: 'write' })
            }}
            onSubmit={organize}
            onManual={() => openForm('manual', createDraft(inputDate))}
          />
        )}
        {tab === 'input' && input.step === 'amount' && (
          <AmountAskScreen
            text={context.text}
            onRetry={() => setInput({ step: 'write' })}
            onNext={(amount) => showNext(nextStep({ ...input.answer, amount }, context))}
          />
        )}
        {tab === 'input' && input.step === 'form' && (
          <EntryForm
            mode={input.mode}
            draft={input.draft}
            ledger={ledger}
            today={today}
            onChange={(draft) => setInput({ ...input, draft })}
            onBack={() => {
              setError(null)
              setInput({ step: 'write' })
            }}
            onSave={() => saveNew(input.draft)}
          />
        )}

        {tab === 'calendar' && editing === null && (
          <CalendarScreen
            showGuestbook={input.step === 'write' && text === '' && receivedText === ''}
            ledger={ledger}
            today={today}
            month={month}
            selected={selected}
            scrollToDetail={justSaved}
            onMonth={(next) => {
              setJustSaved(false)
              setMonth(next)
              setSelected(null)
            }}
            onSelect={(date) => {
              setJustSaved(false)
              setSelected(date)
            }}
            onWrite={(date) => {
              setPickedDate(date)
              setInput({ step: 'write' })
              setJustSaved(false)
              setTab('input')
            }}
            onEdit={(entry) => {
              setJustSaved(false)
              setError(null)
              setEditing(draftFromEntry(ledger, entry))
            }}
            onDelete={(entry) => setSheet({ kind: 'delete', entry })}
            onCancelPayment={(id) => change((l) => cancelPayment(l, id))}
            onCancelWaive={(id) => change((l) => cancelWaive(l, id))}
            onConfirmChecks={(id) => change((l) => confirmChecks(l, id))}
          />
        )}
        {tab === 'calendar' && editing !== null && (
          <EntryForm
            mode="edit"
            draft={editing}
            ledger={ledger}
            today={today}
            onChange={setEditing}
            onBack={() => {
              setError(null)
              setEditing(null)
              setJustSaved(true)
            }}
            onSave={() => saveEdit(editing)}
          />
        )}

        {tab === 'report' && (
          <ReportScreen
            ledger={ledger}
            today={today}
            month={month}
            onMonth={(next) => {
              setMonth(next)
              setSelected(null)
            }}
          />
        )}

        {tab === 'category' && (
          <CategoryScreen
            ledger={ledger}
            onAdd={(type, name) => changeCategory((l) => addCategory(l, type, name))}
            onOpen={(type, setting) => setSheet({ kind: 'category', type, setting })}
          />
        )}

        {tab === 'receivable' && (
          <ReceivableScreen
            receivables={receivables}
            text={receivedText}
            loading={receivedLoading}
            notice={receivedNotice}
            onText={(value) => {
              setReceivedText(value)
              setReceivedNotice(null)
            }}
            onSubmit={organizeReceived}
            onReceivedAll={(person) =>
              setSheet({
                kind: 'settle',
                start: { senders: [{ name: person.name, amount: null }], amount: person.total, date: today },
              })
            }
            onReceivedOne={(item) =>
              setSheet({
                kind: 'settle',
                start: {
                  senders: [{ name: item.name, amount: null }],
                  amount: item.remaining,
                  date: today,
                  onlyShareId: item.shareId,
                },
              })
            }
            onWaive={(item) => setSheet({ kind: 'waive', item })}
          />
        )}
        {error && <ErrorBar message={error} onClose={() => setError(null)} />}
      </AppFrame>

      {sheet?.kind === 'evening' && (
        <EveningSheet
          receivables={receivables}
          onLater={() => setSheet(null)}
          onOpen={() => {
            setSheet(null)
            goTab('receivable')
          }}
        />
      )}
      {sheet?.kind === 'delete' && (
        <DeleteSheet
          entry={sheet.entry}
          hasShares={ledger.shares.some((s) => s.expenseId === sheet.entry.id)}
          onCancel={() => setSheet(null)}
          onConfirm={() => {
            change((l) => deleteEntry(l, sheet.entry.id))
            setSheet(null)
          }}
        />
      )}
      {sheet?.kind === 'waive' && (
        <WaiveSheet
          item={sheet.item}
          ledger={ledger}
          total={totalReceivable}
          onCancel={() => setSheet(null)}
          onConfirm={() => {
            change((l) => waiveShare(l, sheet.item.shareId))
            setSheet(null)
          }}
        />
      )}
      {sheet?.kind === 'category' && (
        <CategorySheet
          ledger={ledger}
          type={sheet.type}
          setting={sheet.setting}
          onClose={() => setSheet(null)}
          onSave={(next) => {
            const message = changeCategory((l) => updateCategory(l, sheet.type, sheet.setting.name, next))
            if (message !== null) return message
            replaceInDrafts(sheet.type, sheet.setting.name, next.name.trim())
            setSheet(null)
            return null
          }}
          onRemove={(moveTo) => {
            const message = changeCategory((l) => removeCategory(l, sheet.type, sheet.setting.name, moveTo))
            if (message !== null) return message
            replaceInDrafts(sheet.type, sheet.setting.name, moveTo)
            setSheet(null)
            return null
          }}
        />
      )}
      {sheet?.kind === 'new-category' && (
        <NewCategorySheet
          name={sheet.name}
          onClose={() => setSheet(null)}
          onCreate={() => openForm('result', { ...sheet.draft, category: sheet.name })}
          onExisting={() =>
            openForm('result', { ...sheet.draft, category: FALLBACK_CATEGORY[sheet.draft.type] })
          }
        />
      )}
      {sheet?.kind === 'ask-settle' && (
        <AskSettleSheet
          names={sheet.names}
          onClose={() => setSheet(null)}
          onIncome={() => {
            setSheet(null)
            showNext(nextStep(sheet.answer, { ...context, incomeConfirmed: true }))
          }}
          onSettle={() =>
            setSheet({
              kind: 'settle',
              start: {
                senders: sheet.names.map((name) => ({ name, amount: null })),
                amount: sheet.answer.amount,
                date: inputDate,
              },
            })
          }
        />
      )}
      {sheet?.kind === 'settle' && (
        <SettleFlow
          start={sheet.start}
          ledger={ledger}
          today={today}
          onClose={() => setSheet(null)}
          onIncome={(amount: Won) =>
            openForm(
              'result',
              createDraft(sheet.start.date, {
                type: 'income',
                amount,
                category: FALLBACK_CATEGORY.income,
                sourceText: (fromInput ? text : receivedText).trim(),
              }),
            )
          }
          onConfirm={(allocations, date) => {
            const result = ledgerStore.update((d) => ({
              ...d,
              ledger: addPayments(d.ledger, allocations, date, actionContext()),
            }))
            if (!result.ok) return result.message
            if (fromInput) {
              setText('')
              setPickedDate(null)
            } else setReceivedText('')
            setSheet(null)
            goTab('receivable')
            return null
          }}
        />
      )}
    </>
  )
}

const Notice = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="rounded-xl bg-card p-3.5 text-sm leading-relaxed font-medium">
    {children}
  </p>
)

function ErrorBar({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div
      role="alert"
      className="fixed inset-x-0 bottom-[calc(var(--tabbar-height)+env(safe-area-inset-bottom)+var(--sticky-actions-height,0rem)+0.75rem)] z-30 mx-auto flex w-[calc(100%-2.5rem)] max-w-[390px] items-center gap-3 rounded-xl bg-destructive px-4 py-3 text-sm font-medium text-destructive-foreground"
    >
      <span className="flex-1">{message}</span>
      <button type="button" onClick={onClose} className="min-h-8 shrink-0 underline underline-offset-4">
        닫기
      </button>
    </div>
  )
}
