'use client'

import { Plus } from 'lucide-react'
import { useId, useState } from 'react'
import {
  AmountField,
  AppButton,
  Card,
  DateField,
  FieldError,
  NeedsCheckBadge,
  NeedsCheckNote,
  Hero,
  ScreenHeader,
  Segmented,
  SelectField,
  SourceText,
  StickyActions,
  Won,
  fieldClass,
} from '@/components/app/kit'
import { isSpecial, listCategories } from '@/lib/domain/category'
import {
  MAX_CATEGORY_LENGTH,
  addPerson,
  confirmCheck,
  draftIssues,
  friendTotal,
  myShare,
  removePerson,
  resolveCategoryName,
  setAmount,
  setCategory,
  setShare,
  setSplit,
  setType,
  settledOf,
  type Draft,
} from '@/lib/domain/draft'
import { formatWon } from '@/lib/domain/format'
import type { DateString, Ledger } from '@/lib/domain/types'

export type FormMode = 'manual' | 'failed' | 'result' | 'edit'

/* 1-3 정리 결과, 1-5 직접 입력, 2-3 고치기가 같은 칸을 써요 */
export function EntryForm({
  mode,
  draft,
  ledger,
  today,
  onChange,
  onBack,
  onSave,
}: {
  mode: FormMode
  draft: Draft
  ledger: Ledger
  today: DateString
  onChange: (draft: Draft) => void
  onBack: () => void
  onSave: () => void
}) {
  const memoId = useId()
  const isIncome = draft.type === 'income'
  const issues = draftIssues(draft, ledger, today)
  const errorOf = (field: string, name?: string) =>
    issues.find((i) => !i.missing && i.field === field && i.name === name)?.message
  /** 저장할 수 없는 첫 번째 이유. 빈칸부터 알려줘요 */
  const blocker = issues.find((i) => i.missing) ?? issues[0]

  const title =
    mode === 'edit' ? (isIncome ? '수입 고치기' : '지출 고치기') : mode === 'result' ? '정리 결과' : '직접 입력'
  const settled = draft.people.map((p) => ({ name: p.name, ...settledOf(ledger, p.shareId) }))
  const settledTotal = settled.reduce((sum, s) => sum + s.received + s.waived, 0)
  const splitError = errorOf('people')

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (issues.length === 0) onSave()
      }}
    >
      <Hero className="flex items-center justify-between gap-3">
        <ScreenHeader title={title} onBack={onBack} />
        {mode === 'result' && isIncome && (
          <span className="rounded-full bg-card px-3 py-1 text-sm font-semibold text-income">수입</span>
        )}
      </Hero>

      {mode === 'failed' && (
        <p role="status" className="text-base font-medium leading-relaxed">
          지금은 AI 정리를 쓸 수 없어요.
          <br />
          직접 입력해 주세요.
        </p>
      )}
      {mode !== 'manual' && draft.sourceText && <SourceText>{draft.sourceText}</SourceText>}

      <Card className="flex flex-col gap-5">
        {(mode === 'manual' || mode === 'failed') && (
          <Segmented
            label="종류"
            hideLabel
            value={draft.type}
            options={[
              { value: 'expense', label: '지출' },
              { value: 'income', label: '수입' },
            ]}
            onChange={(type) => onChange(setType(draft, type))}
          />
        )}
        <AmountField
          label={isIncome ? '받은 금액' : '결제한 금액'}
          value={draft.amount}
          error={errorOf('amount')}
          onChange={(amount) => onChange(setAmount(draft, amount))}
        />
        <DateField
          label="날짜"
          value={draft.date}
          max={today}
          error={errorOf('date')}
          onChange={(date) => onChange({ ...draft, date })}
        />
        <CategoryField
          key={draft.type}
          value={draft.category}
          options={listCategories(ledger, draft.type)}
          onChange={(category) => onChange(setCategory(draft, category))}
          onConfirm={
            draft.needsCheck.includes('category') ? () => onChange(confirmCheck(draft, 'category')) : undefined
          }
        />
        {!isIncome && (
          <Segmented
            label="지출 구분"
            value={isSpecial(draft, ledger) ? 'special' : 'living'}
            options={[
              { value: 'living', label: '생활비' },
              { value: 'special', label: '특별지출' },
            ]}
            onChange={(v) => onChange({ ...draft, special: v === 'special' })}
          />
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={memoId} className="text-sm font-medium text-muted-foreground">
            메모
          </label>
          <input
            id={memoId}
            value={draft.memo}
            maxLength={50}
            autoComplete="off"
            placeholder={isIncome ? '예: 용돈' : '예: 저녁'}
            onChange={(e) => onChange({ ...draft, memo: e.target.value })}
            className={fieldClass}
          />
        </div>
      </Card>

      {!isIncome && (
        <Card className="flex flex-col gap-4">
          {draft.needsCheck.includes('payer') && (
            <NeedsCheckNote onConfirm={() => onChange(confirmCheck(draft, 'payer'))}>
              누가 냈는지 알 수 없어요.
              <br />
              지금은 전액을 내 지출로 넣었어요.
            </NeedsCheckNote>
          )}
          <Segmented
            label="더치페이"
            value={draft.split ? 'yes' : 'no'}
            options={[
              { value: 'yes', label: '함' },
              { value: 'no', label: '안 함', disabled: draft.split && settledTotal > 0 },
            ]}
            onChange={(v) => onChange(setSplit(draft, v === 'yes'))}
          />
          {draft.split && settledTotal > 0 && (
            <p className="text-sm text-muted-foreground">
              받은 돈이나 안 받기로 한 돈을 취소해야 더치페이를 끌 수 있어요.
            </p>
          )}
          {draft.split && (
            <>
              <dl className="grid grid-cols-2 gap-3">
                {[
                  { label: '내 몫', amount: myShare(draft), className: '' },
                  { label: '받을 돈', amount: friendTotal(draft) - settledTotal, className: 'text-receivable' },
                ].map((x) => (
                  <div key={x.label} className="flex min-w-0 flex-col gap-1 rounded-xl bg-muted px-2.5 py-3">
                    <dt className="text-sm text-muted-foreground">{x.label}</dt>
                    <dd>
                      <Won amount={x.amount} className={`text-base font-bold ${x.className}`} />
                    </dd>
                  </div>
                ))}
              </dl>
              <ul className="flex flex-col gap-3">
                {draft.people.map((p, i) => {
                  const { received, waived } = settled[i]
                  const locked = received + waived > 0
                  return (
                    <li key={p.name} className="flex flex-col gap-1.5">
                      <div className="flex items-start gap-2">
                        <span className="flex min-h-12 w-14 shrink-0 items-center text-base font-medium break-all">
                          {p.name}
                        </span>
                        <div className="min-w-0 flex-1">
                          <AmountField
                            label={`${p.name}의 몫`}
                            hideLabel
                            size="md"
                            value={p.amount}
                            error={errorOf('people', p.name)}
                            onChange={(amount) => onChange(setShare(draft, p.name, amount))}
                          />
                        </div>
                        {!locked && (
                          <AppButton
                            variant="secondary"
                            size="sm"
                            className="h-12"
                            aria-label={`${p.name} 빼기`}
                            onClick={() => onChange(removePerson(draft, p.name))}
                          >
                            빼기
                          </AppButton>
                        )}
                      </div>
                      {locked && (
                        <p className="pl-16 text-sm leading-relaxed text-muted-foreground">
                          {received > 0 && `받음 ${formatWon(received)}. `}
                          {waived > 0 && `안 받기로 함 ${formatWon(waived)}. `}
                          {received > 0 ? '받은 돈을' : '안 받기로 한 돈을'} 취소해야 뺄 수 있어요.
                        </p>
                      )}
                    </li>
                  )
                })}
              </ul>
              {splitError && <FieldError id={`${memoId}-split`}>{splitError}</FieldError>}
              <AddPerson
                onAdd={(name) => {
                  const result = addPerson(draft, name)
                  if (!result.ok) return result.message
                  onChange(result.draft)
                  return null
                }}
              />
            </>
          )}
        </Card>
      )}

      <StickyActions message={blocker?.message}>
        <AppButton variant="secondary" onClick={onBack}>
          {mode === 'edit' ? '취소' : '다시 쓰기'}
        </AppButton>
        <AppButton type="submit" disabled={issues.length > 0}>
          저장
        </AppButton>
      </StickyActions>
    </form>
  )
}

