'use client'

import { LoaderCircle, Plus } from 'lucide-react'
import { useId, useState } from 'react'
import {
  ActionRow,
  AmountField,
  AppButton,
  Card,
  InfoRow,
  NeedsCheckBadge,
  NeedsCheckNote,
  ScreenHeader,
  Won,
  amountLimitMessage,
} from '@/components/app/kit'
import { cn } from '@/lib/utils'
import { amountAsk, categories, inputLimit, sampleInputText, today, type DraftResult } from '@/lib/sample-data'

/* 1-1 입력, 1-2 정리 중 */
export function InputScreen({
  loading = false,
  onSubmit,
  onManual,
}: {
  loading?: boolean
  onSubmit: () => void
  onManual: () => void
}) {
  const id = useId()
  const [text, setText] = useState(loading ? sampleInputText : '')

  return (
    <div className="flex flex-col gap-6 pt-10">
      <label htmlFor={id} className="text-2xl font-bold leading-snug text-balance">
        오늘 쓴 돈을 한 줄로 적어 주세요
      </label>
      <div className="flex flex-col gap-2">
        <textarea
          id={id}
          rows={5}
          maxLength={inputLimit}
          value={text}
          disabled={loading}
          onChange={(e) => setText(e.target.value)}
          placeholder="예: 지우, 민서랑 저녁밥 4만 원 내가 냈어"
          aria-describedby={`${id}-count`}
          className="w-full resize-none rounded-2xl border border-input bg-card p-4 text-base leading-relaxed outline-none placeholder:text-muted-foreground/70 focus:border-foreground disabled:bg-muted disabled:text-muted-foreground"
        />
        <p id={`${id}-count`} className="text-right text-sm text-muted-foreground tabular-nums">
          {text.length} / {inputLimit}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <AppButton onClick={onSubmit} disabled={loading} className="w-full disabled:opacity-100">
          {loading ? (
            <>
              <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
              정리하고 있어요
            </>
          ) : (
            '정리'
          )}
        </AppButton>
        <AppButton variant="ghost" onClick={onManual} disabled={loading} className="w-full">
          직접 입력하기
        </AppButton>
      </div>
      <p role="status" className="text-center text-sm text-muted-foreground">
        {loading ? '적은 글을 정리하고 있어요. 잠시만 기다려 주세요.' : ''}
      </p>
    </div>
  )
}

/* 1-3 정리 결과 / 1-3 확인 필요 */
export function ResultScreen({
  result,
  onRetry,
  onSave,
}: {
  result: DraftResult
  onRetry: () => void
  onSave: () => void
}) {
  const needsCheck = Boolean(result.check)
  return (
    <div className="flex flex-col gap-5">
      <ScreenHeader title="정리한 내용을 확인해 주세요" onBack={onRetry} />
      {result.sourceText && (
        <p className="rounded-xl bg-muted px-3.5 py-3 text-sm text-muted-foreground">
          적은 글 <span className="font-medium text-foreground">{`"${result.sourceText}"`}</span>
        </p>
      )}

      <Card className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">결제한 금액</p>
        <Won amount={result.total} className="text-4xl font-bold" />
        <dl className="mt-2 flex flex-col border-t border-border pt-1">
          <InfoRow label="날짜">{result.date}</InfoRow>
          <InfoRow label="분류">{result.category}</InfoRow>
          <InfoRow label="내용">{result.title}</InfoRow>
          <InfoRow label="더치페이">{result.dutch ? '함' : '안 함'}</InfoRow>
        </dl>
      </Card>

      <Card className={cn('flex flex-col gap-4', needsCheck && 'border-warning/60')}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">나눈 금액</h2>
          {needsCheck && <NeedsCheckBadge />}
        </div>
        {result.check && <NeedsCheckNote>{result.check.message}</NeedsCheckNote>}
        <dl className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1 rounded-xl bg-muted p-3">
            <dt className="text-sm text-muted-foreground">내 몫</dt>
            <dd>
              <Won amount={result.myShare} className="text-xl font-bold" />
            </dd>
          </div>
          <div className="flex flex-col gap-1 rounded-xl bg-muted p-3">
            <dt className="text-sm text-muted-foreground">받을 돈</dt>
            <dd>
              <Won amount={result.receivable} className="text-xl font-bold text-receivable" />
            </dd>
          </div>
        </dl>
        <ul className="flex flex-col divide-y divide-border">
          {result.people.map((p) => (
            <li key={p.name} className="flex items-center gap-2 py-2">
              <span className="min-w-0 flex-1 truncate text-base font-medium">{p.name}</span>
              <Won amount={p.amount} className="text-base font-semibold text-receivable" />
              <AppButton variant="secondary" size="sm" aria-label={`${p.name} 금액 수정`}>
                수정
              </AppButton>
              <AppButton variant="secondary" size="sm" aria-label={`${p.name} 빼기`}>
                빼기
              </AppButton>
            </li>
          ))}
        </ul>
        <AppButton variant="secondary" className="w-full">
          <Plus className="size-5" aria-hidden="true" />
          사람 추가
        </AppButton>
      </Card>

      <ActionRow>
        <AppButton variant="secondary" onClick={onRetry}>
          다시 쓰기
        </AppButton>
        <AppButton onClick={onSave}>저장</AppButton>
      </ActionRow>
    </div>
  )
}

