'use client'

import { useState } from 'react'
import { BottomSheet } from '@/components/app/app-frame'
import {
  ActionRow,
  AmountField,
  AppButton,
  ChangeRows,
  DateField,
  FieldError,
  NeedsCheckNote,
  Won,
} from '@/components/app/kit'
import { entryTitle } from '@/components/screens/calendar-screens'
import { formatDate } from '@/lib/domain/date'
import { formatWon } from '@/lib/domain/format'
import {
  listReceivables,
  openShares,
  settleEach,
  startSettle,
  type Allocation,
  type OpenShare,
  type Sender,
  type SettleResult,
} from '@/lib/domain/settle'
import type { DateString, Ledger, Won as Amount } from '@/lib/domain/types'

export type SettleStart = {
  senders: Sender[]
  /** 글에 금액이 없으면 null. 먼저 물어요 */
  amount: Amount | null
  date: DateString
  /** 지출 아래 [받음]으로 시작하면 그 지출에서만 빼요 */
  onlyShareId?: string
}

type CheckResult = Extract<SettleResult, { kind: 'check' }>

type Step =
  | { kind: 'ask-amount' }
  | { kind: 'ask-people'; amount: Amount }
  | { kind: 'check'; amount: Amount; result: CheckResult }
  | { kind: 'confirm'; amount: Amount | null; allocations: Allocation[]; problem: string | null }
  | { kind: 'edit'; amount: Amount; allocations: Allocation[] }

function checkMessage(result: CheckResult): string {
  if (result.reason === 'no-name') return '누가 보냈는지 알 수 없어요.'
  if (result.reason === 'not-found') return `${result.names.join(', ')}에게 받을 돈이 없어요.`
  return `받을 돈 ${formatWon(result.receivable)}보다 많아서 빼지 않았어요.`
}

/* 정산: 3-2 확인, 3-3 지출별 금액, 3-4 사람별 금액, 3-5 받은 돈 확인.
   3-2에서 [확인]을 누르기 전에는 아무것도 기록하지 않아요. */
