'use client'

import { HandCoins } from 'lucide-react'
import { useId, useState } from 'react'
import { BottomSheet } from '@/components/app/app-frame'
import {
  ActionRow,
  AmountField,
  AppButton,
  Card,
  ChangeRows,
  EmptyState,
  NeedsCheckNote,
  Won,
} from '@/components/app/kit'
import { cn } from '@/lib/utils'
import { digits, receivables, settleAll, settleFlow, settleOne, today, won, writeOff } from '@/lib/sample-data'

/* 3-1 받을 돈 / 빈 화면 */
export function ReceivableScreen({
  empty = false,
  onConfirmText,
  onReceived,
  onWriteOff,
}: {
  empty?: boolean
  onConfirmText: () => void
  onReceived: (name: string) => void
  onWriteOff: (name: string) => void
}) {
  const inputId = useId()
  return (
    <div className="flex flex-col gap-5">
      <header className="flex h-14 items-center">
        <h1 className="text-lg font-semibold">받을 돈</h1>
      </header>

      <section aria-label="받을 돈 합계" className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">합계</p>
        <Won amount={empty ? 0 : receivables.total} className="text-4xl font-bold text-receivable" />
      </section>

      {empty ? (
        <EmptyState
          icon={<HandCoins className="size-6" aria-hidden="true" />}
          title="받을 돈이 없어요"
          description="친구 몫까지 결제하고 더치페이로 적으면, 받을 돈을 여기에 모아 보여드려요."
        />
      ) : (
        <>
          <form
            className="flex flex-col gap-1.5"
            onSubmit={(e) => {
              e.preventDefault()
              onConfirmText()
            }}
          >
            <label htmlFor={inputId} className="text-sm font-medium text-muted-foreground">
              받은 돈을 한 줄로 적어 주세요
            </label>
            <div className="flex gap-2">
              <input
                id={inputId}
                maxLength={100}
                placeholder="예: 지우, 하준한테 다 받았어"
                className="h-12 min-w-0 flex-1 rounded-xl border border-input bg-card px-3.5 text-base outline-none placeholder:text-muted-foreground/70 focus:border-foreground"
              />
              <AppButton type="submit">확인</AppButton>
            </div>
          </form>

          <ul className="flex flex-col gap-3">
            {receivables.people.map((p) => (
              <li key={p.name}>
                <Card className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold">{p.name}</h2>
                    <Won amount={p.amount} className="text-xl font-bold text-receivable" />
                  </div>
                  <ul className="flex flex-col gap-3 border-t border-border pt-3">
                    {p.items.map((item) => (
                      <li key={item.title} className="flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate text-muted-foreground">
                            {item.date} {item.title}
                          </span>
                          <Won amount={item.amount} className="font-medium" />
                        </div>
                        <ActionRow>
                          <AppButton variant="secondary" size="sm" onClick={() => onWriteOff(p.name)}>
                            안 받기로 함
                          </AppButton>
                          <AppButton size="sm" onClick={() => onReceived(p.name)}>
                            받음
                          </AppButton>
                        </ActionRow>
                      </li>
                    ))}
                  </ul>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function PersonAmountList({ people }: { people: { name: string; amount: number }[] }) {
  return (
    <ul className="flex flex-col divide-y divide-border rounded-xl border border-border px-3.5">
      {people.map((p) => (
        <li key={p.name} className="flex min-h-12 items-center justify-between gap-3">
          <span className="text-base font-medium">{p.name}</span>
          <Won amount={p.amount} className="text-base font-semibold" />
        </li>
      ))}
    </ul>
  )
}

/* 3-2 정산 확인 */
export function SettleSheet({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  return (
    <BottomSheet
      title="이 지출에서 뺄까요?"
      description={
        <p>
          {settleAll.title} · 받은 날 {settleAll.receivedOn}
        </p>
      }
      onClose={onCancel}
    >
      <PersonAmountList people={settleAll.people} />
      <ChangeRows changes={settleAll.changes} />
      <ActionRow>
        <AppButton variant="secondary" onClick={onCancel}>
          취소
        </AppButton>
        <AppButton onClick={onConfirm}>확인</AppButton>
      </ActionRow>
    </BottomSheet>
  )
}

/* 3-2 일부만 받은 상태 ([받음]에서 열림) */
export function SettleOneSheet({
  name,
  onCancel,
  onConfirm,
}: {
  name: string
  onCancel: () => void
  onConfirm: () => void
}) {
  const data = settleOne[name] ?? settleOne['지우']
  const [value, setValue] = useState(digits(data.received))
  const partial = data.left > 0
  return (
    <BottomSheet
      title="이 지출에서 뺄까요?"
      description={
        <p>
          {settleAll.title} · 받은 날 {today.label}
        </p>
      }
      onClose={onCancel}
    >
      <div className="flex flex-col gap-2">
        <AmountField
          label={`${name}에게 받은 금액`}
          size="md"
          value={value}
          onChange={(v) => setValue(v)}
          hint={`받을 돈 ${won(data.owed)} 중`}
        />
        {partial && (
          <p className="rounded-xl bg-muted px-3.5 py-3 text-sm leading-relaxed">
            일부만 받았어요. 남은 <Won amount={data.left} className="font-semibold text-receivable" />은 계속 받을
            돈으로 남아요.
          </p>
        )}
      </div>
      <ChangeRows changes={data.changes} />
      <ActionRow>
        <AppButton variant="secondary" onClick={onCancel}>
          취소
        </AppButton>
        <AppButton onClick={onConfirm}>확인</AppButton>
      </ActionRow>
    </BottomSheet>
  )
}

/* 3-3 지출 고르기 */
export function PickExpenseSheet({ onCancel, onNext }: { onCancel: () => void; onNext: () => void }) {
  const [picked, setPicked] = useState(settleFlow.expenses[0].id)
  return (
    <BottomSheet
      title="어느 지출에서 받은 돈인가요?"
      description={
        <p>
          적은 글 <span className="font-medium text-foreground">{`"${settleFlow.sourceText}"`}</span>
        </p>
      }
      onClose={onCancel}
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">지출 고르기</legend>
        {settleFlow.expenses.map((x) => (
          <label
            key={x.id}
            className={cn(
              'flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 has-focus-visible:outline-2 has-focus-visible:outline-ring',
              picked === x.id ? 'border-primary bg-accent' : 'border-input',
            )}
          >
            <input
              type="radio"
              name="expense"
              checked={picked === x.id}
              onChange={() => setPicked(x.id)}
              className="size-5 shrink-0 accent-primary"
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-base font-medium">{x.title}</span>
              <span className="truncate text-sm text-muted-foreground">{x.names}</span>
            </span>
            <span className="flex shrink-0 flex-col items-end">
              <span className="text-xs text-muted-foreground">받을 돈</span>
              <Won amount={x.receivable} className="text-base font-semibold text-receivable" />
            </span>
          </label>
        ))}
      </fieldset>
      <ActionRow>
        <AppButton variant="secondary" onClick={onCancel}>
          취소
        </AppButton>
        <AppButton onClick={onNext}>다음</AppButton>
      </ActionRow>
    </BottomSheet>
  )
}

/* 3-4 사람별 금액 묻기 */
export function PerPersonSheet({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const [values, setValues] = useState<Record<string, string>>({})
  return (
    <BottomSheet
      title="누가 얼마를 보냈나요?"
      description={
        <p className="text-pretty">
          {settleFlow.expenses[0].title}에서 <Won amount={settleFlow.receivedAmount} className="font-medium text-foreground" />을
          받았어요. 사람별로 나눠 적어 주세요.
        </p>
      }
      onClose={onBack}
    >
      <ul className="flex flex-col gap-3">
        {receivables.people.map((p) => (
          <li key={p.name}>
            <AmountField
              label={p.name}
              size="md"
              value={values[p.name] ?? ''}
              onChange={(v) => setValues((prev) => ({ ...prev, [p.name]: v }))}
              hint={`받을 돈 ${won(p.amount)}`}
            />
          </li>
        ))}
      </ul>
      <ActionRow>
        <AppButton variant="secondary" onClick={onBack}>
          이전
        </AppButton>
        <AppButton onClick={onNext}>다음</AppButton>
      </ActionRow>
    </BottomSheet>
  )
}

/* 3-5 금액 다시 확인 */
export function RecheckSheet({ onRewrite, onFix }: { onRewrite: () => void; onFix: () => void }) {
  const r = settleFlow.recheck
  return (
    <BottomSheet title="금액을 다시 확인해 주세요" onClose={onRewrite}>
      <NeedsCheckNote>
        {r.name}에게 받을 돈은 {won(r.owed)}이에요. 적은 금액 {won(r.entered)}이 맞는지 확인해 주세요.
      </NeedsCheckNote>
      <dl className="flex flex-col divide-y divide-border rounded-xl border border-border px-3.5">
        <div className="flex min-h-12 items-center justify-between gap-3">
          <dt className="text-sm text-muted-foreground">{r.name}에게 적은 금액</dt>
          <dd>
            <Won amount={r.entered} className="text-base font-semibold text-warning" />
          </dd>
        </div>
        <div className="flex min-h-12 items-center justify-between gap-3">
          <dt className="text-sm text-muted-foreground">{r.name}에게 받을 돈</dt>
          <dd>
            <Won amount={r.owed} className="text-base font-semibold text-receivable" />
          </dd>
        </div>
      </dl>
      <ActionRow>
        <AppButton variant="secondary" onClick={onRewrite}>
          다시 적기
        </AppButton>
        <AppButton onClick={onFix}>{won(r.owed)}으로 적기</AppButton>
      </ActionRow>
    </BottomSheet>
  )
}

/* 3-6 안 받기로 함 확인 */
export function WriteOffSheet({
  name,
  onCancel,
  onConfirm,
}: {
  name: string
  onCancel: () => void
  onConfirm: () => void
}) {
  const data = writeOff[name] ?? writeOff['지우']
  return (
    <BottomSheet
      title={`${name}에게 안 받기로 할까요?`}
      description={
        <p className="text-pretty">
          {settleAll.title}의 <Won amount={data.amount} className="font-medium text-foreground" />은 내가 쓴 돈으로
          바뀌어요.
        </p>
      }
      onClose={onCancel}
    >
      <ChangeRows changes={data.changes} />
      <ActionRow>
        <AppButton variant="secondary" onClick={onCancel}>
          취소
        </AppButton>
        <AppButton onClick={onConfirm}>안 받기로 함</AppButton>
      </ActionRow>
    </BottomSheet>
  )
}
