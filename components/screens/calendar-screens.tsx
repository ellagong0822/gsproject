'use client'

import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { BottomSheet } from '@/components/app/app-frame'
import { ActionRow, AppButton, Card, GuestbookLink, Hero, NeedsCheckNote, Won } from '@/components/app/kit'
import { isSpecial } from '@/lib/domain/category'
import { dayOf, formatDate, formatMonth, monthCells, shiftMonth } from '@/lib/domain/date'
import { summarizeDay } from '@/lib/domain/day'
import { summarizeExpense } from '@/lib/domain/expense'
import { formatDayAmount, formatTotal, formatWon } from '@/lib/domain/format'
import { summarizeMonth, type MonthString } from '@/lib/domain/month'
import type { CheckReason, DateString, Expense, Income, Ledger } from '@/lib/domain/types'
import { cn } from '@/lib/utils'

export type Entry = Expense | Income

const weekdays = ['일', '월', '화', '수', '목', '금', '토']

/** 메모가 비어 있으면 항목 이름으로 불러요 */
export const entryTitle = (entry: Entry) => entry.memo || entry.category

type DayActions = {
  onWrite: (date: DateString) => void
  onEdit: (entry: Entry) => void
  onDelete: (entry: Entry) => void
  onCancelPayment: (paymentId: string) => void
  onCancelWaive: (shareId: string) => void
  onConfirmChecks: (entryId: string) => void
}

