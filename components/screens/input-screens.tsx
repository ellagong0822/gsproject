'use client'

import { LoaderCircle } from 'lucide-react'
import Link from 'next/link'
import { useId, useState } from 'react'
import { BottomSheet } from '@/components/app/app-frame'
import { ActionRow, AmountField, AppButton, Card, Hero, ScreenHeader, SourceText } from '@/components/app/kit'
import { TEXT_LIMIT, type UnsupportedReason } from '@/lib/ai/answer'
import { unsupportedMessages } from '@/lib/ai/messages'
import { formatDate } from '@/lib/domain/date'
import type { DateString, Won } from '@/lib/domain/types'
import { cn } from '@/lib/utils'

/* 1-1 입력, 1-2 정리 중 */
export function InputScreen({
  text,
  date,
  isToday,
  loading,
  unsupported,
  onText,
  onSubmit,
  onManual,
}: {
  text: string
  date: DateString
  isToday: boolean
  loading: boolean
  unsupported?: UnsupportedReason
  onText: (text: string) => void
  onSubmit: () => void
  onManual: () => void
}) {
  const id = useId()
  return (
    <div className="flex flex-col gap-6">
      <Hero className="flex flex-col gap-2 pt-10 pb-7">
        <label htmlFor={id} className="text-2xl font-bold leading-snug text-balance">
          쓴 돈이나 받은 돈을 한 줄로 적어 주세요
        </label>
        <p className="text-sm text-sand">
          {formatDate(date)}
          {isToday ? ' (오늘)' : ''} 날짜로 적어요
        </p>
      </Hero>
      <div className="flex flex-col gap-2">
        <textarea
          id={id}
          rows={4}
          maxLength={TEXT_LIMIT}
          value={text}
          disabled={loading}
          onChange={(e) => onText(e.target.value)}
          placeholder="예) 지우랑 점심 2만 원 내가 냄. 나눠 내기로 함"
          aria-describedby={`${id}-count`}
          className="w-full resize-none rounded-2xl border border-input bg-card p-4 text-base leading-relaxed outline-none placeholder:text-muted-foreground/85 focus:border-foreground disabled:bg-muted disabled:text-muted-foreground"
        />
        <p id={`${id}-count`} className="text-right text-sm tabular-nums">
          {text.length} / {TEXT_LIMIT}
        </p>
        {unsupported && <UnsupportedNote reason={unsupported} />}
      </div>
      <div className="flex flex-col gap-2">
        <AppButton
          onClick={onSubmit}
          disabled={loading || text.trim() === ''}
          className={loading ? 'w-full disabled:opacity-100' : 'w-full'}
        >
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
      {/* 다른 화면으로 가면 적던 글이 사라져서, 비어 있을 때만 보여줘요 */}
      <Link
        href="/guestbook"
        className={cn(
          'flex min-h-11 items-center self-center px-3 text-sm font-medium underline underline-offset-4',
          text !== '' && 'invisible',
        )}
      >
        방명록에 한마디 남기기
      </Link>
      <p role="status" className="sr-only">
        {loading ? '적은 글을 정리하고 있어요.' : ''}
      </p>
    </div>
  )
}

export function UnsupportedNote({ reason }: { reason: UnsupportedReason }) {
  const { lines, example } = unsupportedMessages[reason]
  return (
    <div role="alert" className="rounded-xl bg-card p-3.5 text-sm leading-relaxed">
      {lines.map((line) => (
        <p key={line} className="font-medium">
          {line}
        </p>
      ))}
      <p className="text-muted-foreground">예) {example}</p>
    </div>
  )
}

/* 1-4 금액 묻기 */
export function AmountAskScreen({
  text,
  onRetry,
  onNext,
}: {
  text: string
  onRetry: () => void
  onNext: (amount: Won) => void
}) {
  const [value, setValue] = useState<Won | null>(null)
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (value) onNext(value)
      }}
    >
      <Hero>
        <ScreenHeader title="금액 묻기" onBack={onRetry} />
      </Hero>
      <SourceText>{text}</SourceText>
      <Card className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">얼마였나요?</h2>
        <AmountField label="금액" hideLabel value={value} onChange={setValue} />
      </Card>
      <ActionRow>
        <AppButton variant="secondary" onClick={onRetry}>
          다시 쓰기
        </AppButton>
        <AppButton type="submit" disabled={!value}>
          다음
        </AppButton>
      </ActionRow>
    </form>
  )
}

/* 1-7 새 항목 확인 */
export function NewCategorySheet({
  name,
  onExisting,
  onCreate,
  onClose,
}: {
  name: string
  onExisting: () => void
  onCreate: () => void
  onClose: () => void
}) {
  return (
    <BottomSheet
      title="맞는 항목이 없어요."
      description={<p className="text-base">{`'${name}' 항목을 새로 만들어서 넣을까요?`}</p>}
      onClose={onClose}
    >
      <div className="flex flex-col gap-2">
        <AppButton onClick={onCreate}>새로 만들기</AppButton>
        <AppButton variant="secondary" onClick={onExisting}>
          기존 항목에서 고르기
        </AppButton>
      </div>
    </BottomSheet>
  )
}

/* 수입 글에 받을 돈이 있는 친구가 있을 때 (IN-14) */
export function AskSettleSheet({
  names,
  onIncome,
  onSettle,
  onClose,
}: {
  names: string[]
  onIncome: () => void
  onSettle: () => void
  onClose: () => void
}) {
  return (
    <BottomSheet
      title="정산할 돈인가요?"
      description={
        <p>{names.join(', ')}에게 받을 돈이 있어요. 정산하면 수입으로 적지 않고 원래 지출에서 빼요.</p>
      }
      onClose={onClose}
    >
      <ActionRow className="grid-cols-2">
        <AppButton variant="secondary" onClick={onIncome}>
          수입으로 적기
        </AppButton>
        <AppButton onClick={onSettle}>정산하기</AppButton>
      </ActionRow>
    </BottomSheet>
  )
}
