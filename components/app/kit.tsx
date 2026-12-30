'use client'

import { CalendarDays, ChevronDown, ChevronLeft, CircleAlert, MessageCircle, TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import { useId, useState, type ButtonHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import { formatNumber, formatWon } from '@/lib/domain/format'
import { MAX_AMOUNT } from '@/lib/domain/validate'
import { cn } from '@/lib/utils'

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'
type ButtonSize = 'lg' | 'sm'

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/90',
  secondary: 'border border-sand bg-secondary text-foreground hover:bg-sand',
  danger: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
  ghost: 'text-foreground underline underline-offset-4 hover:bg-card/40',
}

const buttonSizes: Record<ButtonSize, string> = {
  lg: 'h-12 px-4 text-base font-semibold',
  sm: 'h-11 min-w-11 px-3.5 text-sm font-medium',
}

export function AppButton({
  variant = 'primary',
  size = 'lg',
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'disabled:cursor-not-allowed disabled:opacity-40',
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    />
  )
}

/** 화면 아래쪽 두 버튼. 모든 화면과 시트에서 같은 비율과 간격을 써요. */
export function ActionRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('grid grid-cols-[2fr_3fr] gap-3 [&>button]:w-full', className)}>{children}</div>
}

/**
 * 긴 화면에서 하단 탭 바로 위에 붙어 있는 저장 칸. 끝까지 내리면 원래 자리에 놓여요.
 * 높이가 낮은 화면(가로 화면, 키보드가 열린 화면)에서는 적는 칸을 가리지 않게 붙이지 않아요.
 */
export function StickyActions({ message, children }: { message?: string; children: ReactNode }) {
  return (
    <div
      data-sticky-actions
      className="sticky bottom-[calc(var(--tabbar-height)+env(safe-area-inset-bottom))] z-20 -mx-2 flex flex-col gap-2 rounded-3xl border border-border bg-card p-2 shadow-lg shadow-deep/20 [@media(max-height:560px)]:static"
    >
      {message && (
        <p role="status" className="px-2 pt-1 text-sm font-medium">
          {message}
        </p>
      )}
      <ActionRow>{children}</ActionRow>
    </div>
  )
}

export function Won({ amount, className }: { amount: number; className?: string }) {
  return <span className={cn('whitespace-nowrap tabular-nums', className)}>{formatWon(amount)}</span>
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn('rounded-2xl border border-border bg-card p-4', className)}>{children}</section>
}

/** 화면 맨 위의 진한 초록 영역. 제목과 가장 중요한 값을 담아요. */
export function Hero({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('-mx-5 rounded-b-3xl bg-deep bg-hero px-5 text-white', className)}>{children}</div>
}

/** Hero 오른쪽 위의 방명록 버튼. Hero에 relative를 함께 줘야 해요 */
export function GuestbookLink({ className }: { className?: string }) {
  return (
    <Link
      href="/guestbook"
      className={cn(
        'absolute top-2 right-4 inline-flex h-11 items-center gap-1.5 rounded-full border border-white/40 bg-white/15 px-3.5 text-sm font-semibold text-white hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white',
        className,
      )}
    >
      <MessageCircle className="size-4" aria-hidden="true" />
      방명록
    </Link>
  )
}

export function ScreenHeader({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <header className="flex h-14 items-center gap-1">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로"
          className="-ml-2.5 flex size-11 items-center justify-center rounded-xl hover:bg-white/15"
        >
          <ChevronLeft className="size-6" aria-hidden="true" />
        </button>
      )}
      <h1 className="text-lg font-semibold">{title}</h1>
    </header>
  )
}

export function NeedsCheckBadge() {
  return (
    <span className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-warning-soft px-2.5 text-sm font-semibold text-warning">
      <TriangleAlert className="size-4" aria-hidden="true" />
      확인 필요
    </span>
  )
}

export function NeedsCheckNote({ children, onConfirm }: { children: ReactNode; onConfirm?: () => void }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-xl border border-warning/40 bg-warning-soft p-3.5">
      <NeedsCheckBadge />
      <div className="text-sm leading-relaxed text-foreground text-pretty">{children}</div>
      {onConfirm && (
        <AppButton variant="secondary" size="sm" onClick={onConfirm}>
          확인했어요
        </AppButton>
      )}
    </div>
  )
}

export function SourceText({ children }: { children: string }) {
  return (
    <p className="rounded-xl bg-muted px-3.5 py-3 text-sm text-muted-foreground">
      적은 글 <span className="font-medium break-words text-foreground">{`"${children}"`}</span>
    </p>
  )
}

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm leading-relaxed text-destructive">
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span className="text-pretty">{children}</span>
    </p>
  )
}

export type Change = { label: string; from: number; to: number; receivable?: boolean }