const NEW = '__new__'

function CategoryField({
  value,
  options,
  onChange,
  onConfirm,
}: {
  value: string | null
  options: string[]
  onChange: (category: string) => void
  /** 확인 필요일 때만 있어요 */
  onConfirm?: () => void
}) {
  const id = useId()
  const [adding, setAdding] = useState(false)
  // 아직 저장하지 않은 새 항목도 고른 채로 보여줘요.
  const all = value !== null && !options.includes(value) ? [...options, value] : options

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex min-h-7 items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-muted-foreground">
          항목
        </label>
        {onConfirm && <NeedsCheckBadge />}
      </div>
      <div className="flex gap-2">
        <SelectField
          id={id}
          value={adding ? NEW : (value ?? '')}
          onChange={(e) => {
            const isNew = e.target.value === NEW
            setAdding(isNew)
            if (!isNew) onChange(e.target.value)
          }}
        >
          <option value="" disabled>
            고르기
          </option>
          {all.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
          <option value={NEW}>+ 새 항목</option>
        </SelectField>
        {onConfirm && (
          <AppButton variant="secondary" size="sm" className="h-12" onClick={onConfirm}>
            확인했어요
          </AppButton>
        )}
      </div>
      {onConfirm && <p className="text-sm text-warning">어느 항목인지 애매해요. 맞는지 확인해 주세요.</p>}
      {adding && (
        <InlineAdd
          label="새 항목 이름"
          placeholder="예: 반려동물"
          maxLength={MAX_CATEGORY_LENGTH}
          button="넣기"
          onAdd={(name) => {
            const result = resolveCategoryName(name, all)
            if (!result.ok) return result.message
            onChange(result.name)
            setAdding(false)
            return null
          }}
          onCancel={() => setAdding(false)}
        />
      )}
    </div>
  )
}