/* 1-4 금액 묻기 */
export function AmountAskScreen({ onRetry, onNext }: { onRetry: () => void; onNext: () => void }) {
  const [value, setValue] = useState('')
  return (
    <div className="flex flex-col gap-5">
      <ScreenHeader title="금액을 알려 주세요" onBack={onRetry} />
      <p className="rounded-xl bg-muted px-3.5 py-3 text-sm text-muted-foreground">
        적은 글 <span className="font-medium text-foreground">{`"${amountAsk.sourceText}"`}</span>
      </p>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold text-balance">얼마를 결제했나요?</h2>
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
            적은 글에 금액이 없어요. 결제한 금액을 적어 주시면 나머지를 정리해 드려요.
          </p>
        </div>
        <AmountField label="결제한 금액" hideLabel value={value} onChange={(v) => setValue(v)} />
      </Card>
      <ActionRow>
        <AppButton variant="secondary" onClick={onRetry}>
          다시 쓰기
        </AppButton>
        <AppButton onClick={onNext}>다음</AppButton>
      </ActionRow>
    </div>
  )
}

/* 1-5 직접 입력, 1-6 긴 숫자 막기 */
export function ManualEntryScreen({
  overflowed = false,
  onCancel,
  onSave,
}: {
  overflowed?: boolean
  onCancel: () => void
  onSave: () => void
}) {
  const [amount, setAmount] = useState(overflowed ? '99,999,999' : '')
  const [tooLong, setTooLong] = useState(overflowed)
  const [category, setCategory] = useState('식비')
  const [dutch, setDutch] = useState(true)
  const titleId = useId()

  return (
    <div className="flex flex-col gap-5">
      <ScreenHeader title="직접 입력하기" onBack={onCancel} />
      <Card className="flex flex-col gap-5">
        <AmountField
          label="결제한 금액"
          value={amount}
          error={tooLong ? amountLimitMessage() : undefined}
          onChange={(v, over) => {
            setAmount(v)
            setTooLong(over)
          }}
        />

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-muted-foreground">날짜</span>
          <button
            type="button"
            className="flex h-12 items-center justify-between rounded-xl border border-input bg-card px-3.5 text-base"
          >
            {today.label}
            <span className="text-sm text-muted-foreground">오늘</span>
          </button>
        </div>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-medium text-muted-foreground">분류</legend>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <label
                key={c}
                className={cn(
                  'flex h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-ring',
                  c === category ? 'border-foreground bg-foreground text-background' : 'border-input bg-card',
                )}
              >
                <input
                  type="radio"
                  name="category"
                  value={c}
                  checked={c === category}
                  onChange={() => setCategory(c)}
                  className="sr-only"
                />
                {c}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={titleId} className="text-sm font-medium text-muted-foreground">
            내용
          </label>
          <input
            id={titleId}
            placeholder="예: 저녁밥"
            maxLength={30}
            className="h-12 rounded-xl border border-input bg-card px-3.5 text-base outline-none placeholder:text-muted-foreground/70 focus:border-foreground"
          />
        </div>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-medium text-muted-foreground">더치페이</legend>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
            {[
              { label: '함', value: true },
              { label: '안 함', value: false },
            ].map((o) => (
              <label
                key={o.label}
                className={cn(
                  'flex h-11 cursor-pointer items-center justify-center rounded-lg text-base font-medium has-focus-visible:outline-2 has-focus-visible:outline-ring',
                  dutch === o.value ? 'bg-card shadow-sm' : 'text-muted-foreground',
                )}
              >
                <input
                  type="radio"
                  name="dutch"
                  checked={dutch === o.value}
                  onChange={() => setDutch(o.value)}
                  className="sr-only"
                />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>

        {dutch && (
          <AppButton variant="secondary" className="w-full">
            <Plus className="size-5" aria-hidden="true" />
            사람 추가
          </AppButton>
        )}
      </Card>

      <ActionRow>
        <AppButton variant="secondary" onClick={onCancel}>
          취소
        </AppButton>
        <AppButton onClick={onSave} disabled={tooLong || !amount}>
          저장
        </AppButton>
      </ActionRow>
    </div>
  )
}
