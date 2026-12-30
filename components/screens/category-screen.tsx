'use client'

import { ChevronRight, Plus } from 'lucide-react'
import { useId, useState } from 'react'
import { BottomSheet } from '@/components/app/app-frame'
import { ActionRow, AppButton, Card, FieldError, Hero, ScreenHeader, Segmented, SelectField, Won, fieldClass } from '@/components/app/kit'
import { entryTitle, type Entry } from '@/components/screens/calendar-screens'
import { InlineAdd } from '@/components/screens/entry-form'
import { FALLBACK_CATEGORY, categorySettings, type EntryType } from '@/lib/domain/category'
import { formatDate, formatMonth, monthOf } from '@/lib/domain/date'
import { MAX_CATEGORY_LENGTH } from '@/lib/domain/draft'
import { summarizeExpense } from '@/lib/domain/expense'
import type { CategorySetting, Ledger } from '@/lib/domain/types'

/** 바꾸지 못한 이유. 바꿨으면 null */
type Result = string | null

const RECENT = 5

/** 그 항목으로 적은 기록과 금액. 최신부터. 지출은 돌려받은 돈을 뺀 금액이에요 */
function usageOf(ledger: Ledger, type: EntryType, name: string) {
  const entries: Entry[] = type === 'expense' ? ledger.expenses : ledger.incomes
  const list = entries
    .filter((e) => e.category === name)
    .map((entry) => ({
      entry,
      amount: entry.type === 'expense' ? summarizeExpense(entry, ledger).currentSpend : entry.amount,
    }))
    .sort((a, b) => b.entry.date.localeCompare(a.entry.date) || b.entry.createdAt - a.entry.createdAt)
  return { list, total: list.reduce((sum, e) => sum + e.amount, 0) }
}