export function SettleFlow({
  start,
  ledger,
  today,
  onClose,
  onIncome,
  onConfirm,
}: {
  start: SettleStart
  ledger: Ledger
  today: DateString
  /** 취소와 고쳐 쓰기. 적은 글은 원래 화면에 그대로 있어요 */
  onClose: () => void
  onIncome: (amount: Amount) => void
  /** 기록하지 못한 이유를 돌려줘요 */
  onConfirm: (allocations: Allocation[], date: DateString) => string | null
}) {
  const names = [...new Set(start.senders.map((s) => s.name))]
  const open = openShares(ledger).filter((s) =>
    start.onlyShareId ? s.shareId === start.onlyShareId : names.includes(s.name),
  )

  const stepFor = (amount: Amount): Step => {
    if (start.onlyShareId) return confirmStep(amount)
    const result = startSettle(ledger, start.senders, amount)
    if (result.kind === 'split') return { kind: 'confirm', amount, allocations: result.allocations, problem: null }
    if (result.kind === 'needs-amounts') return { kind: 'ask-people', amount }
    return { kind: 'check', amount, result }
  }

  /** 3-2에서 받은 돈을 고칠 때. 화면을 바꾸지 않고 이유만 보여줘요 */
  const confirmStep = (amount: Amount | null): Extract<Step, { kind: 'confirm' }> => {
    const stop = (problem: string | null) => ({ kind: 'confirm' as const, amount, allocations: [], problem })
    if (!amount) return stop(amount === 0 ? '받은 돈을 1원 이상으로 적어 주세요.' : null)
    if (start.onlyShareId) {
      const share = open[0]
      if (!share) return stop('기록이 바뀌었어요. 화면을 다시 확인해 주세요.')
      if (amount > share.remaining) {
        return stop(checkMessage({ kind: 'check', reason: 'too-much', names, receivable: share.remaining }))
      }
      const allocation = { shareId: share.shareId, expenseId: share.expense.id, name: share.name, amount }
      return { kind: 'confirm', amount, allocations: [allocation], problem: null }
    }
    const result = startSettle(
      ledger,
      names.map((name) => ({ name, amount: null })),
      amount,
    )
    if (result.kind === 'split') return { kind: 'confirm', amount, allocations: result.allocations, problem: null }
    return stop(result.kind === 'check' ? checkMessage(result) : '사람마다 얼마를 보냈는지 적어 주세요.')
  }

  const [step, setStep] = useState<Step>(() => (start.amount ? stepFor(start.amount) : { kind: 'ask-amount' }))
  const [date, setDate] = useState(start.date)
  const [error, setError] = useState<string | null>(null)

  if (step.kind === 'ask-amount') {
    return <AskAmountSheet names={names} onClose={onClose} onNext={(amount) => setStep(stepFor(amount))} />
  }
  if (step.kind === 'ask-people') {
    return (
      <PerPersonSheet
        names={names}
        amount={step.amount}
        ledger={ledger}
        onClose={onClose}
        onNext={(senders) => {
          const result = settleEach(ledger, senders)
          if (result.kind === 'split') {
            setStep({ kind: 'confirm', amount: step.amount, allocations: result.allocations, problem: null })
          }
        }}
      />
    )
  }
  if (step.kind === 'check') {
    return (
      <CheckSheet
        amount={step.amount}
        names={names}
        message={checkMessage(step.result)}
        onClose={onClose}
        onIncome={() => onIncome(step.amount)}
      />
    )
  }
  if (step.kind === 'edit') {
    return (
      <EditAllocationsSheet
        amount={step.amount}
        open={open}
        showName={names.length > 1}
        allocations={step.allocations}
        onCancel={() => setStep({ ...step, kind: 'confirm', problem: null })}
        onNext={(allocations) => setStep({ kind: 'confirm', amount: step.amount, allocations, problem: null })}
      />
    )
  }

  const { amount, allocations, problem } = step
  const byShare = new Map(open.map((s) => [s.shareId, s]))
  const sumOf = (name: string) => allocations.filter((a) => a.name === name).reduce((sum, a) => sum + a.amount, 0)
  const owedBy = new Map(listReceivables(ledger).map((r) => [r.name, r.total]))
  const dateError = date > today ? '오늘보다 뒤의 날짜는 고를 수 없어요.' : undefined
  const needsPeople = names.length > 1 && allocations.length === 0 && Boolean(amount)
  const tooMuch = open.reduce((sum, s) => sum + s.remaining, 0) < (amount ?? 0)

  return (
    <BottomSheet
      title="이 지출에서 뺄까요?"
      description={
        <p>
          보낸 사람{' '}
          <span className="font-medium text-foreground">
            {names.length === 1 || allocations.length === 0
              ? names.join(', ')
              : names.map((n) => `${n} ${formatWon(sumOf(n))}`).join(', ')}
          </span>
        </p>
      }
      onClose={onClose}
    >
      <AmountField
        label="받은 돈"
        size="md"
        value={amount}
        error={problem ?? undefined}
        onChange={(value) => {
          setError(null)
          setStep(confirmStep(value))
        }}
      />
      {needsPeople && !tooMuch && amount && (
        <AppButton variant="secondary" onClick={() => setStep({ kind: 'ask-people', amount })}>
          사람별 금액 적기
        </AppButton>
      )}
      <DateField label="받은 날" value={date} max={today} error={dateError} onChange={setDate} />
      {allocations.length > 0 && (
        <>
          <ul
            aria-label="지출별로 뺄 금액"
            className="flex flex-col divide-y divide-border rounded-xl border border-border px-3.5"
          >
            {allocations.map((a) => {
              const share = byShare.get(a.shareId)
              return (
                <li key={a.shareId} className="flex min-h-12 items-center justify-between gap-3 py-2">
                  <span className="min-w-0 text-sm break-words">
                    {names.length > 1 && <span className="font-semibold">{a.name} </span>}
                    {share && `${formatDate(share.expense.date)} ${entryTitle(share.expense)}`}
                  </span>
                  <Won amount={a.amount} className="font-semibold" />
                </li>
              )
            })}
          </ul>
          <ChangeRows
            changes={names.map((name) => {
              const owed = owedBy.get(name) ?? 0
              return { label: `${name}에게 받을 돈`, from: owed, to: owed - sumOf(name), receivable: true }
            })}
          />
        </>
      )}
      {error && <FieldError id="settle-error">{error}</FieldError>}
      <div className="grid grid-cols-3 gap-2">
        <AppButton variant="secondary" className="px-2" onClick={onClose}>
          취소
        </AppButton>
        <AppButton
          variant="secondary"
          className="px-2"
          disabled={open.length < 2 || allocations.length === 0}
          onClick={() => amount && setStep({ kind: 'edit', amount, allocations })}
        >
          수정
        </AppButton>
        <AppButton
          className="px-2"
          disabled={allocations.length === 0 || date === '' || Boolean(dateError)}
          onClick={() => setError(onConfirm(allocations, date))}
        >
          확인
        </AppButton>
      </div>
    </BottomSheet>
  )
}

