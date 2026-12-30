'use client'

import { HandCoins, LoaderCircle } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { BottomSheet } from '@/components/app/app-frame'
import { ActionRow, AppButton, Card, ChangeRows, EmptyState, Hero, Won, fieldClass } from '@/components/app/kit'
import { entryTitle } from '@/components/screens/calendar-screens'
import { TEXT_LIMIT } from '@/lib/ai/answer'
import { formatDate } from '@/lib/domain/date'
import { summarizeExpense } from '@/lib/domain/expense'
import type { OpenShare, Receivable } from '@/lib/domain/settle'
import type { Ledger } from '@/lib/domain/types'

/* 3-1 받을 돈 */
export function ReceivableScreen({
  receivables,
  text,
  loading,
  notice,
  onText,
  onSubmit,
  onReceivedAll,
  onReceivedOne,
  onWaive,
}: {
  receivables: Receivable[]
  text: string
  loading: boolean
  notice: ReactNode
  onText: (text: string) => void
  onSubmit: () => void
  onReceivedAll: (person: Receivable) => void
  onReceivedOne: (item: OpenShare) => void
  onWaive: (item: OpenShare) => void
}) {
  const inputId = useId()
  return (
    <div className="flex flex-col gap-5">
      <Hero className="pb-7">
        <header className="flex h-14 items-center">
          <h1 className="text-lg font-semibold">받을 돈</h1>
        </header>
        <Won amount={receivables.reduce((sum, r) => sum + r.total, 0)} className="text-4xl font-bold" />
      </Hero>

      {receivables.length === 0 ? (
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
              if (text.trim() !== '' && !loading) onSubmit()
            }}
          >
            <label htmlFor={inputId} className="text-sm font-medium">
              받은 돈을 한 줄로 적어 주세요
            </label>
            <div className="flex gap-2">
              <input
                id={inputId}
                value={text}
                maxLength={TEXT_LIMIT}
                autoComplete="off"
                disabled={loading}
                placeholder="예) 지우가 12,000원 보냄"
                onChange={(e) => onText(e.target.value)}
                className={`${fieldClass} flex-1 disabled:bg-muted`}
              />
              <AppButton type="submit" disabled={loading || text.trim() === ''}>
                {loading ? <LoaderCircle className="size-5 animate-spin" aria-label="정리하고 있어요" /> : '확인'}
              </AppButton>
            </div>
            {notice}
          </form>

          <ul className="flex flex-col gap-3">
            {receivables.map((person) => (
              <li key={person.name}>
                <Card className="flex flex-col overflow-hidden p-0">
                  <div className="flex items-center gap-3 bg-sage/50 px-4 py-3">
                    <h2 className="min-w-0 flex-1 text-lg font-semibold break-all">{person.name}</h2>
                    <Won amount={person.total} className="text-xl font-bold text-receivable" />
                    <AppButton
                      size="sm"
                      aria-label={`${person.name}에게 한꺼번에 받음`}
                      onClick={() => onReceivedAll(person)}
                    >
                      받음
                    </AppButton>
                  </div>
                  <ul className="flex flex-col gap-4 p-4">
                    {person.items.map((item) => (
                      <li key={item.shareId} className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate">
                            {formatDate(item.expense.date)} {entryTitle(item.expense)}
                          </span>
                          <Won amount={item.remaining} className="font-medium" />
                        </div>
                        <ActionRow className="grid-cols-2">
                          <AppButton variant="secondary" size="sm" onClick={() => onReceivedOne(item)}>
                            받음
                          </AppButton>
                          <AppButton variant="ghost" size="sm" className="hover:bg-muted" onClick={() => onWaive(item)}>
                            안 받기로 함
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

/* 3-6 안 받기로 함 확인 */
export function WaiveSheet({
  item,
  ledger,
  total,
  onCancel,
  onConfirm,
}: {
  item: OpenShare
  ledger: Ledger
  /** 지금 받을 돈의 총액 */
  total: number
  onCancel: () => void
  onConfirm: () => void
}) {
  const { currentSpend } = summarizeExpense(item.expense, ledger)
  return (
    <BottomSheet
      title={`${item.name}에게 받지 않기로 할까요?`}
      description={
        <p>
          {formatDate(item.expense.date)} {entryTitle(item.expense)}{' '}
          <Won amount={item.remaining} className="font-medium text-foreground" />
        </p>
      }
      onClose={onCancel}
    >
      <ChangeRows
        changes={[
          { label: '받을 돈', from: total, to: total - item.remaining, receivable: true },
          { label: '지금 지출', from: currentSpend, to: currentSpend },
        ]}
      />
      <ActionRow>
        <AppButton variant="secondary" onClick={onCancel}>
          취소
        </AppButton>
        <AppButton onClick={onConfirm}>안 받기로 함</AppButton>
      </ActionRow>
    </BottomSheet>
  )
}