/* 5-1 항목 관리 */
export function CategoryScreen({
  ledger,
  onAdd,
  onOpen,
}: {
  ledger: Ledger
  onAdd: (type: EntryType, name: string) => Result
  onOpen: (type: EntryType, setting: CategorySetting) => void
}) {
  const [type, setType] = useState<EntryType>('expense')
  const [adding, setAdding] = useState(false)

  return (
    <div className="flex flex-col gap-5">
      <Hero className="pb-5">
        <ScreenHeader title="항목 관리" />
        <p className="text-sm leading-relaxed text-sand">항목을 누르면 내역을 보고, 이름을 바꾸거나 지울 수 있어요.</p>
      </Hero>
      <Card className="flex flex-col gap-4">
        <Segmented
          label="종류"
          hideLabel
          value={type}
          options={[
            { value: 'expense', label: '지출' },
            { value: 'income', label: '수입' },
          ]}
          onChange={(next) => {
            setType(next)
            setAdding(false)
          }}
        />
        <ul aria-label={type === 'expense' ? '지출 항목' : '수입 항목'} className="flex flex-col">
          {categorySettings(ledger, type).map((c) => {
            const { list, total } = usageOf(ledger, type, c.name)
            return (
              <li key={c.name} className="border-b border-border">
                <button
                  type="button"
                  onClick={() => onOpen(type, c)}
                  className="flex min-h-14 w-full items-center gap-2 py-2 text-left"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex flex-wrap items-center gap-x-2">
                      <span className="text-base font-medium break-all">{c.name}</span>
                      {type === 'expense' && c.special && (
                        <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium">특별지출</span>
                      )}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {list.length === 0 ? '아직 기록 없음' : `기록 ${list.length}건`}
                    </span>
                  </span>
                  {list.length > 0 && <Won amount={total} className="text-base font-semibold" />}
                  <ChevronRight className="size-5 shrink-0 text-moss" aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
        {adding ? (
          <InlineAdd
            label="새 항목 이름"
            placeholder={type === 'expense' ? '예: 반려동물' : '예: 장학금'}
            maxLength={MAX_CATEGORY_LENGTH}
            button="추가"
            onAdd={(name) => {
              const message = onAdd(type, name)
              if (message === null) setAdding(false)
              return message
            }}
            onCancel={() => setAdding(false)}
          />
        ) : (
          <AppButton variant="secondary" onClick={() => setAdding(true)}>
            <Plus className="size-5" aria-hidden="true" />
            항목 추가
          </AppButton>
        )}
      </Card>
    </div>
  )
}

/* 5-2 항목 고치기, 5-3 항목 지우기 */
export function CategorySheet({
  ledger,
  type,
  setting,
  onSave,
  onRemove,
  onClose,
}: {
  ledger: Ledger
  type: EntryType
  setting: CategorySetting
  onSave: (next: CategorySetting) => Result
  onRemove: (moveTo: string) => Result
  onClose: () => void
}) {
  const id = useId()
  const fallback = FALLBACK_CATEGORY[type]
  const locked = setting.name === fallback
  const { list, total } = usageOf(ledger, type, setting.name)
  const [name, setName] = useState(setting.name)
  const [special, setSpecial] = useState(setting.special)
  const [removing, setRemoving] = useState(false)
  const [moveTo, setMoveTo] = useState(fallback)
  const [error, setError] = useState<Result>(null)

  if (removing) {
    return (
      <BottomSheet
        title={`'${setting.name}' 항목을 지울까요?`}
        description={
          <p>
            {list.length > 0
              ? `적어 둔 기록 ${list.length}건은 지우지 않고 다른 항목으로 옮겨요. 옮긴 뒤에는 한꺼번에 되돌릴 수 없어요.`
              : '아직 이 항목으로 적은 기록이 없어요.'}
          </p>
        }
        onClose={onClose}
      >
        {list.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={id} className="text-sm font-medium text-muted-foreground">
              기록을 옮길 항목
            </label>
            <SelectField id={id} value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
              {categorySettings(ledger, type)
                .filter((c) => c.name !== setting.name)
                .map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
            </SelectField>
          </div>
        )}
        {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
        <ActionRow>
          <AppButton variant="secondary" onClick={() => setRemoving(false)}>
            취소
          </AppButton>
          <AppButton variant="danger" onClick={() => setError(onRemove(moveTo))}>
            {list.length > 0 ? '옮기고 지우기' : '지우기'}
          </AppButton>
        </ActionRow>
      </BottomSheet>
    )
  }

  return (
    <BottomSheet title={setting.name} onClose={onClose}>
      {list.length > 0 && (
        <section className="rounded-xl bg-muted px-3.5 py-3">
          <h3 className="flex justify-between gap-3 text-base font-semibold">
            <span>기록 {list.length}건</span>
            <Won amount={total} />
          </h3>
          <ul aria-label="최근 기록" className="mt-1 text-sm">
            {list.slice(0, RECENT).map(({ entry, amount }) => (
              <li key={entry.id} className="flex items-baseline gap-3 py-1">
                <span className="shrink-0 whitespace-nowrap text-muted-foreground tabular-nums">
                  {formatMonth(monthOf(entry.date)).slice(2, 5)} {formatDate(entry.date)}
                </span>
                <span className="min-w-0 flex-1 truncate">{entryTitle(entry)}</span>
                <Won amount={amount} className="font-medium" />
              </li>
            ))}
          </ul>
          {list.length > RECENT && <p className="pt-1 text-sm text-muted-foreground">최근 {RECENT}건만 보여드려요.</p>}
        </section>
      )}
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          setError(onSave({ name, special }))
        }}
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id} className="text-sm font-medium text-muted-foreground">
            항목 이름
          </label>
          <input
            id={id}
            value={name}
            disabled={locked}
            maxLength={MAX_CATEGORY_LENGTH}
            autoComplete="off"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : `${id}-hint`}
            onChange={(e) => {
              setName(e.target.value)
              setError(null)
            }}
            className={`${fieldClass} disabled:bg-muted disabled:text-muted-foreground`}
          />
          {error ? (
            <FieldError id={`${id}-error`}>{error}</FieldError>
          ) : (
            <p id={`${id}-hint`} className="text-sm text-muted-foreground">
              {locked
                ? '맞는 항목이 없을 때 쓰는 항목이라 이름을 바꾸거나 지울 수 없어요.'
                : '이름을 바꾸면 적어 둔 기록에도 함께 바뀌어요.'}
            </p>
          )}
        </div>
        {type === 'expense' && (
          <div className="flex flex-col gap-1.5">
            <Segmented
              label="지출 구분"
              value={special ? 'special' : 'living'}
              options={[
                { value: 'living', label: '생활비' },
                { value: 'special', label: '특별지출' },
              ]}
              onChange={(v) => setSpecial(v === 'special')}
            />
            <p className="text-sm text-muted-foreground">지난 기록에도 적용돼요. 기록에서 직접 고른 구분은 그대로예요.</p>
          </div>
        )}
        <ActionRow>
          <AppButton variant="secondary" disabled={locked} onClick={() => setRemoving(true)}>
            지우기
          </AppButton>
          <AppButton type="submit">저장</AppButton>
        </ActionRow>
      </form>
    </BottomSheet>
  )
}