/* 받은 돈 글에 금액이 없을 때 */
function AskAmountSheet({
  names,
  onClose,
  onNext,
}: {
  names: string[]
  onClose: () => void
  onNext: (amount: Amount) => void
}) {
  const [value, setValue] = useState<Amount | null>(null)
  return (
    <BottomSheet
      title="얼마였나요?"
      description={names.length > 0 ? <p>보낸 사람 {names.join(', ')}</p> : undefined}
      onClose={onClose}
    >
      <AmountField label="받은 돈" value={value} onChange={setValue} />
      <ActionRow>
        <AppButton variant="secondary" onClick={onClose}>
          취소
        </AppButton>
        <AppButton disabled={!value} onClick={() => value && onNext(value)}>
          다음
        </AppButton>
      </ActionRow>
    </BottomSheet>
  )
}

/* 3-3 지출별 금액 고치기 */
function EditAllocationsSheet({
  amount,
  open,
  showName,
  allocations,
  onCancel,
  onNext,
}: {
  amount: Amount
  open: OpenShare[]
  showName: boolean
  allocations: Allocation[]
  onCancel: () => void
  onNext: (allocations: Allocation[]) => void
}) {
  const [values, setValues] = useState<Record<string, Amount | null>>(() =>
    Object.fromEntries(open.map((s) => [s.shareId, allocations.find((a) => a.shareId === s.shareId)?.amount ?? 0])),
  )
  const valueOf = (s: OpenShare) => values[s.shareId] ?? 0
  const sum = open.reduce((total, s) => total + valueOf(s), 0)
  const valid = sum === amount && open.every((s) => valueOf(s) <= s.remaining)
  return (
    <BottomSheet
      title="어느 지출에서 얼마를 뺄까요?"
      description={
        <p>
          받은 돈 <Won amount={amount} className="font-medium text-foreground" />
        </p>
      }
      onClose={onCancel}
    >
      <ul className="flex flex-col gap-4">
        {open.map((s) => (
          <li key={s.shareId}>
            <AmountField
              label={`${showName ? `${s.name} · ` : ''}${formatDate(s.expense.date)} ${entryTitle(s.expense)}`}
              size="md"
              value={values[s.shareId] ?? null}
              hint={`받을 돈 ${formatWon(s.remaining)}`}
              error={valueOf(s) > s.remaining ? `받을 돈 ${formatWon(s.remaining)}보다 많아요.` : undefined}
              onChange={(v) => setValues((prev) => ({ ...prev, [s.shareId]: v }))}
            />
          </li>
        ))}
      </ul>
      <p role="status" className={sum === amount ? 'text-sm' : 'text-sm font-medium text-destructive'}>
        나눈 금액 {formatWon(sum)} / {formatWon(amount)}
      </p>
      <ActionRow>
        <AppButton variant="secondary" onClick={onCancel}>
          취소
        </AppButton>
        <AppButton
          disabled={!valid}
          onClick={() =>
            onNext(
              open
                .filter((s) => valueOf(s) > 0)
                .map((s) => ({ shareId: s.shareId, expenseId: s.expense.id, name: s.name, amount: valueOf(s) })),
            )
          }
        >
          다음
        </AppButton>
      </ActionRow>
    </BottomSheet>
  )
}