export function ChangeRows({ changes }: { changes: Change[] }) {
  return (
    <dl className="flex flex-col rounded-xl bg-muted px-3.5 py-1">
      {changes.map((c) => (
        <div key={c.label} className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
          <dt className="text-sm text-muted-foreground">{c.label}</dt>
          <dd className="flex items-center gap-1.5 whitespace-nowrap text-base tabular-nums">
            {c.from === c.to ? (
              <span className="font-semibold">{formatWon(c.to)} (그대로)</span>
            ) : (
              <>
                <span className="text-muted-foreground">{formatWon(c.from)}</span>
                <span aria-label="에서">→</span>
                <span className={cn('font-semibold', c.receivable && 'text-receivable')}>{formatWon(c.to)}</span>
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <Card className="flex flex-col items-center gap-3 px-5 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-moss text-white">{icon}</span>
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>
      </div>
      {action}
    </Card>
  )
}

const MAX_DIGITS = String(MAX_AMOUNT).length

/** 금액 입력칸. 숫자만 받고, 8자리를 넘으면 더 적히지 않게 막아요. 비어 있으면 null이에요. */
export function AmountField({
  label,
  value,
  onChange,
  error,
  hint,
  size = 'lg',
  hideLabel,
}: {
  label: string
  value: number | null
  onChange: (value: number | null) => void
  error?: string
  hint?: string
  size?: 'lg' | 'md'
  hideLabel?: boolean
}) {
  const id = useId()
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const [overflowed, setOverflowed] = useState(false)
  const message = error ?? (overflowed ? `금액은 ${formatWon(MAX_AMOUNT)}까지 적을 수 있어요.` : undefined)
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className={cn('text-sm font-medium text-muted-foreground', hideLabel && 'sr-only')}>
        {label}
      </label>
      <div
        className={cn(
          'flex items-center gap-1 rounded-xl border bg-card px-3.5 focus-within:border-foreground',
          size === 'lg' ? 'h-14' : 'h-12',
          message ? 'border-destructive' : 'border-input',
        )}
      >
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={value === null ? '' : formatNumber(value)}
          placeholder="0"
          aria-invalid={message ? true : undefined}
          aria-describedby={message ? errorId : hint ? hintId : undefined}
          onChange={(e) => {
            const raw = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
            setOverflowed(raw.length > MAX_DIGITS)
            onChange(raw === '' ? null : Number(raw.slice(0, MAX_DIGITS)))
          }}
          onBlur={() => setOverflowed(false)}
          className={cn(
            'min-w-0 flex-1 bg-transparent text-right font-semibold tabular-nums outline-none placeholder:text-muted-foreground/85',
            size === 'lg' ? 'text-2xl' : 'text-lg',
          )}
        />
        <span className={cn('shrink-0 font-medium', size === 'lg' ? 'text-xl' : 'text-base')}>원</span>
      </div>
      {hint && !message && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {message && <FieldError id={errorId}>{message}</FieldError>}
    </div>
  )
}

export const fieldClass =
  'h-12 w-full min-w-0 rounded-xl border border-input bg-card px-3.5 text-base outline-none placeholder:text-muted-foreground/85 focus:border-foreground'

const fieldIconClass = 'pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-moss'

/** 목록에서 고르는 칸. 모양만 맞추고, 열리는 목록은 기기의 것을 써요 */
export function SelectField({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative min-w-0 flex-1">
      <select className={cn(fieldClass, 'appearance-none truncate pr-11', className)} {...props} />
      <ChevronDown className={fieldIconClass} aria-hidden="true" />
    </div>
  )
}

/** 오늘보다 뒤의 날짜는 고를 수 없어요 (Q9) */
export function DateField({
  label,
  value,
  max,
  onChange,
  error,
}: {
  label: string
  value: string
  max: string
  onChange: (value: string) => void
  error?: string
}) {
  const id = useId()
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-muted-foreground">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="date"
          value={value}
          max={max}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(fieldClass, 'date-field appearance-none', error && 'border-destructive')}
        />
        <CalendarDays className={cn(fieldIconClass, 'date-field-icon')} aria-hidden="true" />
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  )
}

/** 하나만 고르는 칸 */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  hideLabel,
}: {
  label: string
  value: T
  options: { value: T; label: string; disabled?: boolean }[]
  onChange: (value: T) => void
  hideLabel?: boolean
}) {
  const name = useId()
  return (
    <fieldset className="flex min-w-0 flex-col">
      <legend className={cn('mb-1.5 text-sm font-medium text-muted-foreground', hideLabel && 'sr-only')}>{label}</legend>
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              'flex h-11 cursor-pointer items-center justify-center rounded-lg text-base font-medium has-focus-visible:outline-2 has-focus-visible:outline-ring',
              value === o.value ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground',
              o.disabled && 'cursor-not-allowed opacity-40',
            )}
          >
            <input
              type="radio"
              name={name}
              checked={value === o.value}
              disabled={o.disabled}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
