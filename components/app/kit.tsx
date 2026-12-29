'use client'

import { ChevronLeft, CircleAlert, TriangleAlert } from 'lucide-react'
import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { amountMaxDigits, digits, won, type Change } from '@/lib/sample-data'

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'
type ButtonSize = 'lg' | 'sm'

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/90',
  secondary: 'border border-input bg-card text-foreground hover:bg-muted',
  danger: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
  ghost: 'text-foreground underline underline-offset-4 hover:bg-muted',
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

export function Won({ amount, className }: { amount: number; className?: string }) {
  return <span className={cn('whitespace-nowrap tabular-nums', className)}>{won(amount)}</span>
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn('rounded-2xl border border-border bg-card p-4', className)}>{children}</section>
}

export function ScreenHeader({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <header className="flex h-14 items-center gap-1">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로"
          className="-ml-2.5 flex size-11 items-center justify-center rounded-xl hover:bg-muted"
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

export function NeedsCheckNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft p-3.5">
      <NeedsCheckBadge />
      <p className="text-sm leading-relaxed text-foreground text-pretty">{children}</p>
    </div>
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

export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <dt className="shrink-0 text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right text-base font-medium">{children}</dd>
    </div>
  )
}

export function ChangeRows({ changes }: { changes: Change[] }) {
  return (
    <dl className="flex flex-col rounded-xl bg-muted px-3.5 py-1">
      {changes.map((c) => (
        <div key={c.label} className="flex min-h-11 items-center justify-between gap-3">
          <dt className="shrink-0 text-sm text-muted-foreground">{c.label}</dt>
          <dd className="flex items-center gap-1.5 whitespace-nowrap text-base tabular-nums">
            <span className="text-muted-foreground line-through decoration-1">{won(c.from)}</span>
            <span aria-label="에서">→</span>
            <span className={cn('font-semibold', c.receivable && 'text-receivable')}>{won(c.to)}</span>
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
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">{icon}</span>
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>
      </div>
      {action}
    </Card>
  )
}

/** 금액 입력칸. 숫자만 받고, 8자리를 넘으면 더 적히지 않게 막아요. */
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
  value: string
  onChange?: (value: string, overflowed: boolean) => void
  error?: string
  hint?: string
  size?: 'lg' | 'md'
  hideLabel?: boolean
}) {
  const id = useId()
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className={cn('text-sm font-medium text-muted-foreground', hideLabel && 'sr-only')}>
        {label}
      </label>
      <div
        className={cn(
          'flex items-center gap-1 rounded-xl border bg-card px-3.5 focus-within:border-foreground',
          size === 'lg' ? 'h-14' : 'h-12',
          error ? 'border-destructive' : 'border-input',
        )}
      >
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={value}
          placeholder="0"
          aria-invalid={error ? true : undefined}
          aria-describedby={[error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined}
          onChange={(e) => {
            const raw = e.target.value.replace(/\D/g, '')
            const overflowed = raw.length > amountMaxDigits
            const clipped = raw.slice(0, amountMaxDigits)
            onChange?.(clipped ? digits(Number(clipped)) : '', overflowed)
          }}
          className={cn(
            'min-w-0 flex-1 bg-transparent text-right font-semibold tabular-nums outline-none placeholder:text-muted-foreground/60',
            size === 'lg' ? 'text-2xl' : 'text-lg',
          )}
        />
        <span className={cn('shrink-0 font-medium', size === 'lg' ? 'text-xl' : 'text-base')}>원</span>
      </div>
      {hint && !error && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  )
}

export function amountLimitMessage() {
  return `금액은 ${amountMaxDigits}자리(99,999,999원)까지 적을 수 있어요.`
}