function AddPerson({ onAdd }: { onAdd: (name: string) => string | null }) {
  const [open, setOpen] = useState(false)
  if (!open) {
    return (
      <AppButton variant="secondary" className="w-full" onClick={() => setOpen(true)}>
        <Plus className="size-5" aria-hidden="true" />
        사람 추가
      </AppButton>
    )
  }
  return (
    <InlineAdd
      label="함께한 사람 이름"
      placeholder="예: 지우"
      maxLength={20}
      button="추가"
      onAdd={onAdd}
      onCancel={() => setOpen(false)}
    />
  )
}

/** 이름 하나를 적어 넣는 칸. onAdd는 넣지 못한 이유를 돌려줘요 */
export function InlineAdd({
  label,
  placeholder,
  maxLength,
  button,
  onAdd,
  onCancel,
}: {
  label: string
  placeholder: string
  maxLength: number
  button: string
  onAdd: (value: string) => string | null
  onCancel: () => void
}) {
  const id = useId()
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const submit = () => {
    const message = onAdd(value)
    setError(message)
    if (message === null) setValue('')
  }
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-muted-foreground">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          autoFocus
          autoComplete="off"
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => {
            setValue(e.target.value)
            setError(null)
          }}
          onKeyDown={(e) => {
            // 한글을 조합하는 중의 Enter는 글자를 끝내는 키예요.
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
            e.preventDefault()
            submit()
          }}
          className={`${fieldClass} flex-1`}
        />
        <AppButton size="sm" className="h-12" onClick={submit}>
          {button}
        </AppButton>
        <AppButton variant="secondary" size="sm" className="h-12" onClick={onCancel}>
          닫기
        </AppButton>
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  )
}