/* 3-4 사람별 금액 묻기 */
function PerPersonSheet({
  names,
  amount,
  ledger,
  onClose,
  onNext,
}: {
  names: string[]
  amount: Amount
  ledger: Ledger
  onClose: () => void
  onNext: (senders: { name: string; amount: Amount }[]) => void
}) {
  const [values, setValues] = useState<Record<string, Amount | null>>({})
  const owedBy = new Map(listReceivables(ledger).map((r) => [r.name, r.total]))
  const valueOf = (name: string) => values[name] ?? 0
  const left = amount - names.reduce((sum, name) => sum + valueOf(name), 0)
  const valid = left === 0 && names.every((name) => valueOf(name) <= (owedBy.get(name) ?? 0))
  return (
    <BottomSheet
      title="누가 얼마를 보냈나요?"
      description={
        <p>
          보낸 돈 <Won amount={amount} className="font-medium text-foreground" />
        </p>
      }
      onClose={onClose}
    >
      <ul className="flex flex-col gap-4">
        {names.map((name) => {
          const owed = owedBy.get(name) ?? 0
          return (
            <li key={name}>
              <AmountField
                label={name}
                size="md"
                value={values[name] ?? null}
                hint={`받을 돈 ${formatWon(owed)}`}
                error={valueOf(name) > owed ? `${name}에게 받을 돈 ${formatWon(owed)}보다 많아요.` : undefined}
                onChange={(v) => setValues((prev) => ({ ...prev, [name]: v }))}
              />
            </li>
          )
        })}
      </ul>
      <p role="status" className="text-sm text-muted-foreground">
        {left > 0 && `아직 ${formatWon(left)}을 나누지 않았어요.`}
        {left < 0 && `보낸 돈보다 ${formatWon(-left)} 많아요.`}
      </p>
      <ActionRow>
        <AppButton variant="secondary" onClick={onClose}>
          취소
        </AppButton>
        <AppButton
          disabled={!valid}
          onClick={() =>
            onNext(names.filter((name) => valueOf(name) > 0).map((name) => ({ name, amount: valueOf(name) })))
          }
        >
          다음
        </AppButton>
      </ActionRow>
    </BottomSheet>
  )
}

/* 3-5 받은 돈 확인 */
function CheckSheet({
  amount,
  names,
  message,
  onClose,
  onIncome,
}: {
  amount: Amount
  names: string[]
  message: string
  onClose: () => void
  onIncome: () => void
}) {
  return (
    <BottomSheet title="받은 돈을 확인해 주세요" onClose={onClose}>
      <p className="text-base">
        적은 돈 <Won amount={amount} className="font-semibold" />
        {names.length > 0 && ` (${names.join(', ')})`}
      </p>
      <NeedsCheckNote>{message}</NeedsCheckNote>
      <div className="flex flex-col gap-2">
        <AppButton onClick={onClose}>고쳐 쓰기</AppButton>
        <AppButton variant="secondary" onClick={onIncome}>
          수입으로 적기
        </AppButton>
        <AppButton variant="ghost" onClick={onClose}>
          취소
        </AppButton>
      </div>
    </BottomSheet>
  )
}