/* 2-1 캘린더, 2-2 날짜 내역 */
export function CalendarScreen({
  showGuestbook,
  ledger,
  today,
  month,
  selected,
  scrollToDetail,
  onMonth,
  onSelect,
  ...actions
}: {
  /** 적던 내용이 있으면 방명록에 다녀올 때 사라져서 버튼을 숨겨요 */
  showGuestbook: boolean
  ledger: Ledger
  today: DateString
  month: MonthString
  selected: DateString | null
  /** 저장한 직후에는 펼친 내역이 보이게 내려가요 */
  scrollToDetail: boolean
  onMonth: (month: MonthString) => void
  onSelect: (date: DateString | null) => void
} & DayActions) {
  const summary = summarizeMonth(ledger, month)
  const hasExpense = ledger.expenses.some((e) => e.date.startsWith(`${month}-`))
  const cells = monthCells(month)
  const detailRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollToDetail) detailRef.current?.scrollIntoView({ block: 'start' })
  }, [scrollToDetail, selected])

  const rows = [
    { label: '수입', text: formatWon(summary.income), className: 'text-income' },
    { label: '지출', text: formatWon(summary.expense), className: 'text-expense' },
    {
      label: '합계',
      text: formatTotal(summary.total),
      className: summary.total > 0 ? 'text-income' : summary.total < 0 ? 'text-expense' : '',
    },
  ]

  return (
    <div className="flex flex-col gap-5">
      <Hero className="flex flex-col gap-2 pb-5">
        <header className="flex h-14 items-center">
          <button
            type="button"
            aria-label="지난달"
            onClick={() => onMonth(shiftMonth(month, -1))}
            className="-ml-2.5 flex size-11 items-center justify-center rounded-xl hover:bg-white/15"
          >
            <ChevronLeft className="size-6" aria-hidden="true" />
          </button>
          <h1 className="min-w-28 text-center text-lg font-semibold whitespace-nowrap" aria-live="polite">
            {formatMonth(month)}
          </h1>
          <button
            type="button"
            aria-label="다음 달"
            onClick={() => onMonth(shiftMonth(month, 1))}
            className="flex size-11 items-center justify-center rounded-xl hover:bg-white/15"
          >
            <ChevronRight className="size-6" aria-hidden="true" />
          </button>
          {showGuestbook && <GuestbookLink className="ml-auto" />}
        </header>

        <section aria-label="달 합계" className="-mx-3 flex flex-col gap-3 rounded-2xl bg-card p-4 text-card-foreground">
          <dl className="flex flex-col gap-1">
            {rows.map((r) => (
              <div key={r.label} className="flex items-baseline justify-between gap-3">
                <dt className="text-base text-muted-foreground">{r.label}</dt>
                <dd className={cn('text-2xl font-bold whitespace-nowrap tabular-nums', r.className)}>{r.text}</dd>
              </div>
            ))}
          </dl>
          {hasExpense ? (
            <ul aria-label="항목별 지출" className="flex flex-wrap gap-1.5 text-sm text-muted-foreground">
              {summary.expenseByCategory.map((c) => (
                <li key={c.category} className="rounded-full bg-accent px-3 py-1">
                  {c.category} <Won amount={c.amount} className="font-medium text-foreground" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">아직 적은 지출이 없어요</p>
          )}
        </section>
      </Hero>

      <Card className="-mx-3 px-1 py-3">
        <div className="mb-1 grid grid-cols-7 rounded-lg bg-sand" aria-hidden="true">
          {weekdays.map((w) => (
            <span key={w} className="py-1 text-center text-xs font-medium text-muted-foreground">
              {w}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((date, i) =>
            date ? (
              <DayCell
                key={date}
                date={date}
                ledger={ledger}
                isToday={date === today}
                isSelected={date === selected}
                onClick={() => onSelect(date === selected ? null : date)}
              />
            ) : (
              <span key={`blank-${i}`} />
            ),
          )}
        </div>
        <p className="mt-2 flex items-center justify-end gap-1.5 px-2 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-moss" aria-hidden="true" />
          받을 돈 있음
        </p>
      </Card>

      {selected && (
        <div ref={detailRef} className="scroll-mt-4">
          <DayDetail key={selected} date={selected} ledger={ledger} today={today} {...actions} />
        </div>
      )}
    </div>
  )
}

function DayCell({
  date,
  ledger,
  isToday,
  isSelected,
  onClick,
}: {
  date: DateString
  ledger: Ledger
  isToday: boolean
  isSelected: boolean
  onClick: () => void
}) {
  const day = summarizeDay(ledger, date)
  const label = [
    formatDate(date),
    isToday && '오늘',
    day.incomes.length > 0 && `수입 ${formatWon(day.income)}`,
    day.expenses.length > 0 && `지출 ${formatWon(day.expense)}`,
    day.remaining > 0 && '받을 돈 있음',
  ]
  // 가장 긴 -9,999만도 폭 360px에서 잘리지 않는 크기예요.
  const amountClass =
    'w-full overflow-hidden text-center text-xs leading-[15px] font-semibold tracking-[-0.05em] whitespace-nowrap tabular-nums'
  const incomeText = formatDayAmount('income', day.income)
  const expenseText = formatDayAmount('expense', day.expense)
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={isSelected}
      aria-label={label.filter(Boolean).join(', ')}
      className={cn(
        'flex h-[4.75rem] min-w-0 flex-col items-center gap-0.5 rounded-lg pt-1',
        isSelected ? 'bg-accent inset-ring-2 inset-ring-ring' : 'hover:bg-muted',
      )}
    >
      <span
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-full text-sm tabular-nums',
          isToday && 'bg-primary font-semibold text-primary-foreground',
        )}
      >
        {dayOf(date)}
      </span>
      {day.incomes.length > 0 && (
        <span className={cn(amountClass, 'text-income')}>{incomeText}</span>
      )}
      {day.expenses.length > 0 && (
        <span className={cn(amountClass, 'text-expense')}>{expenseText}</span>
      )}
      {day.remaining > 0 && <span className="size-1.5 shrink-0 rounded-full bg-moss" />}
    </button>
  )
}

function DayDetail({
  date,
  ledger,
  today,
  onWrite,
  onEdit,
  onDelete,
  onCancelPayment,
  onCancelWaive,
  onConfirmChecks,
}: { date: DateString; ledger: Ledger; today: DateString } & DayActions) {
  const day = summarizeDay(ledger, date)
  const isFuture = date > today
  const isEmpty = day.incomes.length + day.expenses.length === 0
  const common = { onEdit, onDelete, onConfirmChecks }

  return (
    <Card className="flex flex-col gap-4 animate-in fade-in">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="text-lg font-semibold">{formatDate(date)}</h2>
        <p className="flex flex-wrap justify-end gap-x-3 text-lg font-bold tabular-nums">
          {day.income > 0 && <span className="text-income">+{formatWon(day.income)}</span>}
          {day.expense > 0 && <span className="text-expense">-{formatWon(day.expense)}</span>}
          {day.income === 0 && day.expense === 0 && <span>0원</span>}
        </p>
      </div>
      {isEmpty && <p className="text-base text-muted-foreground">아직 적은 내용이 없어요</p>}
      {day.incomes.map((income) => (
        <article key={income.id} className="flex flex-col gap-3 border-t border-border pt-3">
          <EntryHeading title={`${entryTitle(income)} (수입)`} amount={income.amount} />
          {income.memo && income.memo !== income.category && (
            <p className="text-sm text-muted-foreground">항목 {income.category}</p>
          )}
          <EntryFooter entry={income} {...common} />
        </article>
      ))}
      {day.expenses.map((expense) => (
        <ExpenseDetail
          key={expense.id}
          expense={expense}
          ledger={ledger}
          onCancelPayment={onCancelPayment}
          onCancelWaive={onCancelWaive}
          {...common}
        />
      ))}
      <div className="flex flex-col gap-1.5 border-t border-border pt-4">
        <AppButton variant="secondary" disabled={isFuture} onClick={() => onWrite(date)}>
          <Plus className="size-5" aria-hidden="true" />
          적기
        </AppButton>
        {isFuture && <p className="text-center text-sm text-muted-foreground">아직 오지 않은 날짜예요</p>}
      </div>
    </Card>
  )
}

const EntryHeading = ({ title, amount }: { title: string; amount: number }) => (
  <div className="flex items-baseline justify-between gap-3">
    <h3 className="min-w-0 text-base font-semibold break-words">{title}</h3>
    <Won amount={amount} className="text-lg font-bold" />
  </div>
)

const checkMessages: Record<CheckReason, string> = {
  payer: '누가 냈는지 알 수 없어서 전액을 내 지출로 넣었어요.',
  category: '어느 항목인지 애매해요.',
}

function EntryFooter({
  entry,
  onEdit,
  onDelete,
  onConfirmChecks,
}: { entry: Entry } & Pick<DayActions, 'onEdit' | 'onDelete' | 'onConfirmChecks'>) {
  return (
    <>
      {entry.needsCheck.length > 0 && (
        <NeedsCheckNote onConfirm={() => onConfirmChecks(entry.id)}>
          {entry.needsCheck.map((reason) => (
            <p key={reason}>{checkMessages[reason]}</p>
          ))}
        </NeedsCheckNote>
      )}
      <ActionRow className="grid-cols-2">
        <AppButton variant="secondary" size="sm" onClick={() => onDelete(entry)}>
          지우기
        </AppButton>
        <AppButton variant="secondary" size="sm" onClick={() => onEdit(entry)}>
          고치기
        </AppButton>
      </ActionRow>
    </>
  )
}

function ExpenseDetail({
  expense,
  ledger,
  onCancelPayment,
  onCancelWaive,
  ...common
}: { expense: Expense; ledger: Ledger } & Pick<
  DayActions,
  'onEdit' | 'onDelete' | 'onConfirmChecks' | 'onCancelPayment' | 'onCancelWaive'
>) {
  const summary = summarizeExpense(expense, ledger)
  const names = new Map(summary.shares.map(({ share }) => [share.id, share.name]))
  const payments = ledger.payments.filter((p) => names.has(p.shareId))
  const waived = summary.shares.filter(({ share }) => share.waivedAmount > 0)
  const open = summary.shares.filter((s) => s.remaining > 0)
  const rowClass = 'flex min-h-11 items-center gap-2'

  return (
    <article className="flex flex-col gap-3 border-t border-border pt-3">
      <EntryHeading title={expense.memo ? `${expense.memo} (${expense.category})` : expense.category} amount={summary.currentSpend} />
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-muted-foreground">결제한 금액{isSpecial(expense, ledger) && ' · 특별지출'}</span>
        <Won amount={expense.amount} className="font-medium" />
      </div>
      {payments.length > 0 && (
        <section>
          <h4 className="text-sm text-muted-foreground">받은 돈</h4>
          <ul>
            {payments.map((p) => (
              <li key={p.id} className={rowClass}>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="text-base font-medium">{names.get(p.shareId)}</span> {formatDate(p.date)}
                </span>
                <Won amount={p.amount} className="font-semibold" />
                <AppButton
                  variant="secondary"
                  size="sm"
                  aria-label={`${names.get(p.shareId)}에게 받은 ${formatWon(p.amount)} 취소`}
                  onClick={() => onCancelPayment(p.id)}
                >
                  취소
                </AppButton>
              </li>
            ))}
          </ul>
        </section>
      )}
      {waived.length > 0 && (
        <section>
          <h4 className="text-sm text-muted-foreground">안 받기로 한 돈</h4>
          <ul>
            {waived.map(({ share }) => (
              <li key={share.id} className={rowClass}>
                <span className="min-w-0 flex-1 font-medium">{share.name}</span>
                <Won amount={share.waivedAmount} className="font-semibold" />
                <AppButton
                  variant="secondary"
                  size="sm"
                  aria-label={`${share.name}의 안 받기로 함 취소`}
                  onClick={() => onCancelWaive(share.id)}
                >
                  취소
                </AppButton>
              </li>
            ))}
          </ul>
        </section>
      )}
      {open.length > 0 && (
        <section>
          <h4 className="text-sm text-muted-foreground">남은 받을 돈</h4>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
            {open.map(({ share, remaining }) => (
              <li key={share.id} className="font-medium">
                {share.name} <Won amount={remaining} className="font-semibold text-receivable" />
              </li>
            ))}
          </ul>
        </section>
      )}
      <EntryFooter entry={expense} {...common} />
    </article>
  )
}

/* 2-4 지우기 확인 */
export function DeleteSheet({
  entry,
  hasShares,
  onCancel,
  onConfirm,
}: {
  entry: Entry
  hasShares: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <BottomSheet
      title={entry.type === 'expense' ? '이 지출을 지울까요?' : '이 수입을 지울까요?'}
      description={<p>{hasShares ? '받은 돈과 받을 돈 기록도 함께 지워지고 ' : ''}되돌릴 수 없어요.</p>}
      onClose={onCancel}
    >
      <div className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3.5 py-3">
        <span className="min-w-0 truncate text-base font-medium">
          {formatDate(entry.date)} {entryTitle(entry)}
        </span>
        <Won amount={entry.amount} className="text-base font-semibold" />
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
