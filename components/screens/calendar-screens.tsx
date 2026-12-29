'use client'

import { ChevronLeft, ChevronRight, ReceiptText } from 'lucide-react'
import { useState } from 'react'
import { BottomSheet } from '@/components/app/app-frame'
import { ActionRow, AmountField, AppButton, Card, EmptyState, FieldError, ScreenHeader, Won } from '@/components/app/kit'
import { cn } from '@/lib/utils'
import { calendarMonth, digits, editExpense, expenseDetail, today, weekdays } from '@/lib/sample-data'

/* 2-1 캘린더, 2-2 날짜 상세, 빈 화면 */
export function CalendarScreen({
  expanded,
  empty = false,
  onToggleDay,
  onEdit,
  onDelete,
  onWrite,
}: {
  expanded: boolean
  empty?: boolean
  onToggleDay: () => void
  onEdit: () => void
  onDelete: () => void
  onWrite: () => void
}) {
  const entries = empty ? {} : calendarMonth.entries
  const cells: (number | null)[] = [
    ...Array.from({ length: calendarMonth.firstWeekday }, () => null),
    ...Array.from({ length: calendarMonth.days }, (_, i) => i + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  return (
    <div className="flex flex-col gap-5">
      <header className="flex h-14 items-center justify-between">
        <button
          type="button"
          aria-label="지난달"
          className="-ml-2.5 flex size-11 items-center justify-center rounded-xl hover:bg-muted"
        >
          <ChevronLeft className="size-6" aria-hidden="true" />
        </button>
        <h1 className="text-lg font-semibold">{calendarMonth.label}</h1>
        <button
          type="button"
          aria-label="다음 달"
          className="-mr-2.5 flex size-11 items-center justify-center rounded-xl hover:bg-muted"
        >
          <ChevronRight className="size-6" aria-hidden="true" />
        </button>
      </header>

      <section aria-label="이번 달 지출" className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">이번 달 지출</p>
        <Won amount={empty ? 0 : calendarMonth.monthSpend} className="text-4xl font-bold text-expense" />
        {!empty && (
          <ul className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
            {calendarMonth.categories.map((c) => (
              <li key={c.name}>
                {c.name} <Won amount={c.amount} className="font-medium text-foreground" />
              </li>
            ))}
          </ul>
        )}
      </section>

      <Card className="-mx-2 px-1.5 py-3">
        <div role="grid" aria-label={`${calendarMonth.label} 달력`} className="flex flex-col gap-1">
          <div role="row" className="grid grid-cols-7">
            {weekdays.map((w) => (
              <span key={w} role="columnheader" className="py-1 text-center text-xs font-medium text-muted-foreground">
                {w}
              </span>
            ))}
          </div>
          {Array.from({ length: cells.length / 7 }, (_, row) => (
            <div key={row} role="row" className="grid grid-cols-7">
              {cells.slice(row * 7, row * 7 + 7).map((day, i) => {
                if (!day) return <span key={`blank-${row}-${i}`} role="gridcell" />
                const entry = entries[day]
                const isToday = day === today.day
                const isSelected = expanded && Boolean(entry)
                const content = (
                  <>
                    <span
                      className={cn(
                        'flex size-7 items-center justify-center rounded-full text-sm tabular-nums',
                        isToday && 'bg-foreground font-semibold text-background',
                      )}
                    >
                      {day}
                    </span>
                    <span className="h-3.5 w-full overflow-hidden text-center text-[11px] leading-[14px] font-semibold tracking-[-0.04em] whitespace-nowrap tabular-nums">
                      {entry ? digits(entry.amount) : ''}
                    </span>
                    <span
                      className={cn('size-1.5 rounded-full', entry?.hasReceivable ? 'bg-receivable' : 'bg-transparent')}
                      aria-hidden="true"
                    />
                  </>
                )
                return (
                  <span key={day} role="gridcell" className="flex min-w-0">
                    {entry ? (
                      <button
                        type="button"
                        onClick={onToggleDay}
                        aria-expanded={expanded}
                        aria-label={`12월 ${day}일, ${digits(entry.amount)}원${entry.hasReceivable ? ', 받을 돈 있음' : ''}`}
                        className={cn(
                          'flex h-16 min-w-0 flex-1 flex-col items-center gap-0.5 rounded-lg border-2 pt-1',
                          isSelected ? 'border-primary bg-accent' : 'border-transparent hover:bg-muted',
                        )}
                      >
                        {content}
                      </button>
                    ) : (
                      <span className="flex h-16 min-w-0 flex-1 flex-col items-center gap-0.5 border-2 border-transparent pt-1">
                        {content}
                      </span>
                    )}
                  </span>
                )
              })}
            </div>
          ))}
        </div>
        {!empty && (
          <p className="mt-2 flex items-center justify-end gap-1.5 px-2 text-xs text-muted-foreground">
            <span className="size-1.5 rounded-full bg-receivable" aria-hidden="true" />
            받을 돈 있음
          </p>
        )}
      </Card>

      {empty && (
        <EmptyState
          icon={<ReceiptText className="size-6" aria-hidden="true" />}
          title="아직 적은 지출이 없어요"
          description="입력 탭에서 오늘 쓴 돈을 한 줄로 적어 보세요."
          action={
            <AppButton onClick={onWrite} className="mt-1 w-full">
              지출 적기
            </AppButton>
          }
        />
      )}

      {expanded && !empty && <DayDetail onEdit={onEdit} onDelete={onDelete} />}
    </div>
  )
}

function DayDetail({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const d = expenseDetail
  return (
    <Card className="flex flex-col gap-4 animate-in fade-in slide-in-from-top-2">
      <div className="flex flex-col gap-0.5">
        <p className="text-sm text-muted-foreground">{d.dateLabel}</p>
        <h2 className="text-lg font-semibold">
          {d.title} <span className="text-base font-normal text-muted-foreground">({d.category})</span>
        </h2>
      </div>
      <dl className="flex flex-col gap-1">
        <dt className="text-sm text-muted-foreground">지금 지출</dt>
        <dd>
          <Won amount={d.currentSpend} className="text-3xl font-bold" />
        </dd>
        <div className="mt-1 flex items-center justify-between gap-3 text-sm">
          <dt className="text-muted-foreground">결제한 금액</dt>
          <dd>
            <Won amount={d.paid} className="font-medium" />
          </dd>
        </div>
      </dl>

      <section className="flex flex-col gap-1 border-t border-border pt-3">
        <h3 className="text-sm font-semibold">받은 돈</h3>
        <ul>
          {d.received.map((r) => (
            <li key={r.name} className="flex min-h-11 items-center gap-2">
              <span className="font-medium">{r.name}</span>
              <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{r.date}</span>
              <Won amount={r.amount} className="font-semibold" />
              <AppButton variant="secondary" size="sm" aria-label={`${r.name} 받은 돈 취소`}>
                취소
              </AppButton>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-1 border-t border-border pt-3">
        <h3 className="text-sm font-semibold">남은 받을 돈</h3>
        <ul>
          {d.remaining.map((r) => (
            <li key={r.name} className="flex min-h-11 items-center justify-between gap-2">
              <span className="font-medium">{r.name}</span>
              <Won amount={r.amount} className="font-semibold text-receivable" />
            </li>
          ))}
        </ul>
      </section>

      <ActionRow>
        <AppButton variant="secondary" onClick={onDelete}>
          지우기
        </AppButton>
        <AppButton onClick={onEdit}>고치기</AppButton>
      </ActionRow>
    </Card>
  )
}

/* 2-3 고치기 (민서 몫 오류 상태) */
export function EditExpenseScreen({ onBack, onSave }: { onBack: () => void; onSave: () => void }) {
  const e = editExpense
  const [paid, setPaid] = useState(digits(e.paid))
  const [amounts, setAmounts] = useState(() => e.people.map((p) => digits(p.amount)))
  const hasError = e.people.some((p) => p.error)

  return (
    <div className="flex flex-col gap-5">
      <ScreenHeader title="지출 고치기" onBack={onBack} />
      <Card className="flex flex-col gap-4">
        <AmountField label="결제한 금액" value={paid} onChange={(v) => setPaid(v)} />
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[
            { label: '날짜', value: e.date },
            { label: '분류', value: e.category },
            { label: '내용', value: e.title },
          ].map((f) => (
            <div key={f.label} className="flex flex-col gap-0.5 rounded-xl bg-muted px-2 py-2.5">
              <dt className="text-xs text-muted-foreground">{f.label}</dt>
              <dd className="truncate text-sm font-medium">{f.value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">나눈 금액</h2>
          <p className="text-sm text-muted-foreground">
            내 몫 <Won amount={e.myShare} className="font-medium text-foreground" />
          </p>
        </div>
        <ul className="flex flex-col gap-3">
          {e.people.map((p, i) => {
            const errorId = `edit-${p.name}-error`
            return (
              <li key={p.name} className="flex flex-col gap-1.5">
                <div className="flex items-center gap-3">
                  <label htmlFor={`edit-${p.name}`} className="w-12 shrink-0 text-base font-medium">
                    {p.name}
                  </label>
                  <div
                    className={cn(
                      'flex h-12 min-w-0 flex-1 items-center gap-1 rounded-xl border bg-card px-3.5 focus-within:border-foreground',
                      p.error ? 'border-destructive' : 'border-input',
                    )}
                  >
                    <input
                      id={`edit-${p.name}`}
                      inputMode="numeric"
                      value={amounts[i]}
                      aria-invalid={p.error ? true : undefined}
                      aria-describedby={p.error ? errorId : undefined}
                      onChange={(ev) => {
                        const raw = ev.target.value.replace(/\D/g, '').slice(0, 8)
                        setAmounts((prev) => prev.map((v, j) => (j === i ? (raw ? digits(Number(raw)) : '') : v)))
                      }}
                      className="min-w-0 flex-1 bg-transparent text-right text-lg font-semibold tabular-nums outline-none"
                    />
                    <span className="shrink-0">원</span>
                  </div>
                </div>
                {p.error && (
                  <div className="pl-15">
                    <FieldError id={errorId}>{p.error}</FieldError>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </Card>

      <ActionRow>
        <AppButton variant="secondary" onClick={onBack}>
          취소
        </AppButton>
        <AppButton onClick={onSave} disabled={hasError}>
          저장
        </AppButton>
      </ActionRow>
    </div>
  )
}

/* 2-4 지우기 확인 */
export function DeleteSheet({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  const d = expenseDetail
  return (
    <BottomSheet
      title="이 지출을 지울까요?"
      description={
        <p className="text-pretty">
          받은 돈 기록과 남은 받을 돈 <Won amount={d.remainingTotal} className="font-medium text-foreground" />도 함께
          지워져요. 지운 뒤에는 되돌릴 수 없어요.
        </p>
      }
      onClose={onCancel}
    >
      <div className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3.5 py-3">
        <span className="min-w-0 truncate text-base font-medium">
          {d.dateLabel} {d.title}
        </span>
        <Won amount={d.paid} className="text-base font-semibold" />
      </div>
      <ActionRow>
        <AppButton variant="secondary" onClick={onCancel}>
          취소
        </AppButton>
        <AppButton variant="danger" onClick={onConfirm}>
          지우기
        </AppButton>
      </ActionRow>
    </BottomSheet>
  )
}
